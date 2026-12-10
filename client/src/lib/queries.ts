import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { 
  InsertProtocol, InsertProtocolVersion, InsertPatient, InsertCycle,
  InsertTaskConfirmation, InsertSymptomLog, InsertMessage, InsertScript
} from "@shared/schema";

export const queryKeys = {
  protocols: ["protocols"] as const,
  protocol: (id: string) => ["protocols", id] as const,
  protocolVersions: (protocolId: string) => ["protocols", protocolId, "versions"] as const,
  
  patients: ["patients"] as const,
  patient: (id: string) => ["patients", id] as const,
  patientCycles: (patientId: string) => ["patients", patientId, "cycles"] as const,
  
  cycles: ["cycles"] as const,
  cycle: (id: string) => ["cycles", id] as const,
  cycleSchedule: (cycleId: string) => ["cycles", cycleId, "schedule"] as const,
  cycleSymptoms: (cycleId: string) => ["cycles", cycleId, "symptoms"] as const,
  cycleMessages: (cycleId: string) => ["cycles", cycleId, "messages"] as const,
  
  scripts: ["scripts"] as const,
  escalationRules: ["escalation-rules"] as const,
};

export function useProtocols() {
  return useQuery({
    queryKey: queryKeys.protocols,
    queryFn: api.protocols.list,
  });
}

export function useProtocol(id: string) {
  return useQuery({
    queryKey: queryKeys.protocol(id),
    queryFn: () => api.protocols.get(id),
    enabled: !!id,
  });
}

export function useProtocolVersions(protocolId: string) {
  return useQuery({
    queryKey: queryKeys.protocolVersions(protocolId),
    queryFn: () => api.protocols.versions.list(protocolId),
    enabled: !!protocolId,
  });
}

export function usePatients() {
  return useQuery({
    queryKey: queryKeys.patients,
    queryFn: api.patients.list,
  });
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: queryKeys.patient(id),
    queryFn: () => api.patients.get(id),
    enabled: !!id,
  });
}

export function usePatientCycles(patientId: string) {
  return useQuery({
    queryKey: queryKeys.patientCycles(patientId),
    queryFn: () => api.patients.cycles(patientId),
    enabled: !!patientId,
  });
}

export function useCycles() {
  return useQuery({
    queryKey: queryKeys.cycles,
    queryFn: api.cycles.list,
  });
}

export function useCycle(id: string) {
  return useQuery({
    queryKey: queryKeys.cycle(id),
    queryFn: () => api.cycles.get(id),
    enabled: !!id,
  });
}

export function useCycleSchedule(cycleId: string) {
  return useQuery({
    queryKey: queryKeys.cycleSchedule(cycleId),
    queryFn: () => api.cycles.schedule(cycleId),
    enabled: !!cycleId,
  });
}

export function useCycleSymptoms(cycleId: string) {
  return useQuery({
    queryKey: queryKeys.cycleSymptoms(cycleId),
    queryFn: () => api.cycles.symptoms(cycleId),
    enabled: !!cycleId,
  });
}

export function useCycleMessages(cycleId: string) {
  return useQuery({
    queryKey: queryKeys.cycleMessages(cycleId),
    queryFn: () => api.cycles.messages(cycleId),
    enabled: !!cycleId,
  });
}

export function useScripts() {
  return useQuery({
    queryKey: queryKeys.scripts,
    queryFn: api.scripts.list,
  });
}

export function useEscalationRules() {
  return useQuery({
    queryKey: queryKeys.escalationRules,
    queryFn: api.escalationRules.list,
  });
}

export function useNurseDashboard() {
  return useQuery({
    queryKey: ["nurse", "dashboard"],
    queryFn: api.nurse.dashboard,
  });
}

export function useNursePatientDetail(patientId: string) {
  return useQuery({
    queryKey: ["nurse", "patient", patientId],
    queryFn: () => api.nurse.patientDetail(patientId),
    enabled: !!patientId,
  });
}

export function useCreateProtocol() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertProtocol) => api.protocols.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.protocols });
    },
  });
}

export function useCreateProtocolVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ protocolId, data }: { protocolId: string; data: Omit<InsertProtocolVersion, 'protocolId'> }) =>
      api.protocols.versions.create(protocolId, data),
    onSuccess: (_, { protocolId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.protocolVersions(protocolId) });
    },
  });
}

export function useCreatePatient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertPatient) => api.patients.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients });
    },
  });
}

export function useCreateCycle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertCycle) => api.cycles.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cycles });
    },
  });
}

export function useUpdateScheduleItemStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.scheduleItems.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cycles"] });
    },
  });
}

export function useCreateTaskConfirmation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertTaskConfirmation) => api.taskConfirmations.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cycles"] });
    },
  });
}

export function useCreateSymptomLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertSymptomLog) => api.symptomLogs.create(data),
    onSuccess: (_, { cycleId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cycleSymptoms(cycleId) });
    },
  });
}

export function useCreateMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<InsertMessage, 'senderId'>) => api.messages.create(data),
    onSuccess: (_, { cycleId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cycleMessages(cycleId) });
    },
  });
}

export function useCreateScript() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertScript) => api.scripts.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.scripts });
    },
  });
}
