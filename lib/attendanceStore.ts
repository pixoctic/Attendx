import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STUDENT_DIRECTORY,
  SubjectStat,
  YearKey,
  calcPct,
} from './teacherData';

const LIVE_SESSION_KEY = 'attendx_live_qr_session_v1';
const ATTENDANCE_MATRIX_KEY = 'attendx_attendance_matrix_v1';
const SESSION_OVERRIDES_KEY = 'attendx_session_overrides_v1';
const WARNINGS_KEY = 'attendx_shortage_warnings_v1';

export type AttendanceStatus = 'P' | 'A' | 'L';

export interface LiveQRSession {
  sessionId: string;
  subjectCode: string;
  subjectName: string;
  year: YearKey;
  section: string;
  hall: string;
  timeRange: string;
  pin: string;
  qrPayload: string;
  projectorCode: string;
  totalCapacity: number;
  markedRollNos: string[];
  updatedAt: string;
}

export interface ShortageWarning {
  id: string;
  studentId: string;
  rollNo: string;
  subjectCode: string; // 'ALL' for Class Teacher overall warnings
  message: string;
  sentBy: string;
  timestamp: string;
  read: boolean;
}

// Map: studentId -> { [subjectCode]: { attended, total } }
export type AttendanceMatrix = Record<string, Record<string, SubjectStat>>;

function buildDefaultMatrix(): AttendanceMatrix {
  const matrix: AttendanceMatrix = {};
  STUDENT_DIRECTORY.forEach((s) => {
    matrix[s.id] = { ...s.subjectAttendance };
  });
  return matrix;
}

const DEFAULT_OVERRIDES: Record<string, AttendanceStatus> = {
  'CS301:s1': 'A',
  'CS301:s2': 'P',
  'CS301:s3': 'L',
  'CS301:s4': 'A',
  'CS301:s5': 'P',
  'CS301:alex': 'P',
  'CS308:s1': 'A',
  'CS308:s4': 'A',
  'CS201:y2-1': 'A',
  'CS201:y2-2': 'P',
  'CS201:y2-3': 'L',
  'CS101:y1-1': 'A',
  'CS101:y1-2': 'P',
};

// ==================== LIVE QR SESSION ====================

export async function getLiveQRSession(): Promise<LiveQRSession | null> {
  try {
    const raw = await AsyncStorage.getItem(LIVE_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveLiveQRSession(session: LiveQRSession): Promise<void> {
  await AsyncStorage.setItem(LIVE_SESSION_KEY, JSON.stringify(session));
}

// Called from Student Scanner when scanning QR or entering Classroom PIN
export async function checkInStudentViaQR(params: {
  studentId: string;
  rollNo: string;
  enteredPinOrPayload: string;
}): Promise<{ ok: boolean; message: string; subjectCode?: string }> {
  const session = await getLiveQRSession();
  if (!session) {
    return { ok: false, message: 'No active teacher QR session is currently open.' };
  }

  const input = params.enteredPinOrPayload.trim();
  const validPin = input === session.pin;
  const validPayload = input === session.qrPayload || input.includes(session.pin);

  if (!validPin && !validPayload) {
    return { ok: false, message: 'Expired or invalid QR / Classroom PIN. Scan again.' };
  }

  if (session.markedRollNos.includes(params.rollNo)) {
    return {
      ok: true,
      message: `Already marked Present for ${session.subjectCode}.`,
      subjectCode: session.subjectCode,
    };
  }

  // 1. Add to live session headcount
  const updatedSession: LiveQRSession = {
    ...session,
    markedRollNos: [...session.markedRollNos, params.rollNo],
    updatedAt: new Date().toISOString(),
  };
  await saveLiveQRSession(updatedSession);

  // 2. Mark Present in today's overrides and increment student's subject attendance
  const overrides = await getSessionOverrides();
  overrides[`${session.subjectCode}:${params.studentId}`] = 'P';
  await AsyncStorage.setItem(SESSION_OVERRIDES_KEY, JSON.stringify(overrides));

  const matrix = await getAttendanceMatrix();
  const studentMap = matrix[params.studentId] || {};
  const current = studentMap[session.subjectCode] || { attended: 0, total: 0 };
  matrix[params.studentId] = {
    ...studentMap,
    [session.subjectCode]: {
      attended: current.attended + 1,
      total: current.total + 1,
    },
  };
  await AsyncStorage.setItem(ATTENDANCE_MATRIX_KEY, JSON.stringify(matrix));

  return {
    ok: true,
    message: `Marked Present for ${session.subjectName} (${session.hall}).`,
    subjectCode: session.subjectCode,
  };
}

// ==================== MATRIX & TEACHER OVERRIDES ====================

export async function getAttendanceMatrix(): Promise<AttendanceMatrix> {
  try {
    const raw = await AsyncStorage.getItem(ATTENDANCE_MATRIX_KEY);
    if (!raw) return buildDefaultMatrix();
    const parsed = JSON.parse(raw) as AttendanceMatrix;
    return { ...buildDefaultMatrix(), ...parsed };
  } catch {
    return buildDefaultMatrix();
  }
}

export async function getSessionOverrides(): Promise<Record<string, AttendanceStatus>> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_OVERRIDES_KEY);
    if (!raw) return { ...DEFAULT_OVERRIDES };
    return { ...DEFAULT_OVERRIDES, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_OVERRIDES };
  }
}

