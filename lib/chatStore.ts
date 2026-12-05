import AsyncStorage from '@react-native-async-storage/async-storage';
import { ClassStudentDetail, YearKey } from './teacherData';

const CHAT_THREADS_KEY = 'attendx_chat_threads_v1';
const OFFICE_HOURS_KEY = 'attendx_office_hours_v1';

export type ThreadKind = 'class_teacher' | 'subject' | 'year' | 'direct';
export type ToneType = 'brand' | 'indigo' | 'warning' | 'danger' | 'neutral';

export interface ChatMessage {
  id: string;
  senderRole: 'teacher' | 'student';
  senderName: string;
  text: string;
  time: string;
  status?: 'sent' | 'read';
  isNotice?: boolean;
}

export interface ChatThread {
  id: string;
  kind: ThreadKind;
  title: string;
  subtitle: string;
  year: YearKey;
  subjectCode?: string;
  studentId?: string;
  avatarText?: string;
  iconName?: string;
  tone: ToneType;
  pinned?: boolean;
  unreadForTeacher: number;
  unreadForStudent: number;
  lastTime: string;
  messages: ChatMessage[];
}

export interface OfficeHoursState {
  isOpen: boolean;
  room: string;
  teacherName: string;
  hoursLabel: string;
}

const DEFAULT_OFFICE_HOURS: OfficeHoursState = {
  isOpen: true,
  room: 'Room 304',
  teacherName: 'Prof. Dr. Henderson',
  hoursLabel: 'Accepting walk-ins till 4:00 PM',
};

