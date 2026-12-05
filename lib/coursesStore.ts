import AsyncStorage from '@react-native-async-storage/async-storage';
import { STUDENT_DIRECTORY } from './teacherData';

const MATERIALS_KEY = 'attendx_materials_v1';
const ASSIGNMENTS_KEY = 'attendx_assignments_v1';

export type FileFormat = 'PDF' | 'PPTX' | 'ZIP';

export interface MaterialItem {
  id: string;
  subjectCode: string;
  title: string;
  format: FileFormat;
  uploadedAt: string;
  size: string;
  downloads: number;
  totalStudents: number;
  isNew: boolean;
}

export interface StudentSubmission {
  studentId: string;
  studentName: string;
  rollNo: string;
  status: 'Submitted' | 'Pending' | 'Graded';
  submittedAt?: string;
  fileName?: string;
  marks?: number;
  remark?: string;
}

export interface AssignmentItem {
  id: string;
  subjectCode: string;
  title: string;
  dueDate: string;
  weightage: string;
  maxMarks: number;
  status: 'Active' | 'Closed';
  submissions: StudentSubmission[];
}

const DEFAULT_MATERIALS: MaterialItem[] = [
  {
    id: 'm1',
    subjectCode: 'CS301',
    title: 'Lecture 15: Virtual Memory & Page Replacement.pdf',
    format: 'PDF',
    uploadedAt: 'Today, 09:15 AM',
    size: '4.8 MB',
    downloads: 51,
    totalStudents: 56,
    isNew: true,
  },
  {
    id: 'm2',
    subjectCode: 'CS301',
    title: 'Lecture 14: Semaphore & Mutex Synchronization.pdf',
    format: 'PDF',
    uploadedAt: 'Oct 12, 11:30 AM',
    size: '3.2 MB',
    downloads: 55,
    totalStudents: 56,
    isNew: false,
  },
  {
    id: 'm3',
    subjectCode: 'CS308',
    title: 'Lab 04: TCP Handshake Wireshark Guide.pdf',
    format: 'PDF',
    uploadedAt: 'Yesterday, 02:10 PM',
    size: '2.1 MB',
    downloads: 49,
    totalStudents: 56,
    isNew: true,
  },
  {
    id: 'm4',
    subjectCode: 'CS201',
    title: 'Unit 3: AVL Trees & Rotations Slides.pptx',
    format: 'PPTX',
    uploadedAt: 'Oct 18, 10:00 AM',
    size: '6.4 MB',
    downloads: 50,
    totalStudents: 54,
    isNew: false,
  },
  {
    id: 'm5',
    subjectCode: 'CS101',
    title: 'Pointers & Dynamic Memory Lab Sheet.pdf',
    format: 'PDF',
    uploadedAt: 'Oct 20, 03:30 PM',
    size: '1.9 MB',
    downloads: 57,
    totalStudents: 60,
    isNew: true,
  },
];

