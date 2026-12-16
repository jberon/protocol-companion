import type { 
  Protocol, ProtocolVersion, Patient, Cycle, ScheduleItem, 
  SymptomLog, Message, Script, EscalationRule,
  InsertProtocol, InsertProtocolVersion, InsertPatient, InsertCycle,
  InsertScheduleItem, InsertTaskConfirmation, InsertSymptomLog,
  InsertMessage, InsertScript, InsertEscalationRule
} from "@shared/schema";

const API_BASE = "/api";

/** Ends the server session and forgets the signed-in user in this browser. */
export async function logout(): Promise<void> {
  localStorage.removeItem('auth_user');
  await fetch(`${API_BASE}/auth/logout`, { method: "POST" }).catch(() => {});
}

// The session cookie set at login identifies the user; the browser sends it by itself.
async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (response.status === 401) {
    // Session expired or missing: back to the sign-in page.
    localStorage.removeItem('auth_user');
    if (window.location.pathname !== '/') window.location.href = '/';
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error || "API request failed");
  }

  return response.json();
}

export const api = {
  protocols: {
    list: () => fetchAPI<Protocol[]>("/protocols"),
    get: (id: string) => fetchAPI<Protocol>(`/protocols/${id}`),
    create: (data: InsertProtocol) => 
      fetchAPI<Protocol>("/protocols", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: Partial<InsertProtocol>) =>
      fetchAPI<Protocol>(`/protocols/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    
    versions: {
      list: (protocolId: string) => 
        fetchAPI<ProtocolVersion[]>(`/protocols/${protocolId}/versions`),
      create: (protocolId: string, data: Omit<InsertProtocolVersion, 'protocolId'>) =>
        fetchAPI<ProtocolVersion>(`/protocols/${protocolId}/versions`, { 
          method: "POST", 
          body: JSON.stringify(data) 
        }),
    }
  },

  patients: {
    list: () => fetchAPI<Patient[]>("/patients"),
    get: (id: string) => fetchAPI<Patient>(`/patients/${id}`),
    create: (data: InsertPatient) =>
      fetchAPI<Patient>("/patients", { method: "POST", body: JSON.stringify(data) }),
    
    cycles: (patientId: string) => fetchAPI<Cycle[]>(`/patients/${patientId}/cycles`),
  },

  cycles: {
    list: () => fetchAPI<Cycle[]>("/cycles"),
    get: (id: string) => fetchAPI<Cycle>(`/cycles/${id}`),
    create: (data: InsertCycle) =>
      fetchAPI<Cycle>("/cycles", { method: "POST", body: JSON.stringify(data) }),
    updateStatus: (id: string, status: string) =>
      fetchAPI<Cycle>(`/cycles/${id}/status`, { 
        method: "PUT", 
        body: JSON.stringify({ status }) 
      }),
    
    schedule: (cycleId: string) => fetchAPI<ScheduleItem[]>(`/cycles/${cycleId}/schedule`),
    symptoms: (cycleId: string) => fetchAPI<SymptomLog[]>(`/cycles/${cycleId}/symptoms`),
    messages: (cycleId: string) => fetchAPI<Message[]>(`/cycles/${cycleId}/messages`),
  },

  scheduleItems: {
    updateStatus: (id: string, status: string) =>
      fetchAPI<ScheduleItem>(`/schedule-items/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status })
      }),
  },

  taskConfirmations: {
    create: (data: InsertTaskConfirmation) =>
      fetchAPI("/task-confirmations", { method: "POST", body: JSON.stringify(data) }),
  },

  symptomLogs: {
    create: (data: InsertSymptomLog) =>
      fetchAPI<SymptomLog>("/symptom-logs", { method: "POST", body: JSON.stringify(data) }),
  },

  messages: {
    create: (data: Omit<InsertMessage, 'senderId'>) =>
      fetchAPI<Message>("/messages", { method: "POST", body: JSON.stringify(data) }),
  },

  scripts: {
    list: () => fetchAPI<Script[]>("/scripts"),
    create: (data: InsertScript) =>
      fetchAPI<Script>("/scripts", { method: "POST", body: JSON.stringify(data) }),
  },

  escalationRules: {
    list: () => fetchAPI<EscalationRule[]>("/escalation-rules"),
    create: (data: Omit<InsertEscalationRule, 'clinicId'>) =>
      fetchAPI<EscalationRule>("/escalation-rules", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: Partial<InsertEscalationRule>) =>
      fetchAPI<EscalationRule>(`/escalation-rules/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetchAPI<{ success: boolean }>(`/escalation-rules/${id}`, { method: "DELETE" }),
  },

  nurse: {
    dashboard: () => fetchAPI<{
      patients: Array<{
        id: string;
        name: string;
        email: string | null;
        cycleId: string;
        cycleDay: number;
        cycleStatus: string;
        protocol: string;
        protocolVersion: string;
        riskScore: number;
        riskFactors: string[];
        completedTasks: number;
        totalTasks: number;
        lastSymptomLog: string | null;
        wellbeingScore: number | null;
      }>;
      stats: {
        highRiskCount: number;
        pendingActions: number;
        activeCycles: number;
      };
    }>("/nurse/dashboard"),
    
    patientDetail: (patientId: string) => fetchAPI<{
      patient: Patient;
      cycle: {
        id: string;
        patientId: string;
        protocolVersionId: string;
        startDate: string;
        endDate: string | null;
        status: string;
        protocol: string;
        protocolVersion: string;
        cycleDay: number;
      } | null;
      scheduleItems: ScheduleItem[];
      symptomLogs: SymptomLog[];
      messages: Message[];
      riskScore: number;
      riskFactors: string[];
      stats: {
        completedTasks: number;
        missedTasks: number;
        skippedTasks: number;
        totalTasks: number;
      };
    }>(`/nurse/patient/${patientId}`),
  },
};
