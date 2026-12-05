import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { getTeacherColors } from '../../lib/teacherTheme';
import TeacherBottomNav from '../../components/TeacherBottomNav';
import {
  STUDENT_DIRECTORY,
  YEAR3_ALL_SUBJECT_CODES,
  SUBJECT_LABELS,
  ClassStudentDetail,
  TeacherSessionContext,
  DEFAULT_SUBJECTS,
  getStudentOverallStat,
  getStudentSubjectStat,
  loadTeacherContext,
} from '../../lib/teacherData';
import {
  getActiveSemesterConfig,
  getSemesterDurationText,
  DEFAULT_SEMESTER_CONFIGS,
  SemesterConfig,
} from '../../lib/semesterStore';
import {
  getAllStudentPoints,
  awardActivityPoints,
} from '../../lib/activityPointsStore';
import {
  getAttendanceMatrix,
  sendShortageWarning,
} from '../../lib/attendanceStore';

type RosterFilter = 'All' | 'Shortage' | 'Device Issue';

const POINT_PRESETS = [5, 10, 15, 20];
const REASON_PRESETS = ['NCC / NSS', 'Hackathon', 'Sports', 'Workshop', 'Volunteering'];

export default function ClassTeacherHubScreen() {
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

  const [activeSem, setActiveSem] = useState<SemesterConfig>(DEFAULT_SEMESTER_CONFIGS[5]);

  const [students, setStudents] = useState<ClassStudentDetail[]>(STUDENT_DIRECTORY);
  const [studentPointsMap, setStudentPointsMap] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('All');

  // Detailed Student Info Modal
  const [detailStudent, setDetailStudent] = useState<ClassStudentDetail | null>(null);

  // Activity Points Modal
  const [pointsModalVisible, setPointsModalVisible] = useState(false);
  const [pointsStudentSearch, setPointsStudentSearch] = useState('');
  const [selectedStudentForPts, setSelectedStudentForPts] = useState<ClassStudentDetail | null>(
    null
  );
  const [pointsInput, setPointsInput] = useState('10');
  const [reasonInput, setReasonInput] = useState('');
  const [submittingPoints, setSubmittingPoints] = useState(false);

  const loadData = useCallback(async () => {
    const [ctx, pts, matrix, semCfg] = await Promise.all([
      loadTeacherContext(),
      getAllStudentPoints(),
      getAttendanceMatrix(),
      getActiveSemesterConfig(),
    ]);
    setTeacher(ctx);
    setStudentPointsMap(pts);
    setActiveSem(semCfg);
    setStudents((prev) =>
      prev.map((s) =>
        matrix[s.id]
          ? { ...s, subjectAttendance: { ...s.subjectAttendance, ...matrix[s.id] } }
          : s
      )
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Filter directory to the Class Teacher's assigned class
  const classStudents = students.filter((s) => s.year === teacher.classYear);

  // Class-wide overall attendance across all subjects
  const classStats = classStudents.map((s) => ({
    student: s,
    overall: getStudentOverallStat(s),
  }));

  const overallClassAvg =
    classStats.length > 0
      ? (
          classStats.reduce((sum, item) => sum + item.overall.pct, 0) / classStats.length
        ).toFixed(1)
      : '0.0';

  const shortageList = classStats.filter((item) => item.overall.pct < 75);
  const safeCount = classStats.length - shortageList.length;

  // Subject-wise averages across the class
  const subjectAverages = YEAR3_ALL_SUBJECT_CODES.map((code) => {
    const pcts = classStudents.map((s) => getStudentSubjectStat(s, code).pct);
    const avg =
      pcts.length > 0 ? (pcts.reduce((a, b) => a + b, 0) / pcts.length).toFixed(0) : '0';
    return { code, label: SUBJECT_LABELS[code] || code, avg: Number(avg) };
  });

  const filteredClassRoster = classStats.filter(({ student, overall }) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.rollNo.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (rosterFilter === 'Shortage') return overall.pct < 75;
    if (rosterFilter === 'Device Issue') return !student.deviceBound;
    return true;
  });

  const openPointsModal = (preselected?: ClassStudentDetail) => {
    setSelectedStudentForPts(preselected || classStudents[0] || null);
    setPointsStudentSearch('');
    setPointsInput('10');
    setReasonInput('');
    setPointsModalVisible(true);
  };

  const handleAwardPoints = async () => {
    if (!selectedStudentForPts) {
      Alert.alert('Select Student', 'Choose a student first.');
      return;
    }
    const numericPoints = parseInt(pointsInput, 10);
    if (isNaN(numericPoints) || numericPoints <= 0) {
      Alert.alert('Invalid Points', 'Enter a positive number of points.');
      return;
    }
    const cleanReason = reasonInput.trim();
    if (!cleanReason) {
      Alert.alert('Reason Required', 'Select a tag or enter a reason for awarding these points.');
      return;
    }

    setSubmittingPoints(true);
    try {
      const { newTotal } = await awardActivityPoints({
        rollNo: selectedStudentForPts.rollNo,
        studentName: selectedStudentForPts.name,
        points: numericPoints,
        reason: cleanReason,
        awardedBy: teacher.fullName,
      });
      setStudentPointsMap((prev) => ({
        ...prev,
        [selectedStudentForPts.rollNo]: newTotal,
      }));
      setPointsModalVisible(false);
      Alert.alert(
        'Activity Points Awarded',
        `+${numericPoints} pts credited to ${selectedStudentForPts.name} (${selectedStudentForPts.rollNo}).\nReason: ${cleanReason}\nNew Total: ${newTotal} pts`
      );
    } catch {
      Alert.alert('Error', 'Could not save activity points.');
    } finally {
      setSubmittingPoints(false);
    }
  };

  const handleWarnStudent = async (
    student: ClassStudentDetail,
    overall: { pct: number; neededFor75: number }
  ) => {
    await sendShortageWarning({
      studentId: student.id,
      rollNo: student.rollNo,
      subjectCode: 'ALL',
      message: `Your overall attendance is ${overall.pct}% across all subjects. Attend the next ${overall.neededFor75} consecutive classes to reach 75%.`,
      sentBy: teacher.fullName,
    });
    Alert.alert(
      'Warning Sent',
      `Attendance warning notice synced to ${student.name} (${overall.pct}%).`
    );
  };

  const handleBulkWarn = async () => {
    if (shortageList.length === 0) {
      Alert.alert('All Clear', 'No students are currently below the 75% overall cutoff.');
      return;
    }
    for (const { student, overall } of shortageList) {
      await sendShortageWarning({
        studentId: student.id,
        rollNo: student.rollNo,
        subjectCode: 'ALL',
        message: `Your overall attendance is ${overall.pct}% (below the 75% cutoff). Attend the next ${overall.neededFor75} consecutive classes. Parents have been notified.`,
        sentBy: teacher.fullName,
      });
    }
    Alert.alert(
      'Bulk Warnings Dispatched',
      `Overall shortage notices synced to ${shortageList.length} students and their registered parents.`
    );
  };

  const handleCallParent = (student: ClassStudentDetail) => {
    Alert.alert(
      'Inform Parent',
      `${student.parentName} (Guardian of ${student.name})\nPhone: ${student.parentPhone}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Shortage SMS',
          onPress: () =>
            Alert.alert('Parent Notified', `Shortage alert dispatched to ${student.parentName}.`),
        },
        {
          text: 'Call Now',
          onPress: () => Linking.openURL(`tel:${student.parentPhone.replace(/\s+/g, '')}`),
        },
      ]
    );
  };

  const handleToggleDeviceLock = (studentId: string) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              deviceBound: !s.deviceBound,
              deviceId: !s.deviceBound ? `REBOUND-${s.rollShort}X` : 'Reset Pending (Admin)',
            }
          : s
      )
    );
    setDetailStudent((prev) =>
      prev && prev.id === studentId
        ? {
            ...prev,
            deviceBound: !prev.deviceBound,
            deviceId: !prev.deviceBound ? `REBOUND-${prev.rollShort}X` : 'Reset Pending (Admin)',
          }
        : prev
    );
  };

  // Guard if a non-Class Teacher reaches this route directly
  if (!teacher.isClassTeacher) {
    return (
      <View style={[styles.restrictedWrap, { backgroundColor: t.bg }]}>
        <MaterialCommunityIcons name="shield-lock-outline" size={44} color={t.textMuted} />
        <Text style={[styles.restrictedTitle, { color: t.textPrimary }]}>
          Class Teacher Access Only
        </Text>
        <Text style={[styles.restrictedSub, { color: t.textSecondary }]}>
          This management hub is only enabled for assigned Class Teachers.
        </Text>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: t.brandSolid }]}
          onPress={() => router.replace('/teacher')}
        >
          <Text style={styles.backBtnText}>Return to Schedule</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const parsedInputPoints = parseInt(pointsInput, 10);
  const previewAdd = isNaN(parsedInputPoints) || parsedInputPoints < 0 ? 0 : parsedInputPoints;
  const selectedCurrentPts = selectedStudentForPts
    ? studentPointsMap[selectedStudentForPts.rollNo] ?? 60
    : 0;
  const trimmedReason = reasonInput.trim();
  const canAward =
    !!selectedStudentForPts && previewAdd > 0 && trimmedReason.length > 0 && !submittingPoints;

  const pickerStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(pointsStudentSearch.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(pointsStudentSearch.toLowerCase())
  );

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
            <Text style={[styles.portalKicker, { color: t.warningText }]}>
              CLASS TEACHER HUB
            </Text>
            <Text style={[styles.portalTitle, { color: t.textPrimary }]}>
              {teacher.classYear} • {teacher.classSection}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.headerChatBtn, { backgroundColor: t.brandSoftBg }]}
          onPress={() => router.push('/teacher/chat')}
        >
          <Feather name="message-circle" size={16} color={t.brandText} />
          <Text style={[styles.headerChatText, { color: t.brandText }]}>Class Group</Text>
        </TouchableOpacity>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ==================== SEMESTER WINDOW PILL ==================== */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: t.cardBg,
            borderColor: t.cardBorder,
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Feather name="calendar" size={13} color={t.brandText} />
          <Text style={{ fontSize: 11, fontWeight: '700', color: t.textSecondary }}>
            Sem {activeSem.sem} • {getSemesterDurationText(activeSem)}
          </Text>
        </View>

        {/* 1. OVERALL CLASS ATTENDANCE HERO (ALL SUBJECTS) */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: t.brandHeroBg,
              elevation: isDark ? 0 : 5,
              borderWidth: isDark ? 1 : 0,
              borderColor: t.brandSoftBorder,
            },
          ]}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroLabelRow}>
              <MaterialCommunityIcons name="account-school" size={15} color="#82F9C1" />
              <Text style={styles.heroKicker}>OVERALL CLASS ATTENDANCE • ALL SUBJECTS</Text>
            </View>
          </View>

          <View style={styles.heroMainRow}>
            <View>
              <Text style={styles.heroPercent}>
                {overallClassAvg}
                <Text style={styles.heroPercentSym}>%</Text>
              </Text>
              <Text style={styles.heroSubLabel}>
                {classStudents.length} Students • 75% University Cutoff
              </Text>
            </View>
            <View style={styles.heroRatioBox}>
              <Text style={styles.heroRatioNum}>
                {safeCount}/{classStudents.length}
              </Text>
              <Text style={styles.heroRatioLabel}>Safe</Text>
            </View>
          </View>

          {/* Subject-wise Health Pills */}
          <View style={styles.subjectHealthStrip}>
            {subjectAverages.map((sub) => (
              <View key={sub.code} style={styles.subjectHealthPill}>
                <Text style={styles.subjectHealthCode}>{sub.code}</Text>
                <Text style={styles.subjectHealthVal}>{sub.avg}%</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 2. CLASS TEACHER ACTIVITY POINTS CARD (MOVED FROM COURSES) */}
        <View
          style={[
            styles.activityCard,
            { backgroundColor: t.cardBg, borderColor: t.cardBorder, elevation: isDark ? 0 : 2 },
          ]}
        >
          <View style={styles.activityCardTop}>
            <View style={[styles.activityIconBox, { backgroundColor: t.warningSoftBg }]}>
              <Feather name="zap" size={20} color={t.warningText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.activityTitle, { color: t.textPrimary }]}>
                Award Activity Points
              </Text>
              <Text style={[styles.activitySub, { color: t.textSecondary }]}>
                Credit points with mandatory reason — syncs live to student dashboard
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.86}
            style={[styles.awardBtn, { backgroundColor: t.warningSolid }]}
            onPress={() => openPointsModal()}
          >
            <Feather name="award" size={15} color="#FFFFFF" />
            <Text style={styles.awardBtnText}>Select Student & Award Points</Text>
          </TouchableOpacity>
        </View>

        {/* 3. OVERALL SHORTAGE ACTION CENTER (STUDENTS & PARENTS) */}
        <View
          style={[
            styles.shortageBanner,
            { backgroundColor: t.cardBg, borderColor: t.dangerSoftBorder },
          ]}
        >
          <View style={styles.shortageHeader}>
            <View style={[styles.shortageIcon, { backgroundColor: t.dangerSoftBg }]}>
              <Feather name="alert-triangle" size={18} color={t.dangerText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.shortageTitle, { color: t.textPrimary }]}>
                Class Shortage Action ({shortageList.length} Students &lt; 75%)
              </Text>
              <Text style={[styles.shortageDesc, { color: t.textSecondary }]}>
                Calculated across all {YEAR3_ALL_SUBJECT_CODES.length} semester subjects
              </Text>
            </View>
          </View>

          {shortageList.map(({ student, overall }) => (
            <View
              key={student.id}
              style={[
                styles.shortageRow,
                { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
              ]}
            >
              <View style={styles.shortageStudentTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.shortageName, { color: t.textPrimary }]}>
                    {student.name}{' '}
                    <Text style={[styles.shortageRoll, { color: t.textMuted }]}>
                      ({student.rollNo})
                    </Text>
                  </Text>
                  <Text style={[styles.shortageMeta, { color: t.textSecondary }]}>
                    <Text style={{ color: t.dangerText, fontWeight: '800' }}>{overall.pct}%</Text> •
                    Needs {overall.neededFor75} consecutive classes
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDetailStudent(student)}>
                  <Text style={[styles.inspectLink, { color: t.indigoText }]}>Details</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.shortageActionsRow}>
                <TouchableOpacity
                  style={[styles.actionMiniNeutral, { backgroundColor: t.cardBg, borderColor: t.cardBorder }]}
                  onPress={() => handleWarnStudent(student, overall)}
                >
                  <Feather name="bell" size={13} color={t.brandText} />
                  <Text style={[styles.actionMiniText, { color: t.textPrimary }]}>
                    Warn Student
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionMiniDanger,
                    { backgroundColor: t.dangerSoftBg, borderColor: t.dangerSoftBorder },
                  ]}
                  onPress={() => handleCallParent(student)}
                >
                  <Feather name="phone" size={13} color={t.dangerText} />
                  <Text style={[styles.actionMiniDangerText, { color: t.dangerText }]}>
                    Inform Parent
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <TouchableOpacity
            activeOpacity={0.86}
            style={[
              styles.bulkWarnBtn,
              { backgroundColor: t.dangerSolid, opacity: shortageList.length === 0 ? 0.5 : 1 },
            ]}
            onPress={handleBulkWarn}
          >
            <MaterialCommunityIcons name="bullhorn-outline" size={17} color="#FFFFFF" />
            <Text style={styles.bulkWarnBtnText}>
              Notify All {shortageList.length} Students & Parents
            </Text>
          </TouchableOpacity>
        </View>

        {/* 4. FULL CLASS STUDENT DIRECTORY & MANAGEMENT */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: t.textPrimary }]}>
              Manage Class Students ({classStudents.length})
            </Text>
            <Text style={[styles.sectionSubMuted, { color: t.textMuted }]}>Tap for full info</Text>
          </View>

          <View
            style={[
              styles.searchBox,
              { backgroundColor: t.cardBg, borderColor: t.cardBorder },
            ]}
          >
            <Feather name="search" size={16} color={t.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: t.textPrimary }]}
              placeholder="Search student name or roll no..."
              placeholderTextColor={t.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <View style={styles.filterRow}>
            {(['All', 'Shortage', 'Device Issue'] as RosterFilter[]).map((f) => {
              const active = rosterFilter === f;
              return (
                <TouchableOpacity
                  key={f}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? t.brandSolid : t.cardBg,
                      borderColor: active ? t.brandSolid : t.cardBorder,
                    },
                  ]}
                  onPress={() => setRosterFilter(f)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? '#FFFFFF' : t.textSecondary },
                    ]}
                  >
                    {f}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {filteredClassRoster.map(({ student, overall }) => {
            const pts = studentPointsMap[student.rollNo] ?? 60;
            const isRisk = overall.pct < 75;
            return (
              <TouchableOpacity
                key={student.id}
                activeOpacity={0.82}
                style={[
                  styles.rosterCard,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
                onPress={() => setDetailStudent(student)}
              >
                <View style={styles.rosterLeft}>
                  <View
                    style={[
                      styles.rosterAvatar,
                      { backgroundColor: isRisk ? t.dangerSoftBg : t.brandSoftBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rosterAvatarText,
                        { color: isRisk ? t.dangerText : t.brandText },
                      ]}
                    >
                      {student.initials}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.rosterNameRow}>
                      <Text style={[styles.rosterName, { color: t.textPrimary }]}>
                        {student.name}
                      </Text>
                      {!student.deviceBound && (
                        <View style={[styles.deviceWarnPill, { backgroundColor: t.warningSoftBg }]}>
                          <Text style={[styles.deviceWarnText, { color: t.warningText }]}>
                            Unbound
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.rosterMeta, { color: t.textMuted }]}>
                      {student.rollNo} • {pts} Activity Pts
                    </Text>
                  </View>
                </View>

                <View style={styles.rosterRight}>
                  <Text
                    style={[
                      styles.rosterPct,
                      { color: isRisk ? t.dangerText : t.brandText },
                    ]}
                  >
                    {overall.pct}%
                  </Text>
                  <Feather name="chevron-right" size={16} color={t.textMuted} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <TeacherBottomNav activeTab="my-class" isClassTeacher={teacher.isClassTeacher} />

      {/* ==================== DETAILED STUDENT INFO & MANAGE MODAL ==================== */}
      <Modal
        visible={!!detailStudent}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailStudent(null)}
      >
        {detailStudent && (
          <View style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
              ]}
            >
              <View style={styles.modalHeaderRow}>
                <View style={styles.detailHeaderIdentity}>
                  <View style={[styles.rosterAvatar, { backgroundColor: t.brandSoftBg }]}>
                    <Text style={[styles.rosterAvatarText, { color: t.brandText }]}>
                      {detailStudent.initials}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
                      {detailStudent.name}
                    </Text>
                    <Text style={[styles.modalSub, { color: t.textSecondary, marginBottom: 0 }]}>
                      {detailStudent.rollNo} • {detailStudent.year} {detailStudent.section}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.closeCircle, { backgroundColor: t.surfaceSoft }]}
                  onPress={() => setDetailStudent(null)}
                >
                  <Feather name="x" size={16} color={t.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                {/* Summary Chips */}
                <View style={styles.detailStatRow}>
                  <View style={[styles.detailStatBox, { backgroundColor: t.surfaceSoft }]}>
                    <Text style={[styles.detailStatLabel, { color: t.textMuted }]}>Overall</Text>
                    <Text
                      style={[
                        styles.detailStatVal,
                        {
                          color:
                            getStudentOverallStat(detailStudent).pct < 75
                              ? t.dangerText
                              : t.brandText,
                        },
                      ]}
                    >
                      {getStudentOverallStat(detailStudent).pct}%
                    </Text>
                  </View>
                  <View style={[styles.detailStatBox, { backgroundColor: t.surfaceSoft }]}>
                    <Text style={[styles.detailStatLabel, { color: t.textMuted }]}>
                      Activity Pts
                    </Text>
                    <Text style={[styles.detailStatVal, { color: t.warningText }]}>
                      {studentPointsMap[detailStudent.rollNo] ?? 60}
                    </Text>
                  </View>
                  <View style={[styles.detailStatBox, { backgroundColor: t.surfaceSoft }]}>
                    <Text style={[styles.detailStatLabel, { color: t.textMuted }]}>Device</Text>
                    <Text
                      style={[
                        styles.detailStatVal,
                        {
                          fontSize: 12,
                          color: detailStudent.deviceBound ? t.brandText : t.dangerText,
                        },
                      ]}
                    >
                      {detailStudent.deviceBound ? 'Locked' : 'Unbound'}
                    </Text>
                  </View>
                </View>

                {/* All-Subject Breakdown */}
                <Text style={[styles.detailSectionTitle, { color: t.textPrimary }]}>
                  Attendance Across All Subjects
                </Text>
                <View style={styles.subjectBreakdownList}>
                  {YEAR3_ALL_SUBJECT_CODES.map((code) => {
                    const st = getStudentSubjectStat(detailStudent, code);
                    const low = st.pct < 75;
                    return (
                      <View
                        key={code}
                        style={[
                          styles.subjectBreakdownRow,
                          { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.subjectBreakName, { color: t.textPrimary }]}>
                            {code} • {SUBJECT_LABELS[code]}
                          </Text>
                          <Text style={[styles.subjectBreakMeta, { color: t.textMuted }]}>
                            {st.attended} / {st.total} classes attended
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.subjectBreakPct,
                            { color: low ? t.dangerText : t.brandText },
                          ]}
                        >
                          {st.pct}%
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Contact & Bound Device */}
                <Text style={[styles.detailSectionTitle, { color: t.textPrimary }]}>
                  Guardian & Device Info
                </Text>
                <View
                  style={[
                    styles.infoBlock,
                    { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                  ]}
                >
                  <Text style={[styles.infoLine, { color: t.textSecondary }]}>
                    Email: <Text style={{ color: t.textPrimary }}>{detailStudent.email}</Text>
                  </Text>
                  <Text style={[styles.infoLine, { color: t.textSecondary }]}>
                    Parent:{' '}
                    <Text style={{ color: t.textPrimary }}>
                      {detailStudent.parentName} ({detailStudent.parentPhone})
                    </Text>
                  </Text>
                  <Text style={[styles.infoLine, { color: t.textSecondary }]}>
                    Bound UUID:{' '}
                    <Text style={{ color: t.textPrimary, fontFamily: 'monospace' }}>
                      {detailStudent.deviceId}
                    </Text>
                  </Text>
                </View>
              </ScrollView>

              {/* Quick Management Actions */}
              <View style={styles.detailActionGrid}>
                <TouchableOpacity
                  style={[styles.detailActionBtn, { backgroundColor: t.warningSolid }]}
                  onPress={() => {
                    const target = detailStudent;
                    setDetailStudent(null);
                    openPointsModal(target);
                  }}
                >
                  <Feather name="award" size={14} color="#FFFFFF" />
                  <Text style={styles.detailActionBtnText}>+ Activity Pts</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.detailActionBtn, { backgroundColor: t.dangerSolid }]}
                  onPress={() => handleCallParent(detailStudent)}
                >
                  <Feather name="phone" size={14} color="#FFFFFF" />
                  <Text style={styles.detailActionBtnText}>Inform Parent</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.deviceFlagBtn,
                  { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                ]}
                onPress={() => handleToggleDeviceLock(detailStudent.id)}
              >
                <Feather name="smartphone" size={14} color={t.textSecondary} />
                <Text style={[styles.deviceFlagText, { color: t.textPrimary }]}>
                  {detailStudent.deviceBound
                    ? 'Flag Device Reset Request for Admin'
                    : 'Mark Device Re-bound'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>

      {/* ==================== AWARD ACTIVITY POINTS MODAL ==================== */}
      <Modal
        visible={pointsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPointsModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}
        >
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
                  Award Activity Points
                </Text>
                <Text style={[styles.modalSub, { color: t.textSecondary, marginBottom: 0 }]}>
                  Select student, points, and mandatory reason
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.closeCircle, { backgroundColor: t.surfaceSoft }]}
                onPress={() => setPointsModalVisible(false)}
              >
                <Feather name="x" size={16} color={t.textSecondary} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.studentSearchBox,
                { backgroundColor: t.inputBg, borderColor: t.inputBorder },
              ]}
            >
              <Feather name="search" size={15} color={t.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: t.textPrimary }]}
                placeholder="Search student..."
                placeholderTextColor={t.textMuted}
                value={pointsStudentSearch}
                onChangeText={setPointsStudentSearch}
              />
            </View>

            <ScrollView style={styles.studentPickerList} showsVerticalScrollIndicator={false}>
              {pickerStudents.map((student) => {
                const isSelected = selectedStudentForPts?.rollNo === student.rollNo;
                const currentPts = studentPointsMap[student.rollNo] ?? 60;
                return (
                  <TouchableOpacity
                    key={student.rollNo}
                    style={[
                      styles.studentPickerRow,
                      {
                        backgroundColor: isSelected ? t.brandSoftBg : t.surfaceSoft,
                        borderColor: isSelected ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setSelectedStudentForPts(student)}
                  >
                    <View>
                      <Text style={[styles.pickerName, { color: t.textPrimary }]}>
                        {student.name}
                      </Text>
                      <Text style={[styles.pickerRoll, { color: t.textMuted }]}>
                        {student.rollNo}
                      </Text>
                    </View>
                    <Text style={[styles.pickerPts, { color: t.brandText }]}>{currentPts} pts</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Points to Add</Text>
            <View style={styles.presetRow}>
              {POINT_PRESETS.map((val) => {
                const active = pointsInput === String(val);
                return (
                  <TouchableOpacity
                    key={val}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: active ? t.warningSolid : t.surfaceSoft,
                        borderColor: active ? t.warningSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setPointsInput(String(val))}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        { color: active ? '#FFFFFF' : t.textPrimary },
                      ]}
                    >
                      +{val}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TextInput
                style={[
                  styles.customPtsInput,
                  { backgroundColor: t.inputBg, borderColor: t.inputBorder, color: t.textPrimary },
                ]}
                keyboardType="number-pad"
                placeholder="Custom"
                placeholderTextColor={t.textMuted}
                value={pointsInput}
                onChangeText={(txt) => setPointsInput(txt.replace(/[^0-9]/g, ''))}
                maxLength={3}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>
              Reason <Text style={{ color: t.dangerText }}>*</Text>
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.reasonChipsRow}
            >
              {REASON_PRESETS.map((tag) => {
                const active = trimmedReason.toLowerCase() === tag.toLowerCase();
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[
                      styles.reasonChip,
                      {
                        backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                        borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setReasonInput(tag)}
                  >
                    <Text
                      style={[
                        styles.reasonChipText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: t.inputBg,
                  borderColor: trimmedReason ? t.brandSolid : t.inputBorder,
                  color: t.textPrimary,
                  marginBottom: 10,
                },
              ]}
              placeholder="Enter reason (e.g. NCC Drive, State Hackathon)"
              placeholderTextColor={t.textMuted}
              value={reasonInput}
              onChangeText={setReasonInput}
            />

            {selectedStudentForPts && (
              <View
                style={[
                  styles.previewStrip,
                  { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                ]}
              >
                <Text style={[styles.previewText, { color: t.textSecondary }]}>
                  {selectedStudentForPts.name}: {selectedCurrentPts} →{' '}
                  <Text style={{ color: t.brandText, fontWeight: '800' }}>
                    {selectedCurrentPts + previewAdd} pts
                  </Text>
                </Text>
                <Text
                  style={[
                    styles.previewSub,
                    { color: trimmedReason ? t.textSecondary : t.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {trimmedReason ? `Reason: ${trimmedReason}` : 'Reason required to award'}
                </Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPointsModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalPrimaryBtn,
                  { backgroundColor: t.warningSolid, opacity: canAward ? 1 : 0.45 },
                ]}
                disabled={!canAward}
                onPress={handleAwardPoints}
              >
                <Text style={styles.modalPrimaryText}>
                  {submittingPoints ? 'Saving...' : 'Award Points'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  restrictedWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    gap: 10,
  },
  restrictedTitle: { fontSize: 19, fontWeight: '800' },
  restrictedSub: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  backBtn: { marginTop: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  backBtnText: { color: '#FFFFFF', fontWeight: '700' },

  header: {
    paddingTop: 46,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  portalKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  portalTitle: { fontSize: 18, fontWeight: '800' },
  headerChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
  },
  headerChatText: { fontSize: 11, fontWeight: '800' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 110, gap: 14 },

  heroCard: {
    borderRadius: 24,
    padding: 18,
    gap: 12,
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroKicker: { fontSize: 10, fontWeight: '800', color: '#82F9C1', letterSpacing: 0.7 },
  heroMainRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPercent: { fontSize: 36, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1 },
  heroPercentSym: { fontSize: 20, fontWeight: '700', color: '#82F9C1' },
  heroSubLabel: { fontSize: 12, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  heroRatioBox: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  heroRatioNum: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  heroRatioLabel: { fontSize: 10, fontWeight: '700', color: '#82F9C1' },
  subjectHealthStrip: { flexDirection: 'row', gap: 6 },
  subjectHealthPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  subjectHealthCode: { fontSize: 10, fontWeight: '700', color: '#82F9C1' },
  subjectHealthVal: { fontSize: 13, fontWeight: '800', color: '#FFFFFF', marginTop: 1 },

  activityCard: { borderRadius: 20, padding: 15, borderWidth: 1, gap: 12 },
  activityCardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  activityIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityTitle: { fontSize: 15, fontWeight: '800' },
  activitySub: { fontSize: 11, marginTop: 2 },
  awardBtn: {
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  awardBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

  shortageBanner: { borderRadius: 20, padding: 15, borderWidth: 1, gap: 10 },
  shortageHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shortageIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortageTitle: { fontSize: 15, fontWeight: '800' },
  shortageDesc: { fontSize: 11, marginTop: 2 },
  shortageRow: { borderRadius: 14, padding: 11, borderWidth: 1, gap: 8 },
  shortageStudentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shortageName: { fontSize: 13, fontWeight: '700' },
  shortageRoll: { fontSize: 11, fontWeight: '500' },
  shortageMeta: { fontSize: 11, marginTop: 2 },
  inspectLink: { fontSize: 12, fontWeight: '800' },
  shortageActionsRow: { flexDirection: 'row', gap: 8 },
  actionMiniNeutral: {
    flex: 1,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  actionMiniText: { fontSize: 11, fontWeight: '700' },
  actionMiniDanger: {
    flex: 1,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  actionMiniDangerText: { fontSize: 11, fontWeight: '700' },
  bulkWarnBtn: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  bulkWarnBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  sectionBlock: { gap: 10 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  sectionSubMuted: { fontSize: 11, fontWeight: '600' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 11, fontWeight: '700' },

  rosterCard: {
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rosterLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rosterAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rosterAvatarText: { fontSize: 14, fontWeight: '800' },
  rosterNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rosterName: { fontSize: 14, fontWeight: '700' },
  deviceWarnPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  deviceWarnText: { fontSize: 9, fontWeight: '800' },
  rosterMeta: { fontSize: 11, marginTop: 2 },
  rosterRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rosterPct: { fontSize: 14, fontWeight: '800' },

  // Modals
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 22, padding: 20 },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  detailHeaderIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  closeCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 3, marginBottom: 12 },

  detailStatRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  detailStatBox: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  detailStatLabel: { fontSize: 10, fontWeight: '700' },
  detailStatVal: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  detailSectionTitle: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
  subjectBreakdownList: { gap: 7, marginBottom: 14 },
  subjectBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  subjectBreakName: { fontSize: 12, fontWeight: '700' },
  subjectBreakMeta: { fontSize: 11, marginTop: 1 },
  subjectBreakPct: { fontSize: 13, fontWeight: '800' },
  infoBlock: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6, marginBottom: 14 },
  infoLine: { fontSize: 12, fontWeight: '500' },
  detailActionGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  detailActionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  detailActionBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  deviceFlagBtn: {
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deviceFlagText: { fontSize: 12, fontWeight: '700' },

  studentSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
    marginBottom: 8,
  },
  studentPickerList: { maxHeight: 140, marginBottom: 10 },
  studentPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 11,
    padding: 9,
    marginBottom: 6,
  },
  pickerName: { fontSize: 13, fontWeight: '700' },
  pickerRoll: { fontSize: 11 },
  pickerPts: { fontSize: 12, fontWeight: '800' },
  fieldLabel: { fontSize: 11, fontWeight: '700', marginBottom: 6 },
  presetRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  presetChip: {
    paddingHorizontal: 11,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipText: { fontSize: 12, fontWeight: '800' },
  customPtsInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  reasonChipsRow: { gap: 6, paddingBottom: 8 },
  reasonChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  reasonChipText: { fontSize: 11, fontWeight: '700' },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13,
  },
  previewStrip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 10,
    alignItems: 'center',
    gap: 2,
  },
  previewText: { fontSize: 12, fontWeight: '600' },
  previewSub: { fontSize: 11, fontWeight: '500' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16 },
  modalCancelText: { fontWeight: '700' },
  modalPrimaryBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12 },
  modalPrimaryText: { color: '#FFFFFF', fontWeight: '700' },
});