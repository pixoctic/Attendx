import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { getTeacherColors } from '../../lib/teacherTheme';
import TeacherBottomNav from '../../components/TeacherBottomNav';
import {
  DEFAULT_SUBJECTS,
  STUDENT_DIRECTORY,
  YEARS,
  YearKey,
  TeacherSessionContext,
  loadTeacherContext,
  calcPct,
} from '../../lib/teacherData';
import {
  getActiveSemesterConfig,
  getSemesterDurationText,
  DEFAULT_SEMESTER_CONFIGS,
  SemesterConfig,
} from '../../lib/semesterStore';
import {
  AttendanceMatrix,
  AttendanceStatus,
  getAttendanceMatrix,
  getSessionOverrides,
  commitSubjectLedgerOverrides,
  sendShortageWarning,
} from '../../lib/attendanceStore';

type FilterType = 'All' | 'Absent' | 'Present' | 'Late';
type YearFilter = 'All Years' | YearKey;

const CALENDAR_DAYS = [
  { day: 'MON', date: '21', type: 'regular' },
  { day: 'TUE', date: '22', type: 'regular' },
  { day: 'WED', date: '23', type: 'regular' },
  { day: 'THU', date: '24', type: 'low' },
  { day: 'FRI', date: '25', type: 'today' },
  { day: 'SAT', date: '26', type: 'off' },
  { day: 'SUN', date: '27', type: 'off' },
];