// Called when Teacher taps "Save" in Manual Ledger Override (app/teacher/attendance.tsx)
export async function commitSubjectLedgerOverrides(params: {
  subjectCode: string;
  statusesByStudentId: Record<string, AttendanceStatus>;
}): Promise<AttendanceMatrix> {
  const [prevOverrides, matrix] = await Promise.all([
    getSessionOverrides(),
    getAttendanceMatrix(),
  ]);

  const nextOverrides = { ...prevOverrides };

  Object.entries(params.statusesByStudentId).forEach(([studentId, nextStatus]) => {
    const key = `${params.subjectCode}:${studentId}`;
    const prevStatus: AttendanceStatus = prevOverrides[key] ?? 'P';
    nextOverrides[key] = nextStatus;

    // Adjust attended count only when flipping between Present/Late and Absent
    const wasCounted = prevStatus === 'P' || prevStatus === 'L';
    const isCounted = nextStatus === 'P' || nextStatus === 'L';

    if (wasCounted !== isCounted) {
      const studentMap = matrix[studentId] || {};
      const current = studentMap[params.subjectCode];
      if (current) {
        const delta = isCounted ? 1 : -1;
        matrix[studentId] = {
          ...studentMap,
          [params.subjectCode]: {
            attended: Math.max(0, Math.min(current.total, current.attended + delta)),
            total: current.total,
          },
        };
      }
    }
  });

  await Promise.all([
    AsyncStorage.setItem(SESSION_OVERRIDES_KEY, JSON.stringify(nextOverrides)),
    AsyncStorage.setItem(ATTENDANCE_MATRIX_KEY, JSON.stringify(matrix)),
  ]);

  return matrix;
}

// Helper for Student Home & Student Attendance screens
export async function getStudentAttendanceSummary(userIdOrRoll?: string | null) {
  const matrix = await getAttendanceMatrix();
  const matched =
    STUDENT_DIRECTORY.find(
      (s) =>
        s.id.toLowerCase() === (userIdOrRoll || '').toLowerCase() ||
        s.rollNo.toLowerCase() === (userIdOrRoll || '').toLowerCase()
    ) || STUDENT_DIRECTORY[0]; // Default to Alex Chen (CS-2024-88)

  const subjectsMap = matrix[matched.id] || matched.subjectAttendance;
  const subjects = Object.entries(subjectsMap).map(([code, stat]) => ({
    code,
    attended: stat.attended,
    total: stat.total,
    missed: Math.max(0, stat.total - stat.attended),
    pct: calcPct(stat.attended, stat.total),
  }));

  const attended = subjects.reduce((sum, s) => sum + s.attended, 0);
  const total = subjects.reduce((sum, s) => sum + s.total, 0);
  const missed = Math.max(0, total - attended);
  const overallPct = calcPct(attended, total);

  return {
    student: matched,
    overallPct,
    attended,
    total,
    missed,
    subjects,
  };
}

// ==================== SHORTAGE WARNINGS ====================

export async function getStudentWarnings(studentId?: string): Promise<ShortageWarning[]> {
  try {
    const raw = await AsyncStorage.getItem(WARNINGS_KEY);
    const list: ShortageWarning[] = raw ? JSON.parse(raw) : [];
    if (!studentId) return list;
    return list.filter((w) => w.studentId === studentId);
  } catch {
    return [];
  }
}

export async function sendShortageWarning(params: {
  studentId: string;
  rollNo: string;
  subjectCode: string;
  message: string;
  sentBy: string;
}): Promise<ShortageWarning> {
  const existing = await getStudentWarnings();
  const item: ShortageWarning = {
    id: `warn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    studentId: params.studentId,
    rollNo: params.rollNo,
    subjectCode: params.subjectCode,
    message: params.message,
    sentBy: params.sentBy,
    timestamp: new Date().toISOString(),
    read: false,
  };
  await AsyncStorage.setItem(WARNINGS_KEY, JSON.stringify([item, ...existing].slice(0, 100)));
  return item;
}