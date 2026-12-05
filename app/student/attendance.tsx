import { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../../lib/ThemeContext';
import { getStudentAttendanceSummary } from '../../lib/attendanceStore';
import { SUBJECT_LABELS } from '../../lib/teacherData';
import {
  DEFAULT_SEMESTER_CONFIGS,
  SemesterConfig,
  SemesterNum,
  YearNum,
  RealCalendarCell,
  getAllSemesterConfigs,
  getMonthsInSemester,
  getSemesterDurationText,
  buildRealMonthGrid,
  toISODate,
} from '../../lib/semesterStore';

const hourlyScheduleData = [
  { hour: 'Hour 1 (09:00 - 10:00 AM)', subject: 'CS301: Operating Systems', hall: 'Hall B', prof: 'Prof. Henderson' },
  { hour: 'Hour 2 (10:00 - 11:00 AM)', subject: 'CS302: Embedded Systems & RTOS', hall: 'Hall 304', prof: 'Dr. Rostova' },
  { hour: 'Hour 3 (11:15 - 12:15 PM)', subject: 'CS305: Software Engineering', hall: 'Seminar Room 1', prof: 'Prof. V. Sharma' },
  { hour: 'Hour 4 (01:00 - 02:00 PM)', subject: 'CS308: Computer Networks Lab', hall: 'Lab 04', prof: 'Prof. Henderson' },
  { hour: 'Hour 5 (02:00 - 03:00 PM)', subject: 'CS301: OS Kernel Practical', hall: 'Lab 2B', prof: 'TA Sarah J.' },
  { hour: 'Hour 6 (03:15 - 04:15 PM)', subject: 'Project / Seminar Hour', hall: 'Hall B', prof: 'Faculty Guide' },
];

const YEAR_SEMESTERS: Record<YearNum, { label: string; sems: [SemesterNum, SemesterNum] }> = {
  1: { label: '1st Year', sems: [1, 2] },
  2: { label: '2nd Year', sems: [3, 4] },
  3: { label: '3rd Year', sems: [5, 6] },
};

interface SubjectRowItem {
  id: string;
  code: string;
  name: string;
  attended: number;
  total: number;
  percentage: number;
  status: string;
  leaves: string;
  criticalMessage?: string;
}

const ARCHIVED_SUBJECTS: Record<Exclude<SemesterNum, 5>, SubjectRowItem[]> = {
  1: [
    { id: '1', code: 'CP', name: 'Programming in C', attended: 24, total: 25, percentage: 96, status: 'Safe', leaves: '6 Safe Leaves' },
    { id: '2', code: 'EM', name: 'Engineering Mathematics I', attended: 22, total: 25, percentage: 88, status: 'Safe', leaves: '4 Safe Leaves' },
    { id: '3', code: 'EP', name: 'Applied Physics', attended: 21, total: 24, percentage: 88, status: 'Safe', leaves: '3 Safe Leaves' },
    { id: '4', code: 'EG', name: 'Engineering Graphics', attended: 19, total: 22, percentage: 86, status: 'Safe', leaves: '3 Safe Leaves' },
  ],
  2: [
    { id: '1', code: 'OO', name: 'Object Oriented Programming', attended: 23, total: 25, percentage: 92, status: 'Safe', leaves: '5 Safe Leaves' },
    { id: '2', code: 'M2', name: 'Engineering Mathematics II', attended: 21, total: 24, percentage: 88, status: 'Safe', leaves: '3 Safe Leaves' },
    { id: '3', code: 'DE', name: 'Digital Electronics', attended: 19, total: 24, percentage: 79, status: 'Warning', leaves: '1 Safe Miss Left' },
    { id: '4', code: 'EC', name: 'Professional Communication', attended: 22, total: 24, percentage: 92, status: 'Safe', leaves: '4 Safe Leaves' },
  ],
  3: [
    { id: '1', code: 'CA', name: 'Computer Architecture', attended: 21, total: 25, percentage: 84, status: 'Safe', leaves: '2 Safe Leaves' },
    { id: '2', code: 'DM', name: 'Discrete Mathematics', attended: 20, total: 24, percentage: 83, status: 'Safe', leaves: '2 Safe Leaves' },
    { id: '3', code: 'JP', name: 'Java Programming', attended: 22, total: 25, percentage: 88, status: 'Safe', leaves: '3 Safe Leaves' },
    { id: '4', code: 'SE', name: 'Software Engineering', attended: 18, total: 23, percentage: 78, status: 'Warning', leaves: '1 Safe Miss Left' },
  ],
  4: [
    { id: '1', code: 'MC', name: 'Microcontrollers & AVR', attended: 23, total: 25, percentage: 92, status: 'Safe', leaves: '5 Safe Leaves' },
    { id: '2', code: 'WT', name: 'Web Technologies', attended: 22, total: 24, percentage: 92, status: 'Safe', leaves: '4 Safe Leaves' },
    { id: '3', code: 'AD', name: 'Algorithm Design', attended: 21, total: 24, percentage: 88, status: 'Safe', leaves: '3 Safe Leaves' },
    { id: '4', code: 'SS', name: 'System Software', attended: 20, total: 24, percentage: 83, status: 'Safe', leaves: '2 Safe Leaves' },
  ],
  6: [
    { id: '1', code: 'CC', name: 'Cloud Computing & DevOps', attended: 0, total: 0, percentage: 0, status: 'Upcoming', leaves: 'Not Started' },
    { id: '2', code: 'CS', name: 'Cyber Security', attended: 0, total: 0, percentage: 0, status: 'Upcoming', leaves: 'Not Started' },
    { id: '3', code: 'MD', name: 'Mobile App Development', attended: 0, total: 0, percentage: 0, status: 'Upcoming', leaves: 'Not Started' },
    { id: '4', code: 'MP', name: 'Major Project & Viva', attended: 0, total: 0, percentage: 0, status: 'Upcoming', leaves: 'Not Started' },
  ],
};

const CHART_HEIGHT = 140;

export default function AttendanceScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [semesterConfigs, setSemesterConfigs] = useState<Record<SemesterNum, SemesterConfig>>(
    DEFAULT_SEMESTER_CONFIGS
  );
  const [selectedYear, setSelectedYear] = useState<YearNum>(3);
  const [selectedSem, setSelectedSem] = useState<SemesterNum>(5);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(0);
  const [selectedDayModal, setSelectedDayModal] = useState<RealCalendarCell | null>(null);
  const [liveSubjects, setLiveSubjects] = useState<SubjectRowItem[]>([]);
  const [studentInitials, setStudentInitials] = useState('AC');

  // Load Admin-configured semester windows + live attendance store on focus
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const storedUserId = await SecureStore.getItemAsync('student_userId');
        const [configs, summary] = await Promise.all([
          getAllSemesterConfigs(),
          getStudentAttendanceSummary(storedUserId),
        ]);
        if (!active) return;

        setSemesterConfigs(configs);
        setStudentInitials(summary.student.initials);

        // Build live subject rows for the active semester from attendanceStore
        const mappedLive: SubjectRowItem[] = summary.subjects.map((s) => {
          const pct = Math.round(s.pct);
          const needed = pct >= 75 ? 0 : Math.max(1, Math.ceil(3 * s.total - 4 * s.attended));
          const safeLeaves = pct >= 75 ? Math.max(0, Math.floor((s.attended - 0.75 * s.total) / 0.75)) : 0;
          return {
            id: s.code,
            code: s.code,
            name: SUBJECT_LABELS[s.code] || s.code,
            attended: s.attended,
            total: s.total,
            percentage: pct,
            status: pct < 75 ? 'Below 75% Cutoff' : pct < 80 ? 'Warning' : 'Safe',
            leaves: pct < 75 ? 'Critical' : `${safeLeaves} Safe Leaves`,
            criticalMessage:
              pct < 75
                ? `Must attend next ${needed} consecutive classes to restore 75% cutoff!`
                : undefined,
          };
        });
        setLiveSubjects(mappedLive);

        // Default calendar month to current month if it falls inside the active semester
        const activeCfg = configs[selectedSem] || configs[5];
        const months = getMonthsInSemester(activeCfg);
        const now = new Date();
        const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const matchIdx = months.findIndex((m) => m.key === currentKey);
        if (matchIdx >= 0) {
          setSelectedMonthIdx(matchIdx);
        } else {
          setSelectedMonthIdx(Math.min(months.length - 1, Math.max(0, selectedMonthIdx)));
        }
      })();
      return () => {
        active = false;
      };
    }, [selectedSem])
  );

  const activeConfig = semesterConfigs[selectedSem] || DEFAULT_SEMESTER_CONFIGS[selectedSem];
  const semesterMonths = useMemo(() => getMonthsInSemester(activeConfig), [activeConfig]);
  const safeMonthIdx = Math.min(Math.max(0, selectedMonthIdx), Math.max(0, semesterMonths.length - 1));
  const currentMonthSlot = semesterMonths[safeMonthIdx] || semesterMonths[0];

  // Build exact Mon–Sun grid for the currently viewed month inside the custom semester window
  const monthGrid = useMemo(() => {
    if (!currentMonthSlot) {
      return { leadingBlanks: 0, trailingBlanks: 0, days: [], presentCount: 0, absentCount: 0, offCount: 0 };
    }
    return buildRealMonthGrid({
      year: currentMonthSlot.year,
      monthIndex: currentMonthSlot.monthIndex,
      config: activeConfig,
    });
  }, [currentMonthSlot, activeConfig]);

  // Compute monthly trend bars dynamically across every month in the Admin-configured semester
  const monthlyStats = useMemo(() => {
    return semesterMonths.map((slot) => {
      const grid = buildRealMonthGrid({
        year: slot.year,
        monthIndex: slot.monthIndex,
        config: activeConfig,
      });
      const workingDays = grid.presentCount + grid.absentCount;
      const pct = workingDays > 0 ? Number(((grid.presentCount / workingDays) * 100).toFixed(1)) : 0;
      const diff = Number((pct - 75).toFixed(1));
      return {
        ...slot,
        present: grid.presentCount,
        total: workingDays,
        percentage: pct,
        margin: diff >= 0 ? `+${diff}%` : `${diff}%`,
        isUpcoming: workingDays === 0,
      };
    });
  }, [semesterMonths, activeConfig]);

  const activeMonthStat = monthlyStats[safeMonthIdx] || monthlyStats[0];

  const todayISO = toISODate(new Date());
  const availableSemsForYear = YEAR_SEMESTERS[selectedYear].sems;
  const canGoPrevMonth = safeMonthIdx > 0;
  const canGoNextMonth = safeMonthIdx < semesterMonths.length - 1;

  const handleSelectYear = (year: YearNum) => {
    setSelectedYear(year);
    const firstSem = YEAR_SEMESTERS[year].sems[0];
    setSelectedSem(firstSem);
    setSelectedMonthIdx(0);
  };

  const handleSelectSem = (semNum: SemesterNum) => {
    setSelectedSem(semNum);
    const months = getMonthsInSemester(semesterConfigs[semNum]);
    const now = new Date();
    const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const idx = months.findIndex((m) => m.key === currentKey);
    setSelectedMonthIdx(idx >= 0 ? idx : 0);
  };

  const handlePrevMonth = () => {
    if (canGoPrevMonth) setSelectedMonthIdx((prev) => prev - 1);
  };

  const handleNextMonth = () => {
    if (canGoNextMonth) setSelectedMonthIdx((prev) => prev + 1);
  };

  // Show live AttendanceStore subjects for the active semester (Sem 5), archived otherwise
  const displayedSubjects: SubjectRowItem[] =
    activeConfig.status === 'active' && liveSubjects.length > 0
      ? liveSubjects
      : ARCHIVED_SUBJECTS[selectedSem as Exclude<SemesterNum, 5>] || liveSubjects;

  const semTotalPresent = monthlyStats.reduce((sum, m) => sum + m.present, 0);
  const semTotalWorking = monthlyStats.reduce((sum, m) => sum + m.total, 0);
  const semOverallPct =
    semTotalWorking > 0 ? ((semTotalPresent / semTotalWorking) * 100).toFixed(1) : '0.0';
  const semSafeLeaves =
    semTotalWorking > 0
      ? Math.max(0, Math.floor((semTotalPresent - 0.75 * semTotalWorking) / 0.75))
      : 0;

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={[styles.attTopBar, { backgroundColor: colors.bg }]}>
          <View style={styles.attTopBarLeft}>
            <View style={[styles.attAvatarRing, { backgroundColor: isDark ? '#1E3A5F' : colors.accentLight }]}>
              <View style={[styles.attAvatarCircle, { backgroundColor: colors.accent, borderColor: colors.cardBg }]}>
                <Text style={styles.attAvatarText}>{studentInitials}</Text>
              </View>
            </View>
            <Text style={[styles.attTopBarTitle, { color: colors.textPrimary }]}>Attendance Records</Text>
          </View>
          <TouchableOpacity
            style={[styles.attQrIconBtn, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            onPress={() => router.push('/student/scanner')}
          >
            <MaterialCommunityIcons name="qrcode-scan" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* 3-Year Selector Row */}
        <View style={[styles.yearSelectorContainer, { backgroundColor: colors.chipBg }]}>
          {([1, 2, 3] as YearNum[]).map((yr) => {
            const isActive = selectedYear === yr;
            return (
              <TouchableOpacity
                key={yr}
                activeOpacity={0.85}
                style={[
                  styles.yearBtn,
                  isActive && styles.yearBtnActive,
                  {
                    backgroundColor: isActive ? colors.textPrimary : 'transparent',
                    borderWidth: 1,
                    borderColor: isActive ? colors.textPrimary : colors.chipBorder,
                  },
                ]}
                onPress={() => handleSelectYear(yr)}
              >
                <Text
                  style={[
                    styles.yearBtnText,
                    isActive && styles.yearBtnTextActive,
                    { color: isActive ? (isDark ? colors.bg : '#FFFFFF') : colors.textSecondary },
                  ]}
                >
                  {YEAR_SEMESTERS[yr].label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 2-Semester Sub-Toggle */}
        <View style={styles.semToggleContainer}>
          {availableSemsForYear.map((semNum) => {
            const isActive = selectedSem === semNum;
            const semCfg = semesterConfigs[semNum];
            return (
              <TouchableOpacity
                key={semNum}
                activeOpacity={0.85}
                style={[
                  styles.semToggleBtn,
                  {
                    backgroundColor: isActive ? colors.accentLight : colors.cardBg,
                    borderColor: isActive ? colors.accentBorder : colors.cardBorder,
                    elevation: isDark ? 0 : 2,
                  },
                ]}
                onPress={() => handleSelectSem(semNum)}
              >
                <View
                  style={[
                    styles.semDot,
                    {
                      backgroundColor:
                        semCfg?.status === 'active'
                          ? '#10B981'
                          : isActive
                          ? colors.accent
                          : colors.chipBorder,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.semToggleText,
                    { color: isActive ? colors.accent : colors.textSecondary },
                    isActive && { fontWeight: '800' },
                  ]}
                >
                  Sem {semNum} {semCfg?.status === 'active' ? '• Live' : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Admin-Configured Custom Semester Window Banner */}
        <View
          style={[
            styles.semDurationPill,
            { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
          ]}
        >
          <View style={styles.semDurationLeft}>
            <Feather name="calendar" size={13} color={colors.accent} />
            <Text style={[styles.semDurationText, { color: colors.textSecondary }]} numberOfLines={1}>
              {getSemesterDurationText(activeConfig)}
            </Text>
          </View>
          <View
            style={[
              styles.semStatusTag,
              {
                backgroundColor:
                  activeConfig.status === 'active' ? colors.successBg : colors.chipBg,
                borderColor:
                  activeConfig.status === 'active' ? colors.successBorder : colors.chipBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.semStatusTagText,
                {
                  color:
                    activeConfig.status === 'active' ? colors.successText : colors.textMuted,
                },
              ]}
            >
              {activeConfig.status.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Calendar Card with Previous / Next Month Navigation */}
        <View
          style={[
            styles.calendarCard,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.cardBorder,
              shadowColor: colors.shadow,
              elevation: isDark ? 0 : 2,
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.calHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.calSessionLabel, { color: colors.textMuted }]}>
                {activeConfig.label.toUpperCase()} • MONTH {safeMonthIdx + 1}/{semesterMonths.length}
              </Text>
              <View style={styles.calMonthNavRow}>
                <TouchableOpacity
                  style={[
                    styles.monthArrowBtn,
                    {
                      backgroundColor: colors.chipBg,
                      borderColor: colors.chipBorder,
                      opacity: canGoPrevMonth ? 1 : 0.35,
                    },
                  ]}
                  disabled={!canGoPrevMonth}
                  onPress={handlePrevMonth}
                >
                  <Feather name="chevron-left" size={16} color={colors.textPrimary} />
                </TouchableOpacity>

                <Text style={[styles.calMonthTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {currentMonthSlot?.fullLabel || 'No Month'}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.monthArrowBtn,
                    {
                      backgroundColor: colors.chipBg,
                      borderColor: colors.chipBorder,
                      opacity: canGoNextMonth ? 1 : 0.35,
                    },
                  ]}
                  disabled={!canGoNextMonth}
                  onPress={handleNextMonth}
                >
                  <Feather name="chevron-right" size={16} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.calAttendedBadge, { backgroundColor: colors.accentLight, borderColor: colors.accentBorder }]}>
              <View style={[styles.calAttendedDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.calAttendedText, { color: colors.accent }]}>
                {activeMonthStat?.isUpcoming ? '—' : `${activeMonthStat?.percentage}%`}
                {'\n'}Month
              </Text>
            </View>
          </View>

          {/* Present / Absent / Off Summary Pills */}
          <View style={[styles.calStatsBox, { backgroundColor: colors.chipBg, borderColor: colors.cardBorder }]}>
            <View style={styles.calStatCol}>
              <Text style={[styles.calStatLabelBlue, { color: '#10B981' }]}>PRESENT</Text>
              <Text style={[styles.calStatValDark, { color: colors.textPrimary }]}>
                {monthGrid.presentCount} Days
              </Text>
            </View>
            <View
              style={[
                styles.calStatCol,
                styles.calStatColBorder,
                { borderLeftColor: colors.divider, borderRightColor: colors.divider },
              ]}
            >
              <Text style={[styles.calStatLabelRed, { color: '#F43F5E' }]}>ABSENT</Text>
              <Text style={[styles.calStatValRed, { color: '#F43F5E' }]}>
                {monthGrid.absentCount} Days
              </Text>
            </View>
            <View style={styles.calStatCol}>
              <Text style={[styles.calStatLabelGrey, { color: colors.textMuted }]}>OFF / WKND</Text>
              <Text style={[styles.calStatValGrey, { color: colors.textMuted }]}>
                {monthGrid.offCount} Days
              </Text>
            </View>
          </View>

          {/* Days of Week Header */}
          <View style={styles.weekHeaderRow}>
            {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
              <Text key={d} style={[styles.weekHeaderText, { color: colors.textMuted }]}>
                {d}
              </Text>
            ))}
          </View>

          {/* Real Month Dates Grid (aligned to Mon–Sun & bounded by custom start/end dates) */}
          <View style={styles.daysGrid}>
            {Array.from({ length: monthGrid.leadingBlanks }).map((_, idx) => (
              <View key={`lead-${idx}`} style={styles.dayCellWrapper}>
                <View style={styles.dayCircleEmpty} />
              </View>
            ))}

            {monthGrid.days.map((item) => {
              const isToday = item.isoDate === todayISO;
              const presentFill = isDark ? '#059669' : '#10B981';
              const absentFill = isDark ? '#DC2626' : '#F43F5E';

              const dayBg =
                item.status === 'present'
                  ? presentFill
                  : item.status === 'absent'
                  ? absentFill
                  : item.status === 'outside'
                  ? 'transparent'
                  : colors.chipBg;

              const dayTextColor =
                item.status === 'present' || item.status === 'absent'
                  ? '#FFFFFF'
                  : item.status === 'outside'
                  ? colors.chipBorder
                  : colors.textMuted;

              return (
                <View key={item.isoDate} style={styles.dayCellWrapper}>
                  <TouchableOpacity
                    activeOpacity={item.status === 'outside' ? 1 : 0.75}
                    disabled={item.status === 'outside'}
                    onPress={() => setSelectedDayModal(item)}
                    style={[
                      styles.dayCircle,
                      {
                        backgroundColor: dayBg,
                        borderWidth:
                          item.status === 'off' || item.status === 'upcoming' ? 1 : 0,
                        borderColor: colors.chipBorder,
                        borderStyle: item.status === 'upcoming' ? 'dashed' : 'solid',
                        opacity: item.status === 'outside' ? 0.32 : 1,
                      },
                      isToday && styles.dayCircleSelectedRing,
                    ]}
                  >
                    <Text style={[styles.dayNumberText, { color: dayTextColor }]}>
                      {item.day}
                    </Text>
                    {item.status === 'present' && <View style={styles.dayDot} />}
                  </TouchableOpacity>
                </View>
              );
            })}

            {Array.from({ length: monthGrid.trailingBlanks }).map((_, idx) => (
              <View key={`trail-${idx}`} style={styles.dayCellWrapper}>
                <View style={styles.dayCircleEmpty} />
              </View>
            ))}
          </View>

          {/* Calendar Legend */}
          <View style={[styles.calLegendRow, { borderTopColor: colors.divider }]}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: isDark ? '#059669' : '#10B981' }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>Present</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: isDark ? '#DC2626' : '#F43F5E' }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>Absent</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.chipBorder }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>Off / Upcoming</Text>
            </View>
          </View>

          <View style={[styles.calHintBanner, { backgroundColor: colors.chipBg }]}>
            <Text style={[styles.calHintText, { color: colors.textMuted }]}>
              Tap any date inside the semester window for the 6-hour log. Dimmed dates fall outside Admin&apos;s semester dates.
            </Text>
          </View>
        </View>

        {/* Attendance Analytics Card (Synced with Custom Semester Months) */}
        <View
          style={[
            styles.analyticsCard,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.cardBorder,
              shadowColor: colors.shadow,
              elevation: isDark ? 0 : 2,
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.analyticsHeader}>
            <View>
              <Text style={[styles.analyticsTitle, { color: colors.textPrimary }]}>
                Semester {selectedSem} Analytics
              </Text>
              <Text style={[styles.analyticsSubtitle, { color: colors.textSecondary }]}>
                Overall Sem Rate: {semOverallPct}% • Tap any bar to switch calendar month
              </Text>
            </View>
          </View>

          {activeMonthStat && (
            <View style={[styles.summaryStrip, { backgroundColor: colors.chipBg, borderColor: colors.cardBorder }]}>
              <View style={styles.summaryCol}>
                <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>SELECTED MONTH</Text>
                <Text style={[styles.summaryMainVal, { color: colors.textPrimary }]}>
                  {activeMonthStat.shortLabel} {activeMonthStat.year}
                </Text>
                <Text style={[styles.summarySubText, { color: colors.textSecondary }]}>
                  {activeMonthStat.isUpcoming
                    ? 'Upcoming'
                    : `${activeMonthStat.present} of ${activeMonthStat.total} days`}
                </Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.divider }]} />
              <View style={styles.summaryCol}>
                <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>MONTH RATE</Text>
                <Text style={[styles.summaryMainVal, { color: colors.accent }]}>
                  {activeMonthStat.isUpcoming ? '—' : `${activeMonthStat.percentage}%`}
                </Text>
                <Text style={[styles.summarySubTextBlue, { color: colors.accent }]}>
                  {activeMonthStat.isUpcoming
                    ? 'Not started yet'
                    : `${activeMonthStat.margin} vs 75%`}
                </Text>
              </View>
            </View>
          )}

          {/* Scaled Bar Chart */}
          <View style={[styles.cleanChartWrapper, { backgroundColor: colors.chipBg, borderColor: colors.cardBorder }]}>
            <View style={styles.chartPlotArea}>
              <View style={styles.yAxisColumn}>
                <Text style={[styles.yAxisText, { color: colors.textMuted }]}>100%</Text>
                <Text style={[styles.yAxisText, { color: colors.dangerText, fontWeight: '800' }]}>75%</Text>
                <Text style={[styles.yAxisText, { color: colors.textMuted }]}>50%</Text>
                <Text style={[styles.yAxisText, { color: colors.textMuted }]}>25%</Text>
                <Text style={[styles.yAxisText, { color: colors.textMuted }]}>0%</Text>
              </View>

              <View style={styles.plotCanvas}>
                <View style={[styles.gridLine, { bottom: CHART_HEIGHT, backgroundColor: colors.divider }]} />
                <View style={[styles.gridLineCutoff, { bottom: CHART_HEIGHT * 0.75 }]}>
                  <View style={[styles.cutoffPill, { backgroundColor: colors.dangerBg }]}>
                    <Text style={[styles.cutoffPillText, { color: colors.dangerText }]}>75% MIN</Text>
                  </View>
                </View>
                <View style={[styles.gridLine, { bottom: CHART_HEIGHT * 0.5, backgroundColor: colors.divider }]} />
                <View style={[styles.gridLine, { bottom: CHART_HEIGHT * 0.25, backgroundColor: colors.divider }]} />
                <View style={[styles.gridLineBase, { bottom: 0, backgroundColor: colors.cardBorder }]} />

                <View style={styles.barsOverlayRow}>
                  {monthlyStats.map((item, idx) => {
                    const isSelected = idx === safeMonthIdx;
                    const barPixelHeight = item.isUpcoming
                      ? 12
                      : Math.max(8, (item.percentage / 100) * CHART_HEIGHT);
                    return (
                      <TouchableOpacity
                        key={item.key}
                        activeOpacity={0.8}
                        onPress={() => setSelectedMonthIdx(idx)}
                        style={styles.barColumnTouch}
                      >
                        <View style={[styles.barValueBubble, isSelected && styles.barValueBubbleActive]}>
                          <Text
                            style={[
                              styles.barValueBubbleText,
                              isSelected && styles.barValueBubbleTextActive,
                            ]}
                          >
                            {item.isUpcoming ? '—' : `${Math.round(item.percentage)}%`}
                          </Text>
                        </View>
                        <View style={styles.barSlotTrack}>
                          <View
                            style={[
                              styles.barActualFill,
                              {
                                height: barPixelHeight,
                                backgroundColor: isSelected
                                  ? colors.accent
                                  : item.isUpcoming
                                  ? colors.chipBorder
                                  : colors.accentBorder,
                              },
                            ]}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.xAxisRow}>
              <View style={{ width: 36 }} />
              <View style={styles.xAxisLabelsContainer}>
                {monthlyStats.map((item, idx) => {
                  const isSelected = idx === safeMonthIdx;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => setSelectedMonthIdx(idx)}
                      style={styles.xAxisItem}
                    >
                      <Text
                        style={[
                          styles.xAxisMonthText,
                          { color: isSelected ? colors.accent : colors.textSecondary },
                          isSelected && { fontWeight: '800' },
                        ]}
                      >
                        {item.shortLabel}
                      </Text>
                      <Text
                        style={[
                          styles.xAxisCountText,
                          { color: isSelected ? colors.accent : colors.textMuted },
                        ]}
                      >
                        {item.isUpcoming ? 'Soon' : `${item.present}/${item.total}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={[styles.safeStandingPill, { backgroundColor: colors.chipBg, borderColor: colors.cardBorder }]}>
            <View style={styles.safeStandingLeft}>
              <View style={[styles.safeStandingDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.safeStandingLabel, { color: colors.textSecondary }]}>
                Semester Margin:
              </Text>
            </View>
            <View style={[styles.safeStandingBadge, { backgroundColor: colors.accentLight }]}>
              <Text style={[styles.safeStandingBadgeText, { color: colors.accent }]}>
                +{semSafeLeaves} Safe Days Available
              </Text>
            </View>
          </View>
        </View>

        {/* ==================== SUBJECT-WISE BREAKDOWN SECTION ==================== */}
        <View style={styles.breakdownHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Subject-wise Breakdown {activeConfig.status === 'active' ? '(Live)' : ''}
          </Text>
          <Text style={[styles.courseCount, { color: colors.textSecondary }]}>
            {displayedSubjects.length} Courses
          </Text>
        </View>

        {displayedSubjects.map((sub) => {
          const statusColor =
            sub.total === 0
              ? colors.textMuted
              : sub.percentage < 75
              ? '#EF4444'
              : sub.percentage < 80
              ? '#F59E0B'
              : '#10B981';

          return (
            <View
              key={sub.id}
              style={[
                styles.subjectCard,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                  elevation: isDark ? 0 : 1,
                },
              ]}
            >
              <View style={styles.subjectRow}>
                <View
                  style={[
                    styles.subjectIcon,
                    {
                      borderColor: statusColor,
                      backgroundColor: isDark ? colors.chipBg : colors.cardBg,
                    },
                  ]}
                >
                  <Text style={[styles.subjectIconText, { color: statusColor }]}>{sub.code}</Text>
                </View>
                <View style={styles.subjectInfo}>
                  <Text style={[styles.subjectName, { color: colors.textPrimary }]}>{sub.name}</Text>
                  <Text style={[styles.subjectStats, { color: colors.textSecondary }]}>
                    {sub.total > 0
                      ? `${sub.attended} of ${sub.total} attended • ${sub.status}`
                      : 'Starts next semester'}
                  </Text>
                </View>
                <View style={styles.subjectRight}>
                  <Text style={[styles.subjectPercentage, { color: statusColor }]}>
                    {sub.total > 0 ? `${sub.percentage}%` : '—'}
                  </Text>
                  <View style={[styles.leavesBadge, { backgroundColor: `${statusColor}18` }]}>
                    <Text style={[styles.leavesText, { color: statusColor }]}>{sub.leaves}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.progressBarBackground, { backgroundColor: colors.chipBg }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${sub.percentage}%`, backgroundColor: statusColor },
                  ]}
                />
              </View>

              {sub.criticalMessage && (
                <View
                  style={[
                    styles.criticalAlert,
                    { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
                  ]}
                >
                  <Ionicons name="warning-outline" size={16} color={colors.dangerText} />
                  <Text style={[styles.criticalAlertText, { color: colors.dangerText }]}>
                    {sub.criticalMessage}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* 6-Hour Breakdown Modal */}
      <Modal
        visible={selectedDayModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedDayModal(null)}
      >
        <TouchableOpacity
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          activeOpacity={1}
          onPress={() => setSelectedDayModal(null)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.modalBg,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.modalCloseBtn, { backgroundColor: colors.chipBg }]}
              onPress={() => setSelectedDayModal(null)}
            >
              <Feather name="x" size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            {selectedDayModal && (
              <>
                <View style={styles.modalHeaderRow}>
                  <View
                    style={[
                      styles.modalDateCircle,
                      selectedDayModal.status === 'present' && {
                        backgroundColor: isDark ? '#059669' : '#10B981',
                      },
                      selectedDayModal.status === 'absent' && {
                        backgroundColor: isDark ? '#DC2626' : '#F43F5E',
                      },
                      (selectedDayModal.status === 'off' ||
                        selectedDayModal.status === 'upcoming') && {
                        backgroundColor: colors.chipBorder,
                      },
                    ]}
                  >
                    <Text style={styles.modalDateCircleText}>{selectedDayModal.day}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalDateTitle, { color: colors.modalText }]}>
                      {currentMonthSlot?.fullLabel.split(' ')[0]} {selectedDayModal.day},{' '}
                      {currentMonthSlot?.year}
                    </Text>
                    <Text
                      style={[
                        styles.modalStatusSub,
                        selectedDayModal.status === 'present' && { color: colors.successText },
                        selectedDayModal.status === 'absent' && { color: colors.dangerText },
                        (selectedDayModal.status === 'off' ||
                          selectedDayModal.status === 'upcoming') && { color: colors.textMuted },
                      ]}
                    >
                      {selectedDayModal.detail}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.modalDividerRow,
                    { borderTopColor: colors.divider, borderBottomColor: colors.divider },
                  ]}
                >
                  <Text style={[styles.modalDividerLeft, { color: colors.textSecondary }]}>
                    Daily Schedule Breakdown:
                  </Text>
                  <Text style={[styles.modalDividerRight, { color: colors.textPrimary }]}>
                    6 Academic Periods
                  </Text>
                </View>

                <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                  {hourlyScheduleData.map((item, idx) => {
                    const isPresent = selectedDayModal.status === 'present';
                    const isAbsent = selectedDayModal.status === 'absent';

                    const cardBg = isPresent
                      ? colors.successBg
                      : isAbsent
                      ? colors.dangerBg
                      : colors.chipBg;
                    const cardBorder = isPresent
                      ? colors.successBorder
                      : isAbsent
                      ? colors.dangerBorder
                      : colors.cardBorder;
                    const statusTextColor = isPresent
                      ? colors.successText
                      : isAbsent
                      ? colors.dangerText
                      : colors.textSecondary;

                    return (
                      <View
                        key={idx}
                        style={[
                          styles.periodCard,
                          { backgroundColor: cardBg, borderColor: cardBorder },
                        ]}
                      >
                        <View style={styles.periodLeft}>
                          <Feather
                            name={isPresent ? 'check-circle' : isAbsent ? 'x-circle' : 'minus-circle'}
                            size={16}
                            color={statusTextColor}
                            style={{ marginTop: 2, marginRight: 8 }}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.periodHourText, { color: colors.textMuted }]}>
                              {item.hour}
                            </Text>
                            <Text style={[styles.periodSubjectText, { color: colors.modalText }]}>
                              {item.subject}
                            </Text>
                            <Text style={[styles.periodProfText, { color: colors.textSecondary }]}>
                              {item.hall} • {item.prof}
                            </Text>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.periodBadge,
                            {
                              backgroundColor: colors.modalBg,
                              borderWidth: 1,
                              borderColor: cardBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.periodBadgeText, { color: statusTextColor }]}>
                            {isPresent
                              ? 'Present'
                              : isAbsent
                              ? 'Absent'
                              : selectedDayModal.status === 'upcoming'
                              ? 'Upcoming'
                              : 'No Lecture'}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>

                <TouchableOpacity
                  style={[styles.modalDoneBtn, { backgroundColor: colors.accent }]}
                  onPress={() => setSelectedDayModal(null)}
                >
                  <Text style={styles.modalDoneBtnText}>Close Breakdown</Text>
                </TouchableOpacity>
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 18, paddingBottom: 145 },
  attTopBar: {
    marginTop: 38,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  attTopBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  attAvatarRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attAvatarText: { fontSize: 12, fontWeight: '800', color: '#FFF' },
  attTopBarTitle: { fontSize: 17, fontWeight: '800' },
  attQrIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  yearSelectorContainer: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    marginBottom: 10,
    gap: 4,
  },
  yearBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 12 },
  yearBtnActive: { elevation: 2 },
  yearBtnText: { fontSize: 12, fontWeight: '700' },
  yearBtnTextActive: { fontWeight: '800' },

  semToggleContainer: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  semToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 9,
    gap: 6,
  },
  semDot: { width: 6, height: 6, borderRadius: 3 },
  semToggleText: { fontSize: 12, fontWeight: '700' },

  semDurationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
    gap: 8,
  },
  semDurationLeft: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  semDurationText: { fontSize: 11, fontWeight: '700', flex: 1 },
  semStatusTag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  semStatusTagText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.4 },

  calendarCard: { borderRadius: 24, padding: 18, marginBottom: 16 },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  calSessionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  calMonthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },
  monthArrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthTitle: { fontSize: 15, fontWeight: '800', flexShrink: 1 },
  calAttendedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 6,
  },
  calAttendedDot: { width: 6, height: 6, borderRadius: 3 },
  calAttendedText: { fontSize: 11, fontWeight: '800', lineHeight: 14 },

  calStatsBox: {
    flexDirection: 'row',
    borderRadius: 16,
    paddingVertical: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  calStatCol: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  calStatColBorder: { borderLeftWidth: 1, borderRightWidth: 1 },
  calStatLabelBlue: { fontSize: 10, fontWeight: '800' },
  calStatValDark: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  calStatLabelRed: { fontSize: 10, fontWeight: '800' },
  calStatValRed: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  calStatLabelGrey: { fontSize: 10, fontWeight: '800' },
  calStatValGrey: { fontSize: 14, fontWeight: '800', marginTop: 2 },

  weekHeaderRow: { flexDirection: 'row', marginBottom: 8 },
  weekHeaderText: { width: '14.28%', textAlign: 'center', fontSize: 10, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCellWrapper: { width: '14.28%', alignItems: 'center', marginVertical: 4 },
  dayCircleEmpty: { width: 36, height: 36 },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleSelectedRing: { borderWidth: 2.5, borderColor: '#3B82F6' },
  dayNumberText: { fontSize: 12, fontWeight: '700' },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.75)',
    marginTop: 1,
  },

  calLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '500' },
  calHintBanner: { borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, marginTop: 10 },
  calHintText: { fontSize: 11, textAlign: 'center', lineHeight: 16 },

  analyticsCard: { borderRadius: 24, padding: 18, marginBottom: 22 },
  analyticsHeader: { marginBottom: 14 },
  analyticsTitle: { fontSize: 16, fontWeight: '800' },
  analyticsSubtitle: { fontSize: 11, fontWeight: '500', marginTop: 2 },

  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  summaryCol: { flex: 1 },
  summaryDivider: { width: 1, height: 34, marginHorizontal: 12 },
  summaryLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  summaryMainVal: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  summarySubText: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  summarySubTextBlue: { fontSize: 11, fontWeight: '700', marginTop: 1 },

  cleanChartWrapper: { borderRadius: 18, padding: 14, borderWidth: 1 },
  chartPlotArea: { flexDirection: 'row', height: CHART_HEIGHT + 28, alignItems: 'flex-end' },
  yAxisColumn: {
    width: 36,
    height: CHART_HEIGHT,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  yAxisText: { fontSize: 9, fontWeight: '700' },
  plotCanvas: { flex: 1, height: CHART_HEIGHT, position: 'relative', justifyContent: 'flex-end' },
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1 },
  gridLineBase: { position: 'absolute', left: 0, right: 0, height: 1.5 },
  gridLineCutoff: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderBottomWidth: 1.5,
    borderColor: '#F43F5E',
    borderStyle: 'dashed',
    zIndex: 15,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  cutoffPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: -10 },
  cutoffPillText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.4 },

  barsOverlayRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: CHART_HEIGHT,
    zIndex: 10,
  },
  barColumnTouch: { alignItems: 'center', flex: 1 },
  barValueBubble: { marginBottom: 4, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 6 },
  barValueBubbleActive: { backgroundColor: '#1E40AF' },
  barValueBubbleText: { fontSize: 10, fontWeight: '700', color: '#64748B' },
  barValueBubbleTextActive: { color: '#FFF', fontWeight: '800' },
  barSlotTrack: {
    width: 26,
    height: CHART_HEIGHT,
    backgroundColor: 'rgba(148,163,184,0.2)',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barActualFill: { width: '100%', borderRadius: 8 },

  xAxisRow: { flexDirection: 'row', marginTop: 10 },
  xAxisLabelsContainer: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
  xAxisItem: { alignItems: 'center', flex: 1 },
  xAxisMonthText: { fontSize: 11, fontWeight: '700' },
  xAxisCountText: { fontSize: 10, fontWeight: '500', marginTop: 1 },

  safeStandingPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    marginTop: 14,
  },
  safeStandingLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  safeStandingDot: { width: 8, height: 8, borderRadius: 4 },
  safeStandingLabel: { fontSize: 12, fontWeight: '600' },
  safeStandingBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  safeStandingBadgeText: { fontSize: 11, fontWeight: '800' },

  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  courseCount: { fontSize: 12, fontWeight: '600' },
  subjectCard: { borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1 },
  subjectRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  subjectIcon: {
    width: 46,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  subjectIconText: { fontSize: 11, fontWeight: '800' },
  subjectInfo: { flex: 1, marginRight: 8 },
  subjectName: { fontSize: 14, fontWeight: '700', marginBottom: 3 },
  subjectStats: { fontSize: 12, fontWeight: '500' },
  subjectRight: { alignItems: 'flex-end' },
  subjectPercentage: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  leavesBadge: { paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 6 },
  leavesText: { fontSize: 10, fontWeight: '800' },
  progressBarBackground: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  criticalAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 9,
    borderRadius: 10,
    marginTop: 12,
    borderWidth: 1,
  },
  criticalAlertText: { fontSize: 11, fontWeight: '600', marginLeft: 6, flex: 1 },

  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: { width: '100%', maxWidth: 370, borderRadius: 24, padding: 20 },
  modalCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  modalHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 30 },
  modalDateCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDateCircleText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  modalDateTitle: { fontSize: 16, fontWeight: '800' },
  modalStatusSub: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  modalDividerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 8,
    marginVertical: 12,
  },
  modalDividerLeft: { fontSize: 11, fontWeight: '500' },
  modalDividerRight: { fontSize: 11, fontWeight: '700' },
  periodCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  periodLeft: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, marginRight: 8 },
  periodHourText: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  periodSubjectText: { fontSize: 12, fontWeight: '800', marginVertical: 1 },
  periodProfText: { fontSize: 10 },
  periodBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  periodBadgeText: { fontSize: 10, fontWeight: '700' },
  modalDoneBtn: { borderRadius: 14, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  modalDoneBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});