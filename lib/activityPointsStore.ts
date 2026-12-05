import * as SecureStore from 'expo-secure-store';

const POINTS_STORAGE_KEY = 'attendx_student_activity_points_v1';
const HISTORY_STORAGE_KEY = 'attendx_activity_points_history_v1';

export interface ClassStudent {
  id: string;
  rollNo: string;
  name: string;
  initials: string;
  defaultPoints: number;
}

export interface ActivityPointLog {
  id: string;
  rollNo: string;
  studentName: string;
  points: number;
  reason: string;
  awardedBy: string;
  timestamp: string;
}

// Roster aligned with the Student & Teacher demo accounts
export const CLASS_STUDENTS: ClassStudent[] = [
  { id: 'alex', rollNo: 'CS-2024-88', name: 'Alex Chen', initials: 'AC', defaultPoints: 68 },
  { id: 's1', rollNo: 'CS-24-019', name: 'Rohan Sharma', initials: 'RS', defaultPoints: 52 },
  { id: 's2', rollNo: 'CS-24-022', name: 'Priya Patel', initials: 'PP', defaultPoints: 84 },
  { id: 's3', rollNo: 'CS-24-034', name: 'Devansh Varma', initials: 'DV', defaultPoints: 64 },
  { id: 's4', rollNo: 'CS-24-041', name: 'Sneha Kapoor', initials: 'SK', defaultPoints: 71 },
  { id: 's5', rollNo: 'CS-24-008', name: 'Arjun Mehta', initials: 'AM', defaultPoints: 58 },
];

const DEFAULT_POINTS_MAP: Record<string, number> = CLASS_STUDENTS.reduce(
  (acc, s) => {
    acc[s.rollNo] = s.defaultPoints;
    return acc;
  },
  {} as Record<string, number>
);

export async function getAllStudentPoints(): Promise<Record<string, number>> {
  try {
    const raw = await SecureStore.getItemAsync(POINTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_POINTS_MAP };
    const parsed = JSON.parse(raw) as Record<string, number>;
    return { ...DEFAULT_POINTS_MAP, ...parsed };
  } catch {
    return { ...DEFAULT_POINTS_MAP };
  }
}

export async function getStudentActivityPoints(userIdOrRoll?: string | null): Promise<number> {
  const all = await getAllStudentPoints();

  if (userIdOrRoll) {
    if (all[userIdOrRoll] !== undefined) return all[userIdOrRoll];
    // Map login IDs (e.g. "alex") to their roll number ("CS-2024-88")
    const matched = CLASS_STUDENTS.find(
      (s) =>
        s.id.toLowerCase() === userIdOrRoll.toLowerCase() ||
        s.rollNo.toLowerCase() === userIdOrRoll.toLowerCase()
    );
    if (matched) return all[matched.rollNo] ?? matched.defaultPoints;
  }

  // Fallback to Alex Chen (default student portal account)
  return all['CS-2024-88'] ?? 68;
}

export async function getActivityPointHistory(rollNo?: string): Promise<ActivityPointLog[]> {
  try {
    const raw = await SecureStore.getItemAsync(HISTORY_STORAGE_KEY);
    const list: ActivityPointLog[] = raw ? JSON.parse(raw) : [];
    if (!rollNo) return list;
    return list.filter((item) => item.rollNo === rollNo);
  } catch {
    return [];
  }
}

export async function awardActivityPoints(params: {
  rollNo: string;
  studentName: string;
  points: number;
  reason: string;
  awardedBy: string;
}): Promise<{ newTotal: number; log: ActivityPointLog }> {
  const all = await getAllStudentPoints();
  const current = all[params.rollNo] ?? 0;
  const newTotal = Math.max(0, current + params.points);

  const updatedMap = { ...all, [params.rollNo]: newTotal };
  await SecureStore.setItemAsync(POINTS_STORAGE_KEY, JSON.stringify(updatedMap));

  const log: ActivityPointLog = {
    id: `ap-${Date.now()}`,
    rollNo: params.rollNo,
    studentName: params.studentName,
    points: params.points,
    reason: params.reason.trim() || 'Co-curricular Activity',
    awardedBy: params.awardedBy,
    timestamp: new Date().toISOString(),
  };

  const existing = await getActivityPointHistory();
  await SecureStore.setItemAsync(
    HISTORY_STORAGE_KEY,
    JSON.stringify([log, ...existing].slice(0, 50))
  );

  return { newTotal, log };
}