const DEFAULT_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'a1',
    subjectCode: 'CS301',
    title: 'OS Kernel Threading Lab (Assignment 04)',
    dueDate: 'Nov 16, 11:59 PM',
    weightage: '15%',
    maxMarks: 100,
    status: 'Active',
    submissions: [
      {
        studentId: 'alex',
        studentName: 'Alex Chen',
        rollNo: 'CS-2024-88',
        status: 'Graded',
        submittedAt: 'Nov 14, 08:12 PM',
        fileName: 'alex_pthread_lab4.zip',
        marks: 92,
        remark: 'Clean mutex handling and zero race conditions.',
      },
      {
        studentId: 's2',
        studentName: 'Priya Patel',
        rollNo: 'CS-24-022',
        status: 'Submitted',
        submittedAt: 'Nov 14, 09:40 PM',
        fileName: 'priya_kernel_threads.pdf',
      },
      {
        studentId: 's3',
        studentName: 'Devansh Varma',
        rollNo: 'CS-24-034',
        status: 'Submitted',
        submittedAt: 'Nov 15, 07:20 AM',
        fileName: 'devansh_lab04.zip',
      },
      {
        studentId: 's1',
        studentName: 'Rohan Sharma',
        rollNo: 'CS-24-019',
        status: 'Pending',
      },
    ],
  },
  {
    id: 'a2',
    subjectCode: 'CS301',
    title: 'CPU Scheduling Algorithms Problem Set (Assignment 03)',
    dueDate: 'Oct 28 (Closed)',
    weightage: '10%',
    maxMarks: 100,
    status: 'Closed',
    submissions: [
      {
        studentId: 'alex',
        studentName: 'Alex Chen',
        rollNo: 'CS-2024-88',
        status: 'Graded',
        submittedAt: 'Oct 27, 05:10 PM',
        fileName: 'alex_cpu_sched.pdf',
        marks: 88,
        remark: 'Well-drawn Gantt charts.',
      },
      {
        studentId: 's2',
        studentName: 'Priya Patel',
        rollNo: 'CS-24-022',
        status: 'Graded',
        submittedAt: 'Oct 27, 06:00 PM',
        fileName: 'priya_sched_set.pdf',
        marks: 95,
        remark: 'Excellent SRTF turnaround derivation.',
      },
      {
        studentId: 's1',
        studentName: 'Rohan Sharma',
        rollNo: 'CS-24-019',
        status: 'Graded',
        submittedAt: 'Oct 28, 10:15 PM',
        fileName: 'rohan_a3.pdf',
        marks: 72,
        remark: 'Minor calculation slip in Round Robin.',
      },
    ],
  },
  {
    id: 'a3',
    subjectCode: 'CS308',
    title: 'Subnetting & Socket Programming Practical',
    dueDate: 'Nov 20, 05:00 PM',
    weightage: '20%',
    maxMarks: 50,
    status: 'Active',
    submissions: [
      {
        studentId: 'alex',
        studentName: 'Alex Chen',
        rollNo: 'CS-2024-88',
        status: 'Submitted',
        submittedAt: 'Nov 15, 11:05 AM',
        fileName: 'tcp_echo_server.c',
      },
      {
        studentId: 's4',
        studentName: 'Sneha Kapoor',
        rollNo: 'CS-24-041',
        status: 'Pending',
      },
    ],
  },
  {
    id: 'a4',
    subjectCode: 'CS201',
    title: 'Binary Search Tree & Graph Traversal Lab',
    dueDate: 'Nov 18, 11:59 PM',
    weightage: '15%',
    maxMarks: 100,
    status: 'Active',
    submissions: [
      {
        studentId: 'y2-2',
        studentName: 'Ananya Menon',
        rollNo: 'CS-25-015',
        status: 'Graded',
        submittedAt: 'Nov 13, 04:30 PM',
        fileName: 'ananya_bst_bfs.zip',
        marks: 94,
        remark: 'Optimal adjacency list implementation.',
      },
      {
        studentId: 'y2-1',
        studentName: 'Nikhil Nair',
        rollNo: 'CS-25-011',
        status: 'Submitted',
        submittedAt: 'Nov 14, 10:15 PM',
        fileName: 'nikhil_graphs.zip',
      },
    ],
  },
  {
    id: 'a5',
    subjectCode: 'CS101',
    title: 'Structures & File Handling Mini Assignment',
    dueDate: 'Nov 02 (Closed)',
    weightage: '10%',
    maxMarks: 50,
    status: 'Closed',
    submissions: [
      {
        studentId: 'y1-2',
        studentName: 'Siddharth Krishnan',
        rollNo: 'CS-26-018',
        status: 'Graded',
        submittedAt: 'Nov 01, 09:00 PM',
        fileName: 'student_records.c',
        marks: 46,
        remark: 'Clean pointer usage.',
      },
      {
        studentId: 'y1-1',
        studentName: 'Diya Thomas',
        rollNo: 'CS-26-004',
        status: 'Graded',
        submittedAt: 'Nov 02, 01:20 PM',
        fileName: 'diya_file_io.c',
        marks: 41,
        remark: 'Remember to close file handles on error.',
      },
    ],
  },
];

// ==================== MATERIALS ====================

export async function getMaterials(subjectCode?: string): Promise<MaterialItem[]> {
  try {
    const raw = await AsyncStorage.getItem(MATERIALS_KEY);
    const list: MaterialItem[] = raw ? JSON.parse(raw) : DEFAULT_MATERIALS;
    if (!subjectCode) return list;
    return list.filter((m) => m.subjectCode === subjectCode);
  } catch {
    return subjectCode
      ? DEFAULT_MATERIALS.filter((m) => m.subjectCode === subjectCode)
      : DEFAULT_MATERIALS;
  }
}

export async function addMaterial(params: {
  subjectCode: string;
  title: string;
  format: FileFormat;
  totalStudents: number;
}): Promise<MaterialItem[]> {
  const existing = await getMaterials();
  const ext = params.format.toLowerCase();
  const cleaned = params.title.trim();
  const finalTitle = cleaned.toLowerCase().endsWith(`.${ext}`) ? cleaned : `${cleaned}.${ext}`;

  const item: MaterialItem = {
    id: `m-${Date.now()}`,
    subjectCode: params.subjectCode,
    title: finalTitle,
    format: params.format,
    uploadedAt: 'Uploaded Just Now',
    size: '2.4 MB',
    downloads: 0,
    totalStudents: params.totalStudents,
    isNew: true,
  };

  const updated = [item, ...existing];
  await AsyncStorage.setItem(MATERIALS_KEY, JSON.stringify(updated));
  return updated;
}

