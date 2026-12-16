import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb, json, index, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const roleEnum = pgEnum('role', ['admin', 'nurse', 'patient']);
export const taskTypeEnum = pgEnum('task_type', ['medication', 'appointment', 'instruction']);
export const taskStatusEnum = pgEnum('task_status', ['pending', 'completed', 'skipped', 'missed']);
export const escalationActionEnum = pgEnum('escalation_action', ['flag_risk', 'send_message', 'notify_nurse']);
export const cycleStatusEnum = pgEnum('cycle_status', ['active', 'on_hold', 'completed', 'cancelled']);

// Clinics (multi-tenant root)
export const clinics = pgTable("clinics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Users (polymorphic: admin, nurse, patient)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clinicId: varchar("clinic_id").notNull().references(() => clinics.id),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: roleEnum("role").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Protocol Templates (Draft state)
export const protocols = pgTable("protocols", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clinicId: varchar("clinic_id").notNull().references(() => clinics.id),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(), // IVF, Egg Freezing, IUI
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Protocol Versions (Immutable published snapshots)
export const protocolVersions = pgTable("protocol_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  protocolId: varchar("protocol_id").notNull().references(() => protocols.id),
  version: text("version").notNull(), // e.g., "v2.1"
  content: jsonb("content").notNull(), // Full template structure
  publishedAt: timestamp("published_at").notNull().defaultNow(),
});

// Patients
export const patients = pgTable("patients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clinicId: varchar("clinic_id").notNull().references(() => clinics.id),
  userId: varchar("user_id").references(() => users.id), // Link to user account if exists
  name: text("name").notNull(),
  dateOfBirth: timestamp("date_of_birth"),
  email: text("email"),
  phone: text("phone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Cycles (treatment cycles)
export const cycles = pgTable("cycles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clinicId: varchar("clinic_id").notNull().references(() => clinics.id),
  patientId: varchar("patient_id").notNull().references(() => patients.id),
  protocolVersionId: varchar("protocol_version_id").notNull().references(() => protocolVersions.id),
  startDate: timestamp("start_date").notNull(),
  status: cycleStatusEnum("status").notNull().default('active'),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Schedule Items (auto-generated from protocol version)
export const scheduleItems = pgTable("schedule_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cycleId: varchar("cycle_id").notNull().references(() => cycles.id),
  date: timestamp("date").notNull(),
  time: text("time"), // e.g., "20:00"
  type: taskTypeEnum("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  dosage: text("dosage"),
  status: taskStatusEnum("status").notNull().default('pending'),
  protocolDay: integer("protocol_day").notNull(), // Which cycle day this belongs to
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Task Confirmations (patient logs)
export const taskConfirmations = pgTable("task_confirmations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scheduleItemId: varchar("schedule_item_id").notNull().references(() => scheduleItems.id),
  confirmedAt: timestamp("confirmed_at").notNull().defaultNow(),
  status: taskStatusEnum("status").notNull(), // completed or skipped
  reason: text("reason"), // If skipped
});

// Symptom Logs
export const symptomLogs = pgTable("symptom_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cycleId: varchar("cycle_id").notNull().references(() => cycles.id),
  patientId: varchar("patient_id").notNull().references(() => patients.id),
  loggedAt: timestamp("logged_at").notNull().defaultNow(),
  wellbeingScore: integer("wellbeing_score"), // 1-10
  symptoms: jsonb("symptoms"), // Array of symptoms
  notes: text("notes"),
});

// Escalation Rules (clinic-configured)
export const escalationRules = pgTable("escalation_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clinicId: varchar("clinic_id").notNull().references(() => clinics.id),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  trigger: text("trigger").notNull(), // symptom_log, missed_medication, no_activity
  condition: text("condition").notNull(), // JSON condition logic
  action: escalationActionEnum("action").notNull(),
  severity: text("severity").notNull(), // low, medium, high
  guidanceText: text("guidance_text"), // Text shown to patient
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Escalation Events (triggered escalations)
export const escalationEvents = pgTable("escalation_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ruleId: varchar("rule_id").notNull().references(() => escalationRules.id),
  cycleId: varchar("cycle_id").notNull().references(() => cycles.id),
  triggeredAt: timestamp("triggered_at").notNull().defaultNow(),
  acknowledged: boolean("acknowledged").notNull().default(false),
  acknowledgedAt: timestamp("acknowledged_at"),
});

// Messages (nurse-patient threads)
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cycleId: varchar("cycle_id").notNull().references(() => cycles.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  text: text("text").notNull(),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  readAt: timestamp("read_at"),
});

// Scripts (canned responses)
export const scripts = pgTable("scripts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clinicId: varchar("clinic_id").notNull().references(() => clinics.id),
  title: text("title").notNull(),
  text: text("text").notNull(),
  category: text("category"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Sign-in sessions, written by express-session (connect-pg-simple). Listed here
// so `db:push` keeps the table; server/index.ts also creates it at startup.
export const sessions = pgTable(
  "session",
  {
    sid: varchar("sid").primaryKey(),
    sess: json("sess").notNull(),
    expire: timestamp("expire", { precision: 6 }).notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Relations
export const clinicsRelations = relations(clinics, ({ many }) => ({
  users: many(users),
  protocols: many(protocols),
  patients: many(patients),
  cycles: many(cycles),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  clinic: one(clinics, { fields: [users.clinicId], references: [clinics.id] }),
  sentMessages: many(messages),
}));

export const protocolsRelations = relations(protocols, ({ one, many }) => ({
  clinic: one(clinics, { fields: [protocols.clinicId], references: [clinics.id] }),
  versions: many(protocolVersions),
}));

export const protocolVersionsRelations = relations(protocolVersions, ({ one, many }) => ({
  protocol: one(protocols, { fields: [protocolVersions.protocolId], references: [protocols.id] }),
  cycles: many(cycles),
}));

export const patientsRelations = relations(patients, ({ one, many }) => ({
  clinic: one(clinics, { fields: [patients.clinicId], references: [clinics.id] }),
  user: one(users, { fields: [patients.userId], references: [users.id] }),
  cycles: many(cycles),
}));

export const cyclesRelations = relations(cycles, ({ one, many }) => ({
  clinic: one(clinics, { fields: [cycles.clinicId], references: [clinics.id] }),
  patient: one(patients, { fields: [cycles.patientId], references: [patients.id] }),
  protocolVersion: one(protocolVersions, { fields: [cycles.protocolVersionId], references: [protocolVersions.id] }),
  scheduleItems: many(scheduleItems),
  symptomLogs: many(symptomLogs),
  messages: many(messages),
  escalationEvents: many(escalationEvents),
}));

export const scheduleItemsRelations = relations(scheduleItems, ({ one, many }) => ({
  cycle: one(cycles, { fields: [scheduleItems.cycleId], references: [cycles.id] }),
  confirmations: many(taskConfirmations),
}));

export const symptomLogsRelations = relations(symptomLogs, ({ one }) => ({
  cycle: one(cycles, { fields: [symptomLogs.cycleId], references: [cycles.id] }),
  patient: one(patients, { fields: [symptomLogs.patientId], references: [patients.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  cycle: one(cycles, { fields: [messages.cycleId], references: [cycles.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
}));

// Insert/Select Schemas
export const insertClinicSchema = createInsertSchema(clinics).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertProtocolSchema = createInsertSchema(protocols).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProtocolVersionSchema = createInsertSchema(protocolVersions).omit({ id: true, publishedAt: true });
export const insertPatientSchema = createInsertSchema(patients).omit({ id: true, createdAt: true });
export const insertCycleSchema = createInsertSchema(cycles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertScheduleItemSchema = createInsertSchema(scheduleItems).omit({ id: true, createdAt: true });
export const insertTaskConfirmationSchema = createInsertSchema(taskConfirmations).omit({ id: true, confirmedAt: true });
export const insertSymptomLogSchema = createInsertSchema(symptomLogs).omit({ id: true, loggedAt: true });
export const insertEscalationRuleSchema = createInsertSchema(escalationRules).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, sentAt: true, readAt: true });
export const insertScriptSchema = createInsertSchema(scripts).omit({ id: true, createdAt: true });

// Export Types
export type InsertClinic = z.infer<typeof insertClinicSchema>;
export type Clinic = typeof clinics.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertProtocol = z.infer<typeof insertProtocolSchema>;
export type Protocol = typeof protocols.$inferSelect;

export type InsertProtocolVersion = z.infer<typeof insertProtocolVersionSchema>;
export type ProtocolVersion = typeof protocolVersions.$inferSelect;

export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patients.$inferSelect;

export type InsertCycle = z.infer<typeof insertCycleSchema>;
export type Cycle = typeof cycles.$inferSelect;

export type InsertScheduleItem = z.infer<typeof insertScheduleItemSchema>;
export type ScheduleItem = typeof scheduleItems.$inferSelect;

export type InsertTaskConfirmation = z.infer<typeof insertTaskConfirmationSchema>;
export type TaskConfirmation = typeof taskConfirmations.$inferSelect;

export type InsertSymptomLog = z.infer<typeof insertSymptomLogSchema>;
export type SymptomLog = typeof symptomLogs.$inferSelect;

export type InsertEscalationRule = z.infer<typeof insertEscalationRuleSchema>;
export type EscalationRule = typeof escalationRules.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertScript = z.infer<typeof insertScriptSchema>;
export type Script = typeof scripts.$inferSelect;
