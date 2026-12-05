import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Animated,
  Easing,
  TouchableWithoutFeedback,
  StatusBar,
  Platform,
} from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../../lib/ThemeContext';
import {
  getStudentActivityPoints,
  getActivityPointHistory,
  ActivityPointLog,
} from '../../lib/activityPointsStore';
import {
  getStudentAttendanceSummary,
  getLiveQRSession,
  getStudentWarnings,
  LiveQRSession,
  ShortageWarning,
} from '../../lib/attendanceStore';
import { getStudentCoursesBundle } from '../../lib/coursesStore';
import {
  getActiveSemesterConfig,
  getSemesterDurationText,
  DEFAULT_SEMESTER_CONFIGS,
  SemesterConfig,
} from '../../lib/semesterStore';

const TODAY_SCHEDULE = [
  { time: '09:00 AM', title: 'CS302: Embedded Systems & RTOS', room: 'Hall 304', prof: 'Dr. Rostova', status: 'Completed' },
  { time: '10:30 AM', title: 'CS301: Operating Systems', room: 'Hall B', prof: 'Prof. Henderson', status: 'Next Up' },
  { time: '01:00 PM', title: 'CS305: Software Engineering', room: 'Seminar Room 1', prof: 'Prof. V. Sharma', status: 'Upcoming' },
  { time: '02:00 PM', title: 'CS308: Computer Networks Lab', room: 'Lab 04', prof: 'Prof. Henderson', status: 'Upcoming' },
];

