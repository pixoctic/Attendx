import * as SecureStore from 'expo-secure-store';

export type YearKey = 'Year 1' | 'Year 2' | 'Year 3';

export interface TeacherSubject {
  code: string;
  name: string;
  shortName: string;
  year: YearKey;
  section: string;
  hall: string;
  totalStudents: number;
  lecturesTaken: number;
}

export interface TimetableSlot {
  id: string;
  subjectCode: string;
  subjectName: string;
  year: YearKey;
  section: string;
  hall: string;
  timeRange: string;
  durationMins: number;
  status: 'done' | 'live' | 'upcoming';
  totalCapacity: number;
  markedCount: number;
  isSubstitution?: boolean;
  isFreePeriod?: boolean;
}

export interface SubjectStat {
  attended: number;
  total: number;
}

export interface ClassStudentDetail {
  id: string;
  rollShort: string;
  rollNo: string;
  name: string;
  initials: string;
  year: YearKey;
  section: string;
  email: string;
  parentName: string;
  parentPhone: string;
  deviceBound: boolean;
  deviceId: string;
  subjectAttendance: Record<string, SubjectStat>;
}

export interface TeacherSessionContext {
  fullName: string;
  initials: string;
  staffId: string;
  department: string;
  isClassTeacher: boolean;
  classYear: YearKey;
  classSection: string;
  subjects: TeacherSubject[];
}

export const YEARS: YearKey[] = ['Year 1', 'Year 2', 'Year 3'];

export const TIME_SLOTS = [
  '09:00 AM – 10:00 AM',
  '10:00 AM – 11:00 AM',
  '11:15 AM – 12:15 PM',
  '12:15 PM – 01:15 PM',
  '02:00 PM – 03:00 PM',
  '03:00 PM – 04:00 PM',
];

export const DEFAULT_SUBJECTS: TeacherSubject[] = [
  {
    code: 'CS101',
    name: 'Programming in C',
    shortName: 'CS101 C Prog',
    year: 'Year 1',
    section: 'Sec A',
    hall: 'Hall 104',
    totalStudents: 60,
    lecturesTaken: 36,
  },
  {
    code: 'CS201',
    name: 'Data Structures & Algorithms',
    shortName: 'CS201 DSA',
    year: 'Year 2',
    section: 'Sec A',
    hall: 'Hall 402',
    totalStudents: 54,
    lecturesTaken: 40,
  },
  {
    code: 'CS301',
    name: 'Operating Systems',
    shortName: 'CS301 OS',
    year: 'Year 3',
    section: 'Sec B',
    hall: 'Hall B',
    totalStudents: 56,
    lecturesTaken: 44,
  },
  {
    code: 'CS308',
    name: 'Computer Networks Lab',
    shortName: 'CS308 CN Lab',
    year: 'Year 3',
    section: 'Sec B',
    hall: 'Lab 04',
    totalStudents: 56,
    lecturesTaken: 28,
  },
];

// All subjects for the Class Teacher's Year 3 Sec B overall matrix
export const YEAR3_ALL_SUBJECT_CODES = ['CS301', 'CS302', 'CS305', 'CS308'] as const;

export const SUBJECT_LABELS: Record<string, string> = {
  CS101: 'Programming in C',
  CS201: 'Data Structures',
  CS301: 'Operating Systems',
  CS302: 'Embedded Systems & RTOS',
  CS305: 'Software Engineering',
  CS308: 'Computer Networks Lab',
};

export const INITIAL_TIMETABLE: TimetableSlot[] = [
  {
    id: 'tt-1',
    subjectCode: 'CS201',
    subjectName: 'CS201: Data Structures & Algorithms',
    year: 'Year 2',
    section: 'Sec A',
    hall: 'Hall 402',
    timeRange: '09:00 AM – 10:15 AM',
    durationMins: 75,
    status: 'done',
    totalCapacity: 54,
    markedCount: 52,
  },
  {
    id: 'tt-2',
    subjectCode: 'CS301',
    subjectName: 'CS301: Operating Systems & Kernel Architecture',
    year: 'Year 3',
    section: 'Sec B',
    hall: 'Hall B',
    timeRange: '10:30 AM – 11:45 AM',
    durationMins: 75,
    status: 'live',
    totalCapacity: 56,
    markedCount: 48,
  },
  {
    id: 'tt-3',
    subjectCode: 'CS308',
    subjectName: 'CS308: Computer Networks Lab',
    year: 'Year 3',
    section: 'Sec B',
    hall: 'Lab 04',
    timeRange: '02:00 PM – 03:30 PM',
    durationMins: 90,
    status: 'upcoming',
    totalCapacity: 56,
    markedCount: 0,
  },
  {
    id: 'tt-4',
    subjectCode: 'CS101',
    subjectName: 'CS101: Programming in C',
    year: 'Year 1',
    section: 'Sec A',
    hall: 'Hall 104',
    timeRange: '03:30 PM – 04:30 PM',
    durationMins: 60,
    status: 'upcoming',
    totalCapacity: 60,
    markedCount: 0,
  },
];

