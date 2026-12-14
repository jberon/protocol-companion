import type { PoolClient } from "pg";
import { pool } from "./db";

// Keeps the demo clinic's dates current so visitors always see an active schedule.
//
// 1. Shift: every date in the demo clinic moves forward by the number of days since
//    the data was last anchored. The clinic's created_at is the anchor.
// 2. Rebuild: each active demo cycle gets a full protocol schedule positioned so
//    today falls on a protocol day that has tasks. This only runs when the cycle's
//    schedule is incomplete or has nothing today; afterwards the daily shift keeps
//    it current.

const DAY_MS = 24 * 60 * 60 * 1000;
const NOON_MS = 12 * 60 * 60 * 1000;
const REFRESH_INTERVAL_MS = 60 * 60 * 1000;

type ProtocolTask = { type: string; title: string; dosage?: string; time?: string; description?: string };
type ProtocolDay = { day: number; tasks: ProtocolTask[] };
type Client = PoolClient;

function utcDayStart(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Prefer a day whose neighbours also have tasks, so visitors in any time zone
// see something scheduled even near midnight UTC.
function chooseCurrentDay(days: ProtocolDay[], variant: number): number {
  const withTasks = days.filter((d) => d.tasks.length > 0).map((d) => d.day);
  const set = new Set(withTasks);
  const surrounded = withTasks.filter((d) => set.has(d - 1) && set.has(d + 1));
  if (surrounded.length > 0) return surrounded[(Math.floor(surrounded.length / 2) + variant) % surrounded.length];
  return withTasks[Math.floor(withTasks.length / 2)];
}

async function shiftDemoDates(client: Client, clinicId: string, days: number) {
  const shift = `($2::int * interval '1 day')`;
  const cycleIds = `(SELECT id FROM cycles WHERE clinic_id = $1)`;
  const statements = [
    `UPDATE clinics SET created_at = created_at + ${shift} WHERE id = $1`,
    `UPDATE users SET created_at = created_at + ${shift} WHERE clinic_id = $1`,
    `UPDATE protocols SET created_at = created_at + ${shift}, updated_at = updated_at + ${shift} WHERE clinic_id = $1`,
    `UPDATE protocol_versions SET published_at = published_at + ${shift} WHERE protocol_id IN (SELECT id FROM protocols WHERE clinic_id = $1)`,
    `UPDATE patients SET created_at = created_at + ${shift} WHERE clinic_id = $1`,
    `UPDATE cycles SET start_date = start_date + ${shift}, created_at = created_at + ${shift}, updated_at = updated_at + ${shift} WHERE clinic_id = $1`,
    `UPDATE task_confirmations SET confirmed_at = confirmed_at + ${shift} WHERE schedule_item_id IN (SELECT id FROM schedule_items WHERE cycle_id IN ${cycleIds})`,
    `UPDATE schedule_items SET date = date + ${shift}, created_at = created_at + ${shift} WHERE cycle_id IN ${cycleIds}`,
    `UPDATE symptom_logs SET logged_at = logged_at + ${shift} WHERE cycle_id IN ${cycleIds}`,
    `UPDATE messages SET sent_at = sent_at + ${shift}, read_at = read_at + ${shift} WHERE cycle_id IN ${cycleIds}`,
    `UPDATE escalation_rules SET created_at = created_at + ${shift} WHERE clinic_id = $1`,
    `UPDATE escalation_events SET triggered_at = triggered_at + ${shift}, acknowledged_at = acknowledged_at + ${shift} WHERE cycle_id IN ${cycleIds}`,
    `UPDATE scripts SET created_at = created_at + ${shift} WHERE clinic_id = $1`,
  ];
  for (const statement of statements) {
    await client.query(statement, [clinicId, days]);
  }
}

async function rebuildActiveCycles(client: Client, clinicId: string, todayStart: number) {
  const { rows: activeCycles } = await client.query(
    `SELECT c.id, pv.content
       FROM cycles c JOIN protocol_versions pv ON pv.id = c.protocol_version_id
      WHERE c.clinic_id = $1 AND c.status = 'active'
      ORDER BY c.created_at, c.id`,
    [clinicId],
  );

  let rebuilt = 0;
  for (let i = 0; i < activeCycles.length; i++) {
    const { id: cycleId, content } = activeCycles[i];
    const days: ProtocolDay[] = (content?.days ?? []).filter((d: ProtocolDay) => d && Array.isArray(d.tasks));
    if (days.length === 0) continue;

    const { rows: [state] } = await client.query(
      `SELECT COUNT(DISTINCT protocol_day)::int AS protocol_days,
              COUNT(*) FILTER (WHERE date >= $2 AND date < $3)::int AS today_items
         FROM schedule_items WHERE cycle_id = $1`,
      [cycleId, new Date(todayStart), new Date(todayStart + DAY_MS)],
    );
    if (state.protocol_days >= days.length && state.today_items > 0) continue;

    const currentDay = chooseCurrentDay(days, i);
    // Noon UTC keeps items on the same calendar day for most time zones.
    const startDate = new Date(todayStart - (currentDay - 1) * DAY_MS + NOON_MS);

    await client.query(
      `DELETE FROM task_confirmations WHERE schedule_item_id IN (SELECT id FROM schedule_items WHERE cycle_id = $1)`,
      [cycleId],
    );
    await client.query(`DELETE FROM schedule_items WHERE cycle_id = $1`, [cycleId]);
    await client.query(`UPDATE cycles SET start_date = $2, updated_at = now() WHERE id = $1`, [cycleId, startDate]);

    for (const day of days) {
      const itemDate = new Date(startDate.getTime() + (day.day - 1) * DAY_MS);
      const isPast = day.day < currentDay;
      for (const task of day.tasks) {
        const status = isPast
          ? pick(["completed", "completed", "completed", "completed", "completed", "skipped", "missed"] as const)
          : "pending";
        const { rows: [item] } = await client.query(
          `INSERT INTO schedule_items (cycle_id, date, time, type, title, description, dosage, status, protocol_day)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
          [cycleId, itemDate, task.time ?? null, task.type, task.title, task.description ?? null, task.dosage ?? null, status, day.day],
        );
        if (status !== "pending") {
          await client.query(
            `INSERT INTO task_confirmations (schedule_item_id, status, reason, confirmed_at) VALUES ($1, $2, $3, $4)`,
            [item.id, status, status === "completed" ? null : pick(["Felt nauseous", "Forgot", "Ran out of medication"]), itemDate],
          );
        }
      }
    }
    rebuilt++;
  }
  return rebuilt;
}

export async function refreshDemoDates() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Lock the demo clinic row so concurrent instances never shift twice.
    const { rows } = await client.query(
      `SELECT c.id, c.created_at FROM clinics c
         JOIN users u ON u.clinic_id = c.id AND u.username = 'admin'
        LIMIT 1 FOR UPDATE OF c`,
    );
    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return;
    }
    const { id: clinicId, created_at: anchor } = rows[0];
    const todayStart = utcDayStart(new Date());
    const shiftDays = Math.round((todayStart - utcDayStart(new Date(anchor))) / DAY_MS);

    if (shiftDays > 0) await shiftDemoDates(client, clinicId, shiftDays);
    const rebuilt = await rebuildActiveCycles(client, clinicId, todayStart);

    await client.query("COMMIT");
    if (shiftDays > 0 || rebuilt > 0) {
      console.log(`✓ Demo dates refreshed (shifted ${shiftDays} day(s), rebuilt ${rebuilt} active schedule(s))`);
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Error refreshing demo dates:", error);
  } finally {
    client.release();
  }
}

export function scheduleDemoDateRefresh() {
  setInterval(refreshDemoDates, REFRESH_INTERVAL_MS).unref();
}
