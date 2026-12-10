import { db } from "./db";
import { 
  clinics, users, protocols, protocolVersions, patients, cycles, 
  scheduleItems, symptomLogs, escalationRules, scripts, messages 
} from "@shared/schema";
import bcrypt from "bcrypt";

async function seed() {
  console.log("🌱 Seeding database...");

  // 1. Create Demo Clinic
  const [clinic] = await db.insert(clinics).values({
    name: "Evergreen Fertility Center"
  }).returning();
  const clinicId = clinic.id;
  console.log("✓ Created clinic:", clinicId);

  // 2. Create Users (admin, nurses, patients)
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
  
  const [patientUser1] = await db.insert(users).values({
    clinicId,
    username: "patient1",
    password: hashedPassword,
    role: "patient",
    name: "Emily Johnson",
    email: "emily@example.com",
    phone: "555-0201"
  }).returning();
  
  const [patientUser2] = await db.insert(users).values({
    clinicId,
    username: "patient2",
    password: hashedPassword,
    role: "patient",
    name: "Lisa Martinez",
    email: "lisa@example.com",
    phone: "555-0202"
  }).returning();
  
  console.log("✓ Created users");

  // 3. Create Protocol Template
  const [protocol] = await db.insert(protocols).values({
    clinicId,
    name: "Antagonist Protocol",
    description: "Standard IVF protocol with GnRH antagonist",
    type: "IVF"
  }).returning();
  const protocolId = protocol.id;
  
  // 4. Create Protocol Version (immutable snapshot)
  const protocolContent = {
    days: [
      {
        day: 1,
        tasks: [
          { type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" },
          { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }
        ]
      },
      {
        day: 2,
        tasks: [
          { type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" },
          { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }
        ]
      },
      {
        day: 3,
        tasks: [
          { type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" },
          { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" }
        ]
      },
      {
        day: 4,
        tasks: [
          { type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" },
          { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" },
          { type: "medication", title: "Cetrotide", dosage: "0.25 mg", time: "08:00" }
        ]
      },
      {
        day: 5,
        tasks: [
          { type: "medication", title: "Follistim", dosage: "150 IU", time: "20:00" },
          { type: "medication", title: "Menopur", dosage: "75 IU", time: "20:15" },
          { type: "medication", title: "Cetrotide", dosage: "0.25 mg", time: "08:00" },
          { type: "appointment", title: "Monitoring Ultrasound", time: "09:00" }
        ]
      },
      {
        day: 8,
        tasks: [
          { type: "medication", title: "Trigger Shot (hCG)", dosage: "10,000 IU", time: "21:00" }
        ]
      },
      {
        day: 10,
        tasks: [
          { type: "appointment", title: "Egg Retrieval", time: "08:00" },
          { type: "instruction", title: "Nothing by mouth after midnight" }
        ]
      }
    ]
  };
  
  const [protocolVersion] = await db.insert(protocolVersions).values({
    protocolId,
    version: "v1.0",
    content: protocolContent
  }).returning();
  const protocolVersionId = protocolVersion.id;
  console.log("✓ Created protocol & version");

  // 5. Create Patients
  const [patient1] = await db.insert(patients).values({
    clinicId,
    userId: patientUser1.id,
    name: "Emily Johnson",
    email: "emily@example.com",
    phone: "555-0201",
    dateOfBirth: new Date("1988-05-15")
  }).returning();
  
  const [patient2] = await db.insert(patients).values({
    clinicId,
    userId: patientUser2.id,
    name: "Lisa Martinez",
    email: "lisa@example.com",
    phone: "555-0202",
    dateOfBirth: new Date("1990-08-22")
  }).returning();
  
  const [patient3] = await db.insert(patients).values({
    clinicId,
    name: "Rachel Kim",
    email: "rachel@example.com",
    phone: "555-0203",
    dateOfBirth: new Date("1985-11-30")
  }).returning();
  
  console.log("✓ Created patients");

  // 6. Create Active Cycles
  const today = new Date();
  const threeDaysAgo = new Date(today);
  threeDaysAgo.setDate(today.getDate() - 3);
  
  const [cycle1] = await db.insert(cycles).values({
    clinicId,
    patientId: patient1.id,
    protocolVersionId,
    startDate: threeDaysAgo,
    status: "active"
  }).returning();
  
  const [cycle2] = await db.insert(cycles).values({
    clinicId,
    patientId: patient2.id,
    protocolVersionId,
    startDate: today,
    status: "active"
  }).returning();
  
  const cycle1Id = cycle1.id;
  const cycle2Id = cycle2.id;
  console.log("✓ Created cycles");

  // 7. Generate Schedule Items for Cycle 1 (Emily - Day 4 of protocol)
  const scheduleItemsData: any[] = [];
  
  for (let day = 1; day <= 4; day++) {
    const dayData = protocolContent.days.find((d: any) => d.day === day);
    if (!dayData) continue;
    
    const itemDate = new Date(threeDaysAgo);
    itemDate.setDate(threeDaysAgo.getDate() + day - 1);
    
    for (const task of dayData.tasks) {
      const status = day < 4 ? 'completed' : 'pending';
      scheduleItemsData.push({
        cycleId: cycle1Id,
        date: itemDate,
        time: task.time || null,
        type: task.type as any,
        title: task.title,
        description: (task as any).description || null,
        dosage: (task as any).dosage || null,
        status: status as any,
        protocolDay: day
      });
    }
  }

  await db.insert(scheduleItems).values(scheduleItemsData);

  // 8. Generate Schedule Items for Cycle 2 (Lisa - Day 1 of protocol)
  const day1Data = protocolContent.days.find((d: any) => d.day === 1);
  if (day1Data) {
    const scheduleItemsData2: any[] = day1Data.tasks.map((task: any) => ({
      cycleId: cycle2Id,
      date: today,
      time: task.time || null,
      type: task.type as any,
      title: task.title,
      description: task.description || null,
      dosage: task.dosage || null,
      status: 'pending' as any,
      protocolDay: 1
    }));
    
    await db.insert(scheduleItems).values(scheduleItemsData2);
  }
  
  console.log("✓ Generated schedule items");

  // 9. Add Symptom Logs for Patient 1
  await db.insert(symptomLogs).values([
    {
      cycleId: cycle1Id,
      patientId: patient1.id,
      wellbeingScore: 7,
      symptoms: ["Mild headache", "Fatigue"],
      notes: "Feeling okay overall, just a bit tired"
    },
    {
      cycleId: cycle1Id,
      patientId: patient1.id,
      wellbeingScore: 8,
      symptoms: ["Bloating"],
      notes: "Slight bloating after injections"
    }
  ]);
  
  console.log("✓ Added symptom logs");

  // 10. Create Escalation Rules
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
      guidanceText: "Multiple missed doses may affect your treatment. Please contact your nurse"
    }
  ]);
  
  console.log("✓ Created escalation rules");

  // 11. Create Scripts (Canned Responses)
  await db.insert(scripts).values([
    {
      clinicId,
      title: "Welcome Message",
      text: "Welcome to your treatment cycle! I'm here to support you throughout this journey. Feel free to reach out with any questions or concerns.",
      category: "greeting"
    },
    {
      clinicId,
      title: "Medication Reminder",
      text: "Hi! Just a friendly reminder to take your medications on schedule today. Let me know if you have any questions about dosing or timing.",
      category: "reminder"
    },
    {
      clinicId,
      title: "Side Effects Check",
      text: "How are you feeling today? Please let me know if you're experiencing any unusual symptoms or side effects.",
      category: "check_in"
    }
  ]);
  
  console.log("✓ Created canned response scripts");

  // 12. Add Sample Messages
  await db.insert(messages).values([
    {
      cycleId: cycle1Id,
      senderId: nurse1.id,
      text: "Hi Emily! Welcome to Day 4 of your protocol. How are you feeling today?"
    },
    {
      cycleId: cycle1Id,
      senderId: patientUser1.id,
      text: "Hi Emma! Doing pretty well. A bit bloated but nothing too bad. Excited and nervous!"
    }
  ]);
  
  console.log("✓ Added sample messages");

  console.log("✅ Seeding complete!");
  console.log("\n📝 Demo credentials:");
  console.log("   Admin: admin / demo123");
  console.log("   Nurse: nurse1 / demo123");
  console.log("   Patient: patient1 / demo123");
}

seed()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