export const STUDENT_DIRECTORY: ClassStudentDetail[] = [
  // Year 3 • Sec B (Class Teacher's Class)
  {
    id: 'alex',
    rollShort: '88',
    rollNo: 'CS-2024-88',
    name: 'Alex Chen',
    initials: 'AC',
    year: 'Year 3',
    section: 'Sec B',
    email: 'alex.chen@college.edu',
    parentName: 'David Chen',
    parentPhone: '+91 98470 11201',
    deviceBound: true,
    deviceId: 'IQOO-10R-88A1',
    subjectAttendance: {
      CS301: { attended: 39, total: 44 },
      CS302: { attended: 34, total: 40 },
      CS305: { attended: 31, total: 36 },
      CS308: { attended: 25, total: 28 },
    },
  },
  {
    id: 's1',
    rollShort: '19',
    rollNo: 'CS-24-019',
    name: 'Rohan Sharma',
    initials: 'RS',
    year: 'Year 3',
    section: 'Sec B',
    email: 'rohan.sharma@college.edu',
    parentName: 'Rajesh Sharma',
    parentPhone: '+91 98470 22319',
    deviceBound: true,
    deviceId: 'AND-9921-019X',
    subjectAttendance: {
      CS301: { attended: 30, total: 44 },
      CS302: { attended: 27, total: 40 },
      CS305: { attended: 25, total: 36 },
      CS308: { attended: 20, total: 28 },
    },
  },
  {
    id: 's2',
    rollShort: '22',
    rollNo: 'CS-24-022',
    name: 'Priya Patel',
    initials: 'PP',
    year: 'Year 3',
    section: 'Sec B',
    email: 'priya.patel@college.edu',
    parentName: 'Meena Patel',
    parentPhone: '+91 98470 33422',
    deviceBound: true,
    deviceId: 'IOS-15P-022M',
    subjectAttendance: {
      CS301: { attended: 41, total: 44 },
      CS302: { attended: 37, total: 40 },
      CS305: { attended: 34, total: 36 },
      CS308: { attended: 27, total: 28 },
    },
  },
  {
    id: 's3',
    rollShort: '34',
    rollNo: 'CS-24-034',
    name: 'Devansh Varma',
    initials: 'DV',
    year: 'Year 3',
    section: 'Sec B',
    email: 'devansh.varma@college.edu',
    parentName: 'Suresh Varma',
    parentPhone: '+91 98470 44534',
    deviceBound: true,
    deviceId: 'AND-4412-034K',
    subjectAttendance: {
      CS301: { attended: 37, total: 44 },
      CS302: { attended: 33, total: 40 },
      CS305: { attended: 30, total: 36 },
      CS308: { attended: 21, total: 28 },
    },
  },
  {
    id: 's4',
    rollShort: '41',
    rollNo: 'CS-24-041',
    name: 'Sneha Kapoor',
    initials: 'SK',
    year: 'Year 3',
    section: 'Sec B',
    email: 'sneha.kapoor@college.edu',
    parentName: 'Anita Kapoor',
    parentPhone: '+91 98470 55641',
    deviceBound: true,
    deviceId: 'AND-7183-041R',
    subjectAttendance: {
      CS301: { attended: 31, total: 44 },
      CS302: { attended: 29, total: 40 },
      CS305: { attended: 28, total: 36 },
      CS308: { attended: 20, total: 28 },
    },
  },
  {
    id: 's5',
    rollShort: '08',
    rollNo: 'CS-24-008',
    name: 'Arjun Mehta',
    initials: 'AM',
    year: 'Year 3',
    section: 'Sec B',
    email: 'arjun.mehta@college.edu',
    parentName: 'Vikram Mehta',
    parentPhone: '+91 98470 66708',
    deviceBound: false,
    deviceId: 'Pending Re-bind',
    subjectAttendance: {
      CS301: { attended: 32, total: 44 },
      CS302: { attended: 30, total: 40 },
      CS305: { attended: 26, total: 36 },
      CS308: { attended: 22, total: 28 },
    },
  },

  // Year 2 • Sec A (CS201)
  {
    id: 'y2-1',
    rollShort: '11',
    rollNo: 'CS-25-011',
    name: 'Nikhil Nair',
    initials: 'NN',
    year: 'Year 2',
    section: 'Sec A',
    email: 'nikhil.nair@college.edu',
    parentName: 'Ramesh Nair',
    parentPhone: '+91 98471 10011',
    deviceBound: true,
    deviceId: 'AND-2025-011N',
    subjectAttendance: {
      CS201: { attended: 27, total: 40 },
    },
  },
  {
    id: 'y2-2',
    rollShort: '15',
    rollNo: 'CS-25-015',
    name: 'Ananya Menon',
    initials: 'AM',
    year: 'Year 2',
    section: 'Sec A',
    email: 'ananya.menon@college.edu',
    parentName: 'Lakshmi Menon',
    parentPhone: '+91 98471 10015',
    deviceBound: true,
    deviceId: 'IOS-2025-015A',
    subjectAttendance: {
      CS201: { attended: 36, total: 40 },
    },
  },
  {
    id: 'y2-3',
    rollShort: '29',
    rollNo: 'CS-25-029',
    name: 'Karthik Raj',
    initials: 'KR',
    year: 'Year 2',
    section: 'Sec A',
    email: 'karthik.raj@college.edu',
    parentName: 'Mohan Raj',
    parentPhone: '+91 98471 10029',
    deviceBound: true,
    deviceId: 'AND-2025-029K',
    subjectAttendance: {
      CS201: { attended: 29, total: 40 },
    },
  },

  // Year 1 • Sec A (CS101)
  {
    id: 'y1-1',
    rollShort: '04',
    rollNo: 'CS-26-004',
    name: 'Diya Thomas',
    initials: 'DT',
    year: 'Year 1',
    section: 'Sec A',
    email: 'diya.thomas@college.edu',
    parentName: 'Mathew Thomas',
    parentPhone: '+91 98472 20004',
    deviceBound: true,
    deviceId: 'AND-2026-004D',
    subjectAttendance: {
      CS101: { attended: 25, total: 36 },
    },
  },
  {
    id: 'y1-2',
    rollShort: '18',
    rollNo: 'CS-26-018',
    name: 'Siddharth Krishnan',
    initials: 'SK',
    year: 'Year 1',
    section: 'Sec A',
    email: 'siddharth.k@college.edu',
    parentName: 'Gopal Krishnan',
    parentPhone: '+91 98472 20018',
    deviceBound: true,
    deviceId: 'AND-2026-018S',
    subjectAttendance: {
      CS101: { attended: 33, total: 36 },
    },
  },
];

