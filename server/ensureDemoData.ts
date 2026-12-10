import { db } from "./db";
import { 
  clinics, users, protocols, protocolVersions, patients, cycles, 
  scheduleItems, taskConfirmations, symptomLogs, escalationRules, 
  scripts, messages 
} from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export async function ensureDemoData() {
  try {
    const existingAdmin = await db.select().from(users).where(eq(users.username, "admin")).limit(1);
    
    if (existingAdmin.length > 0) {
      console.log("✓ Demo data already exists");
      return;
    }

    console.log("🌱 Creating comprehensive demo data (3 months of usage)...");

    const [clinic] = await db.insert(clinics).values({
      name: "Evergreen Fertility Center"
    }).returning();
    const clinicId = clinic.id;

    const hashedPassword = await bcrypt.hash("demo123", 10);
    
    const [admin] = await db.insert(users).values({
      clinicId,
      username: "admin",
      password: hashedPassword,
      role: "admin",
      name: "Dr. Sarah Chen",
      email: "admin@evergreen.com",
      phone: "555-0100"
    }).returning();

    const [nurse1] = await db.insert(users).values({
      clinicId,
      username: "nurse1",
      password: hashedPassword,
      role: "nurse",
      name: "Emma Rodriguez",
      email: "emma@evergreen.com",
      phone: "555-0101"
    }).returning();

    const [nurse2] = await db.insert(users).values({
      clinicId,
      username: "nurse2",
      password: hashedPassword,
      role: "nurse",
      name: "James Park",
      email: "james@evergreen.com",
      phone: "555-0102"
    }).returning();

    const nurses = [nurse1, nurse2];

    const patientData = [
      { name: "Emily Johnson", email: "emily@example.com", dob: "1988-05-15" },
      { name: "Lisa Martinez", email: "lisa@example.com", dob: "1990-08-22" },
      { name: "Rachel Kim", email: "rachel@example.com", dob: "1985-11-30" },
      { name: "Jessica Thompson", email: "jessica@example.com", dob: "1992-03-18" },
      { name: "Amanda Wilson", email: "amanda@example.com", dob: "1987-07-04" },
      { name: "Sarah Davis", email: "sarah.d@example.com", dob: "1991-12-10" },
      { name: "Michelle Brown", email: "michelle@example.com", dob: "1989-01-25" },
      { name: "Jennifer Garcia", email: "jennifer@example.com", dob: "1986-09-08" },
      { name: "Nicole Anderson", email: "nicole@example.com", dob: "1993-04-14" },
      { name: "Stephanie Lee", email: "stephanie@example.com", dob: "1988-06-20" },
      { name: "Megan Taylor", email: "megan@example.com", dob: "1990-10-05" },
      { name: "Ashley White", email: "ashley@example.com", dob: "1987-02-28" },
    ];

    const patientUsers: any[] = [];
    for (let i = 0; i < patientData.length; i++) {
      const p = patientData[i];
      const [pu] = await db.insert(users).values({
        clinicId,
        username: `patient${i + 1}`,
        password: hashedPassword,
        role: "patient",
        name: p.name,
        email: p.email,
        phone: `555-02${String(i).padStart(2, '0')}`
      }).returning();
      patientUsers.push(pu);
    }

    console.log("✓ Created users");

    const protocolTemplates = [
      {
        name: "Antagonist Protocol",
        description: "Standard IVF protocol with GnRH antagonist",
        type: "IVF",
        days: [
          { day: 1, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }] },
          { day: 2, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }] },
          { day: 3, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }] },
          { day: 4, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }, { type: "medication", title: "Cetrotide", dosage: "0.25 mg", time: "08:00" }] },
          { day: 5, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }, { type: "medication", title: "Cetrotide", dosage: "0.25 mg", time: "08:00" }, { type: "appointment", title: "Monitoring Ultrasound", time: "09:00" }] },
          { day: 6, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Cetrotide", dosage: "0.25 mg", time: "08:00" }] },
          { day: 7, tasks: [{ type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" }, { type: "medication", title: "Cetrotide", dosage: "0.25 mg", time: "08:00" }, { type: "appointment", title: "Blood Work", time: "08:00" }] },
          { day: 8, tasks: [{ type: "medication", title: "Trigger Shot (hCG)", dosage: "10,000 IU", time: "21:00" }] },
          { day: 10, tasks: [{ type: "appointment", title: "Egg Retrieval", time: "08:00" }, { type: "instruction", title: "Nothing by mouth after midnight" }] },
          { day: 15, tasks: [{ type: "appointment", title: "Embryo Transfer", time: "10:00" }] },
        ]
      },
      {
        name: "Long Protocol",
        description: "Extended stimulation protocol",
        type: "IVF",
        days: [
          { day: 1, tasks: [{ type: "medication", title: "Lupron", dosage: "20 units", time: "08:00" }] },
          { day: 2, tasks: [{ type: "medication", title: "Lupron", dosage: "20 units", time: "08:00" }] },
          { day: 3, tasks: [{ type: "medication", title: "Lupron", dosage: "20 units", time: "08:00" }] },
          { day: 7, tasks: [{ type: "medication", title: "Lupron", dosage: "10 units", time: "08:00" }, { type: "appointment", title: "Baseline Ultrasound", time: "09:00" }] },
          { day: 8, tasks: [{ type: "medication", title: "Lupron", dosage: "10 units", time: "08:00" }, { type: "medication", title: "Gonal-F", dosage: "225 IU", time: "20:00" }] },
          { day: 12, tasks: [{ type: "medication", title: "Lupron", dosage: "10 units", time: "08:00" }, { type: "medication", title: "Gonal-F", dosage: "225 IU", time: "20:00" }, { type: "appointment", title: "Monitoring", time: "08:30" }] },
          { day: 14, tasks: [{ type: "medication", title: "Trigger Shot", dosage: "10,000 IU", time: "21:00" }] },
          { day: 16, tasks: [{ type: "appointment", title: "Egg Retrieval", time: "08:00" }] },
        ]
      },
      {
        name: "FET Protocol",
        description: "Frozen Embryo Transfer cycle",
        type: "FET",
        days: [
          { day: 1, tasks: [{ type: "medication", title: "Estrace", dosage: "2 mg", time: "08:00" }, { type: "medication", title: "Estrace", dosage: "2 mg", time: "20:00" }] },
          { day: 7, tasks: [{ type: "medication", title: "Estrace", dosage: "2 mg", time: "08:00" }, { type: "medication", title: "Estrace", dosage: "2 mg", time: "20:00" }, { type: "appointment", title: "Lining Check", time: "09:00" }] },
          { day: 12, tasks: [{ type: "medication", title: "Estrace", dosage: "2 mg", time: "08:00" }, { type: "medication", title: "Estrace", dosage: "2 mg", time: "20:00" }, { type: "medication", title: "Progesterone", dosage: "50 mg", time: "21:00" }] },
          { day: 17, tasks: [{ type: "appointment", title: "Embryo Transfer", time: "10:00" }] },
          { day: 27, tasks: [{ type: "appointment", title: "Pregnancy Test", time: "08:00" }] },
        ]
      }
    ];

    const protocolVersionIds: string[] = [];
    for (const pt of protocolTemplates) {
      const [protocol] = await db.insert(protocols).values({
        clinicId,
        name: pt.name,
        description: pt.description,
        type: pt.type
      }).returning();

      const [pv] = await db.insert(protocolVersions).values({
        protocolId: protocol.id,
        version: "v1.0",
        content: { days: pt.days }
      }).returning();
      protocolVersionIds.push(pv.id);
    }

    console.log("✓ Created protocols");

    const createdPatients: any[] = [];
    for (let i = 0; i < patientData.length; i++) {
      const p = patientData[i];
      const [patient] = await db.insert(patients).values({
        clinicId,
        userId: patientUsers[i].id,
        name: p.name,
        email: p.email,
        phone: `555-02${String(i).padStart(2, '0')}`,
        dateOfBirth: new Date(p.dob)
      }).returning();
      createdPatients.push(patient);
    }

    console.log("✓ Created patients");

    const today = new Date();
    const threeMonthsAgo = addDays(today, -90);
    const allCycles: any[] = [];
    const symptoms = ["Bloating", "Headache", "Fatigue", "Nausea", "Mood swings", "Cramping", "Hot flashes", "Injection site soreness"];

    for (let i = 0; i < createdPatients.length; i++) {
      const patient = createdPatients[i];
      const patientUser = patientUsers[i];
      const numCycles = i < 4 ? 2 : 1;

      for (let c = 0; c < numCycles; c++) {
        const isActive = c === numCycles - 1 && i < 6;
        const protocolVersionId = protocolVersionIds[i % protocolVersionIds.length];
        
        let startDate: Date;
        if (isActive) {
          startDate = addDays(today, -randomInt(3, 12));
        } else {
          startDate = addDays(threeMonthsAgo, randomInt(0, 60));
        }

        const [cycle] = await db.insert(cycles).values({
          clinicId,
          patientId: patient.id,
          protocolVersionId,
          startDate,
          status: isActive ? "active" : randomChoice(["completed", "completed", "cancelled"])
        }).returning();
        allCycles.push({ cycle, patient, patientUser, startDate, isActive, protocolVersionId });

        const protocolContent = protocolTemplates[i % protocolTemplates.length];
        const cycleDays = Math.min(isActive ? randomInt(3, 12) : 15, protocolContent.days.length);

        for (let d = 0; d < cycleDays; d++) {
          const dayData = protocolContent.days[d];
          if (!dayData) continue;

          const itemDate = addDays(startDate, dayData.day - 1);
          const isPast = itemDate < today;

          for (const task of dayData.tasks) {
            let status: "pending" | "completed" | "skipped" | "missed";
            if (!isPast) {
              status = "pending";
            } else if (isActive && d >= cycleDays - 2) {
              status = randomChoice(["completed", "completed", "completed", "pending"] as const);
            } else {
              status = randomChoice(["completed", "completed", "completed", "completed", "skipped", "missed"] as const);
            }

            const [schedItem] = await db.insert(scheduleItems).values({
              cycleId: cycle.id,
              date: itemDate,
              time: (task as any).time || null,
              type: task.type as any,
              title: task.title,
              description: (task as any).description || null,
              dosage: (task as any).dosage || null,
              status: status,
              protocolDay: dayData.day
            }).returning();

            if (isPast && status !== "pending") {
              await db.insert(taskConfirmations).values({
                scheduleItemId: schedItem.id,
                status: status,
                reason: status !== "completed" ? randomChoice(["Felt nauseous", "Forgot", "Ran out of medication", null]) : null
              });
            }
          }
        }

        const numSymptomLogs = isActive ? randomInt(2, 5) : randomInt(3, 8);
        for (let s = 0; s < numSymptomLogs; s++) {
          const logDate = addDays(startDate, randomInt(1, cycleDays));
          if (logDate > today) continue;

          const numSymptoms = randomInt(1, 3);
          const patientSymptoms: string[] = [];
          for (let x = 0; x < numSymptoms; x++) {
            const sym = randomChoice(symptoms);
            if (!patientSymptoms.includes(sym)) patientSymptoms.push(sym);
          }

          await db.insert(symptomLogs).values({
            cycleId: cycle.id,
            patientId: patient.id,
            wellbeingScore: randomInt(4, 9),
            symptoms: patientSymptoms,
            notes: randomChoice([
              "Feeling okay overall",
              "A bit tired today",
              "Medications going well",
              "Some discomfort but manageable",
              "Better than yesterday",
              null
            ]),
            loggedAt: logDate
          });
        }

        const numMessages = isActive ? randomInt(4, 10) : randomInt(2, 6);
        for (let m = 0; m < numMessages; m++) {
          const msgDate = addDays(startDate, randomInt(0, cycleDays));
          if (msgDate > today) continue;

          const isNurseMessage = m % 2 === 0;
          const nurseMessages = [
            `Hi ${patient.name.split(' ')[0]}! How are you feeling today?`,
            "Just checking in on your progress. Any concerns?",
            "Remember to take your medications on time today.",
            "Great job staying on track! Keep it up.",
            "Your next appointment is coming up soon. Any questions?",
            "Let me know if you're experiencing any side effects.",
            "Your labs looked good! Keep following the protocol."
          ];
          const patientMessages = [
            "Doing well, thanks for checking!",
            "A little bloated but otherwise okay.",
            "Had a headache this morning but feeling better now.",
            "All medications taken on time today!",
            "Quick question - is mild cramping normal?",
            "Thanks for the reminder!",
            "Feeling positive about this cycle!"
          ];

          await db.insert(messages).values({
            cycleId: cycle.id,
            senderId: isNurseMessage ? randomChoice(nurses).id : patientUser.id,
            text: isNurseMessage ? randomChoice(nurseMessages) : randomChoice(patientMessages),
            sentAt: msgDate
          });
        }
      }
    }

    console.log("✓ Created cycles, schedules, symptoms, and messages");

    await db.insert(escalationRules).values([
      {
        clinicId,
        name: "Severe Pain Alert",
        isActive: true,
        trigger: "symptom_log",
        condition: '{"symptoms": ["Severe abdominal pain"], "wellbeing_score": {"<=": 3}}',
        action: "notify_nurse",
        severity: "high",
        guidanceText: "Contact your care team immediately if experiencing severe pain"
      },
      {
        clinicId,
        name: "Missed Medication Pattern",
        isActive: true,
        trigger: "missed_medication",
        condition: '{"consecutive_missed": {">=": 2}}',
        action: "flag_risk",
        severity: "medium",
        guidanceText: "Multiple missed doses may affect your treatment"
      },
      {
        clinicId,
        name: "Low Wellbeing Score",
        isActive: true,
        trigger: "symptom_log",
        condition: '{"wellbeing_score": {"<=": 4}}',
        action: "notify_nurse",
        severity: "medium",
        guidanceText: "Your care team has been notified of your symptoms"
      }
    ]);

    console.log("✓ Created escalation rules");

    await db.insert(scripts).values([
      { clinicId, title: "Welcome Message", text: "Welcome to your treatment cycle! I'm here to support you throughout this journey. Feel free to reach out with any questions.", category: "greeting" },
      { clinicId, title: "Medication Reminder", text: "Hi! Just a friendly reminder to take your medications on schedule today. Let me know if you have any questions.", category: "reminder" },
      { clinicId, title: "Side Effects Check", text: "How are you feeling today? Please let me know if you're experiencing any unusual symptoms or side effects.", category: "check_in" },
      { clinicId, title: "Appointment Reminder", text: "Just a reminder about your upcoming appointment. Please arrive 15 minutes early and bring your medication list.", category: "reminder" },
      { clinicId, title: "Positive Encouragement", text: "You're doing great! I know this process can be challenging, but you're staying strong. I'm here if you need anything.", category: "support" }
    ]);

    console.log("✅ Comprehensive demo data created!");
    console.log("   12 patients, multiple cycles, 3 months of activity");
    console.log("   Admin: admin / demo123");
    console.log("   Nurse: nurse1 / demo123");
    console.log("   Patient: patient1 / demo123");
  } catch (error) {
    console.error("Error ensuring demo data:", error);
  }
}
