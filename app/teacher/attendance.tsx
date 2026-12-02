import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

type AttendanceStatus = 'P' | 'A' | 'L';
type FilterType = 'All' | 'Absent' | 'Present' | 'Late';

interface RosterStudent {
  id: string;
  rollShort: string;
  name: string;
  rollFull: string;
  currentPct: string;
  status: AttendanceStatus;
}

const INITIAL_ROSTER: RosterStudent[] = [
  { id: '1', rollShort: '19', name: 'Rohan Sharma', rollFull: 'CS-24-019', currentPct: '68.2%', status: 'A' },
  { id: '2', rollShort: '22', name: 'Priya Patel', rollFull: 'CS-24-022', currentPct: '91.0%', status: 'P' },
  { id: '3', rollShort: '34', name: 'Devansh Varma', rollFull: 'CS-24-034', currentPct: '83.5%', status: 'L' },
];

const SUBJECTS = ['All Core Subjects', 'CS301 Operating Systems', 'CS201 Data Structures'];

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
  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterType>('Absent');
  const [roster, setRoster] = useState<RosterStudent[]>(INITIAL_ROSTER);

  const updateStatus = (id: string, nextStatus: AttendanceStatus) => {
    setRoster((prev) =>
      prev.map((student) => (student.id === id ? { ...student, status: nextStatus } : student))
    );
  };

  const handleMarkRemainingPresent = () => {
    setRoster((prev) => prev.map((s) => (s.status === 'A' ? { ...s, status: 'P' } : s)));
    Alert.alert('Updated', 'All remaining absent students marked Present.');
  };

  const handleSaveLedger = () => {
    Alert.alert('Ledger Saved ✅', 'Attendance overrides synced to CS 3rd Year • Sec B.');
  };

  const handleProfilePress = () => {
    Alert.alert(
      'Class Teacher Portal',
      'Prof. Dr. Henderson • FAC-104\nCS 3rd Year • Sec B',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: () => router.replace('/login') },
      ]
    );
  };

  const filteredRoster = roster.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.rollFull.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesQuery) return false;
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Absent') return s.status === 'A';
    if (statusFilter === 'Present') return s.status === 'P';
    if (statusFilter === 'Late') return s.status === 'L';
    return true;
  });

  return (
    <View style={styles.root}>
      {/* ==================== TOP APP BAR ==================== */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity activeOpacity={0.8} style={styles.avatarCircle} onPress={handleProfilePress}>
            <Text style={styles.avatarText}>AL</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.portalKicker}>CLASS TEACHER PORTAL</Text>
            <Text style={styles.portalTitle}>Faculty Companion</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.tuneBtn}
          onPress={() => Alert.alert('Filters', 'Section: CS 3rd Year Sec B • Cutoff: 75%')}
        >
          <Feather name="sliders" size={20} color="#3D4A42" />
        </TouchableOpacity>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Breadcrumb & Sync Status */}
        <View style={styles.breadcrumbRow}>
          <View style={styles.batchPill}>
            <View style={styles.pulseDot} />
            <Text style={styles.batchPillText}>CS 3rd Year • Sec B</Text>
            <Text style={styles.batchPipe}>|</Text>
            <Text style={styles.batchCount}>62 Students</Text>
          </View>

          <View style={styles.syncRow}>
            <MaterialCommunityIcons name="check-decagram" size={14} color="#006947" />
            <Text style={styles.syncText}>Synced 10:42 AM</Text>
          </View>
        </View>

        {/* Page Heading */}
        <View style={styles.titleBlock}>
          <Text style={styles.pageTitle}>Attendance & Warning Ledger</Text>
          <Text style={styles.pageSubtitle}>
            Monitor real-time debarment risks & semester thresholds
          </Text>
        </View>

        {/* Subject Filter Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subjectStrip}
        >
          {SUBJECTS.map((subj) => {
            const isActive = selectedSubject === subj;
            return (
              <TouchableOpacity
                key={subj}
                style={[styles.subjectChip, isActive && styles.subjectChipActive]}
                onPress={() => setSelectedSubject(subj)}
              >
                <Text style={[styles.subjectChipText, isActive && styles.subjectChipTextActive]}>
                  {subj}
                </Text>
                {isActive && <Feather name="chevron-down" size={14} color="#FFFFFF" />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ==================== HERO BENTO TRIAD ==================== */}
        <View style={styles.heroCard}>
          <View style={styles.heroGlow} />

          <View style={styles.heroTopRow}>
            <View style={styles.heroLabelRow}>
              <Feather name="bar-chart-2" size={14} color="#82F9C1" />
              <Text style={styles.heroKicker}>OVERALL BATCH HEALTH</Text>
            </View>
            <View style={styles.heroTrendPill}>
              <Feather name="arrow-up" size={12} color="#FFFFFF" />
              <Text style={styles.heroTrendText}>+1.8% vs last week</Text>
            </View>
          </View>

          <View style={styles.heroMainRow}>
            <View>
              <Text style={styles.heroPercent}>
                84.2<Text style={styles.heroPercentSym}>%</Text>
              </Text>
              <Text style={styles.heroSubLabel}>Average Batch Attendance</Text>
            </View>

            <View style={styles.miniDonut}>
              <Text style={styles.miniDonutText}>84%</Text>
            </View>
          </View>

          <View style={styles.heroDividerRow}>
            <View style={styles.heroStatCol}>
              <Text style={styles.heroStatLabel}>Target</Text>
              <Text style={styles.heroStatValue}>75.0%</Text>
            </View>
            <View style={[styles.heroStatCol, styles.heroStatBorder]}>
              <Text style={styles.heroStatLabel}>Lectures Taken</Text>
              <Text style={styles.heroStatValue}>44 hrs</Text>
            </View>
            <View style={styles.heroStatCol}>
              <Text style={styles.heroStatLabel}>Safe Zone</Text>
              <Text style={styles.heroStatValue}>56 / 62</Text>
            </View>
          </View>
        </View>

        {/* Secondary Bento Row */}
        <View style={styles.bentoRow}>
          <View style={styles.bentoLeftCard}>
            <View style={styles.bentoCardTop}>
              <View style={styles.bentoIconGreen}>
                <Feather name="users" size={16} color="#006947" />
              </View>
              <Text style={styles.bentoCornerText}>Section B</Text>
            </View>
            <View style={{ marginTop: 10 }}>
              <Text style={styles.bentoBigNum}>62</Text>
              <Text style={styles.bentoSubText}>Total Students</Text>
            </View>
          </View>

          <View style={styles.bentoRightCard}>
            <View style={styles.bentoCardTop}>
              <View style={styles.bentoIconRed}>
                <Feather name="alert-triangle" size={16} color="#BA1A1A" />
              </View>
              <View style={styles.urgentPill}>
                <Text style={styles.urgentPillText}>URGENT</Text>
              </View>
            </View>
            <View style={{ marginTop: 10 }}>
              <View style={styles.shortageNumRow}>
                <Text style={styles.shortageBigNum}>6 Students</Text>
                <Text style={styles.shortageCutoff}>{'< 75% Cutoff'}</Text>
              </View>
              <Text style={styles.shortageSubText}>Debarment warning active</Text>
            </View>
          </View>
        </View>

        {/* ==================== SHORT WARNING ALERT BANNER ==================== */}
        <View style={styles.alertBannerCard}>
          <View style={styles.alertBannerTop}>
            <View style={styles.alertIconBox}>
              <MaterialCommunityIcons name="alert-decagram-outline" size={22} color="#BA1A1A" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.alertTitleRow}>
                <Text style={styles.alertTitle}>Attendance Shortage Risk</Text>
                <View style={styles.ruleBadge}>
                  <Text style={styles.ruleBadgeText}>Rule 14-B</Text>
                </View>
              </View>
              <Text style={styles.alertDesc}>
                University mandatory 75% cutoff threshold applies for mid-semester exam eligibility. 6 candidates need immediate intervention.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.masterWarnBtn}
            onPress={() =>
              Alert.alert(
                'Warning Notices Dispatched ✅',
                'SMS, Email, and App Push warnings sent to all 6 at-risk students and their parents.'
              )
            }
          >
            <MaterialCommunityIcons name="bullhorn-outline" size={18} color="#FFFFFF" />
            <Text style={styles.masterWarnBtnText}>
              Send Warning Notice to All 6 Students & Parents
            </Text>
          </TouchableOpacity>
        </View>

        {/* ==================== AT-RISK STUDENTS LIST ==================== */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Text style={styles.sectionHeading}>Students Requiring Attention</Text>
            <View style={styles.redCountCircle}>
              <Text style={styles.redCountText}>3</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => Alert.alert('At-Risk List', 'Showing all 6 students below 75%.')}>
            <Text style={styles.viewAllLink}>View All 6</Text>
          </TouchableOpacity>
        </View>

        {/* Student 1: Rohan Sharma */}
        <View style={styles.studentCard}>
          <View style={styles.studentCardTop}>
            <View style={styles.studentIdentity}>
              <View style={[styles.studentAvatar, { backgroundColor: 'rgba(186, 26, 26, 0.1)' }]}>
                <Text style={[styles.studentAvatarText, { color: '#BA1A1A' }]}>RS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRollRow}>
                  <Text style={styles.studentName}>Rohan Sharma</Text>
                  <Text style={styles.studentRoll}>(CS-24-019)</Text>
                </View>
                <Text style={styles.studentStats}>
                  <Text style={styles.pctRed}>68.2%</Text> • Missed 14/44 classes
                </Text>
              </View>
            </View>
            <View style={styles.criticalPill}>
              <View style={[styles.dotSmall, { backgroundColor: '#BA1A1A' }]} />
              <Text style={styles.criticalPillText}>Critical Debar Risk</Text>
            </View>
          </View>

          <View style={styles.deficitBox}>
            <View style={styles.deficitLeft}>
              <Feather name="alert-circle" size={15} color="#BA1A1A" />
              <Text style={styles.deficitText}>
                Needs <Text style={styles.deficitBoldRed}>7 consecutive classes</Text> to reach 75%
              </Text>
            </View>
            <Text style={styles.deficitVal}>Deficit: -6.8%</Text>
          </View>

          <View style={styles.studentActionRow}>
            <TouchableOpacity
              style={styles.studentBtnNeutral}
              onPress={() => Alert.alert('Notified', 'Warning chat sent to Rohan Sharma.')}
            >
              <Feather name="message-square" size={14} color="#006947" />
              <Text style={styles.studentBtnNeutralText}>Notify Student</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.studentBtnDanger}
              onPress={() => Alert.alert('Calling Parent', 'Dialing registered guardian for Rohan Sharma...')}
            >
              <Feather name="phone" size={14} color="#BA1A1A" />
              <Text style={styles.studentBtnDangerText}>Call Parent</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Student 2: Sneha Kapoor */}
        <View style={styles.studentCard}>
          <View style={styles.studentCardTop}>
            <View style={styles.studentIdentity}>
              <View style={[styles.studentAvatar, { backgroundColor: '#E5EEFF' }]}>
                <Text style={[styles.studentAvatarText, { color: '#4B41E1' }]}>SK</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRollRow}>
                  <Text style={styles.studentName}>Sneha Kapoor</Text>
                  <Text style={styles.studentRoll}>(CS-24-041)</Text>
                </View>
                <Text style={styles.studentStats}>
                  <Text style={styles.pctRed}>71.4%</Text> • Missed 12/42 classes
                </Text>
              </View>
            </View>
            <View style={styles.borderlinePill}>
              <View style={[styles.dotSmall, { backgroundColor: '#F59E0B' }]} />
              <Text style={styles.borderlinePillText}>Borderline Warning</Text>
            </View>
          </View>

          <View style={styles.deficitBox}>
            <View style={styles.deficitLeft}>
              <Feather name="clock" size={15} color="#3D4A42" />
              <Text style={styles.deficitText}>
                Needs <Text style={styles.deficitBoldDark}>4 classes</Text> to reach 75%
              </Text>
            </View>
            <Text style={styles.deficitVal}>Deficit: -3.6%</Text>
          </View>

          <View style={styles.studentActionRow}>
            <TouchableOpacity
              style={styles.studentBtnNeutral}
              onPress={() => Alert.alert('Notified', 'Reminder sent to Sneha Kapoor.')}
            >
              <Feather name="message-square" size={14} color="#006947" />
              <Text style={styles.studentBtnNeutralText}>Notify Student</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.studentBtnNeutral}
              onPress={() => Alert.alert('Email Sent', 'Shortage notice emailed to Sneha Kapoor.')}
            >
              <Feather name="mail" size={14} color="#3D4A42" />
              <Text style={styles.studentBtnMutedText}>Email Notice</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Student 3: Arjun Mehta */}
        <View style={styles.studentCard}>
          <View style={styles.studentCardTop}>
            <View style={styles.studentIdentity}>
              <View style={[styles.studentAvatar, { backgroundColor: '#E5EEFF' }]}>
                <Text style={[styles.studentAvatarText, { color: '#006947' }]}>AM</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRollRow}>
                  <Text style={styles.studentName}>Arjun Mehta</Text>
                  <Text style={styles.studentRoll}>(CS-24-008)</Text>
                </View>
                <Text style={styles.studentStats}>
                  <Text style={styles.pctRed}>73.1%</Text> • Missed 11/41 classes
                </Text>
              </View>
            </View>
            <View style={styles.borderlinePill}>
              <View style={[styles.dotSmall, { backgroundColor: '#F59E0B' }]} />
              <Text style={styles.borderlinePillText}>Borderline Warning</Text>
            </View>
          </View>

          <View style={styles.deficitBox}>
            <View style={styles.deficitLeft}>
              <Feather name="trending-up" size={15} color="#006947" />
              <Text style={styles.deficitText}>
                Needs <Text style={styles.deficitBoldDark}>2 classes</Text> to reach safe 75%
              </Text>
            </View>
            <Text style={styles.deficitVal}>Deficit: -1.9%</Text>
          </View>

          <View style={styles.studentActionRow}>
            <TouchableOpacity
              style={styles.studentBtnNeutral}
              onPress={() => Alert.alert('Notified', 'Reminder sent to Arjun Mehta.')}
            >
              <Feather name="message-square" size={14} color="#006947" />
              <Text style={styles.studentBtnNeutralText}>Notify Student</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.studentBtnNeutral}
              onPress={() => Alert.alert('Log History', 'Arjun Mehta attended 30 of 41 lectures.')}
            >
              <Feather name="clock" size={14} color="#3D4A42" />
              <Text style={styles.studentBtnMutedText}>Log History</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ==================== MANUAL LEDGER OVERRIDE ==================== */}
        <View style={styles.ledgerCard}>
          <View style={styles.ledgerHeader}>
            <View>
              <Text style={styles.ledgerKicker}>MANUAL LEDGER OVERRIDE</Text>
              <View style={styles.ledgerTitleRow}>
                <Text style={styles.ledgerTitle}>Today's Lecture (10:30 AM)</Text>
                <Feather name="calendar" size={15} color="#006947" />
              </View>
            </View>
            <View style={styles.liveSessionPill}>
              <Text style={styles.liveSessionText}>Live Session</Text>
            </View>
          </View>

          {/* Search Input */}
          <View style={styles.searchBox}>
            <Feather name="search" size={17} color="#6D7A72" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search student by roll no or name..."
              placeholderTextColor="#6D7A72"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterStrip}
          >
            {(
              [
                { key: 'All', label: 'All (62)', dot: null },
                { key: 'Absent', label: 'Absent (6)', dot: '#BA1A1A' },
                { key: 'Present', label: 'Present (54)', dot: '#006947' },
                { key: 'Late', label: 'Late (2)', dot: '#F59E0B' },
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.key;
              return (
                <TouchableOpacity
                  key={chip.key}
                  style={[
                    styles.filterChip,
                    active && (chip.key === 'Absent' ? styles.filterChipAbsentActive : styles.filterChipActive),
                  ]}
                  onPress={() => setStatusFilter(chip.key)}
                >
                  {chip.dot && <View style={[styles.dotSmall, { backgroundColor: chip.dot }]} />}
                  <Text
                    style={[
                      styles.filterChipText,
                      active && (chip.key === 'Absent' ? styles.filterChipAbsentText : styles.filterChipActiveText),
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
            {filteredRoster.map((student) => (
              <View key={student.id} style={styles.rosterRow}>
                <View style={styles.rosterLeft}>
                  <View style={styles.rollBox}>
                    <Text style={styles.rollBoxText}>{student.rollShort}</Text>
                  </View>
                  <View>
                    <Text style={styles.rosterName}>{student.name}</Text>
                    <Text style={styles.rosterMeta}>
                      {student.rollFull} • Current: {student.currentPct}
                    </Text>
                  </View>
                </View>

                <View style={styles.palGroup}>
                  {(['P', 'A', 'L'] as AttendanceStatus[]).map((code) => {
                    const selected = student.status === code;
                    const activeBg =
                      code === 'P' ? '#006947' : code === 'A' ? '#BA1A1A' : '#F59E0B';
                    return (
                      <TouchableOpacity
                        key={code}
                        style={[styles.palBtn, selected && { backgroundColor: activeBg }]}
                        onPress={() => updateStatus(student.id, code)}
                      >
                        <Text style={[styles.palBtnText, selected && { color: '#FFFFFF' }]}>
                          {code}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>

          {/* Bulk Action Bar */}
          <View style={styles.ledgerActions}>
            <TouchableOpacity style={styles.markRemainingBtn} onPress={handleMarkRemainingPresent}>
              <Feather name="check-circle" size={15} color="#0B1C30" />
              <Text style={styles.markRemainingText}>Mark Remaining Present</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveLedgerBtn} onPress={handleSaveLedger}>
              <Feather name="save" size={15} color="#FFFFFF" />
              <Text style={styles.saveLedgerText}>Save Ledger</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ==================== CALENDAR PATTERN CARD ==================== */}
        <View style={styles.calendarCard}>
          <View style={styles.calendarHeader}>
            <View style={styles.calendarTitleGroup}>
              <Feather name="calendar" size={17} color="#006947" />
              <Text style={styles.calendarTitle}>October 2024 Attendance Pattern</Text>
            </View>
            <Text style={styles.calendarSub}>Section B</Text>
          </View>

          <View style={styles.calendarGrid}>
            {CALENDAR_DAYS.map((item) => (
              <View key={item.date} style={styles.calendarCol}>
                <Text style={styles.calendarDayLabel}>{item.day}</Text>
                <View
                  style={[
                    styles.calendarDateBox,
                    item.type === 'regular' && { backgroundColor: '#006947' },
                    item.type === 'low' && { backgroundColor: '#BA1A1A' },
                    item.type === 'today' && styles.calendarTodayBox,
                    item.type === 'off' && { backgroundColor: '#E5EEFF' },
                  ]}
                >
                  <Text
                    style={[
                      styles.calendarDateText,
                      item.type === 'off' ? { color: '#6D7A72' } : { color: '#FFFFFF' },
                    ]}
                  >
                    {item.date}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.calendarLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.dotSmall, { backgroundColor: '#006947' }]} />
              <Text style={styles.legendText}>85%+ Regular</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dotSmall, { backgroundColor: '#BA1A1A' }]} />
              <Text style={styles.legendText}>Low Turnout Class</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dotSmall, { backgroundColor: '#E5EEFF' }]} />
              <Text style={styles.legendText}>Holiday/Off</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ==================== FLOATING ACTION BUTTON ==================== */}
      <TouchableOpacity
        activeOpacity={0.88}
        style={styles.fab}
        onPress={() => router.replace('/teacher')}
      >
        <MaterialCommunityIcons name="qrcode-scan" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => router.replace('/teacher')}>
          <Feather name="calendar" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Schedule</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <View style={styles.navActivePill}>
            <MaterialCommunityIcons name="qrcode-scan" size={20} color="#006947" />
          </View>
          <Text style={styles.navLabelActive}>Attendance</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/courses')}
        >
          <Feather name="book-open" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Courses</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/chat')}
        >
          <View>
            <Feather name="message-square" size={22} color="#3D4A42" />
            <View style={styles.chatUnreadDot} />
          </View>
          <Text style={styles.navLabel}>Faculty Chat</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8F9FF' },

  // Header
  header: {
    backgroundColor: '#F8F9FF',
    paddingTop: 46,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226, 232, 240, 0.7)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#00855B',
    borderWidth: 2,
    borderColor: 'rgba(0, 105, 71, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: '#F5FFF6' },
  portalKicker: { fontSize: 10, fontWeight: '700', color: '#6D7A72', letterSpacing: 0.8 },
  portalTitle: { fontSize: 18, fontWeight: '700', color: '#0B1C30' },
  tuneBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF4FF',
  },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 120, gap: 14 },

  // Breadcrumb & Heading
  breadcrumbRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  batchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E5EEFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pulseDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#006947' },
  batchPillText: { fontSize: 11, fontWeight: '600', color: '#3D4A42' },
  batchPipe: { fontSize: 11, color: '#6D7A72' },
  batchCount: { fontSize: 11, fontWeight: '800', color: '#0B1C30' },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  syncText: { fontSize: 11, fontWeight: '600', color: '#6D7A72' },

  titleBlock: { marginTop: 2 },
  pageTitle: { fontSize: 23, fontWeight: '800', color: '#0B1C30', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 12, color: '#3D4A42', marginTop: 2 },

  subjectStrip: { gap: 8, paddingVertical: 4 },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.6)',
  },
  subjectChipActive: { backgroundColor: '#006947', borderColor: '#006947' },
  subjectChipText: { fontSize: 12, fontWeight: '600', color: '#3D4A42' },
  subjectChipTextActive: { color: '#FFFFFF', fontWeight: '700' },

  // Hero Bento
  heroCard: {
    backgroundColor: '#006947',
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 5,
  },
  heroGlow: {
    position: 'absolute',
    right: -20,
    bottom: -24,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  heroLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroKicker: { fontSize: 10, fontWeight: '800', color: '#82F9C1', letterSpacing: 0.7 },
  heroTrendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroTrendText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  heroMainRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPercent: { fontSize: 38, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1 },
  heroPercentSym: { fontSize: 22, fontWeight: '700', color: '#82F9C1' },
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
    marginTop: 16,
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
  heroStatValue: { fontSize: 14, color: '#FFFFFF', fontWeight: '800', marginTop: 2 },

  bentoRow: { flexDirection: 'row', gap: 10 },
  bentoLeftCard: {
    flex: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.5)',
    justifyContent: 'space-between',
  },
  bentoRightCard: {
    flex: 7,
    backgroundColor: 'rgba(255, 218, 214, 0.6)',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.2)',
    justifyContent: 'space-between',
  },
  bentoCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoIconGreen: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E5EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoIconRed: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(186, 26, 26, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoCornerText: { fontSize: 11, color: '#6D7A72', fontWeight: '600' },
  bentoBigNum: { fontSize: 22, fontWeight: '800', color: '#0B1C30' },
  bentoSubText: { fontSize: 11, color: '#3D4A42', marginTop: 2 },
  urgentPill: { backgroundColor: '#BA1A1A', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  urgentPillText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 },
  shortageNumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' },
  shortageBigNum: { fontSize: 20, fontWeight: '800', color: '#93000A' },
  shortageCutoff: { fontSize: 11, fontWeight: '700', color: '#BA1A1A' },
  shortageSubText: { fontSize: 11, color: 'rgba(147, 0, 10, 0.85)', marginTop: 2 },

  // Alert Banner
  alertBannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.22)',
  },
  alertBannerTop: { flexDirection: 'row', gap: 12 },
  alertIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(186, 26, 26, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  alertTitle: { fontSize: 15, fontWeight: '700', color: '#0B1C30' },
  ruleBadge: { backgroundColor: 'rgba(186, 26, 26, 0.1)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  ruleBadgeText: { fontSize: 10, fontWeight: '800', color: '#BA1A1A' },
  alertDesc: { fontSize: 12, color: '#3D4A42', marginTop: 4, lineHeight: 17 },
  masterWarnBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#BA1A1A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  masterWarnBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  // At-Risk Section
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeading: { fontSize: 17, fontWeight: '700', color: '#0B1C30' },
  redCountCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#BA1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redCountText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  viewAllLink: { fontSize: 12, fontWeight: '700', color: '#006947' },

  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.6)',
  },
  studentCardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  studentIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  studentAvatar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  studentAvatarText: { fontSize: 15, fontWeight: '800' },
  nameRollRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  studentName: { fontSize: 15, fontWeight: '700', color: '#0B1C30' },
  studentRoll: { fontSize: 11, color: '#6D7A72' },
  studentStats: { fontSize: 12, color: '#3D4A42', marginTop: 2 },
  pctRed: { color: '#BA1A1A', fontWeight: '800' },
  criticalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFDAD6',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  criticalPillText: { fontSize: 10, fontWeight: '800', color: '#93000A' },
  borderlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E5EEFF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  borderlinePillText: { fontSize: 10, fontWeight: '700', color: '#3D4A42' },
  dotSmall: { width: 6, height: 6, borderRadius: 3 },

  deficitBox: {
    marginTop: 12,
    backgroundColor: '#EFF4FF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  deficitLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  deficitText: { fontSize: 11, color: '#0B1C30', flex: 1 },
  deficitBoldRed: { color: '#BA1A1A', fontWeight: '800' },
  deficitBoldDark: { color: '#0B1C30', fontWeight: '800' },
  deficitVal: { fontSize: 10, fontWeight: '700', color: '#6D7A72' },

  studentActionRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(188, 202, 192, 0.35)',
    flexDirection: 'row',
    gap: 8,
  },
  studentBtnNeutral: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E5EEFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  studentBtnNeutralText: { fontSize: 12, fontWeight: '700', color: '#0B1C30' },
  studentBtnMutedText: { fontSize: 12, fontWeight: '700', color: '#3D4A42' },
  studentBtnDanger: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(186, 26, 26, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  studentBtnDangerText: { fontSize: 12, fontWeight: '700', color: '#BA1A1A' },

  // Manual Ledger
  ledgerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.6)',
    gap: 12,
  },
  ledgerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(188, 202, 192, 0.4)',
  },
  ledgerKicker: { fontSize: 10, fontWeight: '700', color: '#6D7A72', letterSpacing: 0.7 },
  ledgerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  ledgerTitle: { fontSize: 15, fontWeight: '700', color: '#0B1C30' },
  liveSessionPill: {
    backgroundColor: 'rgba(130, 249, 193, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveSessionText: { fontSize: 11, fontWeight: '800', color: '#005236' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF4FF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0B1C30' },
  filterStrip: { gap: 8 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EFF4FF',
  },
  filterChipActive: { backgroundColor: '#E5EEFF' },
  filterChipAbsentActive: { backgroundColor: '#FFDAD6' },
  filterChipText: { fontSize: 11, fontWeight: '600', color: '#3D4A42' },
  filterChipActiveText: { color: '#0B1C30', fontWeight: '800' },
  filterChipAbsentText: { color: '#93000A', fontWeight: '800' },

  rosterList: { gap: 8 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.35)',
    borderRadius: 12,
    padding: 10,
  },
  rosterLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rollBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#E5EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollBoxText: { fontSize: 12, fontWeight: '800', color: '#0B1C30' },
  rosterName: { fontSize: 13, fontWeight: '700', color: '#0B1C30' },
  rosterMeta: { fontSize: 11, color: '#6D7A72', marginTop: 1 },
  palGroup: {
    flexDirection: 'row',
    backgroundColor: '#E5EEFF',
    borderRadius: 8,
    padding: 3,
    gap: 3,
  },
  palBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  palBtnText: { fontSize: 11, fontWeight: '800', color: '#3D4A42' },

  ledgerActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  markRemainingBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E5EEFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  markRemainingText: { fontSize: 12, fontWeight: '700', color: '#0B1C30' },
  saveLedgerBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#006947',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveLedgerText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },

  // Calendar Pattern Card
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.6)',
  },
  calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  calendarTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  calendarTitle: { fontSize: 14, fontWeight: '700', color: '#0B1C30' },
  calendarSub: { fontSize: 11, color: '#6D7A72', fontWeight: '600' },
  calendarGrid: { flexDirection: 'row', gap: 6 },
  calendarCol: { flex: 1, alignItems: 'center', gap: 6 },
  calendarDayLabel: { fontSize: 10, fontWeight: '800', color: '#6D7A72' },
  calendarDateBox: { width: '100%', height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  calendarTodayBox: {
    backgroundColor: '#006947',
    borderWidth: 2,
    borderColor: '#82F9C1',
  },
  calendarDateText: { fontSize: 11, fontWeight: '800' },
  calendarLegend: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(188, 202, 192, 0.35)',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 10, color: '#6D7A72', fontWeight: '600' },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 84,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#4B41E1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4B41E1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },

  // Bottom Nav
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
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  navActivePill: {
    width: 40,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(130, 249, 193, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: { fontSize: 11, fontWeight: '500', color: '#3D4A42' },
  navLabelActive: { fontSize: 11, fontWeight: '700', color: '#006947' },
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
});