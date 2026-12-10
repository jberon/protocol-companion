// Database storage implementation following blueprint:javascript_database
import { db } from "./db";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import {
  users, cycles, scheduleItems, patients, protocols, protocolVersions,
  symptomLogs, messages, escalationRules, escalationEvents, scripts, taskConfirmations, clinics,
  type User, type InsertUser, type Cycle, type InsertCycle, type Patient, type InsertPatient,
  type Protocol, type InsertProtocol, type ProtocolVersion, type InsertProtocolVersion,
  type ScheduleItem, type InsertScheduleItem, type TaskConfirmation, type InsertTaskConfirmation,
  type SymptomLog, type InsertSymptomLog, type Message, type InsertMessage,
  type EscalationRule, type InsertEscalationRule, type Script, type InsertScript,
  type Clinic, type InsertClinic
} from "@shared/schema";

export interface IStorage {
  // Clinics
  getClinic(id: string): Promise<Clinic | undefined>;
  createClinic(clinic: InsertClinic): Promise<Clinic>;

  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsersByClinic(clinicId: string, role?: string): Promise<User[]>;

  // Protocols
  getProtocol(id: string): Promise<Protocol | undefined>;
  getProtocolsByClinic(clinicId: string): Promise<Protocol[]>;
  createProtocol(protocol: InsertProtocol): Promise<Protocol>;
  updateProtocol(id: string, updates: Partial<InsertProtocol>): Promise<Protocol>;

  // Protocol Versions
  getProtocolVersion(id: string): Promise<ProtocolVersion | undefined>;
  getProtocolVersionsByProtocol(protocolId: string): Promise<ProtocolVersion[]>;
  createProtocolVersion(version: InsertProtocolVersion): Promise<ProtocolVersion>;

  // Patients
  getPatient(id: string): Promise<Patient | undefined>;
  getPatientsByClinic(clinicId: string): Promise<Patient[]>;
  createPatient(patient: InsertPatient): Promise<Patient>;

  // Cycles
  getCycle(id: string): Promise<Cycle | undefined>;
  getCyclesByClinic(clinicId: string): Promise<Cycle[]>;
  getCyclesByPatient(patientId: string): Promise<Cycle[]>;
  createCycle(cycle: InsertCycle): Promise<Cycle>;
  updateCycleStatus(id: string, status: string): Promise<Cycle>;

  // Schedule Items
  getScheduleItem(id: string): Promise<ScheduleItem | undefined>;
  getScheduleItemsByCycle(cycleId: string): Promise<ScheduleItem[]>;
  getScheduleItemsByDateRange(cycleId: string, startDate: Date, endDate: Date): Promise<ScheduleItem[]>;
  createScheduleItem(item: InsertScheduleItem): Promise<ScheduleItem>;
  updateScheduleItemStatus(id: string, status: string): Promise<ScheduleItem>;

  // Task Confirmations
  createTaskConfirmation(confirmation: InsertTaskConfirmation): Promise<TaskConfirmation>;
  getTaskConfirmationsByScheduleItem(scheduleItemId: string): Promise<TaskConfirmation[]>;

  // Symptom Logs
  createSymptomLog(log: InsertSymptomLog): Promise<SymptomLog>;
  getSymptomLogsByCycle(cycleId: string): Promise<SymptomLog[]>;

  // Messages
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByCycle(cycleId: string): Promise<Message[]>;

  // Escalation Rules
  getEscalationRulesByClinic(clinicId: string): Promise<EscalationRule[]>;
  createEscalationRule(rule: InsertEscalationRule): Promise<EscalationRule>;
  updateEscalationRule(id: string, updates: Partial<InsertEscalationRule>): Promise<EscalationRule>;

  // Scripts
  getScriptsByClinic(clinicId: string): Promise<Script[]>;
  createScript(script: InsertScript): Promise<Script>;
}

export class DatabaseStorage implements IStorage {
  // Clinics
  async getClinic(id: string): Promise<Clinic | undefined> {
    const [clinic] = await db.select().from(clinics).where(eq(clinics.id, id));
    return clinic || undefined;
  }

  async createClinic(insertClinic: InsertClinic): Promise<Clinic> {
    const [clinic] = await db.insert(clinics).values(insertClinic).returning();
    return clinic;
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsersByClinic(clinicId: string, role?: string): Promise<User[]> {
    if (role) {
      return db.select().from(users).where(and(eq(users.clinicId, clinicId), eq(users.role, role)));
    }
    return db.select().from(users).where(eq(users.clinicId, clinicId));
  }

  // Protocols
  async getProtocol(id: string): Promise<Protocol | undefined> {
    const [protocol] = await db.select().from(protocols).where(eq(protocols.id, id));
    return protocol || undefined;
  }

  async getProtocolsByClinic(clinicId: string): Promise<Protocol[]> {
    return db.select().from(protocols).where(eq(protocols.clinicId, clinicId)).orderBy(desc(protocols.createdAt));
  }

  async createProtocol(insertProtocol: InsertProtocol): Promise<Protocol> {
    const [protocol] = await db.insert(protocols).values(insertProtocol).returning();
    return protocol;
  }

  async updateProtocol(id: string, updates: Partial<InsertProtocol>): Promise<Protocol> {
    const [protocol] = await db.update(protocols)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(protocols.id, id))
      .returning();
    return protocol;
  }

  // Protocol Versions
  async getProtocolVersion(id: string): Promise<ProtocolVersion | undefined> {
    const [version] = await db.select().from(protocolVersions).where(eq(protocolVersions.id, id));
    return version || undefined;
  }

