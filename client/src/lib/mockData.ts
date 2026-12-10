import { addDays, subDays, format } from 'date-fns';

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'nurse' | 'patient';
  avatar?: string;
  email: string;
}

export interface ScheduleItem {
  id: string;
  date: Date;
  type: 'medication' | 'appointment' | 'lab';
  title: string;
  description: string;
  status: 'pending' | 'completed' | 'skipped' | 'missed';
  time?: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  status: 'Active' | 'On Hold' | 'Completed';
  cycleStart: Date;
  protocol: string;
  riskScore: number; // 0-100
  riskFactors: string[];
  lastLog: Date;
  tasks: ScheduleItem[];
}

export interface Protocol {
  id: string;
  name: string;
  version: string;
  type: 'IVF' | 'Egg Freezing' | 'IUI';
  lastUpdated: Date;
}

// Mock Users
export const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Dr. Sarah Chen', role: 'admin', email: 'sarah.chen@clinic.com' },
  { id: 'u2', name: 'Nurse Jessica', role: 'nurse', email: 'jessica@clinic.com' },
  { id: 'u3', name: 'Emma Thompson', role: 'patient', email: 'emma.t@gmail.com' },
];

// Mock Protocols
export const MOCK_PROTOCOLS: Protocol[] = [
  { id: 'p1', name: 'Standard Antagonist', version: 'v2.1', type: 'IVF', lastUpdated: subDays(new Date(), 5) },
  { id: 'p2', name: 'Low Dose Stimulation', version: 'v1.0', type: 'IVF', lastUpdated: subDays(new Date(), 12) },
  { id: 'p3', name: 'Natural Cycle', version: 'v3.2', type: 'IUI', lastUpdated: subDays(new Date(), 2) },
];

// Mock Schedule for Patient View
const today = new Date();
export const MOCK_SCHEDULE: ScheduleItem[] = [
  {
    id: 't1',
    date: today,
    type: 'medication',
    title: 'Gonal-F 150 IU',
    description: 'Inject subcutaneously in the evening.',
    status: 'pending',
    time: '8:00 PM'
  },
  {
    id: 't2',
    date: today,
    type: 'medication',
    title: 'Menopur 75 IU',
    description: 'Mix with 1mL saline and inject.',
    status: 'completed',
    time: '8:00 AM'
  },
  {
    id: 't3',
    date: addDays(today, 1),
    type: 'appointment',
    title: 'Ultrasound & Bloodwork',
    description: 'Follicle scan and E2 levels.',
    status: 'pending',
    time: '7:30 AM'
  },
  {
    id: 't4',
    date: subDays(today, 1),
    type: 'medication',
    title: 'Gonal-F 150 IU',
    description: 'Inject subcutaneously.',
    status: 'completed',
    time: '8:00 PM'
  }
];

// Mock Patients for Nurse View
export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'pt1',
    name: 'Emma Thompson',
    age: 34,
    status: 'Active',
    cycleStart: subDays(today, 5),
    protocol: 'Standard Antagonist v2.1',
    riskScore: 85,
    riskFactors: ['Missed PM Dose', 'High Pain Score (7/10)'],
    lastLog: subDays(today, 1),
    tasks: MOCK_SCHEDULE
  },
  {
    id: 'pt2',
    name: 'Olivia Martinez',
    age: 29,
    status: 'Active',
    cycleStart: subDays(today, 2),
    protocol: 'Low Dose Stimulation v1.0',
    riskScore: 12,
    riskFactors: [],
    lastLog: today,
    tasks: []
  },
  {
    id: 'pt3',
    name: 'Sophia Williams',
    age: 38,
    status: 'Active',
    cycleStart: subDays(today, 8),
    protocol: 'Standard Antagonist v2.1',
    riskScore: 45,
    riskFactors: ['Late Log Entry'],
    lastLog: today,
    tasks: []
  },
  {
    id: 'pt4',
    name: 'Ava Johnson',
    age: 31,
    status: 'On Hold',
    cycleStart: subDays(today, 20),
    protocol: 'Natural Cycle v3.2',
    riskScore: 0,
    riskFactors: [],
    lastLog: subDays(today, 5),
    tasks: []
  }
];