const DEFAULT_THREADS: ChatThread[] = [
  {
    id: 'ct-class-y3b',
    kind: 'class_teacher',
    title: 'Year 3 • Sec B (Official Class)',
    subtitle: 'All 56 class students & Class Teacher',
    year: 'Year 3',
    iconName: 'account-school',
    tone: 'warning',
    pinned: true,
    unreadForTeacher: 1,
    unreadForStudent: 1,
    lastTime: '10:25 AM',
    messages: [
      {
        id: 'm-ct-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Mid-semester internal schedule has been posted. Ensure 75%+ attendance before Friday.',
        time: '09:10 AM',
        status: 'read',
        isNotice: true,
      },
      {
        id: 'm-ct-2',
        senderRole: 'student',
        senderName: 'Priya Patel (CS-24-022)',
        text: 'Noted sir! Will the activity point list also be updated this week?',
        time: '10:25 AM',
      },
    ],
  },
  {
    id: 'sub-cs301',
    kind: 'subject',
    title: 'CS301: Operating Systems',
    subtitle: 'Year 3 Sec B • 56 students',
    year: 'Year 3',
    subjectCode: 'CS301',
    iconName: 'console',
    tone: 'brand',
    unreadForTeacher: 1,
    unreadForStudent: 1,
    lastTime: '09:45 AM',
    messages: [
      {
        id: 'm-301-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Lecture 15 slides on Virtual Memory & Page Replacement are live under Courses.',
        time: '09:18 AM',
        status: 'read',
      },
      {
        id: 'm-301-2',
        senderRole: 'student',
        senderName: 'Alex Chen (CS-2024-88)',
        text: 'Sir, should we submit the pthread mutex trace logs along with Assignment 04?',
        time: '09:45 AM',
      },
    ],
  },
  {
    id: 'sub-cs308',
    kind: 'subject',
    title: 'CS308: Computer Networks Lab',
    subtitle: 'Year 3 Sec B • 56 students',
    year: 'Year 3',
    subjectCode: 'CS308',
    iconName: 'lan',
    tone: 'indigo',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm-308-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Bring Wireshark packet capture sheets to Lab 04 at 2:00 PM.',
        time: 'Yesterday',
        status: 'read',
      },
    ],
  },
  {
    id: 'sub-cs201',
    kind: 'subject',
    title: 'CS201: Data Structures & Algos',
    subtitle: 'Year 2 Sec A • 54 students',
    year: 'Year 2',
    subjectCode: 'CS201',
    iconName: 'file-tree-outline',
    tone: 'brand',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm-201-1',
        senderRole: 'student',
        senderName: 'Ananya Menon (CS-25-015)',
        text: 'Thank you for sharing the AVL tree rotation slides!',
        time: 'Yesterday',
      },
    ],
  },
  {
    id: 'sub-cs101',
    kind: 'subject',
    title: 'CS101: Programming in C',
    subtitle: 'Year 1 Sec A • 60 students',
    year: 'Year 1',
    subjectCode: 'CS101',
    iconName: 'code-braces',
    tone: 'indigo',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Oct 22',
    messages: [
      {
        id: 'm-101-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Pointer practice lab sheet is uploaded. Complete Q1–Q4 before next lab.',
        time: 'Oct 22',
        status: 'read',
      },
    ],
  },
  {
    id: 'yr-3',
    kind: 'year',
    title: 'CS Year 3 • Common Group',
    subtitle: 'All Year 3 CS batches • 118 members',
    year: 'Year 3',
    iconName: 'account-group',
    tone: 'indigo',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm-yr3-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Final-year project synopsis reviews start next Monday in Seminar Hall.',
        time: 'Yesterday',
        status: 'read',
        isNotice: true,
      },
    ],
  },
  {
    id: 'yr-2',
    kind: 'year',
    title: 'CS Year 2 • Common Group',
    subtitle: 'All Year 2 CS batches • 110 members',
    year: 'Year 2',
    iconName: 'account-group',
    tone: 'brand',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Oct 21',
    messages: [
      {
        id: 'm-yr2-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Department coding workshop registrations close Friday 5 PM.',
        time: 'Oct 21',
        status: 'read',
      },
    ],
  },
  {
    id: 'yr-1',
    kind: 'year',
    title: 'CS Year 1 • Common Group',
    subtitle: 'All Year 1 CS batches • 120 members',
    year: 'Year 1',
    iconName: 'account-group',
    tone: 'neutral',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Oct 20',
    messages: [
      {
        id: 'm-yr1-1',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Welcome to the Computer Engineering department notice group.',
        time: 'Oct 20',
        status: 'read',
      },
    ],
  },
  {
    id: 'dm-s1',
    kind: 'direct',
    title: 'Rohan Sharma',
    subtitle: 'CS-24-019 • Year 3 Sec B',
    year: 'Year 3',
    studentId: 's1',
    avatarText: 'RS',
    tone: 'danger',
    unreadForTeacher: 1,
    unreadForStudent: 0,
    lastTime: '09:30 AM',
    messages: [
      {
        id: 'm-rs-1',
        senderRole: 'student',
        senderName: 'Rohan Sharma',
        text: 'Sir, my college Wi-Fi dropped right while scanning the CS301 QR in Hall B today. Could you verify my presence?',
        time: '09:30 AM',
      },
    ],
  },
  {
    id: 'dm-alex',
    kind: 'direct',
    title: 'Alex Chen',
    subtitle: 'CS-2024-88 • Year 3 Sec B',
    year: 'Year 3',
    studentId: 'alex',
    avatarText: 'AC',
    tone: 'brand',
    unreadForTeacher: 0,
    unreadForStudent: 1,
    lastTime: '08:45 AM',
    messages: [
      {
        id: 'm-ac-1',
        senderRole: 'student',
        senderName: 'Alex Chen',
        text: 'Regarding Lab 4 bonus test cases: should we handle cyclic wait detection too?',
        time: '08:40 AM',
      },
      {
        id: 'm-ac-2',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'Yes, include a simple resource-allocation cycle check for full bonus marks.',
        time: '08:45 AM',
        status: 'read',
      },
    ],
  },
  {
    id: 'dm-y2-1',
    kind: 'direct',
    title: 'Nikhil Nair',
    subtitle: 'CS-25-011 • Year 2 Sec A',
    year: 'Year 2',
    studentId: 'y2-1',
    avatarText: 'NN',
    tone: 'indigo',
    unreadForTeacher: 1,
    unreadForStudent: 0,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm-nn-1',
        senderRole: 'student',
        senderName: 'Nikhil Nair',
        text: 'Sir, I missed 2 DSA lectures due to fever. Submitting my medical certificate tomorrow.',
        time: 'Yesterday',
      },
    ],
  },
  {
    id: 'dm-y1-1',
    kind: 'direct',
    title: 'Diya Thomas',
    subtitle: 'CS-26-004 • Year 1 Sec A',
    year: 'Year 1',
    studentId: 'y1-1',
    avatarText: 'DT',
    tone: 'brand',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'Oct 22',
    messages: [
      {
        id: 'm-dt-1',
        senderRole: 'student',
        senderName: 'Diya Thomas',
        text: 'Sir, could you clarify the difference between malloc and calloc for Q3?',
        time: 'Oct 22',
      },
      {
        id: 'm-dt-2',
        senderRole: 'teacher',
        senderName: 'Prof. Dr. Henderson',
        text: 'calloc zero-initializes the allocated memory blocks, while malloc leaves garbage values.',
        time: 'Oct 22',
        status: 'read',
      },
    ],
  },
];

