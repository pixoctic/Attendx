import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Animated,
  Easing,
  StatusBar,
  Share,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../../lib/ThemeContext';
import { getTeacherColors } from '../../lib/teacherTheme';
import TeacherBottomNav from '../../components/TeacherBottomNav';
import {
  DEFAULT_SUBJECTS,
  INITIAL_TIMETABLE,
  TIME_SLOTS,
  YEARS,
  TimetableSlot,
  TeacherSessionContext,
  YearKey,
  loadTeacherContext,
} from '../../lib/teacherData';
import { getLiveQRSession, saveLiveQRSession, LiveQRSession } from '../../lib/attendanceStore';

interface ScheduledMessage {
  id: string;
  subjectCode: string;
  subjectLabel: string;
  sendTime: string;
  body: string;
}

const INITIAL_SCHEDULED_MESSAGES: ScheduledMessage[] = [
  {
    id: 'sm-1',
    subjectCode: 'CS308',
    subjectLabel: 'CS308 CN Lab • Year 3',
    sendTime: '01:45 PM (15m before lab)',
    body: 'Bring Wireshark packet capture sheets to Lab 04.',
  },
];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export default function TeacherHomeScreen() {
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

  // Timetable & Active QR Session
  const [timetable, setTimetable] = useState<TimetableSlot[]>(INITIAL_TIMETABLE);
  const [activeSlotId, setActiveSlotId] = useState<string>('tt-2');
  const [countdown, setCountdown] = useState(18);
  const [classroomPin, setClassroomPin] = useState('8492');
  const [projectorCode, setProjectorCode] = useState(() => generateRoomCode());
  const [projectorLive, setProjectorLive] = useState(false);
  const [markedRollNos, setMarkedRollNos] = useState<string[]>([]);

  // Scheduled Subject Messages
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessage[]>(
    INITIAL_SCHEDULED_MESSAGES
  );

  // Modals
  const [projectorModalVisible, setProjectorModalVisible] = useState(false);
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualRollInput, setManualRollInput] = useState('');

  // Substitute / Free Period Modal State
  const [subModalVisible, setSubModalVisible] = useState(false);
  const [subMode, setSubMode] = useState<'substitute' | 'free'>('substitute');
  const [subYear, setSubYear] = useState<YearKey>('Year 3');
  const [subSubjectCode, setSubSubjectCode] = useState('CS301');
  const [subCustomSubject, setSubCustomSubject] = useState('');
  const [subTimeSlot, setSubTimeSlot] = useState(TIME_SLOTS[2]);
  const [subHall, setSubHall] = useState('Hall B');

  // Schedule Message Modal State
  const [msgModalVisible, setMsgModalVisible] = useState(false);
  const [msgSubjectCode, setMsgSubjectCode] = useState('CS301');
  const [msgScheduleTime, setMsgScheduleTime] = useState('15 mins before class');
  const [msgText, setMsgText] = useState('');

  // Animations
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const livePulseAnim = useRef(new Animated.Value(1)).current;
  const qrCodeRef = useRef<QRCode | null>(null);

  // Load saved live QR session + student check-ins on focus
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([loadTeacherContext(), getLiveQRSession()]).then(([ctx, saved]) => {
        if (!active) return;
        setTeacher(ctx);
        if (saved) {
          setMarkedRollNos(saved.markedRollNos || []);
          if (saved.markedRollNos.length > 0) {
            setTimetable((prev) =>
              prev.map((slot) =>
                slot.id === saved.sessionId
                  ? { ...slot, markedCount: Math.max(slot.markedCount, saved.markedRollNos.length) }
                  : slot
              )
            );
          }
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setClassroomPin(String(Math.floor(1000 + Math.random() * 9000)));
          return 20;
        }
        return prev - 1;
      });
    }, 1000);

    Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(livePulseAnim, {
          toValue: 0.25,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(livePulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    return () => clearInterval(timer);
  }, [scanLineAnim, livePulseAnim]);

  const activeSlot =
    timetable.find((slot) => slot.id === activeSlotId) || timetable[0];

  // Publish rotating QR/PIN to shared storage for student scanner
  useEffect(() => {
    saveLiveQRSession({
      sessionId: activeSlot.id,
      subjectCode: activeSlot.subjectCode,
      subjectName: activeSlot.subjectName,
      year: activeSlot.year,
      section: activeSlot.section,
      hall: activeSlot.hall,
      timeRange: activeSlot.timeRange,
      pin: classroomPin,
      qrPayload: `ATTENDX|${activeSlot.id}|${activeSlot.subjectCode}|${classroomPin}`,
      projectorCode,
      totalCapacity: activeSlot.totalCapacity,
      markedRollNos,
      updatedAt: new Date().toISOString(),
    });
  }, [
    activeSlot.id,
    activeSlot.subjectCode,
    activeSlot.subjectName,
    activeSlot.year,
    activeSlot.section,
    activeSlot.hall,
    activeSlot.timeRange,
    activeSlot.totalCapacity,
    classroomPin,
    projectorCode,
    markedRollNos,
  ]);

  const pendingCount = Math.max(0, activeSlot.totalCapacity - activeSlot.markedCount);
  const batchPercentage =
    activeSlot.totalCapacity > 0
      ? ((activeSlot.markedCount / activeSlot.totalCapacity) * 100).toFixed(1)
      : '0.0';

  const projectorUrl = `https://attendx.app/projector/${projectorCode}?sub=${activeSlot.subjectCode}&pin=${classroomPin}`;

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 174],
  });

  // Save live QR session to AsyncStorage
  const saveSessionToStorage = async (slot: TimetableSlot, pin: string, projectorCode: string) => {
    const session: LiveQRSession = {
      sessionId: slot.id,
      subjectCode: slot.subjectCode,
      subjectName: slot.subjectName,
      year: slot.year,
      section: slot.section,
      hall: slot.hall,
      timeRange: slot.timeRange,
      pin,
      qrPayload: `${slot.subjectCode}:${pin}:${Date.now()}`,
      projectorCode,
      totalCapacity: slot.totalCapacity,
      markedRollNos: [],
      updatedAt: new Date().toISOString(),
    };
    await saveLiveQRSession(session);
  };

  const handleRegenerateQR = () => {
    const newPin = String(Math.floor(1000 + Math.random() * 9000));
    setClassroomPin(newPin);
    setCountdown(20);
    // Save updated session to storage
    saveSessionToStorage(activeSlot, newPin, projectorCode);
  };

  const handleActivateSlot = (slot: TimetableSlot) => {
    const newPin = String(Math.floor(1000 + Math.random() * 9000));
    const newProjectorCode = generateRoomCode();
    setActiveSlotId(slot.id);
    setTimetable((prev) =>
      prev.map((item) => {
        if (item.id === slot.id) return { ...item, status: 'live' };
        if (item.status === 'live') return { ...item, status: 'upcoming' };
        return item;
      })
    );
    setClassroomPin(newPin);
    setCountdown(20);
    setProjectorCode(newProjectorCode);
    // Save new session to storage
    saveSessionToStorage(slot, newPin, newProjectorCode);
  };

  const handleShareProjectorLink = async () => {
    setProjectorLive(true);
    try {
      await Share.share({
        title: `Attendx Live Projector QR — ${activeSlot.subjectCode}`,
        message: `Open on classroom laptop browser for live rotating QR:\n${projectorUrl}\n\nSession: ${activeSlot.subjectName} (${activeSlot.year} • ${activeSlot.hall})\nPairing Code: ${projectorCode}`,
      });
    } catch {
      Alert.alert('Share Failed', 'Could not open share sheet. Copy the pairing code manually.');
    }
  };

  const handleManualCheckIn = () => {
    if (!manualRollInput.trim()) {
      Alert.alert('Missing Roll No', 'Enter a student roll number to mark present.');
      return;
    }
    const roll = manualRollInput.trim().toUpperCase();
    setMarkedRollNos((prev) => (prev.includes(roll) ? prev : [...prev, roll]));
    setTimetable((prev) =>
      prev.map((slot) =>
        slot.id === activeSlot.id
          ? {
              ...slot,
              markedCount: Math.min(slot.totalCapacity, slot.markedCount + 1),
            }
          : slot
      )
    );
    Alert.alert(
      'Marked Present',
      `${roll} added to ${activeSlot.subjectCode} roster.`
    );
    setManualRollInput('');
    setManualModalVisible(false);
  };

  const handleCreateCustomSession = () => {
    const matchedSubject = teacher.subjects.find((s) => s.code === subSubjectCode);
    const title = subCustomSubject.trim()
      ? `${subSubjectCode}: ${subCustomSubject.trim()}`
      : matchedSubject
      ? `${matchedSubject.code}: ${matchedSubject.name}`
      : `${subSubjectCode}: Special Session`;

    const newSlot: TimetableSlot = {
      id: `custom-${Date.now()}`,
      subjectCode: subSubjectCode,
      subjectName: title,
      year: subYear,
      section: matchedSubject?.section || 'Sec A',
      hall: subHall.trim() || 'Hall B',
      timeRange: subTimeSlot,
      durationMins: 60,
      status: 'live',
      totalCapacity: matchedSubject?.totalStudents || 56,
      markedCount: 0,
      isSubstitution: subMode === 'substitute',
      isFreePeriod: subMode === 'free',
    };

    const newPin = String(Math.floor(1000 + Math.random() * 9000));
    const newProjectorCode = generateRoomCode();

    setTimetable((prev) => [
      ...prev.map((item) =>
        item.status === 'live' ? { ...item, status: 'upcoming' as const } : item
      ),
      newSlot,
    ]);
    setActiveSlotId(newSlot.id);
    setClassroomPin(newPin);
    setCountdown(20);
    setProjectorCode(newProjectorCode);
    setSubCustomSubject('');
    setSubModalVisible(false);

    // Save new custom session to storage
    saveSessionToStorage(newSlot, newPin, newProjectorCode);

    Alert.alert(
      subMode === 'substitute' ? 'Substitution Session Live' : 'Free Period Session Live',
      `QR session switched to ${title} (${subYear} • ${subTimeSlot}).`
    );
  };

  const handleScheduleMessage = () => {
    if (!msgText.trim()) {
      Alert.alert('Message Required', 'Type the notice you want to schedule for this subject.');
      return;
    }
    const subj = teacher.subjects.find((s) => s.code === msgSubjectCode);
    const item: ScheduledMessage = {
      id: `sm-${Date.now()}`,
      subjectCode: msgSubjectCode,
      subjectLabel: subj ? `${subj.shortName} • ${subj.year}` : msgSubjectCode,
      sendTime: msgScheduleTime,
      body: msgText.trim(),
    };
    setScheduledMessages((prev) => [item, ...prev]);
    setMsgText('');
    setMsgModalVisible(false);
    Alert.alert('Message Scheduled', `Queued for ${item.subjectLabel} (${msgScheduleTime}).`);
  };

  const yearSubjectsForSub = teacher.subjects.filter((s) => s.year === subYear);

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={t.headerBg} />

      {/* ==================== STICKY TOP APP BAR ==================== */}
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: t.headerBg, borderBottomColor: t.headerBorder },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.headerProfileGroup}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.avatarWrapper}
              onPress={() => router.push('/teacher/profile')}
            >
              <View
                style={[
                  styles.avatarCircle,
                  { backgroundColor: t.brandAvatarBg, borderColor: t.brandSoftBorder },
                ]}
              >
                <Text style={[styles.avatarText, { color: t.brandAvatarText }]}>
                  {teacher.initials}
                </Text>
              </View>
              <View
                style={[
                  styles.avatarOnlineDot,
                  { backgroundColor: t.brandSolid, borderColor: t.headerBg },
                ]}
              />
            </TouchableOpacity>

            <View>
              <Text style={[styles.appTitle, { color: t.textPrimary }]}>Faculty Companion</Text>
              <View style={styles.profMetaRow}>
                <Text style={[styles.profName, { color: t.textSecondary }]}>
                  {teacher.fullName}
                </Text>
                <View style={[styles.facBadge, { backgroundColor: t.brandSoftBg }]}>
                  <Text style={[styles.facBadgeText, { color: t.brandText }]}>
                    {teacher.staffId}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.substituteQuickBtn, { backgroundColor: t.indigoSoftBg }]}
            onPress={() => {
              setSubYear(activeSlot.year);
              setSubSubjectCode(activeSlot.subjectCode);
              setSubHall(activeSlot.hall);
              setSubModalVisible(true);
            }}
          >
            <Feather name="repeat" size={14} color={t.indigoText} />
            <Text style={[styles.substituteQuickText, { color: t.indigoText }]}>Substitute</Text>
          </TouchableOpacity>
        </View>

        {/* Department & Quick Date Filter Strip */}
        <View style={styles.subHeaderStrip}>
          <View
            style={[
              styles.deptChip,
              { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
            ]}
          >
            <Feather name="terminal" size={12} color={t.brandText} />
            <Text style={[styles.deptChipText, { color: t.textSecondary }]}>
              {teacher.department}
            </Text>
          </View>

          <View
            style={[
              styles.dateChip,
              { backgroundColor: t.cardBg, borderColor: t.cardBorder },
            ]}
          >
            <Feather name="calendar" size={12} color={t.brandText} />
            <Text style={[styles.dateChipText, { color: t.textPrimary }]}>Today</Text>
          </View>
        </View>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. HERO CARD: ACTIVE TIMETABLE / SUBSTITUTION LECTURE */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: t.brandHeroBg,
              elevation: isDark ? 0 : 6,
              borderWidth: isDark ? 1 : 0,
              borderColor: t.brandSoftBorder,
            },
          ]}
        >
          <View style={styles.heroGlowTopRight} />
          <View
            style={[
              styles.heroGlowBottomLeft,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.16)'
                  : 'rgba(0, 133, 91, 0.45)',
              },
            ]}
          />

          <View style={styles.heroTopRow}>
            <View style={styles.liveNowPill}>
              <Animated.View style={[styles.liveNowDot, { opacity: livePulseAnim }]} />
              <Text style={styles.liveNowText}>
                {activeSlot.isSubstitution
                  ? 'SUBSTITUTION • LIVE'
                  : activeSlot.isFreePeriod
                  ? 'FREE PERIOD • LIVE'
                  : 'TIMETABLE QR • LIVE'}
              </Text>
            </View>

            <View style={[styles.hallPill, { backgroundColor: t.brandHeroAccent }]}>
              <Text style={styles.hallPillText}>
                {activeSlot.hall} • {activeSlot.year}
              </Text>
            </View>
          </View>

          <View style={styles.heroBody}>
            <Text style={styles.heroKicker}>
              ACTIVE SESSION ({activeSlot.section.toUpperCase()})
            </Text>
            <Text style={styles.heroTitle}>{activeSlot.subjectName}</Text>
            <View style={styles.heroTimeRow}>
              <Feather name="clock" size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroTimeText}>
                {activeSlot.timeRange} ({activeSlot.durationMins} min)
              </Text>
            </View>
          </View>

          {/* Attendance Metric Summary Strip */}
          <View style={styles.heroMetricStrip}>
            <View style={styles.heroMetricLeft}>
              <View
                style={[
                  styles.heroCountBox,
                  { backgroundColor: isDark ? '#022C22' : '#FFFFFF' },
                ]}
              >
                <Text style={[styles.heroCountNum, { color: isDark ? '#6EE7B7' : '#006947' }]}>
                  {activeSlot.markedCount}
                </Text>
              </View>
              <View>
                <Text style={styles.heroPresentText}>
                  {activeSlot.markedCount} / {activeSlot.totalCapacity} Present
                </Text>
                <Text style={styles.heroBatchSub}>{batchPercentage}% Live Headcount</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.heroSwitchPill}
              onPress={() => setSubModalVisible(true)}
            >
              <Feather name="sliders" size={12} color="#FFFFFF" />
              <Text style={styles.heroSafeText}>Switch</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. LIVE DYNAMIC QR SESSION + PROJECTOR SHARE CARD */}
        <View
          style={[
            styles.card,
            { backgroundColor: t.cardBg, borderColor: t.cardBorder, elevation: isDark ? 0 : 2 },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View style={[styles.qrHeaderIcon, { backgroundColor: t.brandSoftBg }]}>
                <MaterialCommunityIcons name="qrcode" size={18} color={t.brandText} />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: t.textPrimary }]}>
                  Timetable Session QR ({activeSlot.subjectCode})
                </Text>
                <Text style={[styles.cardSubtitle, { color: t.textSecondary }]}>
                  College Wi-Fi Gated • Auto-rotates every 20s
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.timerBadge,
                {
                  backgroundColor: t.dangerSoftBg,
                  borderWidth: isDark ? 1 : 0,
                  borderColor: t.dangerSoftBorder,
                },
              ]}
            >
              <Feather name="clock" size={12} color={t.dangerText} />
              <Text style={[styles.timerBadgeText, { color: t.dangerText }]}>{countdown}s</Text>
            </View>
          </View>

          {/* Viewfinder Box */}
          <View
            style={[
              styles.viewfinderContainer,
              { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
            ]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.scanningLine,
                {
                  backgroundColor: t.brandSolid,
                  transform: [{ translateY: scanLineTranslateY }],
                },
              ]}
            />

            {/* Keep QR square white for reliable camera scanning */}
            <View style={styles.qrFrame}>
              <View style={[styles.corner, styles.cornerTL, { borderColor: t.brandSolid }]} />
              <View style={[styles.corner, styles.cornerTR, { borderColor: t.brandSolid }]} />
              <View style={[styles.corner, styles.cornerBL, { borderColor: t.brandSolid }]} />
              <View style={[styles.corner, styles.cornerBR, { borderColor: t.brandSolid }]} />
              <QRCode
                ref={qrCodeRef}
                value={`ATTENDX|${activeSlot.id}|${activeSlot.subjectCode}|${classroomPin}`}
                size={136}
                color="#0B1C30"
                backgroundColor="#FFFFFF"
              />
            </View>

            {/* Session Backup PIN */}
            <View style={styles.pinRow}>
              <Text style={[styles.pinLabel, { color: t.textSecondary }]}>Classroom PIN:</Text>
              <View
                style={[
                  styles.pinPill,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
              >
                <Text style={[styles.pinCode, { color: t.brandText }]}>{classroomPin}</Text>
              </View>
              <TouchableOpacity
                style={styles.copyPinBtn}
                onPress={() => Alert.alert('PIN Copied', `Classroom PIN ${classroomPin} copied.`)}
              >
                <Feather name="copy" size={15} color={t.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Project to Browser / Laptop Projector Button */}
          <TouchableOpacity
            activeOpacity={0.86}
            style={[
              styles.projectorBtn,
              {
                backgroundColor: t.indigoSoftBg,
                borderColor: t.indigoSoftBorder,
              },
            ]}
            onPress={() => setProjectorModalVisible(true)}
          >
            <View style={styles.projectorBtnLeft}>
              <Feather name="monitor" size={17} color={t.indigoText} />
              <View>
                <Text style={[styles.projectorBtnTitle, { color: t.indigoText }]}>
                  Share Live QR to Browser (Projector)
                </Text>
                <Text style={[styles.projectorBtnSub, { color: t.textSecondary }]}>
                  {projectorLive
                    ? `Live Mirror Active • Code: ${projectorCode}`
                    : 'Open real-time rotating QR on classroom laptop'}
                </Text>
              </View>
            </View>
            <Feather name="external-link" size={16} color={t.indigoText} />
          </TouchableOpacity>

          {/* Controls Action Row */}
          <View style={styles.qrButtonsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.regenerateBtn, { backgroundColor: t.brandSolid }]}
              onPress={handleRegenerateQR}
            >
              <Feather name="refresh-cw" size={16} color="#FFFFFF" />
              <Text style={styles.regenerateBtnText}>Regenerate QR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.manualEntryBtn,
                { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
              ]}
              onPress={() => setManualModalVisible(true)}
            >
              <Feather name="user-plus" size={16} color={t.indigoText} />
              <Text style={[styles.manualEntryBtnText, { color: t.textPrimary }]}>
                Manual Entry (+)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. HEADCOUNT ANALYTICS & LIVE TICKER WIDGET */}
        <View
          style={[
            styles.card,
            { backgroundColor: t.cardBg, borderColor: t.cardBorder, elevation: isDark ? 0 : 2 },
          ]}
        >
          <View style={[styles.tickerHeader, { borderBottomColor: t.divider }]}>
            <View style={styles.tickerTitleGroup}>
              <Animated.View
                style={[
                  styles.tickerLiveDot,
                  { backgroundColor: t.brandText, opacity: livePulseAnim },
                ]}
              />
              <Text style={[styles.tickerTitle, { color: t.textPrimary }]}>
                LIVE HEADCOUNT ({activeSlot.subjectCode})
              </Text>
            </View>
            <Text style={[styles.tickerSensorText, { color: t.textSecondary }]}>
              College Wi-Fi Verified
            </Text>
          </View>

          <View style={styles.tickerStatsGrid}>
            <View style={[styles.tickerStatBox, { backgroundColor: t.surfaceSoft }]}>
              <Text style={[styles.tickerStatLabel, { color: t.textSecondary }]}>Marked</Text>
              <Text style={[styles.tickerStatValue, { color: t.brandText }]}>
                {activeSlot.markedCount}
              </Text>
              <Text style={[styles.tickerStatTag, { color: t.brandText }]}>Verified</Text>
            </View>

            <View style={[styles.tickerStatBox, { backgroundColor: t.surfaceSoft }]}>
              <Text style={[styles.tickerStatLabel, { color: t.textSecondary }]}>Pending</Text>
              <Text style={[styles.tickerStatValue, { color: t.textPrimary }]}>{pendingCount}</Text>
              <Text style={[styles.tickerStatTag, { color: t.textMuted }]}>Unchecked</Text>
            </View>

            <View style={[styles.tickerStatBox, { backgroundColor: t.surfaceSoft }]}>
              <Text style={[styles.tickerStatLabel, { color: t.textSecondary }]}>Capacity</Text>
              <Text style={[styles.tickerStatValue, { color: t.indigoText }]}>
                {activeSlot.totalCapacity}
              </Text>
              <Text style={[styles.tickerStatTag, { color: t.indigoText }]}>Total Seats</Text>
            </View>
          </View>
        </View>

        {/* 4. QUICK SESSION DIRECTIVES */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionKicker, { color: t.textMuted }]}>SESSION DIRECTIVES</Text>
          <View style={styles.directivesGrid}>
            <TouchableOpacity
              style={[
                styles.directiveCard,
                { backgroundColor: t.cardBg, borderColor: t.cardBorder },
              ]}
              onPress={() => {
                setSubMode('substitute');
                setSubModalVisible(true);
              }}
            >
              <View style={[styles.directiveIconBox, { backgroundColor: t.indigoSoftBg }]}>
                <Feather name="repeat" size={18} color={t.indigoText} />
              </View>
              <Text style={[styles.directiveLabel, { color: t.textPrimary }]}>
                Substitute / Free
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.directiveCard,
                { backgroundColor: t.cardBg, borderColor: t.cardBorder },
              ]}
              onPress={() => {
                setMsgSubjectCode(activeSlot.subjectCode);
                setMsgModalVisible(true);
              }}
            >
              <View style={[styles.directiveIconBox, { backgroundColor: t.brandSoftBg }]}>
                <MaterialCommunityIcons name="clock-edit-outline" size={19} color={t.brandText} />
              </View>
              <Text style={[styles.directiveLabel, { color: t.textPrimary }]}>
                Schedule Msg
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.directiveCard,
                { backgroundColor: t.cardBg, borderColor: t.cardBorder },
              ]}
              onPress={() =>
                Alert.alert(
                  'Session Extended',
                  `${activeSlot.subjectCode} check-in window extended by +15 minutes.`
                )
              }
            >
              <View style={[styles.directiveIconBox, { backgroundColor: t.warningSoftBg }]}>
                <MaterialCommunityIcons name="clock-plus-outline" size={19} color={t.warningText} />
              </View>
              <Text style={[styles.directiveLabel, { color: t.textPrimary }]}>Extend +15m</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. SCHEDULED SUBJECT MESSAGES */}
        <View style={styles.sectionBlock}>
          <View style={styles.scheduleHeaderRow}>
            <Text style={[styles.scheduleSectionTitle, { color: t.textPrimary }]}>
              Scheduled Subject Messages
            </Text>
            <TouchableOpacity
              onPress={() => {
                setMsgSubjectCode(activeSlot.subjectCode);
                setMsgModalVisible(true);
              }}
            >
              <Text style={[styles.viewCalendarLink, { color: t.brandText }]}>+ New</Text>
            </TouchableOpacity>
          </View>

          {scheduledMessages.length === 0 ? (
            <View
              style={[
                styles.emptyMsgCard,
                { backgroundColor: t.cardBg, borderColor: t.cardBorder },
              ]}
            >
              <Text style={[styles.emptyMsgText, { color: t.textMuted }]}>
                No scheduled messages queued for today&apos;s timetable.
              </Text>
            </View>
          ) : (
            scheduledMessages.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.scheduledMsgCard,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
              >
                <View style={styles.scheduledMsgTop}>
                  <View style={[styles.msgSubjectPill, { backgroundColor: t.brandSoftBg }]}>
                    <Text style={[styles.msgSubjectPillText, { color: t.brandText }]}>
                      {msg.subjectLabel}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      setScheduledMessages((prev) => prev.filter((item) => item.id !== msg.id))
                    }
                  >
                    <Feather name="trash-2" size={15} color={t.textMuted} />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.scheduledMsgBody, { color: t.textPrimary }]}>{msg.body}</Text>
                <View style={styles.scheduledMsgMeta}>
                  <Feather name="clock" size={12} color={t.textMuted} />
                  <Text style={[styles.scheduledMsgTime, { color: t.textMuted }]}>
                    Scheduled: {msg.sendTime}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* 6. TODAY'S TIMETABLE (TAP ANY CLASS TO SWITCH QR) */}
        <View style={styles.sectionBlock}>
          <View style={styles.scheduleHeaderRow}>
            <Text style={[styles.scheduleSectionTitle, { color: t.textPrimary }]}>
              Today&apos;s Timetable
            </Text>
            <Text style={[styles.tapHintText, { color: t.textMuted }]}>Tap class to load QR</Text>
          </View>

          {timetable.map((slot) => {
            const isLive = slot.id === activeSlot.id;
            const isDone = slot.status === 'done' && !isLive;
            return (
              <TouchableOpacity
                key={slot.id}
                activeOpacity={0.82}
                style={[
                  styles.scheduleCard,
                  {
                    backgroundColor: isLive
                      ? isDark
                        ? t.brandSoftBg
                        : 'rgba(0, 105, 71, 0.06)'
                      : t.cardBg,
                    borderColor: isLive ? t.brandSoftBorder : t.cardBorder,
                  },
                ]}
                onPress={() => handleActivateSlot(slot)}
              >
                <View style={styles.scheduleLeft}>
                  <View
                    style={[
                      styles.scheduleIconBox,
                      {
                        backgroundColor: isLive
                          ? t.brandSolid
                          : isDone
                          ? t.surfaceSoft
                          : t.indigoSoftBg,
                      },
                    ]}
                  >
                    <Feather
                      name={isLive ? 'play' : isDone ? 'check-circle' : 'clock'}
                      size={18}
                      color={isLive ? '#FFFFFF' : isDone ? t.textMuted : t.indigoText}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.scheduleTitleRow}>
                      <Text
                        style={[
                          isDone
                            ? styles.scheduleTitleDone
                            : isLive
                            ? styles.scheduleTitleLive
                            : styles.scheduleTitleUpcoming,
                          {
                            color: isLive
                              ? t.brandText
                              : isDone
                              ? t.textSecondary
                              : t.textPrimary,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {slot.subjectName}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isLive
                              ? t.brandSolid
                              : slot.isSubstitution || slot.isFreePeriod
                              ? t.indigoSoftBg
                              : t.surfaceSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              color: isLive
                                ? '#FFFFFF'
                                : slot.isSubstitution || slot.isFreePeriod
                                ? t.indigoText
                                : t.textMuted,
                            },
                          ]}
                        >
                          {isLive
                            ? 'Live QR'
                            : slot.isSubstitution
                            ? 'Sub'
                            : slot.isFreePeriod
                            ? 'Free'
                            : isDone
                            ? 'Done'
                            : 'Tap QR'}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.scheduleMeta, { color: t.textSecondary }]}>
                      {slot.timeRange} • {slot.year} {slot.section} • {slot.hall}
                    </Text>
                  </View>
                </View>

                {isLive ? (
                  <MaterialCommunityIcons name="equalizer" size={20} color={t.brandText} />
                ) : (
                  <Feather name="chevron-right" size={18} color={t.textMuted} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <TeacherBottomNav activeTab="schedule" isClassTeacher={teacher.isClassTeacher} />

      {/* ==================== PROJECTOR / BROWSER QR SHARE MODAL ==================== */}
      <Modal
        visible={projectorModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProjectorModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
                  Browser Projector Mirror
                </Text>
                <Text style={[styles.modalSub, { color: t.textSecondary, marginBottom: 0 }]}>
                  Open on classroom laptop browser for fullscreen rotating QR
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.closeCircle, { backgroundColor: t.surfaceSoft }]}
                onPress={() => setProjectorModalVisible(false)}
              >
                <Feather name="x" size={16} color={t.textSecondary} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.projectorCodeBox,
                { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
              ]}
            >
              <Text style={[styles.projectorCodeLabel, { color: t.textMuted }]}>
                PAIRING CODE FOR LAPTOP BROWSER
              </Text>
              <Text style={[styles.projectorCodeValue, { color: t.brandText }]}>
                {projectorCode}
              </Text>
              <Text style={[styles.projectorUrlText, { color: t.textSecondary }]} numberOfLines={2}>
                {projectorUrl}
              </Text>
            </View>

            <View style={styles.projectorMetaList}>
              <Text style={[styles.projectorMetaItem, { color: t.textSecondary }]}>
                • Session: {activeSlot.subjectCode} ({activeSlot.year} • {activeSlot.hall})
              </Text>
              <Text style={[styles.projectorMetaItem, { color: t.textSecondary }]}>
                • Live PIN Sync: {classroomPin} (rotates in {countdown}s)
              </Text>
              <Text style={[styles.projectorMetaItem, { color: t.textSecondary }]}>
                • Anti-Proxy: College Wi-Fi + bound device UUID required
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setProjectorCode(generateRoomCode());
                }}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>New Code</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: t.indigoSolid }]}
                onPress={handleShareProjectorLink}
              >
                <Text style={styles.modalPrimaryText}>Share Browser Link</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== SUBSTITUTE / FREE PERIOD MODAL ==================== */}
      <Modal
        visible={subModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSubModalVisible(false)}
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
                  Manual Class / Substitution
                </Text>
                <Text style={[styles.modalSub, { color: t.textSecondary, marginBottom: 0 }]}>
                  Take another teacher&apos;s period or run a free-period session
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.closeCircle, { backgroundColor: t.surfaceSoft }]}
                onPress={() => setSubModalVisible(false)}
              >
                <Feather name="x" size={16} color={t.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Session Mode Toggle */}
            <View style={[styles.modeToggleRow, { backgroundColor: t.surfaceSoft }]}>
              {(
                [
                  { key: 'substitute', label: 'Substitute Class' },
                  { key: 'free', label: 'Free / Extra Period' },
                ] as const
              ).map((m) => {
                const active = subMode === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    style={[
                      styles.modeToggleBtn,
                      active && { backgroundColor: t.indigoSolid },
                    ]}
                    onPress={() => setSubMode(m.key)}
                  >
                    <Text
                      style={[
                        styles.modeToggleText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Year Selector */}
            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Class / Year</Text>
            <View style={styles.chipWrapRow}>
              {YEARS.map((yr) => {
                const active = subYear === yr;
                return (
                  <TouchableOpacity
                    key={yr}
                    style={[
                      styles.selectChip,
                      {
                        backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                        borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => {
                      setSubYear(yr);
                      const firstSub = teacher.subjects.find((s) => s.year === yr);
                      if (firstSub) {
                        setSubSubjectCode(firstSub.code);
                        setSubHall(firstSub.hall);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {yr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Subject Selector */}
            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Subject</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChipStrip}
            >
              {(yearSubjectsForSub.length > 0 ? yearSubjectsForSub : teacher.subjects).map(
                (subj) => {
                  const active = subSubjectCode === subj.code;
                  return (
                    <TouchableOpacity
                      key={subj.code}
                      style={[
                        styles.selectChip,
                        {
                          backgroundColor: active ? t.indigoSolid : t.surfaceSoft,
                          borderColor: active ? t.indigoSolid : t.surfaceSoftBorder,
                        },
                      ]}
                      onPress={() => {
                        setSubSubjectCode(subj.code);
                        setSubHall(subj.hall);
                      }}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          { color: active ? '#FFFFFF' : t.textSecondary },
                        ]}
                      >
                        {subj.shortName}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </ScrollView>

            {/* Optional Custom Topic / Substitute Subject Name */}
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
              placeholder="Optional custom subject / topic name..."
              placeholderTextColor={t.textMuted}
              value={subCustomSubject}
              onChangeText={setSubCustomSubject}
            />

            {/* Time Slot Selector */}
            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Class Time</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChipStrip}
            >
              {TIME_SLOTS.map((slot) => {
                const active = subTimeSlot === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[
                      styles.selectChip,
                      {
                        backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                        borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setSubTimeSlot(slot)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {slot}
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
                  borderColor: t.inputBorder,
                  color: t.textPrimary,
                  marginBottom: 12,
                },
              ]}
              placeholder="Hall / Lab (e.g. Hall B, Lab 04)"
              placeholderTextColor={t.textMuted}
              value={subHall}
              onChangeText={setSubHall}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSubModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: t.brandSolid }]}
                onPress={handleCreateCustomSession}
              >
                <Text style={styles.modalPrimaryText}>Start Live QR</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ==================== SCHEDULE SUBJECT MESSAGE MODAL ==================== */}
      <Modal
        visible={msgModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMsgModalVisible(false)}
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
            <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
              Schedule Subject Message
            </Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
              Pick a timetable subject and delivery slot
            </Text>

            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Target Subject</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChipStrip}
            >
              {teacher.subjects.map((subj) => {
                const active = msgSubjectCode === subj.code;
                return (
                  <TouchableOpacity
                    key={subj.code}
                    style={[
                      styles.selectChip,
                      {
                        backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                        borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setMsgSubjectCode(subj.code)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {subj.shortName} ({subj.year})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Send Timing</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChipStrip}
            >
              {['Send Immediately', '15 mins before class', 'Start of next period', '05:00 PM Today'].map(
                (opt) => {
                  const active = msgScheduleTime === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[
                        styles.selectChip,
                        {
                          backgroundColor: active ? t.indigoSolid : t.surfaceSoft,
                          borderColor: active ? t.indigoSolid : t.surfaceSoftBorder,
                        },
                      ]}
                      onPress={() => setMsgScheduleTime(opt)}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          { color: active ? '#FFFFFF' : t.textSecondary },
                        ]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </ScrollView>

            <TextInput
              style={[
                styles.modalInput,
                {
                  height: 84,
                  textAlignVertical: 'top',
                  paddingTop: 12,
                  backgroundColor: t.inputBg,
                  borderColor: t.inputBorder,
                  color: t.textPrimary,
                },
              ]}
              placeholder="e.g. Bring OS lab manual & completed deadlock worksheet..."
              placeholderTextColor={t.textMuted}
              multiline
              value={msgText}
              onChangeText={setMsgText}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setMsgModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: t.brandSolid }]}
                onPress={handleScheduleMessage}
              >
                <Text style={styles.modalPrimaryText}>Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ==================== MANUAL ENTRY MODAL ==================== */}
      <Modal
        visible={manualModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setManualModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
              Manual Attendance Entry
            </Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
              Add a student to {activeSlot.subjectName}
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: t.inputBg, borderColor: t.inputBorder, color: t.textPrimary },
              ]}
              placeholder="e.g. CS-2024-88"
              placeholderTextColor={t.textMuted}
              autoCapitalize="characters"
              value={manualRollInput}
              onChangeText={setManualRollInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setManualModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: t.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: t.brandSolid }]}
                onPress={handleManualCheckIn}
              >
                <Text style={styles.modalPrimaryText}>Mark Present</Text>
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
  headerContainer: {
    paddingTop: 44,
    paddingHorizontal: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerProfileGroup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarWrapper: { position: 'relative' },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800' },
  avatarOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
  },
  appTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  profMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  profName: { fontSize: 12, fontWeight: '500' },
  facBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  facBadgeText: { fontSize: 10, fontWeight: '800' },
  substituteQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
  },
  substituteQuickText: { fontSize: 11, fontWeight: '800' },
  subHeaderStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  deptChipText: { fontSize: 11, fontWeight: '600' },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dateChipText: { fontSize: 11, fontWeight: '700' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 110, gap: 16 },

  heroCard: {
    borderRadius: 26,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
  },
  heroGlowTopRight: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroGlowBottomLeft: {
    position: 'absolute',
    left: -35,
    bottom: -35,
    width: 130,
    height: 130,
    borderRadius: 65,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  liveNowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveNowDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#65DCA7' },
  liveNowText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.4 },
  hallPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  hallPillText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  heroBody: { marginBottom: 16 },
  heroKicker: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', lineHeight: 26, letterSpacing: -0.4 },
  heroTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  heroTimeText: { fontSize: 12, color: 'rgba(255, 255, 255, 0.88)', fontWeight: '500' },
  heroMetricStrip: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 18,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroMetricLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroCountBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCountNum: { fontSize: 18, fontWeight: '900' },
  heroPresentText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  heroBatchSub: { fontSize: 11, color: 'rgba(255, 255, 255, 0.82)', marginTop: 1 },
  heroSwitchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroSafeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },

  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  qrHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardSubtitle: { fontSize: 11, marginTop: 1 },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timerBadgeText: { fontSize: 11, fontWeight: '800' },
  viewfinderContainer: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 12,
  },
  scanningLine: {
    position: 'absolute',
    top: 0,
    left: '12%',
    right: '12%',
    height: 2.5,
    zIndex: 10,
    opacity: 0.85,
  },
  qrFrame: {
    width: 168,
    height: 168,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  corner: { position: 'absolute', width: 16, height: 16 },
  cornerTL: { top: 8, left: 8, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 4 },
  cornerTR: { top: 8, right: 8, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 4 },
  cornerBL: { bottom: 8, left: 8, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 8, right: 8, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 4 },
  pinRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  pinLabel: { fontSize: 12, fontWeight: '600' },
  pinPill: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 },
  pinCode: { fontSize: 15, fontWeight: '800', letterSpacing: 3 },
  copyPinBtn: { padding: 4 },

  projectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 10,
    gap: 10,
  },
  projectorBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  projectorBtnTitle: { fontSize: 13, fontWeight: '800' },
  projectorBtnSub: { fontSize: 11, marginTop: 1 },

  qrButtonsRow: { flexDirection: 'row', gap: 10 },
  regenerateBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  regenerateBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  manualEntryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  manualEntryBtnText: { fontSize: 13, fontWeight: '700' },

  tickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  tickerTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tickerLiveDot: { width: 9, height: 9, borderRadius: 5 },
  tickerTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  tickerSensorText: { fontSize: 11, fontWeight: '500' },
  tickerStatsGrid: { flexDirection: 'row', gap: 8, marginTop: 12 },
  tickerStatBox: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  tickerStatLabel: { fontSize: 11, fontWeight: '500' },
  tickerStatValue: { fontSize: 19, fontWeight: '800', marginVertical: 2 },
  tickerStatTag: { fontSize: 10, fontWeight: '700' },

  sectionBlock: { gap: 10 },
  sectionKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  directivesGrid: { flexDirection: 'row', gap: 8 },
  directiveCard: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  directiveIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directiveLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },

  scheduleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scheduleSectionTitle: { fontSize: 16, fontWeight: '700' },
  viewCalendarLink: { fontSize: 12, fontWeight: '800' },
  tapHintText: { fontSize: 11, fontWeight: '600' },

  emptyMsgCard: { borderRadius: 16, padding: 14, borderWidth: 1, alignItems: 'center' },
  emptyMsgText: { fontSize: 12 },
  scheduledMsgCard: { borderRadius: 16, padding: 13, borderWidth: 1, gap: 6 },
  scheduledMsgTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  msgSubjectPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  msgSubjectPillText: { fontSize: 10, fontWeight: '800' },
  scheduledMsgBody: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  scheduledMsgMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  scheduledMsgTime: { fontSize: 11, fontWeight: '500' },

  scheduleCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  scheduleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  scheduleIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scheduleTitleDone: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'line-through',
    flexShrink: 1,
  },
  scheduleTitleLive: { fontSize: 14, fontWeight: '800', flexShrink: 1 },
  scheduleTitleUpcoming: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  scheduleMeta: { fontSize: 11, marginTop: 2 },

  // Modals
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 22, padding: 20 },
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
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 4, marginBottom: 14 },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16 },
  modalCancelText: { fontWeight: '700' },
  modalPrimaryBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12 },
  modalPrimaryText: { color: '#FFFFFF', fontWeight: '700' },

  projectorCodeBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    gap: 4,
  },
  projectorCodeLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  projectorCodeValue: { fontSize: 28, fontWeight: '900', letterSpacing: 4 },
  projectorUrlText: { fontSize: 11, textAlign: 'center', marginTop: 2 },
  projectorMetaList: { gap: 5, marginBottom: 12 },
  projectorMetaItem: { fontSize: 12, fontWeight: '500' },

  modeToggleRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
    gap: 4,
  },
  modeToggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeToggleText: { fontSize: 12, fontWeight: '700' },
  fieldLabel: { fontSize: 11, fontWeight: '700', marginBottom: 6 },
  chipWrapRow: { flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  horizontalChipStrip: { gap: 8, paddingBottom: 10 },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectChipText: { fontSize: 11, fontWeight: '700' },
});