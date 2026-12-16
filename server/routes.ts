import type { Express, Request, Response } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcrypt";
import OpenAI from "openai";
import {
  insertProtocolSchema, insertProtocolVersionSchema, insertPatientSchema,
  insertCycleSchema, insertScheduleItemSchema, insertTaskConfirmationSchema,
  insertSymptomLogSchema, insertMessageSchema, insertScriptSchema, insertEscalationRuleSchema
} from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface AuthRequest extends Request {
  user?: any;
}

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Authentication endpoints
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // A fresh session id on every sign-in, so an old cookie can't be reused.
      await new Promise<void>((resolve, reject) =>
        req.session.regenerate((err) => (err ? reject(err) : resolve())),
      );
      req.session.userId = user.id;

      // Get patient record if user is a patient
      let patientId = null;
      if (user.role === 'patient') {
        const patients = await storage.getPatientsByClinic(user.clinicId);
        const patient = patients.find(p => p.userId === user.id);
        patientId = patient?.id;
      }
      
      const { password: _, ...userWithoutPassword } = user;
      res.json({ ...userWithoutPassword, patientId });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.json({ ok: true });
    });
  });

  app.get("/api/auth/me", async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const user = await storage.getUser(req.user.id);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    
    // Get patient record if user is a patient
    let patientId = null;
    if (user.role === 'patient') {
      const patients = await storage.getPatientsByClinic(user.clinicId);
      const patient = patients.find(p => p.userId === user.id);
      patientId = patient?.id;
    }
    
    const { password: _, ...userWithoutPassword } = user;
    res.json({ ...userWithoutPassword, patientId });
  });

  // Protocols
  app.get("/api/protocols", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const protocols = await storage.getProtocolsByClinic(clinicId);
      res.json(protocols);
    } catch (error) {
      console.error("Error fetching protocols:", error);
      res.status(500).json({ error: "Failed to fetch protocols" });
    }
  });

  app.get("/api/protocols/:id", async (req: AuthRequest, res) => {
    try {
      const protocol = await storage.getProtocol(getParam(req.params.id));
      if (!protocol) return res.status(404).json({ error: "Protocol not found" });
      if (protocol.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      res.json(protocol);
    } catch (error) {
      console.error("Error fetching protocol:", error);
      res.status(500).json({ error: "Failed to fetch protocol" });
    }
  });

  app.post("/api/protocols", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const validated = insertProtocolSchema.parse({ ...req.body, clinicId });
      const protocol = await storage.createProtocol(validated);
      res.status(201).json(protocol);
    } catch (error) {
      console.error("Error creating protocol:", error);
      res.status(500).json({ error: "Failed to create protocol" });
    }
  });

  app.put("/api/protocols/:id", async (req: AuthRequest, res) => {
    try {
      const protocol = await storage.getProtocol(getParam(req.params.id));
      if (!protocol) return res.status(404).json({ error: "Protocol not found" });
      if (protocol.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const updated = await storage.updateProtocol(getParam(req.params.id), req.body);
      res.json(updated);
    } catch (error) {
      console.error("Error updating protocol:", error);
      res.status(500).json({ error: "Failed to update protocol" });
    }
  });

  // Protocol Versions
  app.get("/api/protocols/:protocolId/versions", async (req: AuthRequest, res) => {
    try {
      const protocol = await storage.getProtocol(getParam(req.params.protocolId));
      if (!protocol) return res.status(404).json({ error: "Protocol not found" });
      if (protocol.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const versions = await storage.getProtocolVersionsByProtocol(getParam(req.params.protocolId));
      res.json(versions);
    } catch (error) {
      console.error("Error fetching protocol versions:", error);
      res.status(500).json({ error: "Failed to fetch protocol versions" });
    }
  });

  app.post("/api/protocols/:protocolId/versions", async (req: AuthRequest, res) => {
    try {
      const protocol = await storage.getProtocol(getParam(req.params.protocolId));
      if (!protocol) return res.status(404).json({ error: "Protocol not found" });
      if (protocol.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const validated = insertProtocolVersionSchema.parse({
        ...req.body,
        protocolId: getParam(req.params.protocolId)
      });
      const version = await storage.createProtocolVersion(validated);
      res.status(201).json(version);
    } catch (error) {
      console.error("Error creating protocol version:", error);
      res.status(500).json({ error: "Failed to create protocol version" });
    }
  });

  // Patients
  app.get("/api/patients", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const patients = await storage.getPatientsByClinic(clinicId);
      res.json(patients);
    } catch (error) {
      console.error("Error fetching patients:", error);
      res.status(500).json({ error: "Failed to fetch patients" });
    }
  });

  app.get("/api/patients/:id", async (req: AuthRequest, res) => {
    try {
      const patient = await storage.getPatient(getParam(req.params.id));
      if (!patient) return res.status(404).json({ error: "Patient not found" });
      if (patient.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      res.json(patient);
    } catch (error) {
      console.error("Error fetching patient:", error);
      res.status(500).json({ error: "Failed to fetch patient" });
    }
  });

  app.post("/api/patients", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const validated = insertPatientSchema.parse({ ...req.body, clinicId });
      const patient = await storage.createPatient(validated);
      res.status(201).json(patient);
    } catch (error) {
      console.error("Error creating patient:", error);
      res.status(500).json({ error: "Failed to create patient" });
    }
  });

  // Cycles
  app.get("/api/cycles", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const cycles = await storage.getCyclesByClinic(clinicId);
      res.json(cycles);
    } catch (error) {
      console.error("Error fetching cycles:", error);
      res.status(500).json({ error: "Failed to fetch cycles" });
    }
  });

  app.get("/api/cycles/:id", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(getParam(req.params.id));
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      res.json(cycle);
    } catch (error) {
      console.error("Error fetching cycle:", error);
      res.status(500).json({ error: "Failed to fetch cycle" });
    }
  });

  app.get("/api/patients/:patientId/cycles", async (req: AuthRequest, res) => {
    try {
      const patient = await storage.getPatient(getParam(req.params.patientId));
      if (!patient) return res.status(404).json({ error: "Patient not found" });
      if (patient.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const cycles = await storage.getCyclesByPatient(getParam(req.params.patientId));
      res.json(cycles);
    } catch (error) {
      console.error("Error fetching patient cycles:", error);
      res.status(500).json({ error: "Failed to fetch patient cycles" });
    }
  });

  app.post("/api/cycles", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const validated = insertCycleSchema.parse({ ...req.body, clinicId });
      const cycle = await storage.createCycle(validated);
      
      // Generate schedule items from protocol version
      const protocolVersion = await storage.getProtocolVersion(validated.protocolVersionId);
      if (protocolVersion && protocolVersion.content) {
        const content = protocolVersion.content as any;
        const scheduleItems: any[] = [];
        
        for (const dayData of content.days || []) {
          for (const task of dayData.tasks || []) {
            const itemDate = new Date(validated.startDate);
            itemDate.setDate(itemDate.getDate() + (dayData.day - 1));
            
            scheduleItems.push({
              cycleId: cycle.id,
              date: itemDate,
              time: task.time || null,
              type: task.type,
              title: task.title,
              description: task.description || null,
              dosage: task.dosage || null,
              status: 'pending',
              protocolDay: dayData.day
            });
          }
        }
        
        for (const item of scheduleItems) {
          await storage.createScheduleItem(item);
        }
      }
      
      res.status(201).json(cycle);
    } catch (error) {
      console.error("Error creating cycle:", error);
      res.status(500).json({ error: "Failed to create cycle" });
    }
  });

  app.put("/api/cycles/:id/status", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(getParam(req.params.id));
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const updated = await storage.updateCycleStatus(getParam(req.params.id), req.body.status);
      res.json(updated);
    } catch (error) {
      console.error("Error updating cycle status:", error);
      res.status(500).json({ error: "Failed to update cycle status" });
    }
  });

  // Schedule Items
  app.get("/api/cycles/:cycleId/schedule", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(getParam(req.params.cycleId));
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const items = await storage.getScheduleItemsByCycle(getParam(req.params.cycleId));
      res.json(items);
    } catch (error) {
      console.error("Error fetching schedule items:", error);
      res.status(500).json({ error: "Failed to fetch schedule items" });
    }
  });

  app.put("/api/schedule-items/:id/status", async (req: AuthRequest, res) => {
    try {
      const item = await storage.getScheduleItem(getParam(req.params.id));
      if (!item) return res.status(404).json({ error: "Schedule item not found" });
      
      const cycle = await storage.getCycle(item.cycleId);
      if (cycle?.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const updated = await storage.updateScheduleItemStatus(getParam(req.params.id), req.body.status);
      res.json(updated);
    } catch (error) {
      console.error("Error updating schedule item:", error);
      res.status(500).json({ error: "Failed to update schedule item" });
    }
  });

  // Task Confirmations
  app.post("/api/task-confirmations", async (req: AuthRequest, res) => {
    try {
      const item = await storage.getScheduleItem(req.body.scheduleItemId);
      if (!item) return res.status(404).json({ error: "Schedule item not found" });
      
      const cycle = await storage.getCycle(item.cycleId);
      if (cycle?.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const validated = insertTaskConfirmationSchema.parse(req.body);
      const confirmation = await storage.createTaskConfirmation(validated);
      
      await storage.updateScheduleItemStatus(req.body.scheduleItemId, req.body.status);
      
      res.status(201).json(confirmation);
    } catch (error) {
      console.error("Error creating task confirmation:", error);
      res.status(500).json({ error: "Failed to create task confirmation" });
    }
  });

  // Symptom Logs
  app.get("/api/cycles/:cycleId/symptoms", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(getParam(req.params.cycleId));
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const logs = await storage.getSymptomLogsByCycle(getParam(req.params.cycleId));
      res.json(logs);
    } catch (error) {
      console.error("Error fetching symptom logs:", error);
      res.status(500).json({ error: "Failed to fetch symptom logs" });
    }
  });

  app.post("/api/symptom-logs", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(req.body.cycleId);
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const validated = insertSymptomLogSchema.parse(req.body);
      const log = await storage.createSymptomLog(validated);
      res.status(201).json(log);
    } catch (error) {
      console.error("Error creating symptom log:", error);
      res.status(500).json({ error: "Failed to create symptom log" });
    }
  });

  // Messages
  app.get("/api/cycles/:cycleId/messages", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(getParam(req.params.cycleId));
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const messages = await storage.getMessagesByCycle(getParam(req.params.cycleId));
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", async (req: AuthRequest, res) => {
    try {
      const cycle = await storage.getCycle(req.body.cycleId);
      if (!cycle) return res.status(404).json({ error: "Cycle not found" });
      if (cycle.clinicId !== req.user?.clinicId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const validated = insertMessageSchema.parse({
        ...req.body,
        senderId: req.user?.id
      });
      const message = await storage.createMessage(validated);
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ error: "Failed to create message" });
    }
  });

  // Scripts (Canned Responses)
  app.get("/api/scripts", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const scripts = await storage.getScriptsByClinic(clinicId);
      res.json(scripts);
    } catch (error) {
      console.error("Error fetching scripts:", error);
      res.status(500).json({ error: "Failed to fetch scripts" });
    }
  });

  app.post("/api/scripts", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const validated = insertScriptSchema.parse({ ...req.body, clinicId });
      const script = await storage.createScript(validated);
      res.status(201).json(script);
    } catch (error) {
      console.error("Error creating script:", error);
      res.status(500).json({ error: "Failed to create script" });
    }
  });

  // Escalation Rules
  app.get("/api/escalation-rules", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const rules = await storage.getEscalationRulesByClinic(clinicId);
      res.json(rules);
    } catch (error) {
      console.error("Error fetching escalation rules:", error);
      res.status(500).json({ error: "Failed to fetch escalation rules" });
    }
  });

  app.post("/api/escalation-rules", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      
      const parsed = insertEscalationRuleSchema.safeParse({ ...req.body, clinicId });
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid rule data", details: parsed.error.errors });
      }
      
      const rule = await storage.createEscalationRule(parsed.data);
      res.status(201).json(rule);
    } catch (error) {
      console.error("Error creating escalation rule:", error);
      res.status(500).json({ error: "Failed to create escalation rule" });
    }
  });

  app.put("/api/escalation-rules/:id", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      
      const rule = await storage.updateEscalationRule(req.params.id, req.body);
      res.json(rule);
    } catch (error) {
      console.error("Error updating escalation rule:", error);
      res.status(500).json({ error: "Failed to update escalation rule" });
    }
  });

  app.delete("/api/escalation-rules/:id", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      
      await storage.deleteEscalationRule(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting escalation rule:", error);
      res.status(500).json({ error: "Failed to delete escalation rule" });
    }
  });

  // Nurse Patient Detail - Get full patient info with cycle data
  app.get("/api/nurse/patient/:patientId", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const { patientId } = req.params;
      const patient = await storage.getPatient(patientId);
      
      if (!patient || patient.clinicId !== clinicId) {
        return res.status(404).json({ error: "Patient not found" });
      }
      
      const cycles = await storage.getCyclesByPatient(patientId);
      const activeCycle = cycles.find(c => c.status === 'active');
      
      if (!activeCycle) {
        return res.json({
          patient,
          cycle: null,
          scheduleItems: [],
          symptomLogs: [],
          messages: [],
          riskScore: 0,
          riskFactors: [],
        });
      }
      
      const scheduleItems = await storage.getScheduleItemsByCycle(activeCycle.id);
      const symptomLogs = await storage.getSymptomLogsByCycle(activeCycle.id);
      const messages = await storage.getMessagesByCycle(activeCycle.id);
      
      const protocolVersion = await storage.getProtocolVersion(activeCycle.protocolVersionId);
      const protocols = await storage.getProtocolsByClinic(clinicId);
      const protocol = protocolVersion 
        ? protocols.find(p => p.id === protocolVersion.protocolId)
        : null;
      
      const startDate = new Date(activeCycle.startDate);
      const cycleDay = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      
      const missedTasks = scheduleItems.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate < new Date() && item.status === 'pending';
      }).length;
      
      const skippedTasks = scheduleItems.filter(item => item.status === 'skipped').length;
      const completedTasks = scheduleItems.filter(item => item.status === 'completed').length;
      
      const recentSymptomLog = symptomLogs[0];
      const lowWellbeing = recentSymptomLog && recentSymptomLog.wellbeingScore && recentSymptomLog.wellbeingScore <= 4;
      
      let riskScore = 0;
      const riskFactors: string[] = [];
      
      if (missedTasks > 0) {
        riskScore += Math.min(missedTasks * 15, 45);
        riskFactors.push(`${missedTasks} missed medication${missedTasks > 1 ? 's' : ''}`);
      }
      
      if (skippedTasks > 0) {
        riskScore += Math.min(skippedTasks * 10, 30);
        riskFactors.push(`${skippedTasks} skipped task${skippedTasks > 1 ? 's' : ''}`);
      }
      
      if (lowWellbeing) {
        riskScore += 25;
        riskFactors.push('Low wellbeing score');
      }
      
      if (recentSymptomLog?.symptoms && Array.isArray(recentSymptomLog.symptoms)) {
        const severeSymptoms = (recentSymptomLog.symptoms as string[]).filter(s => 
          s.toLowerCase().includes('severe') || s.toLowerCase().includes('pain')
        );
        if (severeSymptoms.length > 0) {
          riskScore += 20;
          riskFactors.push('Concerning symptoms');
        }
      }
      
      riskScore = Math.min(riskScore, 100);
      
      res.json({
        patient,
        cycle: {
          ...activeCycle,
          protocol: protocol?.name || 'Unknown Protocol',
          protocolVersion: protocolVersion?.version || '',
          cycleDay,
        },
        scheduleItems: scheduleItems.map(item => ({
          ...item,
          date: item.date,
        })),
        symptomLogs: symptomLogs.map(log => ({
          ...log,
          loggedAt: log.loggedAt,
        })),
        messages,
        riskScore,
        riskFactors,
        stats: {
          completedTasks,
          missedTasks,
          skippedTasks,
          totalTasks: scheduleItems.length,
        }
      });
    } catch (error) {
      console.error("Error fetching patient detail:", error);
      res.status(500).json({ error: "Failed to fetch patient data" });
    }
  });

  // Nurse Dashboard - Patients with risk scores
  app.get("/api/nurse/dashboard", async (req: AuthRequest, res) => {
    try {
      const clinicId = req.user?.clinicId;
      if (!clinicId) return res.status(401).json({ error: "Unauthorized" });
      
      const patients = await storage.getPatientsByClinic(clinicId);
      const cycles = await storage.getCyclesByClinic(clinicId);
      const protocols = await storage.getProtocolsByClinic(clinicId);
      
      const patientData = await Promise.all(patients.map(async (patient) => {
        const patientCycles = cycles.filter(c => c.patientId === patient.id);
        const activeCycle = patientCycles.find(c => c.status === 'active');
        
        if (!activeCycle) {
          return null;
        }
        
        const scheduleItems = await storage.getScheduleItemsByCycle(activeCycle.id);
        const symptomLogs = await storage.getSymptomLogsByCycle(activeCycle.id);
        
        const startDate = new Date(activeCycle.startDate);
        const cycleDay = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        
        const missedTasks = scheduleItems.filter(item => {
          const itemDate = new Date(item.date);
          return itemDate < new Date() && item.status === 'pending';
        }).length;
        
        const skippedTasks = scheduleItems.filter(item => item.status === 'skipped').length;
        const completedTasks = scheduleItems.filter(item => item.status === 'completed').length;
        const totalTasks = scheduleItems.length;
        
        const recentSymptomLog = symptomLogs[0];
        const lowWellbeing = recentSymptomLog && recentSymptomLog.wellbeingScore && recentSymptomLog.wellbeingScore <= 4;
        
        let riskScore = 0;
        const riskFactors: string[] = [];
        
        if (missedTasks > 0) {
          riskScore += Math.min(missedTasks * 15, 45);
          riskFactors.push(`${missedTasks} missed medication${missedTasks > 1 ? 's' : ''}`);
        }
        
        if (skippedTasks > 0) {
          riskScore += Math.min(skippedTasks * 10, 30);
          riskFactors.push(`${skippedTasks} skipped task${skippedTasks > 1 ? 's' : ''}`);
        }
        
        if (lowWellbeing) {
          riskScore += 25;
          riskFactors.push('Low wellbeing score');
        }
        
        if (recentSymptomLog?.symptoms && Array.isArray(recentSymptomLog.symptoms)) {
          const severeSymptoms = (recentSymptomLog.symptoms as string[]).filter(s => 
            s.toLowerCase().includes('severe') || s.toLowerCase().includes('pain')
          );
          if (severeSymptoms.length > 0) {
            riskScore += 20;
            riskFactors.push('Concerning symptoms');
          }
        }
        
        riskScore = Math.min(riskScore, 100);
        
        const protocolVersion = await storage.getProtocolVersion(activeCycle.protocolVersionId);
        const protocol = protocolVersion 
          ? protocols.find(p => p.id === protocolVersion.protocolId)
          : null;
        
        return {
          id: patient.id,
          name: patient.name,
          email: patient.email,
          cycleId: activeCycle.id,
          cycleDay,
          cycleStatus: activeCycle.status,
          protocol: protocol?.name || 'Unknown Protocol',
          protocolVersion: protocolVersion?.version || '',
          riskScore,
          riskFactors,
          completedTasks,
          totalTasks,
          lastSymptomLog: recentSymptomLog?.loggedAt || null,
          wellbeingScore: recentSymptomLog?.wellbeingScore || null,
        };
      }));
      
      const activePatients = patientData
        .filter(Boolean)
        .sort((a: any, b: any) => b.riskScore - a.riskScore);
      
      const stats = {
        highRiskCount: activePatients.filter((p: any) => p.riskScore >= 60).length,
        pendingActions: activePatients.reduce((acc: number, p: any) => acc + (p.totalTasks - p.completedTasks), 0),
        activeCycles: activePatients.length,
      };
      
      res.json({ patients: activePatients, stats });
    } catch (error) {
      console.error("Error fetching nurse dashboard:", error);
      res.status(500).json({ error: "Failed to fetch dashboard data" });
    }
  });

  // Translation endpoint for nurse messages (requires authentication)
  app.post("/api/translate", async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      if (req.user.role !== 'nurse' && req.user.role !== 'admin') {
        return res.status(403).json({ error: "Only nurses and admins can use translation" });
      }
      
      const { text, targetLanguage = "Spanish" } = req.body;
      
      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "Text is required" });
      }
      
      if (!process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
        return res.status(503).json({ error: "Translation service is not configured" });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a professional medical translator. Translate the following message to ${targetLanguage}. Only return the translated text, no explanations or additional formatting.`
          },
          {
            role: "user",
            content: text
          }
        ],
        max_completion_tokens: 1000,
      });

      const translatedText = response.choices[0]?.message?.content || text;
      res.json({ translatedText, originalText: text, language: targetLanguage });
    } catch (error) {
      console.error("Translation error:", error);
      res.status(500).json({ error: "Failed to translate message" });
    }
  });

  return httpServer;
}