function formatNowTime(): string {
  const now = new Date();
  let hours = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${mins} ${ampm}`;
}

export async function getChatThreads(): Promise<ChatThread[]> {
  try {
    const raw = await AsyncStorage.getItem(CHAT_THREADS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_THREADS;
  } catch {
    return DEFAULT_THREADS;
  }
}

export async function sendChatMessage(params: {
  threadId: string;
  senderRole: 'teacher' | 'student';
  senderName: string;
  text: string;
  isNotice?: boolean;
}): Promise<ChatThread[]> {
  const existing = await getChatThreads();
  const nowLabel = formatNowTime();

  const newMsg: ChatMessage = {
    id: `msg-${Date.now()}`,
    senderRole: params.senderRole,
    senderName: params.senderName,
    text: params.text.trim(),
    time: nowLabel,
    status: 'read',
    isNotice: params.isNotice,
  };

  const updated = existing.map((th) => {
    if (th.id !== params.threadId) return th;
    return {
      ...th,
      lastTime: nowLabel,
      unreadForTeacher:
        params.senderRole === 'student' ? th.unreadForTeacher + 1 : 0,
      unreadForStudent:
        params.senderRole === 'teacher' ? th.unreadForStudent + 1 : 0,
      messages: [...th.messages, newMsg],
    };
  });

  await AsyncStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(updated));
  return updated;
}

export async function markThreadRead(
  threadId: string,
  viewerRole: 'teacher' | 'student'
): Promise<ChatThread[]> {
  const existing = await getChatThreads();
  const updated = existing.map((th) => {
    if (th.id !== threadId) return th;
    return viewerRole === 'teacher'
      ? { ...th, unreadForTeacher: 0 }
      : { ...th, unreadForStudent: 0 };
  });
  await AsyncStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(updated));
  return updated;
}

export async function getOrCreateDirectThread(
  student: ClassStudentDetail
): Promise<{ thread: ChatThread; threads: ChatThread[] }> {
  const existing = await getChatThreads();
  const found = existing.find(
    (th) => th.kind === 'direct' && th.studentId === student.id
  );
  if (found) return { thread: found, threads: existing };

  const created: ChatThread = {
    id: `dm-${student.id}`,
    kind: 'direct',
    title: student.name,
    subtitle: `${student.rollNo} • ${student.year} ${student.section}`,
    year: student.year,
    studentId: student.id,
    avatarText: student.initials,
    tone: 'brand',
    unreadForTeacher: 0,
    unreadForStudent: 0,
    lastTime: 'New',
    messages: [],
  };
  const updated = [created, ...existing];
  await AsyncStorage.setItem(CHAT_THREADS_KEY, JSON.stringify(updated));
  return { thread: created, threads: updated };
}

// Filters threads for the Student Chat screen (only their Year, enrolled Subjects, Official Class, and own DM)
export async function getThreadsForStudent(params: {
  studentId: string;
  year: YearKey;
  subjectCodes: string[];
}): Promise<ChatThread[]> {
  const all = await getChatThreads();
  return all.filter((th) => {
    if (th.kind === 'class_teacher') return th.year === params.year;
    if (th.kind === 'year') return th.year === params.year;
    if (th.kind === 'subject') return !!th.subjectCode && params.subjectCodes.includes(th.subjectCode);
    if (th.kind === 'direct') return th.studentId === params.studentId;
    return false;
  });
}

// ==================== OFFICE HOURS ====================

export async function getOfficeHours(): Promise<OfficeHoursState> {
  try {
    const raw = await AsyncStorage.getItem(OFFICE_HOURS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_OFFICE_HOURS;
  } catch {
    return DEFAULT_OFFICE_HOURS;
  }
}

export async function saveOfficeHours(next: OfficeHoursState): Promise<void> {
  await AsyncStorage.setItem(OFFICE_HOURS_KEY, JSON.stringify(next));
}