import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { getTeacherColors } from '../../lib/teacherTheme';
import TeacherBottomNav from '../../components/TeacherBottomNav';
import {
  DEFAULT_SUBJECTS,
  TeacherSessionContext,
  loadTeacherContext,
} from '../../lib/teacherData';
import {
  MaterialItem,
  AssignmentItem,
  StudentSubmission,
  FileFormat,
  getMaterials,
  addMaterial,
  getAssignments,
  pushAssignment,
  gradeStudentSubmission,
  toggleAssignmentStatus,
} from '../../lib/coursesStore';

type ContentTab = 'All' | 'Materials' | 'Active Assignments' | 'History';
type ReviewFilter = 'All' | 'Submitted' | 'Pending' | 'Graded';

const CONTENT_TABS: ContentTab[] = ['All', 'Materials', 'Active Assignments', 'History'];

export default function TeacherCoursesScreen() {
  const { isDark } = useTheme();
  const t = getTeacherColors(isDark);

  const [teacher, setTeacher] = useState<TeacherSessionContext>({
    fullName: 'Prof. Dr. Henderson',
    initials: 'AL',
    staffId: 'FAC-104',
    department: 'Computer Science & Engineering',
    isClassTeacher: true,
    classYear: 'Year 3',
    classSection: 'Sec B',
    subjects: DEFAULT_SUBJECTS,
  });

  // Master Subject Filter drives uploads, assignment push, materials, and history
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>('CS301');
  const [selectedTab, setSelectedTab] = useState<ContentTab>('All');
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);

  // Upload Lecture Notes Modal
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [newMaterialTitle, setNewMaterialTitle] = useState('');
  const [newMaterialFormat, setNewMaterialFormat] = useState<FileFormat>('PDF');

  // Push Assignment Modal
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [newAssignTitle, setNewAssignTitle] = useState('');
  const [newAssignDue, setNewAssignDue] = useState('Nov 25, 11:59 PM');
  const [newAssignWeight, setNewAssignWeight] = useState('15%');
  const [newAssignMaxMarks, setNewAssignMaxMarks] = useState('100');

  // Detailed Assignment Review Modal
  const [reviewAssignmentId, setReviewAssignmentId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('All');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [gradeMarksInput, setGradeMarksInput] = useState('');
  const [gradeRemarkInput, setGradeRemarkInput] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadTeacherContext().then((ctx) => {
        if (active) setTeacher(ctx);
      });
      Promise.all([getMaterials(), getAssignments()]).then(([mats, assigns]) => {
        if (active) {
          setMaterials(mats);
          setAssignments(assigns);
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const activeSubject =
    teacher.subjects.find((s) => s.code === selectedSubjectCode) || teacher.subjects[0];

  const subjectMaterials = useMemo(
    () => materials.filter((m) => m.subjectCode === activeSubject.code),
    [materials, activeSubject.code]
  );

  const subjectActiveAssignments = useMemo(
    () =>
      assignments.filter(
        (a) => a.subjectCode === activeSubject.code && a.status === 'Active'
      ),
    [assignments, activeSubject.code]
  );

  const subjectHistoryAssignments = useMemo(
    () =>
      assignments.filter(
        (a) => a.subjectCode === activeSubject.code && a.status === 'Closed'
      ),
    [assignments, activeSubject.code]
  );

  const reviewAssignment = useMemo(
    () => assignments.find((a) => a.id === reviewAssignmentId) || null,
    [assignments, reviewAssignmentId]
  );

  const handleAddMaterial = async () => {
    if (!newMaterialTitle.trim()) {
      Alert.alert('Missing Title', 'Enter a file name or lecture title.');
      return;
    }
    const ext = newMaterialFormat.toLowerCase();
    const cleaned = newMaterialTitle.trim();
    const finalTitle = cleaned.toLowerCase().endsWith(`.${ext}`)
      ? cleaned
      : `${cleaned}.${ext}`;

    const updated = await addMaterial({
      subjectCode: activeSubject.code,
      title: finalTitle,
      format: newMaterialFormat,
      totalStudents: activeSubject.totalStudents,
    });
    setMaterials(updated);
    setNewMaterialTitle('');
    setUploadModalVisible(false);
    Alert.alert(
      'Notes Published',
      `Published to ${activeSubject.code} (${activeSubject.year} ${activeSubject.section}).`
    );
  };

  const handlePushAssignment = async () => {
    if (!newAssignTitle.trim()) {
      Alert.alert('Missing Title', 'Enter an assignment title to push.');
      return;
    }
    const maxMarksNum = Math.max(10, parseInt(newAssignMaxMarks, 10) || 100);

    const updated = await pushAssignment({
      subjectCode: activeSubject.code,
      title: newAssignTitle.trim(),
      dueDate: newAssignDue.trim() || 'Nov 25, 11:59 PM',
      weightage: newAssignWeight.trim() || '15%',
      maxMarks: maxMarksNum,
    });
    setAssignments(updated);
    setNewAssignTitle('');
    setAssignModalVisible(false);
    Alert.alert(
      'Assignment Pushed',
      `"${newAssignTitle.trim()}" pushed to ${activeSubject.code} (${activeSubject.year}).`
    );
  };

  const openDetailedReview = (assignment: AssignmentItem) => {
    setReviewAssignmentId(assignment.id);
    setReviewFilter('All');
    setEditingStudentId(null);
    setGradeMarksInput('');
    setGradeRemarkInput('');
  };

  const startGradingStudent = (sub: StudentSubmission) => {
    setEditingStudentId(sub.studentId);
    setGradeMarksInput(sub.marks !== undefined ? String(sub.marks) : '');
    setGradeRemarkInput(sub.remark || '');
  };

  const handleSaveStudentGrade = async () => {
    if (!reviewAssignment || !editingStudentId) return;
    const numeric = parseInt(gradeMarksInput, 10);
    if (isNaN(numeric) || numeric < 0 || numeric > reviewAssignment.maxMarks) {
      Alert.alert('Invalid Marks', `Enter a score between 0 and ${reviewAssignment.maxMarks}.`);
      return;
    }

    const updated = await gradeStudentSubmission({
      assignmentId: reviewAssignment.id,
      studentId: editingStudentId,
      marks: numeric,
      remark: gradeRemarkInput.trim() || 'Reviewed and graded.',
    });
    setAssignments(updated);

    setEditingStudentId(null);
    setGradeMarksInput('');
    setGradeRemarkInput('');
  };

  const handleToggleAssignmentClose = async (assignmentId: string) => {
    const updated = await toggleAssignmentStatus(assignmentId);
    setAssignments(updated);
  };

  const showMaterials = selectedTab === 'All' || selectedTab === 'Materials';
  const showActiveAssignments =
    selectedTab === 'All' || selectedTab === 'Active Assignments';
  const showHistory = selectedTab === 'All' || selectedTab === 'History';

  const renderAssignmentCard = (assign: AssignmentItem) => {
    const total = assign.submissions.length;
    const submittedOrGraded = assign.submissions.filter((s) => s.status !== 'Pending').length;
    const gradedSubs = assign.submissions.filter((s) => s.status === 'Graded');
    const pendingCount = total - submittedOrGraded;
    const pct = total > 0 ? Math.round((submittedOrGraded / total) * 100) : 0;
    const avgMarks =
      gradedSubs.length > 0
        ? Math.round(
            gradedSubs.reduce((sum, s) => sum + (s.marks || 0), 0) / gradedSubs.length
          )
        : null;

    return (
      <View
        key={assign.id}
        style={[styles.assignmentCard, { backgroundColor: t.cardBg, borderColor: t.cardBorder }]}
      >
        <View style={styles.assignTopRow}>
          <View style={{ flex: 1 }}>
            <View
              style={[
                styles.statusPill,
                assign.status === 'Active'
                  ? {
                      backgroundColor: isDark ? t.brandSoftBg : '#ECFDF5',
                      borderColor: isDark ? t.brandSoftBorder : '#A7F3D0',
                    }
                  : {
                      backgroundColor: t.surfaceSoft,
                      borderColor: t.surfaceSoftBorder,
                    },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      assign.status === 'Active' ? t.brandText : t.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusPillText,
                  { color: assign.status === 'Active' ? t.brandText : t.textSecondary },
                ]}
              >
                {assign.status === 'Active' ? 'Active Submission Window' : 'Closed • History'}
              </Text>
            </View>
            <Text style={[styles.assignTitle, { color: t.textPrimary }]}>{assign.title}</Text>
          </View>

          <View style={[styles.weightBox, { backgroundColor: t.surfaceSoft }]}>
            <Text style={[styles.weightLabel, { color: t.textMuted }]}>WEIGHT</Text>
            <Text style={[styles.weightVal, { color: t.brandText }]}>{assign.weightage}</Text>
          </View>
        </View>

        <View
          style={[
            styles.dueBanner,
            {
              backgroundColor: assign.status === 'Active' ? t.dangerSoftBg : t.surfaceSoft,
              borderWidth: isDark ? 1 : 0,
              borderColor: assign.status === 'Active' ? t.dangerSoftBorder : t.surfaceSoftBorder,
            },
          ]}
        >
          <Feather
            name="clock"
            size={13}
            color={assign.status === 'Active' ? t.dangerText : t.textMuted}
          />
          <Text
            style={[
              styles.dueBannerText,
              { color: assign.status === 'Active' ? t.dangerText : t.textSecondary },
            ]}
          >
            Due: {assign.dueDate} • Max {assign.maxMarks} marks
          </Text>
        </View>

        <View
          style={[
            styles.progressCard,
            {
              backgroundColor: t.surfaceSoft,
              borderWidth: isDark ? 1 : 0,
              borderColor: t.surfaceSoftBorder,
            },
          ]}
        >
          <View style={styles.progressTopRow}>
            <Text style={[styles.progressSubmitted, { color: t.textPrimary }]}>
              {submittedOrGraded} / {total} Submitted
            </Text>
            <Text style={[styles.progressPct, { color: t.brandText }]}>{pct}%</Text>
          </View>
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: isDark ? '#27272A' : '#E5EEFF' },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${pct}%`, backgroundColor: t.brandSolid },
              ]}
            />
          </View>
          <View style={styles.progressLegendRow}>
            <Text style={[styles.legendText, { color: t.textSecondary }]}>
              {pendingCount} Pending • {gradedSubs.length} Graded
            </Text>
            {avgMarks !== null && (
              <Text style={[styles.avgText, { color: t.brandText }]}>
                Avg: {avgMarks}/{assign.maxMarks}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.assignBtnRow}>
          <TouchableOpacity
            style={[styles.gradeBtn, { backgroundColor: t.brandSolid }]}
            onPress={() => openDetailedReview(assign)}
          >
            <Feather name="clipboard" size={14} color="#FFFFFF" />
            <Text style={styles.gradeBtnText}>Detailed Review ({total})</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.reminderBtn,
              {
                backgroundColor: t.surfaceSoft,
                borderWidth: isDark ? 1 : 0,
                borderColor: t.surfaceSoftBorder,
              },
            ]}
            onPress={() =>
              assign.status === 'Active'
                ? Alert.alert(
                    'Reminder Pushed',
                    `Deadline reminder sent to ${pendingCount} pending students in ${activeSubject.code}.`
                  )
                : Alert.alert('Export CSV', `Exporting ${assign.title} gradebook...`)
            }
          >
            <Feather
              name={assign.status === 'Active' ? 'bell' : 'download'}
              size={14}
              color={t.indigoText}
            />
            <Text style={[styles.reminderBtnText, { color: t.textPrimary }]}>
              {assign.status === 'Active' ? 'Remind Pending' : 'Export CSV'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const reviewSubmissionsFiltered = useMemo(() => {
    if (!reviewAssignment) return [];
    if (reviewFilter === 'All') return reviewAssignment.submissions;
    return reviewAssignment.submissions.filter((s) => s.status === reviewFilter);
  }, [reviewAssignment, reviewFilter]);

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={t.headerBg} />

      {/* ==================== TOP APP BAR ==================== */}
      <View
        style={[
          styles.header,
          { backgroundColor: t.headerBg, borderBottomColor: t.headerBorder },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.avatarCircle,
              { backgroundColor: t.brandSolid, borderColor: t.brandSoftBorder },
            ]}
            onPress={() => router.push('/teacher/profile')}
          >
            <Text style={styles.avatarText}>{teacher.initials}</Text>
          </TouchableOpacity>
          <View>
            <Text style={[styles.portalKicker, { color: t.textMuted }]}>CURRICULUM MANAGER</Text>
            <Text style={[styles.portalTitle, { color: t.textPrimary }]}>Faculty Companion</Text>
          </View>
        </View>

        <View style={[styles.activeTargetBadge, { backgroundColor: t.brandSoftBg }]}>
          <Text style={[styles.activeTargetText, { color: t.brandText }]}>
            {activeSubject.code} • {activeSubject.year}
          </Text>
        </View>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={styles.titleSection}>
          <Text style={[styles.pageTitle, { color: t.textPrimary }]}>Courses & Assignments</Text>
          <Text style={[styles.pageSubtitle, { color: t.textSecondary }]}>
            Select a subject below to filter uploads, assignments, history, and reviews
          </Text>
        </View>

        {/* ==================== MASTER SUBJECT FILTER BUTTONS ==================== */}
        <View style={styles.filterGroup}>
          <Text style={[styles.filterKicker, { color: t.textMuted }]}>SUBJECT FILTER</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subjectFilterStrip}
          >
            {teacher.subjects.map((subj) => {
              const active = activeSubject.code === subj.code;
              return (
                <TouchableOpacity
                  key={subj.code}
                  style={[
                    styles.subjectChip,
                    {
                      backgroundColor: active ? t.brandSolid : t.cardBg,
                      borderColor: active ? t.brandSolid : t.cardBorder,
                    },
                  ]}
                  onPress={() => setSelectedSubjectCode(subj.code)}
                >
                  <Text
                    style={[
                      styles.subjectChipCode,
                      { color: active ? '#FFFFFF' : t.textPrimary },
                    ]}
                  >
                    {subj.shortName}
                  </Text>
                  <View
                    style={[
                      styles.subjectYearPill,
                      {
                        backgroundColor: active
                          ? 'rgba(255,255,255,0.22)'
                          : t.surfaceSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.subjectYearText,
                        { color: active ? '#FFFFFF' : t.textMuted },
                      ]}
                    >
                      {subj.year}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* ==================== BENTO DUAL ACTION CARDS (SCOPED TO SELECTED SUBJECT) ==================== */}
        <View style={styles.bentoGrid}>
          {/* Dual Action 1: Upload Lecture Notes */}
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: t.cardBg, borderColor: t.cardBorder, elevation: isDark ? 0 : 2 },
            ]}
          >
            <View>
              <View style={[styles.bentoIconBox, { backgroundColor: t.brandSoftBg }]}>
                <Feather name="upload-cloud" size={20} color={t.brandText} />
              </View>
              <Text style={[styles.bentoTitle, { color: t.textPrimary }]}>Upload Lecture Notes</Text>
              <Text style={[styles.bentoSub, { color: t.textSecondary }]}>
                PDF, PPTX, or ZIP files
              </Text>
            </View>

            <View style={[styles.bentoFooter, { borderTopColor: t.divider }]}>
              <View style={styles.targetRow}>
                <Text style={[styles.targetLabel, { color: t.textMuted }]}>Subject:</Text>
                <View style={[styles.codeChipPrimary, { backgroundColor: t.brandSoftBg }]}>
                  <Text style={[styles.codeChipPrimaryText, { color: t.brandText }]}>
                    {activeSubject.code}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.bentoPrimaryBtn, { backgroundColor: t.brandSolid }]}
                onPress={() => setUploadModalVisible(true)}
              >
                <Feather name="file-plus" size={14} color="#FFFFFF" />
                <Text style={styles.bentoBtnText}>Upload Notes</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Dual Action 2: Push Assignment */}
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: t.cardBg, borderColor: t.cardBorder, elevation: isDark ? 0 : 2 },
            ]}
          >
            <View>
              <View style={[styles.bentoIconBox, { backgroundColor: t.indigoSoftBg }]}>
                <MaterialCommunityIcons
                  name="clipboard-plus-outline"
                  size={20}
                  color={t.indigoText}
                />
              </View>
              <Text style={[styles.bentoTitle, { color: t.textPrimary }]}>Push Assignment</Text>
              <Text style={[styles.bentoSub, { color: t.textSecondary }]}>
                Deadlines & grading rubric
              </Text>
            </View>

            <View style={[styles.bentoFooter, { borderTopColor: t.divider }]}>
              <View style={styles.targetRow}>
                <Text style={[styles.targetLabel, { color: t.textMuted }]}>Target:</Text>
                <View style={[styles.codeChipPrimary, { backgroundColor: t.indigoSoftBg }]}>
                  <Text style={[styles.codeChipPrimaryText, { color: t.indigoText }]}>
                    {activeSubject.code} ({activeSubject.year})
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.bentoSecondaryBtn, { backgroundColor: t.indigoSolid }]}
                onPress={() => setAssignModalVisible(true)}
              >
                <Feather name="send" size={14} color="#FFFFFF" />
                <Text style={styles.bentoBtnText}>Create & Push</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ==================== CONTENT & HISTORY SUB-FILTER ==================== */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryStrip}
        >
          {CONTENT_TABS.map((tab) => {
            const active = selectedTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? t.indigoSolid : t.cardBg,
                    borderColor: active ? t.indigoSolid : t.cardBorder,
                  },
                ]}
                onPress={() => setSelectedTab(tab)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: active ? '#FFFFFF' : t.textSecondary },
                    active && { fontWeight: '700' },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ==================== MATERIALS HISTORY (FILTERED BY SUBJECT) ==================== */}
        {showMaterials && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <Feather name="folder" size={17} color={t.brandText} />
                <Text style={[styles.sectionTitle, { color: t.textPrimary }]}>
                  {activeSubject.code} Materials ({subjectMaterials.length})
                </Text>
              </View>
              <Text style={[styles.sectionSubMuted, { color: t.textMuted }]}>
                {activeSubject.year} {activeSubject.section}
              </Text>
            </View>

            {subjectMaterials.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
              >
                <Text style={[styles.emptyBoxText, { color: t.textMuted }]}>
                  No lecture notes uploaded for {activeSubject.code} yet.
                </Text>
              </View>
            ) : (
              subjectMaterials.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.materialCard,
                    { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                  ]}
                >
                  <View style={styles.materialTop}>
                    <View
                      style={[
                        styles.pdfIconBox,
                        {
                          backgroundColor:
                            item.format === 'PDF' ? t.dangerSoftBg : t.indigoSoftBg,
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={
                          item.format === 'PDF'
                            ? 'file-pdf-box'
                            : item.format === 'PPTX'
                            ? 'file-powerpoint-box'
                            : 'folder-zip-outline'
                        }
                        size={25}
                        color={item.format === 'PDF' ? t.dangerText : t.indigoText}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.materialMetaRow}>
                        <Text style={[styles.materialCourse, { color: t.brandText }]}>
                          {item.subjectCode} • {item.format}
                        </Text>
                        {item.isNew && (
                          <View style={[styles.newTodayPill, { backgroundColor: t.brandSoftBg }]}>
                            <Text style={[styles.newTodayText, { color: t.brandText }]}>New</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[styles.materialTitle, { color: t.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text style={[styles.materialSub, { color: t.textSecondary }]}>
                        {item.uploadedAt} • {item.size}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.materialFooter, { borderTopColor: t.divider }]}>
                    <View style={styles.downloadStats}>
                      <Feather name="check-circle" size={14} color={t.brandText} />
                      <Text style={[styles.downloadText, { color: t.textSecondary }]}>
                        Downloaded by{' '}
                        <Text style={[styles.downloadBold, { color: t.textPrimary }]}>
                          {item.downloads}/{item.totalStudents}
                        </Text>
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.viewsBtn, { backgroundColor: t.surfaceSoft }]}
                      onPress={() =>
                        Alert.alert(
                          'Material Analytics',
                          `${item.title}\nViewed by ${item.downloads} of ${item.totalStudents} students in ${item.subjectCode}.`
                        )
                      }
                    >
                      <Feather name="eye" size={13} color={t.brandText} />
                      <Text style={[styles.viewsBtnText, { color: t.brandText }]}>Views</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* ==================== ACTIVE ASSIGNMENTS (FILTERED BY SUBJECT) ==================== */}
        {showActiveAssignments && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <MaterialCommunityIcons
                  name="clipboard-check-outline"
                  size={18}
                  color={t.indigoText}
                />
                <Text style={[styles.sectionTitle, { color: t.textPrimary }]}>
                  Active Assignments ({subjectActiveAssignments.length})
                </Text>
              </View>
              <Text style={[styles.sectionSubMuted, { color: t.textMuted }]}>
                {activeSubject.code}
              </Text>
            </View>

            {subjectActiveAssignments.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
              >
                <Text style={[styles.emptyBoxText, { color: t.textMuted }]}>
                  No active assignments open for {activeSubject.code}.
                </Text>
              </View>
            ) : (
              subjectActiveAssignments.map(renderAssignmentCard)
            )}
          </View>
        )}

        {/* ==================== ASSIGNMENT HISTORY (FILTERED BY SUBJECT) ==================== */}
        {showHistory && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <Feather name="archive" size={16} color={t.textSecondary} />
                <Text style={[styles.sectionTitle, { color: t.textPrimary }]}>
                  Assignment History ({subjectHistoryAssignments.length})
                </Text>
              </View>
              <Text style={[styles.sectionSubMuted, { color: t.textMuted }]}>
                {activeSubject.code}
              </Text>
            </View>

            {subjectHistoryAssignments.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
              >
                <Text style={[styles.emptyBoxText, { color: t.textMuted }]}>
                  No closed assignments in {activeSubject.code} history yet.
                </Text>
              </View>
            ) : (
              subjectHistoryAssignments.map(renderAssignmentCard)
            )}
          </View>
        )}
      </ScrollView>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <TeacherBottomNav activeTab="courses" isClassTeacher={teacher.isClassTeacher} />

      {/* ==================== DETAILED ASSIGNMENT REVIEW MODAL ==================== */}
      <Modal
        visible={!!reviewAssignment}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewAssignmentId(null)}
      >
        {reviewAssignment && (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}
          >
            <View
              style={[
                styles.reviewModalCard,
                { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
              ]}
            >
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.reviewKicker, { color: t.brandText }]}>
                    {reviewAssignment.subjectCode} • DETAILED REVIEW
                  </Text>
                  <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
                    {reviewAssignment.title}
                  </Text>
                  <Text style={[styles.modalSub, { color: t.textSecondary, marginBottom: 0 }]}>
                    Due: {reviewAssignment.dueDate} • Weight {reviewAssignment.weightage} • Max{' '}
                    {reviewAssignment.maxMarks} pts
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.closeCircle, { backgroundColor: t.surfaceSoft }]}
                  onPress={() => setReviewAssignmentId(null)}
                >
                  <Feather name="x" size={16} color={t.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Review Status Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.reviewFilterRow}
              >
                {(['All', 'Submitted', 'Graded', 'Pending'] as ReviewFilter[]).map((f) => {
                  const active = reviewFilter === f;
                  return (
                    <TouchableOpacity
                      key={f}
                      style={[
                        styles.reviewFilterChip,
                        {
                          backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                          borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                        },
                      ]}
                      onPress={() => setReviewFilter(f)}
                    >
                      <Text
                        style={[
                          styles.reviewFilterText,
                          { color: active ? '#FFFFFF' : t.textSecondary },
                        ]}
                      >
                        {f}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Per-Student Submissions List */}
              <ScrollView style={styles.reviewList} showsVerticalScrollIndicator={false}>
                {reviewSubmissionsFiltered.length === 0 ? (
                  <Text style={[styles.emptyBoxText, { color: t.textMuted, paddingVertical: 20 }]}>
                    No student submissions under this status.
                  </Text>
                ) : (
                  reviewSubmissionsFiltered.map((sub) => {
                    const isEditing = editingStudentId === sub.studentId;
                    const badgeBg =
                      sub.status === 'Graded'
                        ? t.brandSoftBg
                        : sub.status === 'Submitted'
                        ? t.indigoSoftBg
                        : t.dangerSoftBg;
                    const badgeFg =
                      sub.status === 'Graded'
                        ? t.brandText
                        : sub.status === 'Submitted'
                        ? t.indigoText
                        : t.dangerText;

                    return (
                      <View
                        key={sub.studentId}
                        style={[
                          styles.submissionCard,
                          { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                        ]}
                      >
                        <View style={styles.submissionTop}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.submissionName, { color: t.textPrimary }]}>
                              {sub.studentName}
                            </Text>
                            <Text style={[styles.submissionRoll, { color: t.textMuted }]}>
                              {sub.rollNo}
                              {sub.submittedAt ? ` • ${sub.submittedAt}` : ' • Not submitted'}
                            </Text>
                          </View>
                          <View style={[styles.subStatusPill, { backgroundColor: badgeBg }]}>
                            <Text style={[styles.subStatusText, { color: badgeFg }]}>
                              {sub.status === 'Graded' && sub.marks !== undefined
                                ? `${sub.marks}/${reviewAssignment.maxMarks}`
                                : sub.status}
                            </Text>
                          </View>
                        </View>

                        {sub.fileName && (
                          <View style={styles.fileAttachmentRow}>
                            <Feather name="paperclip" size={12} color={t.brandText} />
                            <Text style={[styles.fileAttachmentText, { color: t.brandText }]}>
                              {sub.fileName}
                            </Text>
                          </View>
                        )}

                        {sub.remark && !isEditing && (
                          <Text style={[styles.remarkText, { color: t.textSecondary }]}>
                            Remark: {sub.remark}
                          </Text>
                        )}

                        {isEditing ? (
                          <View style={styles.inlineGradeBox}>
                            <View style={styles.inlineMarksRow}>
                              <TextInput
                                style={[
                                  styles.marksInput,
                                  {
                                    backgroundColor: t.cardBg,
                                    borderColor: t.inputBorder,
                                    color: t.textPrimary,
                                  },
                                ]}
                                keyboardType="number-pad"
                                placeholder={`0-${reviewAssignment.maxMarks}`}
                                placeholderTextColor={t.textMuted}
                                value={gradeMarksInput}
                                onChangeText={(v) =>
                                  setGradeMarksInput(v.replace(/[^0-9]/g, ''))
                                }
                                maxLength={3}
                              />
                              <TextInput
                                style={[
                                  styles.remarkInput,
                                  {
                                    backgroundColor: t.cardBg,
                                    borderColor: t.inputBorder,
                                    color: t.textPrimary,
                                  },
                                ]}
                                placeholder="Short teacher feedback..."
                                placeholderTextColor={t.textMuted}
                                value={gradeRemarkInput}
                                onChangeText={setGradeRemarkInput}
                              />
                            </View>
                            <View style={styles.inlineGradeActions}>
                              <TouchableOpacity
                                style={styles.inlineCancelBtn}
                                onPress={() => setEditingStudentId(null)}
                              >
                                <Text style={[styles.inlineCancelText, { color: t.textMuted }]}>
                                  Cancel
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.inlineSaveBtn, { backgroundColor: t.brandSolid }]}
                                onPress={handleSaveStudentGrade}
                              >
                                <Text style={styles.inlineSaveText}>Save Grade</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <View style={styles.submissionActions}>
                            {sub.status !== 'Pending' ? (
                              <TouchableOpacity
                                style={[
                                  styles.subActionBtn,
                                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                                ]}
                                onPress={() => startGradingStudent(sub)}
                              >
                                <Feather name="edit-3" size={13} color={t.brandText} />
                                <Text style={[styles.subActionText, { color: t.textPrimary }]}>
                                  {sub.status === 'Graded' ? 'Update Marks' : 'Grade Submission'}
                                </Text>
                              </TouchableOpacity>
                            ) : (
                              <TouchableOpacity
                                style={[
                                  styles.subActionBtn,
                                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                                ]}
                                onPress={() =>
                                  Alert.alert(
                                    'Reminder Sent',
                                    `Notified ${sub.studentName} to submit ${reviewAssignment.title}.`
                                  )
                                }
                              >
                                <Feather name="bell" size={13} color={t.dangerText} />
                                <Text style={[styles.subActionText, { color: t.dangerText }]}>
                                  Send Reminder
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
              </ScrollView>

              <View style={[styles.reviewFooter, { borderTopColor: t.divider }]}>
                <TouchableOpacity
                  style={[
                    styles.toggleCloseBtn,
                    { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                  ]}
                  onPress={() => handleToggleAssignmentClose(reviewAssignment.id)}
                >
                  <Text style={[styles.toggleCloseText, { color: t.textPrimary }]}>
                    {reviewAssignment.status === 'Active'
                      ? 'Close & Move to History'
                      : 'Reopen Submission Window'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        )}
      </Modal>

      {/* ==================== UPLOAD MATERIAL MODAL ==================== */}
      <Modal
        visible={uploadModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUploadModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
              Upload Notes to {activeSubject.code}
            </Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
              {activeSubject.name} • {activeSubject.year} {activeSubject.section}
            </Text>

            <View style={styles.formatRow}>
              {(['PDF', 'PPTX', 'ZIP'] as FileFormat[]).map((fmt) => {
                const active = newMaterialFormat === fmt;
                return (
                  <TouchableOpacity
                    key={fmt}
                    style={[
                      styles.formatChip,
                      {
                        backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                        borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setNewMaterialFormat(fmt)}
                  >
                    <Text
                      style={[
                        styles.formatChipText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {fmt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: t.inputBg, borderColor: t.inputBorder, color: t.textPrimary },
              ]}
              placeholder={`e.g. Lecture 16: ${activeSubject.shortName} Notes`}
              placeholderTextColor={t.textMuted}
              value={newMaterialTitle}
              onChangeText={setNewMaterialTitle}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setUploadModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: t.brandSolid }]}
                onPress={handleAddMaterial}
              >
                <Text style={styles.modalPrimaryText}>Publish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== PUSH ASSIGNMENT MODAL ==================== */}
      <Modal
        visible={assignModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
              Push Assignment to {activeSubject.code}
            </Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
              {activeSubject.name} • {activeSubject.year} {activeSubject.section}
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: t.inputBg,
                  borderColor: t.inputBorder,
                  color: t.textPrimary,
                  marginBottom: 10,
                },
              ]}
              placeholder="Assignment title..."
              placeholderTextColor={t.textMuted}
              value={newAssignTitle}
              onChangeText={setNewAssignTitle}
            />
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: t.inputBg,
                  borderColor: t.inputBorder,
                  color: t.textPrimary,
                  marginBottom: 10,
                },
              ]}
              placeholder="Due date (e.g. Nov 25, 11:59 PM)"
              placeholderTextColor={t.textMuted}
              value={newAssignDue}
              onChangeText={setNewAssignDue}
            />
            <View style={styles.dualInputsRow}>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: t.inputBg,
                    borderColor: t.inputBorder,
                    color: t.textPrimary,
                  },
                ]}
                placeholder="Weight (15%)"
                placeholderTextColor={t.textMuted}
                value={newAssignWeight}
                onChangeText={setNewAssignWeight}
              />
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: t.inputBg,
                    borderColor: t.inputBorder,
                    color: t.textPrimary,
                  },
                ]}
                keyboardType="number-pad"
                placeholder="Max Marks (100)"
                placeholderTextColor={t.textMuted}
                value={newAssignMaxMarks}
                onChangeText={(v) => setNewAssignMaxMarks(v.replace(/[^0-9]/g, ''))}
              />
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAssignModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: t.indigoSolid }]}
                onPress={handlePushAssignment}
              >
                <Text style={styles.modalPrimaryText}>Push Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    paddingTop: 46,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  portalKicker: { fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  portalTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  activeTargetBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  activeTargetText: { fontSize: 11, fontWeight: '800' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 115, gap: 15 },

  titleSection: { gap: 3 },
  pageTitle: { fontSize: 23, fontWeight: '800', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 12 },

  filterGroup: { gap: 6 },
  filterKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  subjectFilterStrip: { gap: 8, paddingVertical: 2 },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  subjectChipCode: { fontSize: 12, fontWeight: '700' },
  subjectYearPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  subjectYearText: { fontSize: 10, fontWeight: '800' },

  bentoGrid: { flexDirection: 'row', gap: 12 },
  bentoCard: {
    flex: 1,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
  },
  bentoIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  bentoTitle: { fontSize: 15, fontWeight: '700', lineHeight: 20 },
  bentoSub: { fontSize: 11, marginTop: 2 },
  bentoFooter: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, gap: 8 },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  targetLabel: { fontSize: 11, fontWeight: '500' },
  codeChipPrimary: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  codeChipPrimaryText: { fontSize: 10, fontWeight: '800' },
  bentoPrimaryBtn: {
    height: 36,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bentoSecondaryBtn: {
    height: 36,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bentoBtnText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },

  categoryStrip: { gap: 8, paddingVertical: 2 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryChipText: { fontSize: 12, fontWeight: '600' },

  sectionBlock: { gap: 10 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  sectionSubMuted: { fontSize: 11, fontWeight: '600' },

  emptyBox: { borderRadius: 16, padding: 16, borderWidth: 1, alignItems: 'center' },
  emptyBoxText: { fontSize: 12, textAlign: 'center' },

  materialCard: { borderRadius: 18, padding: 14, borderWidth: 1 },
  materialTop: { flexDirection: 'row', gap: 12 },
  pdfIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  materialCourse: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  newTodayPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  newTodayText: { fontSize: 10, fontWeight: '800' },
  materialTitle: { fontSize: 14, fontWeight: '700', marginTop: 3 },
  materialSub: { fontSize: 11, marginTop: 3 },
  materialFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  downloadStats: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  downloadText: { fontSize: 11 },
  downloadBold: { fontWeight: '800' },
  viewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  viewsBtnText: { fontSize: 11, fontWeight: '700' },

  assignmentCard: { borderRadius: 20, padding: 15, borderWidth: 1, gap: 11 },
  assignTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  assignTitle: { fontSize: 15, fontWeight: '800', marginTop: 6, lineHeight: 20 },
  weightBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignItems: 'flex-end',
  },
  weightLabel: { fontSize: 9, fontWeight: '800' },
  weightVal: { fontSize: 12, fontWeight: '800', marginTop: 1 },
  dueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
  },
  dueBannerText: { fontSize: 11, fontWeight: '700' },
  progressCard: { borderRadius: 14, padding: 12, gap: 7 },
  progressTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressSubmitted: { fontSize: 12, fontWeight: '700' },
  progressPct: { fontSize: 12, fontWeight: '800' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  progressLegendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  legendText: { fontSize: 11, fontWeight: '500' },
  avgText: { fontSize: 11, fontWeight: '800' },
  assignBtnRow: { flexDirection: 'row', gap: 8 },
  gradeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  gradeBtnText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  reminderBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reminderBtnText: { fontSize: 11, fontWeight: '700' },

  // Modals
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 18 },
  modalCard: { borderRadius: 22, padding: 20 },
  reviewModalCard: { borderRadius: 22, padding: 18, maxHeight: '86%' },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  closeCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7, marginBottom: 2 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 4, marginBottom: 14 },
  formatRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  formatChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  formatChipText: { fontSize: 12, fontWeight: '800' },
  dualInputsRow: { flexDirection: 'row', gap: 8 },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16 },
  modalCancelText: { fontWeight: '700' },
  modalPrimaryBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12 },
  modalPrimaryText: { color: '#FFFFFF', fontWeight: '700' },

  reviewFilterRow: { gap: 7, paddingBottom: 10 },
  reviewFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  reviewFilterText: { fontSize: 11, fontWeight: '700' },
  reviewList: { maxHeight: 350 },
  submissionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 9,
    gap: 7,
  },
  submissionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  submissionName: { fontSize: 14, fontWeight: '700' },
  submissionRoll: { fontSize: 11, marginTop: 1 },
  subStatusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  subStatusText: { fontSize: 11, fontWeight: '800' },
  fileAttachmentRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  fileAttachmentText: { fontSize: 11, fontWeight: '700' },
  remarkText: { fontSize: 12, lineHeight: 17 },
  submissionActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 2 },
  subActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  subActionText: { fontSize: 11, fontWeight: '700' },

  inlineGradeBox: { gap: 8, marginTop: 4 },
  inlineMarksRow: { flexDirection: 'row', gap: 8 },
  marksInput: {
    width: 78,
    height: 38,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  remarkInput: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    fontSize: 12,
  },
  inlineGradeActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  inlineCancelBtn: { paddingVertical: 7, paddingHorizontal: 10 },
  inlineCancelText: { fontSize: 12, fontWeight: '700' },
  inlineSaveBtn: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 9 },
  inlineSaveText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  reviewFooter: { borderTopWidth: 1, paddingTop: 12, marginTop: 8 },
  toggleCloseBtn: {
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleCloseText: { fontSize: 12, fontWeight: '700' },
});