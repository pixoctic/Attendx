import AsyncStorage from '@react-native-async-storage/async-storage';

const SEMESTER_CONFIG_KEY = 'attendx_semester_config_v1';

export type YearNum = 1 | 2 | 3;
export type SemesterNum = 1 | 2 | 3 | 4 | 5 | 6;

export interface SemesterConfig {
  sem: SemesterNum;
  year: YearNum;
  label: string;
  startDate: string; // YYYY-MM-DD (set by Admin)
  endDate: string;   // YYYY-MM-DD (set by Admin)
  status: 'completed' | 'active' | 'upcoming';
}

export interface SemesterMonthSlot {
  key: string;       // e.g. '2026-08'
  year: number;
  monthIndex: number; // 0 = Jan ... 11 = Dec
  shortLabel: string; // 'Aug'
  fullLabel: string;  // 'August 2026'
}

export type CalendarCellStatus = 'present' | 'absent' | 'off' | 'outside' | 'upcoming';

export interface RealCalendarCell {
  isoDate: string;
  day: number;
  status: CalendarCellStatus;
  detail: string;
  inSemesterRange: boolean;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const DEFAULT_SEMESTER_CONFIGS: Record<SemesterNum, SemesterConfig> = {
  1: {
    sem: 1,
    year: 1,
    label: '1st Year • Semester 1',
    startDate: '2024-08-12',
    endDate: '2024-12-10',
    status: 'completed',
  },
  2: {
    sem: 2,
    year: 1,
    label: '1st Year • Semester 2',
    startDate: '2025-01-06',
    endDate: '2025-04-28',
    status: 'completed',
  },
  3: {
    sem: 3,
    year: 2,
    label: '2nd Year • Semester 3',
    startDate: '2025-07-14',
    endDate: '2025-11-24',
    status: 'completed',
  },
  4: {
    sem: 4,
    year: 2,
    label: '2nd Year • Semester 4',
    startDate: '2025-12-15',
    endDate: '2026-04-20',
    status: 'completed',
  },
  5: {
    sem: 5,
    year: 3,
    label: '3rd Year • Semester 5',
    startDate: '2026-08-10',
    endDate: '2026-12-18',
    status: 'active',
  },
  6: {
    sem: 6,
    year: 3,
    label: '3rd Year • Semester 6',
    startDate: '2027-01-11',
    endDate: '2027-05-05',
    status: 'upcoming',
  },
};

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(iso: string): string {
  const d = parseISODate(iso);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function getSemesterDurationText(config: SemesterConfig): string {
  const start = parseISODate(config.startDate);
  const end = parseISODate(config.endDate);
  const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  const weeks = Math.round(diffDays / 7);
  return `${formatReadableDate(config.startDate)} – ${formatReadableDate(config.endDate)} (${weeks} wks)`;
}

// Generates every calendar month touched between startDate and endDate (works across year boundaries)
export function getMonthsInSemester(config: SemesterConfig): SemesterMonthSlot[] {
  const start = parseISODate(config.startDate);
  const end = parseISODate(config.endDate);
  const months: SemesterMonthSlot[] = [];

  let cursorYear = start.getFullYear();
  let cursorMonth = start.getMonth();
  const endYear = end.getFullYear();
  const endMonth = end.getMonth();

  while (cursorYear < endYear || (cursorYear === endYear && cursorMonth <= endMonth)) {
    const key = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}`;
    months.push({
      key,
      year: cursorYear,
      monthIndex: cursorMonth,
      shortLabel: MONTH_SHORT[cursorMonth],
      fullLabel: `${MONTH_FULL[cursorMonth]} ${cursorYear}`,
    });

    cursorMonth += 1;
    if (cursorMonth > 11) {
      cursorMonth = 0;
      cursorYear += 1;
    }
    if (months.length > 12) break; // safety guard
  }

  return months;
}

// Builds a real Mon–Sun month grid respecting the custom Admin semester start/end dates
export function buildRealMonthGrid(params: {
  year: number;
  monthIndex: number;
  config: SemesterConfig;
  absentISODates?: string[];
}): {
  leadingBlanks: number;
  trailingBlanks: number;
  days: RealCalendarCell[];
  presentCount: number;
  absentCount: number;
  offCount: number;
} {
  const { year, monthIndex, config, absentISODates = [] } = params;
  const startMs = parseISODate(config.startDate).getTime();
  const endMs = parseISODate(config.endDate).getTime();
  const today = new Date();
  const todayMs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  const firstDay = new Date(year, monthIndex, 1);
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  // Convert JS Sun=0..Sat=6 to Mon=0..Sun=6
  const leadingBlanks = (firstDay.getDay() + 6) % 7;

  const days: RealCalendarCell[] = [];
  let presentCount = 0;
  let absentCount = 0;
  let offCount = 0;

  for (let d = 1; d <= totalDays; d++) {
    const cellDate = new Date(year, monthIndex, d);
    const cellMs = cellDate.getTime();
    const iso = toISODate(cellDate);
    const weekday = cellDate.getDay(); // 0=Sun, 6=Sat
    const inSemesterRange = cellMs >= startMs && cellMs <= endMs;

    if (!inSemesterRange) {
      days.push({
        isoDate: iso,
        day: d,
        status: 'outside',
        detail: `Outside Semester ${config.sem} (${formatReadableDate(config.startDate)} – ${formatReadableDate(config.endDate)})`,
        inSemesterRange: false,
      });
      continue;
    }

    if (weekday === 0 || weekday === 6) {
      offCount += 1;
      days.push({
        isoDate: iso,
        day: d,
        status: 'off',
        detail: weekday === 0 ? 'Sunday / Campus Closed' : 'Saturday / Weekend Off',
        inSemesterRange: true,
      });
      continue;
    }

    if (cellMs > todayMs) {
      days.push({
        isoDate: iso,
        day: d,
        status: 'upcoming',
        detail: 'Upcoming Academic Day',
        inSemesterRange: true,
      });
      continue;
    }

    // Deterministic sample absences for past days unless overridden by explicit absentISODates
    const isAbsent =
      absentISODates.includes(iso) ||
      (absentISODates.length === 0 && (d === 4 || d === 15 || d === 24) && (d + monthIndex) % 2 === 0);

    if (isAbsent) {
      absentCount += 1;
      days.push({
        isoDate: iso,
        day: d,
        status: 'absent',
        detail: '0/6 Hours Attended (Leave / Absent)',
        inSemesterRange: true,
      });
    } else {
      presentCount += 1;
      days.push({
        isoDate: iso,
        day: d,
        status: 'present',
        detail: '6/6 Hours Attended',
        inSemesterRange: true,
      });
    }
  }

  const totalSlots = leadingBlanks + days.length;
  const trailingBlanks = (7 - (totalSlots % 7)) % 7;

  return {
    leadingBlanks,
    trailingBlanks,
    days,
    presentCount,
    absentCount,
    offCount,
  };
}

// ==================== STORAGE HELPERS (FOR ADMIN, TEACHER & STUDENT) ====================

export async function getAllSemesterConfigs(): Promise<Record<SemesterNum, SemesterConfig>> {
  try {
    const raw = await AsyncStorage.getItem(SEMESTER_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_SEMESTER_CONFIGS };
    const parsed = JSON.parse(raw) as Partial<Record<SemesterNum, SemesterConfig>>;
    return { ...DEFAULT_SEMESTER_CONFIGS, ...parsed };
  } catch {
    return { ...DEFAULT_SEMESTER_CONFIGS };
  }
}

export async function getActiveSemesterConfig(): Promise<SemesterConfig> {
  const all = await getAllSemesterConfigs();
  const found = Object.values(all).find((c) => c.status === 'active');
  return found || all[5];
}

// Called by Admin to start/update/end a semester with custom dates
export async function updateSemesterConfig(
  sem: SemesterNum,
  patch: Partial<Pick<SemesterConfig, 'startDate' | 'endDate' | 'status'>>
): Promise<Record<SemesterNum, SemesterConfig>> {
  const all = await getAllSemesterConfigs();
  const next: Record<SemesterNum, SemesterConfig> = { ...all };

  // If Admin marks a semester as 'active', close any other previously active semester in that cohort
  if (patch.status === 'active') {
    (Object.keys(next) as unknown as SemesterNum[]).forEach((k) => {
      if (next[k].status === 'active' && Number(k) !== sem) {
        next[k] = { ...next[k], status: 'completed' };
      }
    });
  }

  next[sem] = { ...next[sem], ...patch };
  await AsyncStorage.setItem(SEMESTER_CONFIG_KEY, JSON.stringify(next));
  return next;
}