export async function incrementMaterialDownload(materialId: string): Promise<MaterialItem[]> {
  const existing = await getMaterials();
  const updated = existing.map((m) =>
    m.id === materialId
      ? { ...m, downloads: Math.min(m.totalStudents, m.downloads + 1) }
      : m
  );
  await AsyncStorage.setItem(MATERIALS_KEY, JSON.stringify(updated));
  return updated;
}

// ==================== ASSIGNMENTS ====================

export async function getAssignments(subjectCode?: string): Promise<AssignmentItem[]> {
  try {
    const raw = await AsyncStorage.getItem(ASSIGNMENTS_KEY);
    const list: AssignmentItem[] = raw ? JSON.parse(raw) : DEFAULT_ASSIGNMENTS;
    if (!subjectCode) return list;
    return list.filter((a) => a.subjectCode === subjectCode);
  } catch {
    return subjectCode
      ? DEFAULT_ASSIGNMENTS.filter((a) => a.subjectCode === subjectCode)
      : DEFAULT_ASSIGNMENTS;
  }
}

export async function pushAssignment(params: {
  subjectCode: string;
  title: string;
  dueDate: string;
  weightage: string;
  maxMarks: number;
}): Promise<AssignmentItem[]> {
  const existing = await getAssignments();
  const enrolled = STUDENT_DIRECTORY.filter(
    (s) => s.subjectAttendance[params.subjectCode] !== undefined
  );

  const item: AssignmentItem = {
    id: `a-${Date.now()}`,
    subjectCode: params.subjectCode,
    title: params.title.trim(),
    dueDate: params.dueDate.trim() || 'Nov 25, 11:59 PM',
    weightage: params.weightage.trim() || '15%',
    maxMarks: Math.max(10, params.maxMarks || 100),
    status: 'Active',
    submissions: enrolled.map((s) => ({
      studentId: s.id,
      studentName: s.name,
      rollNo: s.rollNo,
      status: 'Pending',
    })),
  };

  const updated = [item, ...existing];
  await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(updated));
  return updated;
}

export async function gradeStudentSubmission(params: {
  assignmentId: string;
  studentId: string;
  marks: number;
  remark: string;
}): Promise<AssignmentItem[]> {
  const existing = await getAssignments();
  const updated = existing.map((a) => {
    if (a.id !== params.assignmentId) return a;
    return {
      ...a,
      submissions: a.submissions.map((sub) =>
        sub.studentId === params.studentId
          ? {
              ...sub,
              status: 'Graded' as const,
              marks: params.marks,
              remark: params.remark.trim() || 'Reviewed and graded.',
            }
          : sub
      ),
    };
  });
  await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(updated));
  return updated;
}

export async function toggleAssignmentStatus(assignmentId: string): Promise<AssignmentItem[]> {
  const existing = await getAssignments();
  const updated = existing.map((a) =>
    a.id === assignmentId
      ? {
          ...a,
          status: (a.status === 'Active' ? 'Closed' : 'Active') as 'Active' | 'Closed',
          dueDate:
            a.status === 'Active'
              ? `${a.dueDate} (Closed)`
              : a.dueDate.replace(' (Closed)', ''),
        }
      : a
  );
  await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(updated));
  return updated;
}

// Student submits a file for an assignment (reflected live in Teacher Detailed Review)
export async function submitStudentAssignment(params: {
  assignmentId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  fileName: string;
}): Promise<AssignmentItem[]> {
  const existing = await getAssignments();
  const nowLabel = 'Submitted Just Now';

  const updated = existing.map((a) => {
    if (a.id !== params.assignmentId) return a;
    const exists = a.submissions.some((s) => s.studentId === params.studentId);
    const nextSubs: StudentSubmission[] = exists
      ? a.submissions.map((sub) =>
          sub.studentId === params.studentId
            ? {
                ...sub,
                status: 'Submitted',
                submittedAt: nowLabel,
                fileName: params.fileName,
              }
            : sub
        )
      : [
          ...a.submissions,
          {
            studentId: params.studentId,
            studentName: params.studentName,
            rollNo: params.rollNo,
            status: 'Submitted',
            submittedAt: nowLabel,
            fileName: params.fileName,
          },
        ];
    return { ...a, submissions: nextSubs };
  });

  await AsyncStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(updated));
  return updated;
}

// Helper for Student Courses screen
export async function getStudentCoursesBundle(studentId: string, subjectCodes: string[]) {
  const [allMaterials, allAssignments] = await Promise.all([
    getMaterials(),
    getAssignments(),
  ]);

  const materials = allMaterials.filter((m) => subjectCodes.includes(m.subjectCode));
  const assignments = allAssignments
    .filter((a) => subjectCodes.includes(a.subjectCode))
    .map((a) => ({
      ...a,
      mySubmission: a.submissions.find((s) => s.studentId === studentId) || null,
    }));

  return { materials, assignments };
}