export function calcPct(attended: number, total: number): number {
  if (total <= 0) return 0;
  return Number(((attended / total) * 100).toFixed(1));
}

export function getStudentSubjectStat(student: ClassStudentDetail, subjectCode: string) {
  const stat = student.subjectAttendance[subjectCode] ?? { attended: 0, total: 0 };
  const pct = calcPct(stat.attended, stat.total);
  const missed = Math.max(0, stat.total - stat.attended);
  const neededFor75 = pct >= 75 ? 0 : Math.max(1, Math.ceil(3 * stat.total - 4 * stat.attended));
  return { ...stat, pct, missed, neededFor75 };
}

export function getStudentOverallStat(student: ClassStudentDetail) {
  const values = Object.values(student.subjectAttendance);
  const attended = values.reduce((sum, v) => sum + v.attended, 0);
  const total = values.reduce((sum, v) => sum + v.total, 0);
  const pct = calcPct(attended, total);
  const missed = Math.max(0, total - attended);
  const neededFor75 = pct >= 75 ? 0 : Math.max(1, Math.ceil(3 * total - 4 * attended));
  return { attended, total, pct, missed, neededFor75 };
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/^(Prof\.|Dr\.|Mr\.|Ms\.|Mrs\.)\s*/gi, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeYear(raw?: string): YearKey {
  if (!raw) return 'Year 3';
  if (raw.includes('1')) return 'Year 1';
  if (raw.includes('2')) return 'Year 2';
  return 'Year 3';
}

export async function loadTeacherContext(): Promise<TeacherSessionContext> {
  const fallback: TeacherSessionContext = {
    fullName: 'Prof. Dr. Henderson',
    initials: 'AL',
    staffId: 'FAC-104',
    department: 'Computer Science & Engineering',
    isClassTeacher: true,
    classYear: 'Year 3',
    classSection: 'Sec B',
    subjects: DEFAULT_SUBJECTS,
  };

  try {
    const storedStaffId = await SecureStore.getItemAsync('staff_staffId');
    if (!storedStaffId) return fallback;

    const raw = await SecureStore.getItemAsync(`staff_profile_${storedStaffId}`);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    const fullName = parsed.fullName || fallback.fullName;
    const isClassTeacher =
      typeof parsed.isClassTeacher === 'boolean' ? parsed.isClassTeacher : fallback.isClassTeacher;

    return {
      fullName,
      initials: getInitials(fullName),
      staffId: parsed.staffId || fallback.staffId,
      department: fallback.department,
      isClassTeacher,
      classYear: normalizeYear(parsed.classYear),
      classSection: 'Sec B',
      subjects: DEFAULT_SUBJECTS,
    };
  } catch {
    return fallback;
  }
}