import { useState, useEffect, useRef } from 'react';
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
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

type TeacherTab = 'Schedule' | 'Attendance' | 'Courses' | 'Chat';

export default function TeacherHomeScreen() {
  const [activeNav, setActiveNav] = useState<TeacherTab>('Schedule');
  const [countdown, setCountdown] = useState(18);
  const [classroomPin, setClassroomPin] = useState('8492');
  const [presentCount, setPresentCount] = useState(48);
  const totalCapacity = 56;

  // Modals
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualRollInput, setManualRollInput] = useState('');
  const [noticeModalVisible, setNoticeModalVisible] = useState(false);
  const [noticeText, setNoticeText] = useState('');

  // Animations: Scanning laser line & pulsing live dots
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const livePulseAnim = useRef(new Animated.Value(1)).current;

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

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 174],
  });

  const pendingCount = Math.max(0, totalCapacity - presentCount);
  const batchPercentage = ((presentCount / totalCapacity) * 100).toFixed(1);

  const handleRegenerateQR = () => {
    setClassroomPin(String(Math.floor(1000 + Math.random() * 9000)));
    setCountdown(20);
  };

  const handleManualCheckIn = () => {
    if (!manualRollInput.trim()) {
      Alert.alert('Missing Roll No', 'Enter a student roll number to mark present.');
      return;
    }
    if (presentCount < totalCapacity) {
      setPresentCount((prev) => prev + 1);
    }
    Alert.alert('Marked Present', `${manualRollInput.trim().toUpperCase()} added to CS301 roster.`);
    setManualRollInput('');
    setManualModalVisible(false);
  };

  const handleProfilePress = () => {
    Alert.alert(
      'Faculty Profile',
      'Prof. Dr. Henderson • FAC-104\nComputer Science & Engineering',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => router.replace('/'),
        },
      ]
    );
  };

  return (
    <View style={styles.root}>
      {/* ==================== STICKY TOP APP BAR ==================== */}
      <View style={styles.headerContainer}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerProfileGroup}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.avatarWrapper}
              onPress={handleProfilePress}
            >
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>AL</Text>
              </View>
              <View style={styles.avatarOnlineDot} />
            </TouchableOpacity>

            <View>
              <Text style={styles.appTitle}>Faculty Companion</Text>
              <View style={styles.profMetaRow}>
                <Text style={styles.profName}>Prof. Dr. Henderson</Text>
                <View style={styles.facBadge}>
                  <Text style={styles.facBadgeText}>FAC-104</Text>
                </View>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.filterIconBtn}
            onPress={() => Alert.alert('Filters', 'Department: CSE • Active Term: Sem 4')}
          >
            <Feather name="sliders" size={20} color="#3D4A42" />
          </TouchableOpacity>
        </View>

        {/* Department & Quick Date Filter Strip */}
        <View style={styles.subHeaderStrip}>
          <View style={styles.deptChip}>
            <Feather name="terminal" size={12} color="#006947" />
            <Text style={styles.deptChipText}>Computer Science & Engineering</Text>
          </View>

          <View style={styles.dateChip}>
            <Feather name="calendar" size={12} color="#006947" />
            <Text style={styles.dateChipText}>Today, Oct 24</Text>
          </View>
        </View>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. HERO CARD: ACTIVE / LIVE LECTURE STATUS */}
        <View style={styles.heroCard}>
          <View style={styles.heroGlowTopRight} />
          <View style={styles.heroGlowBottomLeft} />

          <View style={styles.heroTopRow}>
            <View style={styles.liveNowPill}>
              <Animated.View style={[styles.liveNowDot, { opacity: livePulseAnim }]} />
              <Text style={styles.liveNowText}>LIVE NOW • CHECK-IN OPEN</Text>
            </View>

            <View style={styles.hallPill}>
              <Text style={styles.hallPillText}>Hall B • CS-2024-88</Text>
            </View>
          </View>

          <View style={styles.heroBody}>
            <Text style={styles.heroKicker}>CURRENT LECTURE</Text>
            <Text style={styles.heroTitle}>
              CS301: Operating Systems & Kernel Architecture
            </Text>
            <View style={styles.heroTimeRow}>
              <Feather name="clock" size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroTimeText}>10:30 AM – 11:45 AM (75 min session)</Text>
            </View>
          </View>

          {/* Attendance Metric Summary Strip */}
          <View style={styles.heroMetricStrip}>
            <View style={styles.heroMetricLeft}>
              <View style={styles.heroCountBox}>
                <Text style={styles.heroCountNum}>{presentCount}</Text>
              </View>
              <View>
                <Text style={styles.heroPresentText}>
                  {presentCount} / {totalCapacity} Present
                </Text>
                <Text style={styles.heroBatchSub}>{batchPercentage}% Batch Attendance</Text>
              </View>
            </View>

            <View style={styles.heroSafeBadge}>
              <Text style={styles.heroSafeText}>+4.2% Safe</Text>
            </View>
          </View>
        </View>

        {/* 2. LIVE DYNAMIC QR SESSION CARD */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <View style={styles.qrHeaderIcon}>
                <MaterialCommunityIcons name="qrcode" size={18} color="#006947" />
              </View>
              <View>
                <Text style={styles.cardTitle}>Dynamic Session QR</Text>
                <Text style={styles.cardSubtitle}>Geo-fenced Anti-Proxy Protocol</Text>
              </View>
            </View>

            <View style={styles.timerBadge}>
              <Feather name="clock" size={12} color="#93000A" />
              <Text style={styles.timerBadgeText}>{countdown}s</Text>
            </View>
          </View>

          {/* Viewfinder Box */}
          <View style={styles.viewfinderContainer}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.scanningLine,
                { transform: [{ translateY: scanLineTranslateY }] },
              ]}
            />

            <View style={styles.qrFrame}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />

              <MaterialCommunityIcons name="qrcode" size={136} color="#0B1C30" />
            </View>

            {/* Session Backup PIN */}
            <View style={styles.pinRow}>
              <Text style={styles.pinLabel}>Classroom PIN:</Text>
              <View style={styles.pinPill}>
                <Text style={styles.pinCode}>{classroomPin}</Text>
              </View>
              <TouchableOpacity
                style={styles.copyPinBtn}
                onPress={() => Alert.alert('PIN Copied', `Classroom PIN ${classroomPin} copied.`)}
              >
                <Feather name="copy" size={15} color="#3D4A42" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Controls Action Row */}
          <View style={styles.qrButtonsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.regenerateBtn}
              onPress={handleRegenerateQR}
            >
              <Feather name="refresh-cw" size={16} color="#FFFFFF" />
              <Text style={styles.regenerateBtnText}>Regenerate QR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.manualEntryBtn}
              onPress={() => setManualModalVisible(true)}
            >
              <Feather name="user-plus" size={16} color="#4B41E1" />
              <Text style={styles.manualEntryBtnText}>Manual Entry (+)</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. HEADCOUNT ANALYTICS & LIVE TICKER WIDGET */}
        <View style={styles.card}>
          <View style={styles.tickerHeader}>
            <View style={styles.tickerTitleGroup}>
              <Animated.View style={[styles.tickerLiveDot, { opacity: livePulseAnim }]} />
              <Text style={styles.tickerTitle}>LIVE CHECK-IN STREAM</Text>
            </View>
            <Text style={styles.tickerSensorText}>Hall B Sensor Active</Text>
          </View>

          <View style={styles.tickerStatsGrid}>
            <View style={styles.tickerStatBox}>
              <Text style={styles.tickerStatLabel}>Marked</Text>
              <Text style={[styles.tickerStatValue, { color: '#006947' }]}>{presentCount}</Text>
              <Text style={[styles.tickerStatTag, { color: '#006947' }]}>Verified</Text>
            </View>

            <View style={styles.tickerStatBox}>
              <Text style={styles.tickerStatLabel}>Pending</Text>
              <Text style={[styles.tickerStatValue, { color: '#0B1C30' }]}>{pendingCount}</Text>
              <Text style={[styles.tickerStatTag, { color: '#6D7A72' }]}>Unchecked</Text>
            </View>

            <View style={styles.tickerStatBox}>
              <Text style={styles.tickerStatLabel}>Capacity</Text>
              <Text style={[styles.tickerStatValue, { color: '#4B41E1' }]}>{totalCapacity}</Text>
              <Text style={[styles.tickerStatTag, { color: '#4B41E1' }]}>100% Seat</Text>
            </View>
          </View>

          {/* Recent Check-in Avatars Micro Row */}
          <View style={styles.recentCheckInRow}>
            <View style={styles.avatarStack}>
              <View style={[styles.miniAvatar, { backgroundColor: '#E2DFFF', zIndex: 4 }]}>
                <Text style={[styles.miniAvatarText, { color: '#0F0069' }]}>MK</Text>
              </View>
              <View style={[styles.miniAvatar, styles.miniAvatarOverlap, { backgroundColor: '#82F9C1', zIndex: 3 }]}>
                <Text style={[styles.miniAvatarText, { color: '#002113' }]}>SL</Text>
              </View>
              <View style={[styles.miniAvatar, styles.miniAvatarOverlap, { backgroundColor: '#DCE9FF', zIndex: 2 }]}>
                <Text style={[styles.miniAvatarText, { color: '#006947' }]}>JD</Text>
              </View>
              <View style={[styles.miniAvatar, styles.miniAvatarOverlap, { backgroundColor: '#D3E4FE', zIndex: 1 }]}>
                <Text style={[styles.miniAvatarText, { color: '#3D4A42', fontSize: 9 }]}>+45</Text>
              </View>
            </View>
            <Text style={styles.latestCheckInText}>Latest: Samuel L. (10:38 AM)</Text>
          </View>
        </View>

        {/* 4. QUICK ACTION COMMANDS (SESSION DIRECTIVES) */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionKicker}>SESSION DIRECTIVES</Text>
          <View style={styles.directivesGrid}>
            <TouchableOpacity
              style={styles.directiveCard}
              onPress={() => setNoticeModalVisible(true)}
            >
              <View style={[styles.directiveIconBox, { backgroundColor: '#E5EEFF' }]}>
                <MaterialCommunityIcons name="bullhorn-outline" size={19} color="#006947" />
              </View>
              <Text style={styles.directiveLabel}>Broadcast Notice</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.directiveCard}
              onPress={() => setManualModalVisible(true)}
            >
              <View style={[styles.directiveIconBox, { backgroundColor: '#DCE9FF' }]}>
                <Feather name="user-check" size={18} color="#4B41E1" />
              </View>
              <Text style={styles.directiveLabel}>Take Manual Roll</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.directiveCard}
              onPress={() => Alert.alert('Session Extended', 'Check-in window extended by +15 minutes.')}
            >
              <View style={[styles.directiveIconBox, { backgroundColor: '#E5EEFF' }]}>
                <MaterialCommunityIcons name="clock-plus-outline" size={19} color="#006948" />
              </View>
              <Text style={styles.directiveLabel}>Extend +15m</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. TODAY'S TEACHING SCHEDULE TIMELINE */}
        <View style={styles.sectionBlock}>
          <View style={styles.scheduleHeaderRow}>
            <Text style={styles.scheduleSectionTitle}>Today's Schedule</Text>
            <TouchableOpacity onPress={() => Alert.alert('Calendar', 'Opening weekly faculty timetable...')}>
              <Text style={styles.viewCalendarLink}>View Calendar</Text>
            </TouchableOpacity>
          </View>

          {/* Item 1: Completed Morning Class */}
          <View style={styles.scheduleCard}>
            <View style={styles.scheduleLeft}>
              <View style={[styles.scheduleIconBox, { backgroundColor: '#EFF4FF' }]}>
                <Feather name="check-circle" size={18} color="#6D7A72" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.scheduleTitleRow}>
                  <Text style={styles.scheduleTitleDone} numberOfLines={1}>
                    CS201 Data Structures
                  </Text>
                  <View style={styles.doneBadge}>
                    <Text style={styles.doneBadgeText}>Done</Text>
                  </View>
                </View>
                <Text style={styles.scheduleMeta}>09:00 - 10:15 AM • Hall 402 • 52/54 marked</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.logBtn}
              onPress={() => Alert.alert('CS201 Log', '52 Present • 2 Absent • Finalized at 10:15 AM')}
            >
              <Text style={styles.logBtnText}>Log</Text>
            </TouchableOpacity>
          </View>

          {/* Item 2: Active Lecture */}
          <View style={[styles.scheduleCard, styles.scheduleCardLive]}>
            <View style={styles.scheduleLeft}>
              <View style={[styles.scheduleIconBox, { backgroundColor: '#006947' }]}>
                <Feather name="play" size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.scheduleTitleRow}>
                  <Text style={styles.scheduleTitleLive} numberOfLines={1}>
                    CS301 Operating Systems
                  </Text>
                  <View style={styles.liveBadge}>
                    <Text style={styles.liveBadgeText}>Live</Text>
                  </View>
                </View>
                <Text style={styles.scheduleMeta}>10:30 - 11:45 AM • Lecture Hall B</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="equalizer" size={20} color="#006947" />
          </View>

          {/* Item 3: Upcoming Afternoon Lab */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.scheduleCard}
            onPress={() => Alert.alert('CS308 Lab', 'Lab 04 • 42 students enrolled • Starts at 02:00 PM')}
          >
            <View style={styles.scheduleLeft}>
              <View style={[styles.scheduleIconBox, { backgroundColor: '#DCE9FF' }]}>
                <MaterialCommunityIcons name="lan" size={18} color="#4B41E1" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.scheduleTitleRow}>
                  <Text style={styles.scheduleTitleUpcoming} numberOfLines={1}>
                    CS308 Computer Networks Lab
                  </Text>
                  <View style={styles.upcomingBadge}>
                    <Text style={styles.upcomingBadgeText}>Upcoming</Text>
                  </View>
                </View>
                <Text style={styles.scheduleMeta}>02:00 - 03:30 PM • Lab 04 • 42 enrolled</Text>
              </View>
            </View>
            <Feather name="chevron-right" size={18} color="#6D7A72" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => setActiveNav('Schedule')}>
          <Feather name="calendar" size={22} color={activeNav === 'Schedule' ? '#006947' : '#3D4A42'} />
          <Text style={[styles.navLabel, activeNav === 'Schedule' && styles.navLabelActive]}>
            Schedule
          </Text>
          {activeNav === 'Schedule' && <View style={styles.navActiveDot} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/attendance')}
        >
          <MaterialCommunityIcons
            name="qrcode-scan"
            size={22}
            color={activeNav === 'Attendance' ? '#006947' : '#3D4A42'}
          />
          <Text style={[styles.navLabel, activeNav === 'Attendance' && styles.navLabelActive]}>
            Attendance
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/courses')}
        >
          <Feather name="book-open" size={22} color={activeNav === 'Courses' ? '#006947' : '#3D4A42'} />
          <Text style={[styles.navLabel, activeNav === 'Courses' && styles.navLabelActive]}>
            Courses
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/chat')}
        >
          <View>
            <Feather name="message-square" size={22} color={activeNav === 'Chat' ? '#006947' : '#3D4A42'} />
            <View style={styles.chatUnreadDot} />
          </View>
          <Text style={[styles.navLabel, activeNav === 'Chat' && styles.navLabelActive]}>
            Faculty Chat
          </Text>
        </TouchableOpacity>
      </View>

      {/* ==================== MANUAL ENTRY MODAL ==================== */}
      <Modal
        visible={manualModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setManualModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Manual Attendance Entry</Text>
            <Text style={styles.modalSub}>Add a student to CS301: Operating Systems</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. CS-2024-88"
              placeholderTextColor="#6D7A72"
              autoCapitalize="characters"
              value={manualRollInput}
              onChangeText={setManualRollInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setManualModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleManualCheckIn}>
                <Text style={styles.modalPrimaryText}>Mark Present</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== BROADCAST NOTICE MODAL ==================== */}
      <Modal
        visible={noticeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNoticeModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Broadcast Class Notice</Text>
            <Text style={styles.modalSub}>Sends instant alert to all 56 students in Hall B</Text>
            <TextInput
              style={[styles.modalInput, { height: 84, textAlignVertical: 'top', paddingTop: 12 }]}
              placeholder="e.g. Lab records due before 4 PM today..."
              placeholderTextColor="#6D7A72"
              multiline
              value={noticeText}
              onChangeText={setNoticeText}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setNoticeModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => {
                  setNoticeModalVisible(false);
                  setNoticeText('');
                  Alert.alert('Notice Sent', 'Broadcast delivered to CS301 students.');
                }}
              >
                <Text style={styles.modalPrimaryText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8F9FF',
  },
  headerContainer: {
    backgroundColor: '#F8F9FF',
    paddingTop: 44,
    paddingHorizontal: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226, 232, 240, 0.7)',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerProfileGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#82F9C1',
    borderWidth: 2,
    borderColor: 'rgba(0, 105, 71, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#002113',
  },
  avatarOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#006947',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  appTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0B1C30',
    letterSpacing: -0.3,
  },
  profMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 1,
  },
  profName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3D4A42',
  },
  facBadge: {
    backgroundColor: '#DCE9FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  facBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#006947',
  },
  filterIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF4FF',
  },
  subHeaderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF4FF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  deptChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3D4A42',
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.3)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dateChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0B1C30',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 110,
    gap: 16,
  },
  heroCard: {
    backgroundColor: '#006947',
    borderRadius: 26,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 6,
  },
  heroGlowTopRight: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroGlowBottomLeft: {
    position: 'absolute',
    left: -35,
    bottom: -35,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(0, 133, 91, 0.45)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveNowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#65DCA7',
  },
  liveNowText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  hallPill: {
    backgroundColor: '#00855B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  hallPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroBody: {
    marginBottom: 16,
  },
  heroKicker: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 27,
    letterSpacing: -0.4,
  },
  heroTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  heroTimeText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
    fontWeight: '500',
  },
  heroMetricStrip: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 18,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroMetricLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroCountBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCountNum: {
    fontSize: 18,
    fontWeight: '900',
    color: '#006947',
  },
  heroPresentText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroBatchSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 1,
  },
  heroSafeBadge: {
    backgroundColor: 'rgba(101, 220, 167, 0.28)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroSafeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.85)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qrHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#DCE9FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0B1C30',
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#3D4A42',
    marginTop: 1,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFDAD6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timerBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#93000A',
  },
  viewfinderContainer: {
    backgroundColor: 'rgba(239, 244, 255, 0.75)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.35)',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 14,
  },
  scanningLine: {
    position: 'absolute',
    top: 0,
    left: '12%',
    right: '12%',
    height: 2.5,
    backgroundColor: '#006947',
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
  corner: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderColor: '#006947',
  },
  cornerTL: { top: 8, left: 8, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 4 },
  cornerTR: { top: 8, right: 8, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 4 },
  cornerBL: { bottom: 8, left: 8, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 8, right: 8, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 4 },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  pinLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3D4A42',
  },
  pinPill: {
    backgroundColor: '#E5EEFF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pinCode: {
    fontSize: 15,
    fontWeight: '800',
    color: '#006947',
    letterSpacing: 3,
  },
  copyPinBtn: {
    padding: 4,
  },
  qrButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  regenerateBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#006947',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  regenerateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  manualEntryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF4FF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.5)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  manualEntryBtnText: {
    color: '#0B1C30',
    fontSize: 13,
    fontWeight: '700',
  },
  tickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EEFF',
  },
  tickerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tickerLiveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#006947',
  },
  tickerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0B1C30',
    letterSpacing: 0.7,
  },
  tickerSensorText: {
    fontSize: 11,
    color: '#3D4A42',
    fontWeight: '500',
  },
  tickerStatsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  tickerStatBox: {
    flex: 1,
    backgroundColor: '#EFF4FF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tickerStatLabel: {
    fontSize: 11,
    color: '#3D4A42',
    fontWeight: '500',
  },
  tickerStatValue: {
    fontSize: 19,
    fontWeight: '800',
    marginVertical: 2,
  },
  tickerStatTag: {
    fontSize: 10,
    fontWeight: '700',
  },
  recentCheckInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  miniAvatarOverlap: {
    marginLeft: -8,
  },
  miniAvatarText: {
    fontSize: 10,
    fontWeight: '800',
  },
  latestCheckInText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#006947',
  },
  sectionBlock: {
    gap: 10,
  },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3D4A42',
    letterSpacing: 0.8,
  },
  directivesGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  directiveCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.85)',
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
  directiveLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0B1C30',
    textAlign: 'center',
  },
  scheduleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scheduleSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0B1C30',
  },
  viewCalendarLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#006947',
  },
  scheduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  scheduleCardLive: {
    backgroundColor: 'rgba(0, 105, 71, 0.06)',
    borderColor: 'rgba(0, 105, 71, 0.3)',
  },
  scheduleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  scheduleIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scheduleTitleDone: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0B1C30',
    textDecorationLine: 'line-through',
    flexShrink: 1,
  },
  scheduleTitleLive: {
    fontSize: 14,
    fontWeight: '800',
    color: '#006947',
    flexShrink: 1,
  },
  scheduleTitleUpcoming: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0B1C30',
    flexShrink: 1,
  },
  doneBadge: {
    backgroundColor: '#E5EEFF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  doneBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6D7A72',
  },
  liveBadge: {
    backgroundColor: '#006947',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  upcomingBadge: {
    backgroundColor: '#EFF4FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  upcomingBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4B41E1',
  },
  scheduleMeta: {
    fontSize: 11,
    color: '#3D4A42',
    marginTop: 2,
  },
  logBtn: {
    backgroundColor: '#EFF4FF',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  logBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#006947',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingTop: 10,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.8)',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#3D4A42',
  },
  navLabelActive: {
    color: '#006947',
    fontWeight: '700',
  },
  navActiveDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#006947',
  },
  chatUnreadDot: {
    position: 'absolute',
    top: -1,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#BA1A1A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 28, 48, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0B1C30',
  },
  modalSub: {
    fontSize: 12,
    color: '#3D4A42',
    marginTop: 4,
    marginBottom: 14,
  },
  modalInput: {
    backgroundColor: '#EFF4FF',
    borderWidth: 1,
    borderColor: '#BCCAC0',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: '#0B1C30',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    color: '#3D4A42',
    fontWeight: '700',
  },
  modalPrimaryBtn: {
    backgroundColor: '#006947',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});