  async getProtocolVersionsByProtocol(protocolId: string): Promise<ProtocolVersion[]> {
    return db.select().from(protocolVersions)
      .where(eq(protocolVersions.protocolId, protocolId))
      .orderBy(desc(protocolVersions.publishedAt));
  }

  async createProtocolVersion(insertVersion: InsertProtocolVersion): Promise<ProtocolVersion> {
    const [version] = await db.insert(protocolVersions).values(insertVersion).returning();
    return version;
  }

  // Patients
  async getPatient(id: string): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient || undefined;
  }

  async getPatientsByClinic(clinicId: string): Promise<Patient[]> {
    return db.select().from(patients).where(eq(patients.clinicId, clinicId));
  }

  async createPatient(insertPatient: InsertPatient): Promise<Patient> {
    const [patient] = await db.insert(patients).values(insertPatient).returning();
    return patient;
  }

  // Cycles
  async getCycle(id: string): Promise<Cycle | undefined> {
    const [cycle] = await db.select().from(cycles).where(eq(cycles.id, id));
    return cycle || undefined;
  }

  async getCyclesByClinic(clinicId: string): Promise<Cycle[]> {
    return db.select().from(cycles).where(eq(cycles.clinicId, clinicId));
  }

  async getCyclesByPatient(patientId: string): Promise<Cycle[]> {
    return db.select().from(cycles).where(eq(cycles.patientId, patientId));
  }

  async createCycle(insertCycle: InsertCycle): Promise<Cycle> {
    const [cycle] = await db.insert(cycles).values(insertCycle).returning();
    return cycle;
  }

  async updateCycleStatus(id: string, status: string): Promise<Cycle> {
    const [cycle] = await db.update(cycles)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(cycles.id, id))
      .returning();
    return cycle;
  }

  // Schedule Items
  async getScheduleItem(id: string): Promise<ScheduleItem | undefined> {
    const [item] = await db.select().from(scheduleItems).where(eq(scheduleItems.id, id));
    return item || undefined;
  }

  async getScheduleItemsByCycle(cycleId: string): Promise<ScheduleItem[]> {
    return db.select().from(scheduleItems).where(eq(scheduleItems.cycleId, cycleId)).orderBy(scheduleItems.date);
  }

  async getScheduleItemsByDateRange(cycleId: string, startDate: Date, endDate: Date): Promise<ScheduleItem[]> {
    return db.select().from(scheduleItems)
      .where(and(
        eq(scheduleItems.cycleId, cycleId),
        gte(scheduleItems.date, startDate),
        lte(scheduleItems.date, endDate)
      ))
      .orderBy(scheduleItems.date);
  }

  async createScheduleItem(insertItem: InsertScheduleItem): Promise<ScheduleItem> {
    const [item] = await db.insert(scheduleItems).values(insertItem).returning();
    return item;
  }

  async updateScheduleItemStatus(id: string, status: string): Promise<ScheduleItem> {
    const [item] = await db.update(scheduleItems)
      .set({ status: status as any })
      .where(eq(scheduleItems.id, id))
      .returning();
    return item;
  }

  // Task Confirmations
  async createTaskConfirmation(insertConfirmation: InsertTaskConfirmation): Promise<TaskConfirmation> {
    const [confirmation] = await db.insert(taskConfirmations).values(insertConfirmation).returning();
    return confirmation;
  }

  async getTaskConfirmationsByScheduleItem(scheduleItemId: string): Promise<TaskConfirmation[]> {
    return db.select().from(taskConfirmations).where(eq(taskConfirmations.scheduleItemId, scheduleItemId));
  }

  // Symptom Logs
  async createSymptomLog(insertLog: InsertSymptomLog): Promise<SymptomLog> {
    const [log] = await db.insert(symptomLogs).values(insertLog).returning();
    return log;
  }

  async getSymptomLogsByCycle(cycleId: string): Promise<SymptomLog[]> {
    return db.select().from(symptomLogs).where(eq(symptomLogs.cycleId, cycleId)).orderBy(desc(symptomLogs.loggedAt));
  }

  // Messages
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async getMessagesByCycle(cycleId: string): Promise<Message[]> {
    return db.select().from(messages).where(eq(messages.cycleId, cycleId)).orderBy(messages.sentAt);
  }

  // Escalation Rules
  async getEscalationRulesByClinic(clinicId: string): Promise<EscalationRule[]> {
    return db.select().from(escalationRules).where(eq(escalationRules.clinicId, clinicId));
  }

  async createEscalationRule(insertRule: InsertEscalationRule): Promise<EscalationRule> {
    const [rule] = await db.insert(escalationRules).values(insertRule).returning();
    return rule;
  }

  async updateEscalationRule(id: string, updates: Partial<InsertEscalationRule>): Promise<EscalationRule> {
    const [rule] = await db.update(escalationRules)
      .set(updates)
      .where(eq(escalationRules.id, id))
      .returning();
    return rule;
  }

  async deleteEscalationRule(id: string): Promise<void> {
    await db.delete(escalationRules).where(eq(escalationRules.id, id));
  }

  // Scripts
  async getScriptsByClinic(clinicId: string): Promise<Script[]> {
    return db.select().from(scripts).where(eq(scripts.clinicId, clinicId));
  }

  async createScript(insertScript: InsertScript): Promise<Script> {
    const [script] = await db.insert(scripts).values(insertScript).returning();
    return script;
  }
}

export const storage = new DatabaseStorage();