export default function HomeScreen() {
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false);
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  // Synced Student State
  const [studentName, setStudentName] = useState('Alex');
  const [studentRoll, setStudentRoll] = useState('CS-2024-88');
  const [studentInitials, setStudentInitials] = useState('AC');
  const [overallPct, setOverallPct] = useState(86.4);
  const [attendedClasses, setAttendedClasses] = useState(129);
  const [totalClasses, setTotalClasses] = useState(148);
  const [missedClasses, setMissedClasses] = useState(19);
  const [activityPoints, setActivityPoints] = useState(68);
  const [pointsHistory, setPointsHistory] = useState<ActivityPointLog[]>([]);
  const [liveSession, setLiveSession] = useState<LiveQRSession | null>(null);
  const [warnings, setWarnings] = useState<ShortageWarning[]>([]);
  const [pendingAssignment, setPendingAssignment] = useState<{
    title: string;
    subjectCode: string;
    dueDate: string;
  } | null>(null);
  const [activeSem, setActiveSem] = useState<SemesterConfig>(DEFAULT_SEMESTER_CONFIGS[5]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(colors.bg);
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
    }
  }, [isDark, colors.bg]);

  const upperWaveGlide = useRef(new Animated.Value(0));
  const lowerWaveGlide = useRef(new Animated.Value(0));
  const bubble1 = useRef(new Animated.Value(0));
  const bubble2 = useRef(new Animated.Value(0));
  const bubble3 = useRef(new Animated.Value(0));
  const qrDotBlink = useRef(new Animated.Value(1));

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(upperWaveGlide.current, {
          toValue: 1,
          duration: 3400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(upperWaveGlide.current, {
          toValue: 0,
          duration: 3400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(lowerWaveGlide.current, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(lowerWaveGlide.current, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    const startBubbleLoop = (anim: Animated.Value, duration: number, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    startBubbleLoop(bubble1.current, 2800, 0);
    startBubbleLoop(bubble2.current, 3400, 900);
    startBubbleLoop(bubble3.current, 3000, 1800);

    Animated.loop(
      Animated.sequence([
        Animated.timing(qrDotBlink.current, {
          toValue: 0.15,
          duration: 650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(qrDotBlink.current, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const syncDashboard = useCallback(async () => {
    const storedUserId = await SecureStore.getItemAsync('student_userId');
    const [summary, qrSession, semConfig] = await Promise.all([
      getStudentAttendanceSummary(storedUserId),
      getLiveQRSession(),
      getActiveSemesterConfig(),
    ]);

    const student = summary.student;
    const subjectCodes = Object.keys(student.subjectAttendance);

    const [pts, history, studentWarnings, coursesBundle] = await Promise.all([
      getStudentActivityPoints(student.rollNo),
      getActivityPointHistory(student.rollNo),
      getStudentWarnings(student.id),
      getStudentCoursesBundle(student.id, subjectCodes),
    ]);

    setStudentName(student.name.split(' ')[0]);
    setStudentRoll(student.rollNo);
    setStudentInitials(student.initials);
    setOverallPct(summary.overallPct);
    setAttendedClasses(summary.attended);
    setTotalClasses(summary.total);
    setMissedClasses(summary.missed);
    setActivityPoints(pts);
    setPointsHistory(history);
    setLiveSession(qrSession);
    setWarnings(studentWarnings);
    setActiveSem(semConfig);

    const nextPending = coursesBundle.assignments.find(
      (a) => a.status === 'Active' && (!a.mySubmission || a.mySubmission.status === 'Pending')
    );
    setPendingAssignment(
      nextPending
        ? {
            title: nextPending.title,
            subjectCode: nextPending.subjectCode,
            dueDate: nextPending.dueDate,
          }
        : null
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      syncDashboard();
    }, [syncDashboard])
  );

  const upperWaveTranslateX = upperWaveGlide.current.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 16],
  });

  const lowerWaveTranslateX = lowerWaveGlide.current.interpolate({
    inputRange: [0, 1],
    outputRange: [12, -12],
  });

  const getBubbleStyle = (anim: Animated.Value, riseDistance: number) => ({
    opacity: anim.interpolate({
      inputRange: [0, 0.2, 0.8, 1],
      outputRange: [0, 0.85, 0.85, 0],
    }),
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [2, -riseDistance],
        }),
      },
    ],
  });

  // Activity points color scale: Red < 60, Amber 60–75, Green > 75
  const getActivityPointsColor = (points: number) => {
    if (points < 60) return isDark ? '#F87171' : '#DC2626';
    if (points <= 75) return isDark ? '#FBBF24' : '#D97706';
    return isDark ? '#34D399' : '#059669';
  };
  const getActivityPointsLabel = (points: number) => {
    if (points < 60) return 'Low Activity';
    if (points <= 75) return 'Moderate';
    return 'Active';
  };
  const getActivityPointsBg = (points: number) => {
    if (points < 60) return isDark ? '#1C0A0D' : '#FEF2F2';
    if (points <= 75) return isDark ? '#1F1607' : '#FFFBEB';
    return isDark ? '#071A12' : '#ECFDF5';
  };
  const getActivityPointsBorder = (points: number) => {
    if (points < 60) return isDark ? '#7F1D1D' : '#FECACA';
    if (points <= 75) return isDark ? '#78350F' : '#FDE68A';
    return isDark ? '#065F46' : '#A7F3D0';
  };

  const isSafeAttendance = overallPct >= 75;
  const marginVs75 = Number((overallPct - 75).toFixed(1));
  const latestWarning = warnings[0] || null;

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.headerRow, { backgroundColor: colors.bg }]}>
          <View style={[styles.headerLeft, { backgroundColor: colors.bg }]}>
            <View style={[styles.greetingRow, { backgroundColor: colors.bg }]}>
              <Text style={[styles.greetingText, { color: colors.textPrimary }]}>
                Hello, {studentName}
              </Text>
              <View
                style={[
                  styles.rollBadge,
                  { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
                ]}
              >
                <Text style={[styles.rollBadgeText, { color: colors.accent }]} numberOfLines={1}>
                  {studentRoll}
                </Text>
              </View>
            </View>
            <Text style={[styles.subtitleText, { color: colors.textSecondary }]}>
              Sem {activeSem.sem} • {getSemesterDurationText(activeSem)}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.avatarContainer}
            onPress={() => router.push('/student/profile')}
          >
            <View style={[styles.avatarOuterRing, { backgroundColor: colors.accent }]}>
              <View style={[styles.avatarInnerBox, { backgroundColor: colors.cardBg }]}>
                <Text style={[styles.avatarInitials, { color: colors.accent }]}>
                  {studentInitials}
                </Text>
              </View>
            </View>
            {warnings.length > 0 && <View style={styles.notificationDot} />}
          </TouchableOpacity>
        </View>

        {/* Live Shortage Warning Banner (from Teacher Attendance or Class Teacher Hub) */}
        {latestWarning && (
          <TouchableOpacity
            activeOpacity={0.86}
            style={[
              styles.warningBanner,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
            onPress={() =>
              Alert.alert(
                `Attendance Alert (${latestWarning.subjectCode})`,
                `${latestWarning.message}\n\nSent by: ${latestWarning.sentBy}`
              )
            }
          >
            <Feather name="alert-triangle" size={16} color={colors.dangerText} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.warningBannerTitle, { color: colors.dangerText }]}>
                Shortage Notice • {latestWarning.subjectCode === 'ALL' ? 'Overall' : latestWarning.subjectCode}
              </Text>
              <Text
                style={[styles.warningBannerSub, { color: colors.textSecondary }]}
                numberOfLines={2}
              >
                {latestWarning.message}
              </Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.dangerText} />
          </TouchableOpacity>
        )}

        {/* Attendance Hero Card */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.cardBorder,
              borderWidth: 1,
              elevation: isDark ? 0 : 2,
              shadowColor: colors.shadow,
            },
          ]}
        >
          {isDark ? (
            <>
              <View
                style={[
                  styles.glowCircleTopRight,
                  { backgroundColor: 'rgba(59, 130, 246, 0.1)' },
                ]}
              />
              <View
                style={[
                  styles.glowCircleBottomRight,
                  { backgroundColor: 'rgba(59, 130, 246, 0.08)' },
                ]}
              />
            </>
          ) : (
            <>
              <View style={styles.glowCircleTopRight} />
              <View style={styles.glowCircleBottomRight} />
            </>
          )}

          <View style={[styles.heroHeaderRow, { backgroundColor: colors.cardBg }]}>
            <Text
              style={[styles.heroHeaderTitle, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              OVERALL ATTENDANCE <Text style={[styles.dotSeparator, { color: colors.textMuted }]}>•</Text>{' '}
              <Text style={[styles.semHighlight, { color: colors.accent }]}>
                SEM {activeSem.sem}
              </Text>
            </Text>

            <View
              style={[
                styles.safeZonePill,
                {
                  backgroundColor: isSafeAttendance ? colors.accentLight : colors.dangerBg,
                  borderColor: isSafeAttendance ? colors.accentBorder : colors.dangerBorder,
                },
              ]}
            >
              <View
                style={[
                  styles.safeZoneDot,
                  { backgroundColor: isSafeAttendance ? colors.accent : colors.dangerText },
                ]}
              />
              <Text
                style={[
                  styles.safeZoneText,
                  { color: isSafeAttendance ? colors.accent : colors.dangerText },
                ]}
                numberOfLines={1}
              >
                {isSafeAttendance ? 'Safe Zone (≥75%)' : 'Below 75% Cutoff'}
              </Text>
            </View>
          </View>

          <View style={styles.heroBodyRow}>
            <View
              style={[
                styles.orbOuterRing,
                {
                  backgroundColor: isDark ? '#0C0C0E' : '#F8FAFC',
                  borderColor: isDark ? '#1F1F24' : '#BFDBFE',
                },
              ]}
            >
              <View
                style={[
                  styles.orbContainer,
                  { backgroundColor: isDark ? '#000000' : '#F1F6FF' },
                ]}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.animatedWaveLayer,
                    { transform: [{ translateX: upperWaveTranslateX }] },
                  ]}
                >
                  <Svg
                    width={INNER_ORB + 72}
                    height={INNER_ORB}
                    viewBox="0 0 200 120"
                    preserveAspectRatio="none"
                  >
                    <Defs>
                      <LinearGradient id="upperBufferGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop
                          offset="0%"
                          stopColor={isDark ? '#1D4ED8' : '#82B7DC'}
                          stopOpacity="0.95"
                        />
                        <Stop
                          offset="100%"
                          stopColor={isDark ? '#1E40AF' : '#60A5FA'}
                          stopOpacity="0.98"
                        />
                      </LinearGradient>
                    </Defs>
                    <Path
                      d="M0,15 C45,9 95,22 145,13 C172,9 188,12 200,15 L200,120 L0,120 Z"
                      fill={isDark ? '#1E40AF' : '#5294F7'}
                    />
                    <Path
                      d="M0,18 C50,24 105,11 155,19 C178,22 190,17 200,18 L200,120 L0,120 Z"
                      fill="url(#upperBufferGrad)"
                    />
                  </Svg>
                </Animated.View>

                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.animatedWaveLayer,
                    { transform: [{ translateX: lowerWaveTranslateX }] },
                  ]}
                >
                  <Svg
                    width={INNER_ORB + 72}
                    height={INNER_ORB}
                    viewBox="0 0 200 120"
                    preserveAspectRatio="none"
                  >
                    <Defs>
                      <LinearGradient id="lowerBaseGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop
                          offset="0%"
                          stopColor={isDark ? '#1D4ED8' : '#2B6CE6'}
                          stopOpacity="1"
                        />
                        <Stop offset="50%" stopColor="#2563EB" stopOpacity="1" />
                        <Stop offset="100%" stopColor="#1D4ED8" stopOpacity="1" />
                      </LinearGradient>
                    </Defs>
                    <Path
                      d="M0,33 C55,29 110,37 160,32 C180,30 192,32 200,33 L200,120 L0,120 Z"
                      fill="url(#lowerBaseGrad)"
                    />
                    <Path
                      d="M0,33 C55,29 110,37 160,32 C180,30 192,32 200,33"
                      stroke={isDark ? 'rgba(30, 64, 175, 0.55)' : 'rgba(191, 219, 254, 0.55)'}
                      strokeWidth="1.2"
                      fill="none"
                    />
                  </Svg>
                </Animated.View>

                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.waterBubble,
                    {
                      bottom: 6,
                      left: 26,
                      width: 5,
                      height: 5,
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.6)'
                        : 'rgba(255, 255, 255, 0.88)',
                    },
                    getBubbleStyle(bubble1.current, 14),
                  ]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.waterBubble,
                    {
                      bottom: 8,
                      right: 24,
                      width: 8,
                      height: 8,
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.5)'
                        : 'rgba(255, 255, 255, 0.88)',
                    },
                    getBubbleStyle(bubble2.current, 16),
                  ]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.waterBubble,
                    {
                      bottom: 4,
                      left: 50,
                      width: 4,
                      height: 4,
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.7)'
                        : 'rgba(255, 255, 255, 0.88)',
                    },
                    getBubbleStyle(bubble3.current, 12),
                  ]}
                />

                <View style={styles.orbTextOverlay} pointerEvents="none">
                  <Text style={styles.orbPercentageText}>{overallPct}%</Text>
                  <View
                    style={[
                      styles.orbTrendPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59, 130, 246, 0.3)'
                          : 'rgba(15, 23, 42, 0.28)',
                      },
                    ]}
                  >
                    <Text style={[styles.orbTrendText, { color: isDark ? '#BFDBFE' : '#EFF6FF' }]}>
                      {marginVs75 >= 0 ? `+${marginVs75}%` : `${marginVs75}%`} cutoff
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.metricsColumn}>
              <View
                style={[
                  styles.metricRowCard,
                  { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
                ]}
              >
                <View style={styles.metricLeftGroup}>
                  <View style={styles.metricIconBlue}>
                    <Feather name="check" size={14} color="#2563EB" />
                  </View>
                  <View>
                    <Text style={styles.metricLabel}>Attended</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {attendedClasses} / {totalClasses}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.presentPill,
                    {
                      backgroundColor: isDark ? colors.successBg : '#EFF6FF',
                      borderColor: isDark ? colors.successBorder : '#BFDBFE',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presentPillText,
                      { color: isDark ? colors.successText : '#1E40AF' },
                    ]}
                    numberOfLines={1}
                  >
                    Present
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.metricRowCard,
                  { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
                ]}
              >
                <View style={styles.metricLeftGroup}>
                  <View style={styles.metricIconRed}>
                    <Feather name="x" size={14} color="#DC2626" />
                  </View>
                  <View>
                    <Text style={styles.metricLabel}>Missed Classes</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {missedClasses} Classes
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.missedPill,
                    {
                      backgroundColor: isDark ? colors.dangerBg : '#FEF2F2',
                      borderColor: isDark ? colors.dangerBorder : '#FECACA',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.missedPillText,
                      { color: isDark ? colors.dangerText : '#DC2626' },
                    ]}
                    numberOfLines={1}
                  >
                    Missed
                  </Text>
                </View>
              </View>

              {/* Activity Points Metric (Live from Class Teacher + Tap for Reasons) */}
              <TouchableOpacity
                activeOpacity={0.82}
                style={[
                  styles.metricRowCard,
                  { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => {
                  const recent = pointsHistory.slice(0, 5);
                  const body =
                    recent.length > 0
                      ? recent
                          .map((h) => `• +${h.points} pts — ${h.reason} (${h.awardedBy})`)
                          .join('\n')
                      : 'No Class Teacher awards logged yet.';
                  Alert.alert(`Activity Points: ${activityPoints}`, body);
                }}
              >
                <View style={styles.metricLeftGroup}>
                  <View
                    style={[
                      styles.metricIconPurple,
                      { backgroundColor: getActivityPointsBg(activityPoints) },
                    ]}
                  >
                    <Feather
                      name="zap"
                      size={14}
                      color={getActivityPointsColor(activityPoints)}
                    />
                  </View>
                  <View>
                    <Text style={styles.metricLabel}>Activity Points</Text>
                    <Text
                      style={[
                        styles.metricValue,
                        { color: getActivityPointsColor(activityPoints) },
                      ]}
                    >
                      {activityPoints}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.activityPointsPill,
                    {
                      backgroundColor: getActivityPointsBg(activityPoints),
                      borderColor: getActivityPointsBorder(activityPoints),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.activityPointsPillText,
                      { color: getActivityPointsColor(activityPoints) },
                    ]}
                    numberOfLines={1}
                  >
                    {getActivityPointsLabel(activityPoints)}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Live QR Trigger Card */}
        <TouchableOpacity
          activeOpacity={0.88}
          style={[
            styles.qrTriggerCard,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.cardBorder,
              shadowColor: colors.accent,
              elevation: isDark ? 0 : 2,
            },
          ]}
          onPress={() => router.push('/student/scanner')}
        >
          <View style={styles.qrTriggerLeft}>
            <View
              style={[
                styles.qrIconBox,
                { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
              ]}
            >
              <MaterialCommunityIcons name="qrcode-scan" size={24} color={colors.accent} />
            </View>
            <View style={styles.qrTextWrapper}>
              <View style={styles.qrTitleRow}>
                <Text style={[styles.qrCardTitle, { color: colors.textPrimary }]}>
                  Scan Classroom QR
                </Text>
                <Animated.View style={[styles.qrLiveDot, { opacity: qrDotBlink.current }]} />
              </View>
              <Text
                style={[styles.qrCardSubtitle, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {liveSession
                  ? `${liveSession.hall} • ${liveSession.subjectCode} check-in live`
                  : 'Hall B • Waiting for teacher QR session'}
              </Text>
            </View>
          </View>

          <View style={[styles.qrArrowCircle, { backgroundColor: colors.accent }]}>
            <Feather name="chevron-right" size={18} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        {/* Next Activities */}
        <View style={[styles.activitiesHeaderRow, { backgroundColor: colors.bg }]}>
          <Text style={[styles.activitiesSectionTitle, { color: colors.textMuted }]}>
            NEXT ACTIVITIES
          </Text>
          <TouchableOpacity onPress={() => setScheduleModalVisible(true)}>
            <Text style={[styles.viewScheduleLink, { color: colors.accent }]}>View Schedule</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.activitiesList, { backgroundColor: colors.bg }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.activityCard,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
                shadowColor: colors.shadow,
                elevation: isDark ? 0 : 1,
              },
            ]}
            onPress={() => setScheduleModalVisible(true)}
          >
            <View style={styles.activityLeft}>
              <View
                style={[
                  styles.activityIconSlate,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <Feather name="code" size={19} color={colors.accent} />
              </View>
              <View style={styles.activityInfo}>
                <Text
                  style={[styles.activityTitle, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {liveSession ? liveSession.subjectName : 'CS301: Operating Systems'}
                </Text>
                <Text
                  style={[styles.activitySubtitle, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {liveSession
                    ? `${liveSession.hall} • ${liveSession.timeRange}`
                    : 'Prof. Henderson • Hall B'}
                </Text>
              </View>
            </View>

            <View style={[styles.timeBadgeBlue, { backgroundColor: colors.accentLight }]}>
              <Text style={[styles.timeBadgeBlueText, { color: colors.accent }]} numberOfLines={1}>
                {liveSession ? 'Live' : '10:30 AM'}
              </Text>
            </View>
          </TouchableOpacity>

          {pendingAssignment && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.activityCard,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                  shadowColor: colors.shadow,
                  elevation: isDark ? 0 : 1,
                },
              ]}
              onPress={() =>
                Alert.alert(
                  pendingAssignment.title,
                  `${pendingAssignment.subjectCode}\nDue: ${pendingAssignment.dueDate}\nOpen the Courses tab to upload your PDF submission.`
                )
              }
            >
              <View style={styles.activityLeft}>
                <View
                  style={[
                    styles.activityIconAmber,
                    {
                      backgroundColor: isDark ? '#1C0A0D' : '#FFFBEB',
                      borderColor: isDark ? '#7F1D1D' : '#FEF3C7',
                    },
                  ]}
                >
                  <Feather
                    name="clipboard"
                    size={19}
                    color={isDark ? '#F87171' : '#D97706'}
                  />
                </View>
                <View style={styles.activityInfo}>
                  <View style={styles.assignmentTitleRow}>
                    <Text
                      style={[styles.activityTitleShrink, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {pendingAssignment.title}
                    </Text>
                    <View
                      style={[
                        styles.urgentBadge,
                        {
                          backgroundColor: isDark ? colors.dangerBg : '#FEF2F2',
                          borderColor: isDark ? colors.dangerBorder : '#FEE2E2',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.urgentBadgeText,
                          { color: isDark ? colors.dangerText : '#DC2626' },
                        ]}
                        numberOfLines={1}
                      >
                        PDF Due
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.activitySubtitle, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {pendingAssignment.subjectCode} • {pendingAssignment.dueDate}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Today's Class Schedule Modal */}
      <Modal
        visible={scheduleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setScheduleModalVisible(false)}
      >
        <TouchableOpacity
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          activeOpacity={1}
          onPress={() => setScheduleModalVisible(false)}
        >
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: colors.modalBg, borderColor: colors.cardBorder, borderWidth: 1 },
              ]}
            >
              <View style={styles.modalHeader}>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                    Today&apos;s Class Schedule
                  </Text>
                  <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                    Semester {activeSem.sem} • {studentRoll}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.modalCloseBtn, { backgroundColor: colors.chipBg }]}
                  onPress={() => setScheduleModalVisible(false)}
                >
                  <Feather name="x" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              {TODAY_SCHEDULE.map((item, index) => (
                <View
                  key={index}
                  style={[styles.scheduleItemRow, { borderBottomColor: colors.divider }]}
                >
                  <View style={styles.scheduleTimeCol}>
                    <Text style={[styles.scheduleTimeText, { color: colors.textPrimary }]}>
                      {item.time}
                    </Text>
                    <Text
                      style={[
                        styles.scheduleStatusText,
                        { color: colors.textMuted },
                        item.status === 'Next Up' && { color: colors.accent, fontWeight: '800' },
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                  <View style={styles.scheduleDetailsCol}>
                    <Text style={[styles.scheduleCourseTitle, { color: colors.textPrimary }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.scheduleCourseMeta, { color: colors.textSecondary }]}>
                      {item.prof} • {item.room}
                    </Text>
                  </View>
                </View>
              ))}

              <TouchableOpacity
                style={[styles.modalDoneBtn, { backgroundColor: colors.accent }]}
                onPress={() => setScheduleModalVisible(false)}
              >
                <Text style={styles.modalDoneBtnText}>Close Schedule</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const ORB_SIZE = 126;
const INNER_ORB = 116;

const styles = StyleSheet.create({
  scrollContent: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 145 },
  headerRow: {
    marginTop: 34,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flex: 1, paddingRight: 10 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 8 },
  greetingText: { fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  rollBadge: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  rollBadgeText: { fontSize: 11, fontWeight: '700' },
  subtitleText: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  avatarContainer: { position: 'relative' },
  avatarOuterRing: {
    width: 46,
    height: 46,
    borderRadius: 16,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInnerBox: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 14, fontWeight: '800' },
  notificationDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 14,
  },
  warningBannerTitle: { fontSize: 12, fontWeight: '800' },
  warningBannerSub: { fontSize: 11, marginTop: 2, lineHeight: 15 },

  heroCard: {
    borderRadius: 26,
    padding: 18,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 16,
  },
  glowCircleTopRight: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(219, 234, 254, 0.45)',
  },
  glowCircleBottomRight: {
    position: 'absolute',
    bottom: 10,
    right: 20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(191, 219, 254, 0.3)',
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  heroHeaderTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, flexShrink: 1 },
  dotSeparator: { fontWeight: '700' },
  semHighlight: { fontWeight: '900' },
  safeZonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 0,
  },
  safeZoneDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  safeZoneText: { fontSize: 11, fontWeight: '700' },
  heroBodyRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  orbOuterRing: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    padding: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbContainer: {
    width: INNER_ORB,
    height: INNER_ORB,
    borderRadius: INNER_ORB / 2,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  animatedWaveLayer: {
    position: 'absolute',
    top: 0,
    left: -36,
    width: INNER_ORB + 72,
    height: INNER_ORB,
  },
  waterBubble: { position: 'absolute', borderRadius: 99, zIndex: 10 },
  orbTextOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: INNER_ORB,
    height: INNER_ORB,
    zIndex: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 18,
  },
  orbPercentageText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 24,
    includeFontPadding: false,
    textAlign: 'center',
    textShadowColor: 'rgba(15, 23, 42, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  orbTrendPill: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  orbTrendText: { fontSize: 10, fontWeight: '700', includeFontPadding: false },
  metricsColumn: { flex: 1, gap: 10 },
  metricRowCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  metricIconBlue: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIconRed: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricLabel: { fontSize: 10, fontWeight: '600', color: '#64748B' },
  metricValue: { fontSize: 13, fontWeight: '800', marginTop: 1, fontVariant: ['tabular-nums'] },
  presentPill: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  presentPillText: { fontSize: 9, fontWeight: '700' },
  missedPill: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  missedPillText: { fontSize: 9, fontWeight: '700' },
  metricIconPurple: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityPointsPill: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  activityPointsPillText: { fontSize: 9, fontWeight: '700' },

  qrTriggerCard: {
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    marginBottom: 22,
  },
  qrTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
    gap: 13,
  },
  qrIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrTextWrapper: { flex: 1 },
  qrTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qrCardTitle: { fontSize: 15, fontWeight: '800' },
  qrLiveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3B82F6' },
  qrCardSubtitle: { fontSize: 12, fontWeight: '500', marginTop: 3 },
  qrArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activitiesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  activitiesSectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  viewScheduleLink: { fontSize: 12, fontWeight: '700' },
  activitiesList: { gap: 12 },
  activityCard: {
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    marginBottom: 10,
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
    gap: 12,
  },
  activityIconSlate: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityIconAmber: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: { flex: 1 },
  activityTitle: { fontSize: 14, fontWeight: '800' },
  assignmentTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  activityTitleShrink: { fontSize: 14, fontWeight: '800', flexShrink: 1 },
  urgentBadge: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    flexShrink: 0,
  },
  urgentBadgeText: { fontSize: 10, fontWeight: '800' },
  activitySubtitle: { fontSize: 12, fontWeight: '500', marginTop: 3 },
  timeBadgeBlue: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    flexShrink: 0,
  },
  timeBadgeBlueText: { fontSize: 12, fontWeight: '800' },

  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: { width: '100%', maxWidth: 370, borderRadius: 24, padding: 20 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalSubtitle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  scheduleTimeCol: { width: 78 },
  scheduleTimeText: { fontSize: 12, fontWeight: '800' },
  scheduleStatusText: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  scheduleDetailsCol: { flex: 1, paddingLeft: 8 },
  scheduleCourseTitle: { fontSize: 13, fontWeight: '700' },
  scheduleCourseMeta: { fontSize: 11, marginTop: 2 },
  modalDoneBtn: {
    marginTop: 16,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalDoneBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});