export default function TeacherAttendanceLedgerScreen() {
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

  const [selectedYear, setSelectedYear] = useState<YearFilter>('All Years');
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>('CS301');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterType>('All');

  // Track today's live session status per [subjectCode:studentId]
  const [sessionStatuses, setSessionStatuses] = useState<Record<string, AttendanceStatus>>({});

  // Persisted attendance matrix from AsyncStorage
  const [attendanceMatrix, setAttendanceMatrix] = useState<AttendanceMatrix>({});

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        loadTeacherContext(),
        getAttendanceMatrix(),
        getSessionOverrides(),
        getActiveSemesterConfig(),
      ]).then(([ctx, matrix, overrides, semCfg]) => {
        if (!active) return;
        setTeacher(ctx);
        setAttendanceMatrix(matrix);
        setSessionStatuses(overrides);
        setActiveSem(semCfg);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  // Subjects available under the selected Year filter
  const visibleSubjects = useMemo(() => {
    if (selectedYear === 'All Years') return teacher.subjects;
    return teacher.subjects.filter((s) => s.year === selectedYear);
  }, [teacher.subjects, selectedYear]);

  // Keep selectedSubjectCode valid when switching years
  useEffect(() => {
    if (
      visibleSubjects.length > 0 &&
      !visibleSubjects.some((s) => s.code === selectedSubjectCode)
    ) {
      setSelectedSubjectCode(visibleSubjects[0].code);
    }
  }, [visibleSubjects, selectedSubjectCode]);

  const activeSubject =
    visibleSubjects.find((s) => s.code === selectedSubjectCode) ||
    teacher.subjects[0];

  // Enrolled students for the active subject
  const subjectStudents = useMemo(() => {
    return STUDENT_DIRECTORY.filter(
      (student) => student.subjectAttendance[activeSubject.code] !== undefined
    ).map((student) => {
      const rawStat =
        attendanceMatrix[student.id]?.[activeSubject.code] ??
        student.subjectAttendance[activeSubject.code];
      const pct = calcPct(rawStat.attended, rawStat.total);
      const stat = {
        ...rawStat,
        pct,
        missed: Math.max(0, rawStat.total - rawStat.attended),
        neededFor75:
          pct >= 75 ? 0 : Math.max(1, Math.ceil(3 * rawStat.total - 4 * rawStat.attended)),
      };
      const key = `${activeSubject.code}:${student.id}`;
      const status: AttendanceStatus = sessionStatuses[key] ?? 'P';
      return { student, stat, status };
    });
  }, [activeSubject.code, sessionStatuses, attendanceMatrix]);

  // Subject-wide aggregate metrics
  const avgSubjectPct = useMemo(() => {
    if (subjectStudents.length === 0) return '0.0';
    const sum = subjectStudents.reduce((acc, item) => acc + item.stat.pct, 0);
    return (sum / subjectStudents.length).toFixed(1);
  }, [subjectStudents]);

  const atRiskStudents = useMemo(
    () =>
      subjectStudents
        .filter((item) => item.stat.pct < 75)
        .sort((a, b) => a.stat.pct - b.stat.pct),
    [subjectStudents]
  );

  const safeCount = subjectStudents.length - atRiskStudents.length;

  const presentSessionCount = subjectStudents.filter((i) => i.status === 'P').length;
  const absentSessionCount = subjectStudents.filter((i) => i.status === 'A').length;
  const lateSessionCount = subjectStudents.filter((i) => i.status === 'L').length;

  const filteredRoster = useMemo(() => {
    return subjectStudents.filter(({ student, status }) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.rollNo.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (statusFilter === 'All') return true;
      if (statusFilter === 'Absent') return status === 'A';
      if (statusFilter === 'Present') return status === 'P';
      if (statusFilter === 'Late') return status === 'L';
      return true;
    });
  }, [subjectStudents, searchQuery, statusFilter]);

  const updateStatus = (studentId: string, nextStatus: AttendanceStatus) => {
    const key = `${activeSubject.code}:${studentId}`;
    setSessionStatuses((prev) => ({ ...prev, [key]: nextStatus }));
  };

  const handleMarkRemainingPresent = () => {
    setSessionStatuses((prev) => {
      const updated = { ...prev };
      subjectStudents.forEach(({ student, status }) => {
        if (status === 'A') {
          updated[`${activeSubject.code}:${student.id}`] = 'P';
        }
      });
      return updated;
    });
    Alert.alert(
      'Roster Updated',
      `All absent students in ${activeSubject.code} marked Present.`
    );
  };

  const handleSaveLedger = async () => {
    const statusesByStudentId: Record<string, AttendanceStatus> = {};
    subjectStudents.forEach(({ student, status }) => {
      statusesByStudentId[student.id] = status;
    });
    const updatedMatrix = await commitSubjectLedgerOverrides({
      subjectCode: activeSubject.code,
      statusesByStudentId,
    });
    setAttendanceMatrix(updatedMatrix);
    Alert.alert(
      'Ledger Saved',
      `${activeSubject.code} (${activeSubject.year} ${activeSubject.section}) synced to student attendance.`
    );
  };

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
            <Text style={[styles.portalKicker, { color: t.textMuted }]}>
              SUBJECT ATTENDANCE LEDGER
            </Text>
            <Text style={[styles.portalTitle, { color: t.textPrimary }]}>Faculty Companion</Text>
          </View>
        </View>

        {teacher.isClassTeacher && (
          <TouchableOpacity
            style={[styles.classHubPill, { backgroundColor: t.warningSoftBg }]}
            onPress={() => router.replace('/teacher/my-class')}
          >
            <MaterialCommunityIcons
              name="account-school-outline"
              size={14}
              color={t.warningText}
            />
            <Text style={[styles.classHubPillText, { color: t.warningText }]}>My Class</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Page Heading */}
        <View style={styles.titleBlock}>
          <Text style={[styles.pageTitle, { color: t.textPrimary }]}>Subject Attendance</Text>
          <Text style={[styles.pageSubtitle, { color: t.textSecondary }]}>
            Filter by year and subject to review shortage risks and overrides
          </Text>
        </View>

        {/* 1. YEAR FILTER STRIP */}
        <View style={styles.filterGroup}>
          <Text style={[styles.filterKicker, { color: t.textMuted }]}>FILTER BY YEAR</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalStrip}
          >
            {(['All Years', ...YEARS] as YearFilter[]).map((yr) => {
              const active = selectedYear === yr;
              return (
                <TouchableOpacity
                  key={yr}
                  style={[
                    styles.yearChip,
                    {
                      backgroundColor: active ? t.indigoSolid : t.cardBg,
                      borderColor: active ? t.indigoSolid : t.cardBorder,
                    },
                  ]}
                  onPress={() => setSelectedYear(yr)}
                >
                  <Text
                    style={[
                      styles.yearChipText,
                      { color: active ? '#FFFFFF' : t.textSecondary },
                    ]}
                  >
                    {yr}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 2. SUBJECT FILTER STRIP (DRIVES ALL SECTIONS BELOW) */}
        <View style={styles.filterGroup}>
          <Text style={[styles.filterKicker, { color: t.textMuted }]}>SELECT SUBJECT</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalStrip}
          >
            {visibleSubjects.map((subj) => {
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
                      styles.subjectChipText,
                      { color: active ? '#FFFFFF' : t.textPrimary },
                    ]}
                  >
                    {subj.shortName}
                  </Text>
                  <View
                    style={[
                      styles.subjectYearTag,
                      {
                        backgroundColor: active
                          ? 'rgba(255,255,255,0.22)'
                          : t.surfaceSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.subjectYearTagText,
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

        {/* ==================== SUBJECT OVERALL ATTENDANCE HERO ==================== */}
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
          <View style={styles.heroGlow} />

          <View style={styles.heroTopRow}>
            <View style={styles.heroLabelRow}>
              <Feather name="bar-chart-2" size={14} color="#82F9C1" />
              <Text style={styles.heroKicker}>
                {activeSubject.code} • {activeSubject.year.toUpperCase()} {activeSubject.section.toUpperCase()}
              </Text>
            </View>
            <View style={styles.heroHallPill}>
              <Text style={styles.heroHallText}>{activeSubject.hall}</Text>
            </View>
          </View>

          <Text style={styles.heroSubjectName}>{activeSubject.name}</Text>

          <View style={styles.heroMainRow}>
            <View>
              <Text style={styles.heroPercent}>
                {avgSubjectPct}
                <Text style={styles.heroPercentSym}>%</Text>
              </Text>
              <Text style={styles.heroSubLabel}>Overall Subject Attendance</Text>
            </View>

            <View style={styles.miniDonut}>
              <Text style={styles.miniDonutText}>{Math.round(Number(avgSubjectPct))}%</Text>
            </View>
          </View>

          <View style={styles.heroDividerRow}>
            <View style={styles.heroStatCol}>
              <Text style={styles.heroStatLabel}>Lectures</Text>
              <Text style={styles.heroStatValue}>{activeSubject.lecturesTaken} hrs</Text>
            </View>
            <View style={[styles.heroStatCol, styles.heroStatBorder]}>
              <Text style={styles.heroStatLabel}>Safe (75%+)</Text>
              <Text style={styles.heroStatValue}>
                {safeCount} / {subjectStudents.length}
              </Text>
            </View>
            <View style={styles.heroStatCol}>
              <Text style={styles.heroStatLabel}>Shortage</Text>
              <Text style={[styles.heroStatValue, atRiskStudents.length > 0 && { color: '#FCA5A5' }]}>
                {atRiskStudents.length} Students
              </Text>
            </View>
          </View>
        </View>

        {/* ==================== SUBJECT-SPECIFIC STUDENTS REQUIRING ACTION ==================== */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Text style={[styles.sectionHeading, { color: t.textPrimary }]}>
              Action Needed ({activeSubject.code})
            </Text>
            <View
              style={[
                styles.countBadge,
                { backgroundColor: atRiskStudents.length > 0 ? t.dangerSolid : t.brandSolid },
              ]}
            >
              <Text style={styles.countBadgeText}>{atRiskStudents.length}</Text>
            </View>
          </View>
          <Text style={[styles.cutoffTag, { color: t.textMuted }]}>Below 75% cutoff</Text>
        </View>

        {atRiskStudents.length === 0 ? (
          <View
            style={[
              styles.emptySafeCard,
              { backgroundColor: t.cardBg, borderColor: t.brandSoftBorder },
            ]}
          >
            <Feather name="check-circle" size={20} color={t.brandText} />
            <Text style={[styles.emptySafeText, { color: t.textPrimary }]}>
              All tracked students are at or above 75% in {activeSubject.code}.
            </Text>
          </View>
        ) : (
          atRiskStudents.map(({ student, stat }) => {
            const isCritical = stat.pct < 70;
            const deficit = (75 - stat.pct).toFixed(1);
            return (
              <View
                key={student.id}
                style={[styles.studentCard, { backgroundColor: t.cardBg, borderColor: t.cardBorder }]}
              >
                <View style={styles.studentCardTop}>
                  <View style={styles.studentIdentity}>
                    <View
                      style={[
                        styles.studentAvatar,
                        { backgroundColor: isCritical ? t.dangerSoftBg : t.warningSoftBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.studentAvatarText,
                          { color: isCritical ? t.dangerText : t.warningText },
                        ]}
                      >
                        {student.initials}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRollRow}>
                        <Text style={[styles.studentName, { color: t.textPrimary }]}>
                          {student.name}
                        </Text>
                        <Text style={[styles.studentRoll, { color: t.textMuted }]}>
                          ({student.rollNo})
                        </Text>
                      </View>
                      <Text style={[styles.studentStats, { color: t.textSecondary }]}>
                        <Text style={[styles.pctRed, { color: t.dangerText }]}>{stat.pct}%</Text> in{' '}
                        {activeSubject.code} • Attended {stat.attended}/{stat.total}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.riskPill,
                      { backgroundColor: isCritical ? t.dangerSoftBg : t.warningSoftBg },
                    ]}
                  >
                    <View
                      style={[
                        styles.dotSmall,
                        { backgroundColor: isCritical ? t.dangerText : t.warningSolid },
                      ]}
                    />
                    <Text
                      style={[
                        styles.riskPillText,
                        { color: isCritical ? t.dangerText : t.warningText },
                      ]}
                    >
                      {isCritical ? 'Critical' : 'Borderline'}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.deficitBox,
                    { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                  ]}
                >
                  <View style={styles.deficitLeft}>
                    <Feather
                      name={isCritical ? 'alert-circle' : 'clock'}
                      size={14}
                      color={isCritical ? t.dangerText : t.warningText}
                    />
                    <Text style={[styles.deficitText, { color: t.textPrimary }]}>
                      Needs{' '}
                      <Text style={{ fontWeight: '800', color: isCritical ? t.dangerText : t.textPrimary }}>
                        {stat.neededFor75} consecutive {activeSubject.code} classes
                      </Text>{' '}
                      for 75%
                    </Text>
                  </View>
                  <Text style={[styles.deficitVal, { color: t.textMuted }]}>-{deficit}%</Text>
                </View>

                <View style={[styles.studentActionRow, { borderTopColor: t.divider }]}>
                  <TouchableOpacity
                    style={[styles.studentBtnNeutral, { backgroundColor: t.surfaceSoft }]}
                    onPress={async () => {
                      await sendShortageWarning({
                        studentId: student.id,
                        rollNo: student.rollNo,
                        subjectCode: activeSubject.code,
                        message: `Your ${activeSubject.code} attendance is ${stat.pct}%. Attend the next ${stat.neededFor75} classes to reach 75%.`,
                        sentBy: teacher.fullName,
                      });
                      Alert.alert('Subject Warning Sent', `Warning synced to ${student.name}'s dashboard.`);
                    }}
                  >
                    <Feather name="message-square" size={14} color={t.brandText} />
                    <Text style={[styles.studentBtnNeutralText, { color: t.textPrimary }]}>
                      Warn Student
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.studentBtnEscalate,
                      {
                        backgroundColor: t.indigoSoftBg,
                        borderWidth: isDark ? 1 : 0,
                        borderColor: t.indigoSoftBorder,
                      },
                    ]}
                    onPress={() =>
                      Alert.alert(
                        'Flagged to Class Teacher',
                        `${student.name} (${stat.pct}% in ${activeSubject.code}) escalated to ${student.year} Class Teacher for parent follow-up.`
                      )
                    }
                  >
                    <Feather name="flag" size={13} color={t.indigoText} />
                    <Text style={[styles.studentBtnEscalateText, { color: t.indigoText }]}>
                      Flag Class Teacher
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* ==================== MANUAL LEDGER OVERRIDE (SELECTED SUBJECT) ==================== */}
        <View style={[styles.ledgerCard, { backgroundColor: t.cardBg, borderColor: t.cardBorder }]}>
          <View style={[styles.ledgerHeader, { borderBottomColor: t.divider }]}>
            <View>
              <Text style={[styles.ledgerKicker, { color: t.textMuted }]}>
                MANUAL LEDGER OVERRIDE
              </Text>
              <View style={styles.ledgerTitleRow}>
                <Text style={[styles.ledgerTitle, { color: t.textPrimary }]}>
                  {activeSubject.shortName} • {activeSubject.year}
                </Text>
                <Feather name="edit-2" size={14} color={t.brandText} />
              </View>
            </View>
            <View
              style={[
                styles.liveSessionPill,
                {
                  backgroundColor: isDark ? t.brandSoftBg : 'rgba(130, 249, 193, 0.45)',
                  borderWidth: isDark ? 1 : 0,
                  borderColor: t.brandSoftBorder,
                },
              ]}
            >
              <Text style={[styles.liveSessionText, { color: t.brandText }]}>
                {presentSessionCount}/{subjectStudents.length} Present
              </Text>
            </View>
          </View>

          {/* Search Input */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: t.inputBg, borderColor: t.inputBorder },
            ]}
          >
            <Feather name="search" size={16} color={t.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: t.textPrimary }]}
              placeholder={`Search ${activeSubject.year} student by name or roll...`}
              placeholderTextColor={t.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Status Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterStrip}
          >
            {(
              [
                { key: 'All', label: `All (${subjectStudents.length})`, dot: null },
                { key: 'Absent', label: `Absent (${absentSessionCount})`, dot: t.dangerText },
                { key: 'Present', label: `Present (${presentSessionCount})`, dot: t.brandText },
                { key: 'Late', label: `Late (${lateSessionCount})`, dot: t.warningSolid },
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.key;
              const chipBg = active
                ? chip.key === 'Absent'
                  ? t.dangerSoftBg
                  : t.brandSoftBg
                : t.surfaceSoft;
              const chipTextColor = active
                ? chip.key === 'Absent'
                  ? t.dangerText
                  : t.brandText
                : t.textSecondary;

              return (
                <TouchableOpacity
                  key={chip.key}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: chipBg,
                      borderWidth: 1,
                      borderColor: active
                        ? chip.key === 'Absent'
                          ? t.dangerSoftBorder
                          : t.brandSoftBorder
                        : t.surfaceSoftBorder,
                    },
                  ]}
                  onPress={() => setStatusFilter(chip.key)}
                >
                  {chip.dot && <View style={[styles.dotSmall, { backgroundColor: chip.dot }]} />}
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: chipTextColor },
                      active && { fontWeight: '800' },
                    ]}
                  >
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Roster Rows */}
          <View style={styles.rosterList}>
            {filteredRoster.length === 0 ? (
              <Text style={[styles.emptyRosterText, { color: t.textMuted }]}>
                No students match this filter.
              </Text>
            ) : (
              filteredRoster.map(({ student, stat, status }) => (
                <View
                  key={student.id}
                  style={[
                    styles.rosterRow,
                    { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                  ]}
                >
                  <View style={styles.rosterLeft}>
                    <View
                      style={[
                        styles.rollBox,
                        { backgroundColor: t.cardBg, borderColor: t.cardBorder, borderWidth: 1 },
                      ]}
                    >
                      <Text style={[styles.rollBoxText, { color: t.textPrimary }]}>
                        {student.rollShort}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rosterName, { color: t.textPrimary }]} numberOfLines={1}>
                        {student.name}
                      </Text>
                      <Text style={[styles.rosterMeta, { color: t.textMuted }]}>
                        {student.rollNo} • {activeSubject.code}:{' '}
                        <Text
                          style={{
                            color: stat.pct < 75 ? t.dangerText : t.brandText,
                            fontWeight: '700',
                          }}
                        >
                          {stat.pct}%
                        </Text>
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.palGroup,
                      { backgroundColor: t.cardBg, borderColor: t.cardBorder, borderWidth: 1 },
                    ]}
                  >
                    {(['P', 'A', 'L'] as AttendanceStatus[]).map((code) => {
                      const selected = status === code;
                      const activeBg =
                        code === 'P'
                          ? t.brandSolid
                          : code === 'A'
                          ? t.dangerSolid
                          : t.warningSolid;
                      return (
                        <TouchableOpacity
                          key={code}
                          style={[styles.palBtn, selected && { backgroundColor: activeBg }]}
                          onPress={() => updateStatus(student.id, code)}
                        >
                          <Text
                            style={[
                              styles.palBtnText,
                              { color: selected ? '#FFFFFF' : t.textSecondary },
                            ]}
                          >
                            {code}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Bulk Action Bar */}
          <View style={styles.ledgerActions}>
            <TouchableOpacity
              style={[
                styles.markRemainingBtn,
                { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder, borderWidth: 1 },
              ]}
              onPress={handleMarkRemainingPresent}
            >
              <Feather name="check-circle" size={15} color={t.textPrimary} />
              <Text style={[styles.markRemainingText, { color: t.textPrimary }]}>
                Mark Remaining Present
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveLedgerBtn, { backgroundColor: t.brandSolid }]}
              onPress={handleSaveLedger}
            >
              <Feather name="save" size={15} color="#FFFFFF" />
              <Text style={styles.saveLedgerText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ==================== SUBJECT ATTENDANCE PATTERN ==================== */}
        <View style={[styles.calendarCard, { backgroundColor: t.cardBg, borderColor: t.cardBorder }]}>
          <View style={styles.calendarHeader}>
            <View style={styles.calendarTitleGroup}>
              <Feather name="calendar" size={16} color={t.brandText} />
              <Text style={[styles.calendarTitle, { color: t.textPrimary }]}>
                {activeSubject.code} Weekly Turnout Pattern
              </Text>
            </View>
            <Text style={[styles.calendarSub, { color: t.textMuted }]}>
              {activeSubject.year}
            </Text>
          </View>

          <View style={styles.calendarGrid}>
            {CALENDAR_DAYS.map((item) => (
              <View key={item.date} style={styles.calendarCol}>
                <Text style={[styles.calendarDayLabel, { color: t.textMuted }]}>{item.day}</Text>
                <View
                  style={[
                    styles.calendarDateBox,
                    item.type === 'regular' && { backgroundColor: t.brandSolid },
                    item.type === 'low' && { backgroundColor: t.dangerSolid },
                    item.type === 'today' && {
                      backgroundColor: t.brandSolid,
                      borderWidth: 2,
                      borderColor: t.brandMint,
                    },
                    item.type === 'off' && {
                      backgroundColor: t.surfaceSoft,
                      borderWidth: isDark ? 1 : 0,
                      borderColor: t.surfaceSoftBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.calendarDateText,
                      item.type === 'off' ? { color: t.textMuted } : { color: '#FFFFFF' },
                    ]}
                  >
                    {item.date}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={[styles.calendarLegend, { borderTopColor: t.divider }]}>
            <View style={styles.legendItem}>
              <View style={[styles.dotSmall, { backgroundColor: t.brandSolid }]} />
              <Text style={[styles.legendText, { color: t.textMuted }]}>85%+ Regular</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dotSmall, { backgroundColor: t.dangerSolid }]} />
              <Text style={[styles.legendText, { color: t.textMuted }]}>Low Turnout</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dotSmall, { backgroundColor: t.surfaceSoftBorder }]} />
              <Text style={[styles.legendText, { color: t.textMuted }]}>No Class</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <TeacherBottomNav activeTab="attendance" isClassTeacher={teacher.isClassTeacher} />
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: '#F5FFF6' },
  portalKicker: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  portalTitle: { fontSize: 18, fontWeight: '700' },
  classHubPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  classHubPillText: { fontSize: 11, fontWeight: '800' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 115, gap: 14 },

  titleBlock: { gap: 2 },
  pageTitle: { fontSize: 23, fontWeight: '800', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 12 },

  filterGroup: { gap: 6 },
  filterKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  horizontalStrip: { gap: 8, paddingVertical: 2 },
  yearChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  yearChipText: { fontSize: 12, fontWeight: '700' },

  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  subjectChipText: { fontSize: 12, fontWeight: '700' },
  subjectYearTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  subjectYearTagText: { fontSize: 10, fontWeight: '800' },

  heroCard: {
    borderRadius: 24,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  heroGlow: {
    position: 'absolute',
    right: -20,
    bottom: -24,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heroLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroKicker: { fontSize: 10, fontWeight: '800', color: '#82F9C1', letterSpacing: 0.7 },
  heroHallPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroHallText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  heroSubjectName: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', marginBottom: 8 },
  heroMainRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPercent: { fontSize: 36, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1 },
  heroPercentSym: { fontSize: 20, fontWeight: '700', color: '#82F9C1' },
  heroSubLabel: { fontSize: 12, fontWeight: '600', color: 'rgba(245, 255, 246, 0.9)', marginTop: 2 },
  miniDonut: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.25)',
    borderTopColor: '#82F9C1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniDonutText: { fontSize: 12, fontWeight: '800', color: '#82F9C1' },
  heroDividerRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
  },
  heroStatCol: { flex: 1, alignItems: 'center' },
  heroStatBorder: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  heroStatLabel: { fontSize: 10, color: '#65DCA7', fontWeight: '600' },
  heroStatValue: { fontSize: 13, color: '#FFFFFF', fontWeight: '800', marginTop: 2 },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeading: { fontSize: 16, fontWeight: '800' },
  countBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  cutoffTag: { fontSize: 11, fontWeight: '600' },

  emptySafeCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emptySafeText: { fontSize: 13, fontWeight: '600', flex: 1 },

  studentCard: { borderRadius: 18, padding: 15, borderWidth: 1 },
  studentCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  studentIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  studentAvatar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  studentAvatarText: { fontSize: 14, fontWeight: '800' },
  nameRollRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  studentName: { fontSize: 15, fontWeight: '700' },
  studentRoll: { fontSize: 11 },
  studentStats: { fontSize: 12, marginTop: 2 },
  pctRed: { fontWeight: '800' },
  riskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  riskPillText: { fontSize: 10, fontWeight: '800' },
  dotSmall: { width: 6, height: 6, borderRadius: 3 },

  deficitBox: {
    marginTop: 12,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  deficitLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  deficitText: { fontSize: 11, flex: 1 },
  deficitVal: { fontSize: 11, fontWeight: '800' },

  studentActionRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
  },
  studentBtnNeutral: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  studentBtnNeutralText: { fontSize: 12, fontWeight: '700' },
  studentBtnEscalate: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  studentBtnEscalateText: { fontSize: 12, fontWeight: '700' },

  ledgerCard: { borderRadius: 22, padding: 16, borderWidth: 1, gap: 12 },
  ledgerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  ledgerKicker: { fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  ledgerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  ledgerTitle: { fontSize: 15, fontWeight: '700' },
  liveSessionPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  liveSessionText: { fontSize: 11, fontWeight: '800' },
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
  filterStrip: { gap: 8 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterChipText: { fontSize: 11, fontWeight: '600' },

  rosterList: { gap: 8 },
  emptyRosterText: { fontSize: 12, textAlign: 'center', paddingVertical: 14 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  rosterLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rollBox: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rollBoxText: { fontSize: 12, fontWeight: '800' },
  rosterName: { fontSize: 13, fontWeight: '700' },
  rosterMeta: { fontSize: 11, marginTop: 1 },
  palGroup: { flexDirection: 'row', borderRadius: 8, padding: 3, gap: 3 },
  palBtn: { width: 28, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  palBtnText: { fontSize: 11, fontWeight: '800' },

  ledgerActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  markRemainingBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  markRemainingText: { fontSize: 12, fontWeight: '700' },
  saveLedgerBtn: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveLedgerText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },

  calendarCard: { borderRadius: 22, padding: 16, borderWidth: 1 },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calendarTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  calendarTitle: { fontSize: 14, fontWeight: '700' },
  calendarSub: { fontSize: 11, fontWeight: '600' },
  calendarGrid: { flexDirection: 'row', gap: 6 },
  calendarCol: { flex: 1, alignItems: 'center', gap: 6 },
  calendarDayLabel: { fontSize: 10, fontWeight: '800' },
  calendarDateBox: { width: '100%', height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  calendarDateText: { fontSize: 11, fontWeight: '800' },
  calendarLegend: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 10, fontWeight: '600' },
});