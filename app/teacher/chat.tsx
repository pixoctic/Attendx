import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Animated,
  Easing,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

type SegmentType = 'groups' | 'doubts';

interface ChannelGroup {
  id: string;
  name: string;
  badge?: string;
  badgeTone?: 'primary' | 'secondary';
  sender?: string;
  preview: string;
  meta: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  time: string;
  unread: number;
}

interface StudentQuery {
  id: string;
  initials: string;
  avatarBg: string;
  avatarColor: string;
  name: string;
  subTag: string;
  isRoleBadge?: boolean;
  urgentTag?: string;
  message: string;
  needsReview?: boolean;
  time: string;
}

const INITIAL_CHANNELS: ChannelGroup[] = [
  {
    id: 'g1',
    name: 'CS 3rd Year - Section B',
    badge: 'Class Teacher',
    badgeTone: 'primary',
    sender: 'Prof. Henderson:',
    preview: 'Midterm syllabus circular attached',
    meta: '62 members • Official Group',
    icon: 'school-outline',
    iconBg: '#E5EEFF',
    iconColor: '#006947',
    time: '10:14 AM',
    unread: 0,
  },
  {
    id: 'g2',
    name: 'CS301: Operating Systems',
    badge: 'Subject In-charge',
    badgeTone: 'secondary',
    sender: 'Marcus:',
    preview: 'Has the lab 4 test script been updated?',
    meta: 'Subject Discussion',
    icon: 'console',
    iconBg: '#E2DFFF',
    iconColor: '#4B41E1',
    time: '09:45 AM',
    unread: 2,
  },
  {
    id: 'g3',
    name: 'CS201: Data Structures & Algorithms',
    preview: 'Announcement sent yesterday regarding Assignment 2 deadline',
    meta: '58 members',
    icon: 'file-tree-outline',
    iconBg: '#DCE9FF',
    iconColor: '#3D4A42',
    time: 'Yesterday',
    unread: 0,
  },
];

const INITIAL_QUERIES: StudentQuery[] = [
  {
    id: 'q1',
    initials: 'RS',
    avatarBg: '#FFDAD6',
    avatarColor: '#93000A',
    name: 'Rohan Sharma',
    subTag: '(Roll 019)',
    urgentTag: 'Attendance Discrepancy Query',
    message: '"Prof, I was present for the RFID scan on Monday during turnstile glitch..."',
    needsReview: true,
    time: '09:30 AM',
  },
  {
    id: 'q2',
    initials: 'AC',
    avatarBg: '#E5EEFF',
    avatarColor: '#006947',
    name: 'Alex Chen',
    subTag: '(CS-2024-88)',
    message: 'Regarding Lab 4 bonus test cases: Should we implement the edge case for cyclic graphs?',
    time: '08:45 AM',
  },
  {
    id: 'q3',
    initials: 'SJ',
    avatarBg: '#E2DFFF',
    avatarColor: '#4B41E1',
    name: 'TA Sarah Jenkins',
    subTag: 'Teaching Assistant',
    isRoleBadge: true,
    message: 'Grading completed for Section A and B lab rubrics. Ready for review.',
    time: 'Yesterday',
  },
];

export default function TeacherChatScreen() {
  const [activeSegment, setActiveSegment] = useState<SegmentType>('groups');
  const [searchQuery, setSearchQuery] = useState('');
  const [officeOpen, setOfficeOpen] = useState(true);
  const [officeRoom, setOfficeRoom] = useState('Room 304');

  const [channels, setChannels] = useState<ChannelGroup[]>(INITIAL_CHANNELS);
  const [queries, setQueries] = useState<StudentQuery[]>(INITIAL_QUERIES);

  // Modals
  const [roomModalVisible, setRoomModalVisible] = useState(false);
  const [roomInput, setRoomInput] = useState('Room 304');

  const [broadcastModalVisible, setBroadcastModalVisible] = useState(false);
  const [broadcastTarget, setBroadcastTarget] = useState('CS 3rd Year - Section B');
  const [broadcastText, setBroadcastText] = useState('');

  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    title: string;
    subtitle: string;
    isQuery: boolean;
  } | null>(null);
  const [replyText, setReplyText] = useState('');

  // Pulsing live dot for Office Hours
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.25,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const handleProfilePress = () => {
    Alert.alert(
      'Faculty Companion',
      'Prof. Dr. Henderson • FAC-104\nAcademic Communications',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: () => router.replace('/login') },
      ]
    );
  };

  const handleMarkAllRead = () => {
    setQueries((prev) => prev.map((q) => ({ ...q, needsReview: false })));
    Alert.alert('All Caught Up', 'All direct student queries marked as read.');
  };

  const handleSendReply = () => {
    if (!replyTarget || !replyText.trim()) {
      Alert.alert('Empty Message', 'Enter a reply before sending.');
      return;
    }

    if (replyTarget.isQuery) {
      setQueries((prev) =>
        prev.map((q) =>
          q.id === replyTarget.id
            ? {
                ...q,
                needsReview: false,
                message: `You replied: "${replyText.trim()}"`,
                time: 'Just now',
              }
            : q
        )
      );
    } else {
      setChannels((prev) =>
        prev.map((c) =>
          c.id === replyTarget.id
            ? {
                ...c,
                sender: 'Prof. Henderson:',
                preview: replyText.trim(),
                time: 'Just now',
                unread: 0,
              }
            : c
        )
      );
    }

    setReplyText('');
    setReplyTarget(null);
    Alert.alert('Sent ✅', 'Your message has been delivered.');
  };

  const handleSendBroadcast = () => {
    if (!broadcastText.trim()) {
      Alert.alert('Empty Notice', 'Write a message to broadcast to the class.');
      return;
    }
    setChannels((prev) =>
      prev.map((c) =>
        c.name === broadcastTarget
          ? {
              ...c,
              sender: 'Prof. Henderson:',
              preview: broadcastText.trim(),
              time: 'Just now',
            }
          : c
      )
    );
    setBroadcastText('');
    setBroadcastModalVisible(false);
    Alert.alert('Broadcast Sent ✅', `Announcement pushed to ${broadcastTarget}.`);
  };

  const filteredChannels = channels.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.preview.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredQueries = queries.filter(
    (q) =>
      q.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.subTag.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const urgentCount = queries.filter((q) => q.needsReview).length;

  const ChannelsSection = (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Class & Subject Channels</Text>
        <Text style={styles.sectionCountMuted}>{filteredChannels.length} Managed</Text>
      </View>

      {filteredChannels.map((group) => (
        <TouchableOpacity
          key={group.id}
          activeOpacity={0.82}
          style={styles.card}
          onPress={() => {
            setChannels((prev) =>
              prev.map((c) => (c.id === group.id ? { ...c, unread: 0 } : c))
            );
            setReplyTarget({
              id: group.id,
              title: group.name,
              subtitle: group.meta,
              isQuery: false,
            });
          }}
        >
          <View style={styles.cardRow}>
            <View style={[styles.groupIconBox, { backgroundColor: group.iconBg }]}>
              <MaterialCommunityIcons
                name={group.icon as any}
                size={23}
                color={group.iconColor}
              />
            </View>

            <View style={styles.cardMiddle}>
              <View style={styles.titleBadgeWrap}>
                <Text style={styles.cardTitle}>{group.name}</Text>
                {group.badge && (
                  <View
                    style={[
                      styles.rolePill,
                      group.badgeTone === 'secondary'
                        ? { backgroundColor: 'rgba(75, 65, 225, 0.1)' }
                        : { backgroundColor: 'rgba(0, 105, 71, 0.1)' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rolePillText,
                        { color: group.badgeTone === 'secondary' ? '#4B41E1' : '#006947' },
                      ]}
                    >
                      {group.badge}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.previewText} numberOfLines={1}>
                {group.sender && <Text style={styles.previewSender}>{group.sender} </Text>}
                {group.preview}
              </Text>

              <View style={styles.metaRow}>
                <Feather
                  name={group.meta.includes('Discussion') ? 'message-square' : 'users'}
                  size={12}
                  color="#6D7A72"
                />
                <Text style={styles.metaText}>{group.meta}</Text>
              </View>
            </View>

            <View style={styles.rightCol}>
              <Text
                style={[
                  styles.timeText,
                  group.unread > 0 && { color: '#006947', fontWeight: '700' },
                ]}
              >
                {group.time}
              </Text>
              {group.unread > 0 && (
                <View style={styles.unreadCircle}>
                  <Text style={styles.unreadCircleText}>{group.unread}</Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  const DoubtsSection = (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleGroup}>
          <Text style={styles.sectionTitle}>Direct Student Queries</Text>
          {urgentCount > 0 && (
            <View style={styles.urgentBadge}>
              <Text style={styles.urgentBadgeText}>{urgentCount} Urgent</Text>
            </View>
          )}
        </View>
        <TouchableOpacity onPress={handleMarkAllRead}>
          <Text style={styles.markReadLink}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      {filteredQueries.map((query) => (
        <TouchableOpacity
          key={query.id}
          activeOpacity={0.82}
          style={[styles.card, query.needsReview && styles.urgentQueryCard]}
          onPress={() =>
            setReplyTarget({
              id: query.id,
              title: `${query.name} ${query.subTag}`,
              subtitle: query.message,
              isQuery: true,
            })
          }
        >
          <View style={styles.cardRow}>
            <View style={[styles.studentAvatar, { backgroundColor: query.avatarBg }]}>
              <Text style={[styles.studentAvatarText, { color: query.avatarColor }]}>
                {query.initials}
              </Text>
            </View>

            <View style={styles.cardMiddle}>
              <View style={styles.titleBadgeWrap}>
                <Text style={styles.cardTitle}>{query.name}</Text>
                {query.isRoleBadge ? (
                  <View style={styles.taPill}>
                    <Text style={styles.taPillText}>{query.subTag}</Text>
                  </View>
                ) : (
                  <Text style={styles.rollText}>{query.subTag}</Text>
                )}
              </View>

              {query.urgentTag && (
                <View style={styles.discrepancyPill}>
                  <Text style={styles.discrepancyPillText}>{query.urgentTag}</Text>
                </View>
              )}

              <Text style={styles.queryMessage} numberOfLines={2}>
                {query.message}
              </Text>

              {query.needsReview && (
                <View style={styles.needsReviewPill}>
                  <Feather name="clock" size={12} color="#93000A" />
                  <Text style={styles.needsReviewText}>Needs Review</Text>
                </View>
              )}
            </View>

            <Text style={styles.timeText}>{query.time}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.root}>
      {/* ==================== TOP APP BAR ==================== */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.avatarWrapper}
            onPress={handleProfilePress}
          >
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>AL</Text>
            </View>
            <View style={styles.onlineDot} />
          </TouchableOpacity>

          <View>
            <Text style={styles.headerTitle}>Faculty Companion</Text>
            <Text style={styles.headerSubtitle}>Academic Communications</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.tuneBtn}
          onPress={() =>
            Alert.alert('Communication Filters', 'Showing active classes & direct student doubts.')
          }
        >
          <Feather name="sliders" size={20} color="#3D4A42" />
        </TouchableOpacity>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Office Hours Status Card */}
        <View style={styles.officeCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.officeLeft}
            onPress={() => setOfficeOpen((prev) => !prev)}
          >
            <Animated.View
              style={[
                styles.officePulseDot,
                {
                  backgroundColor: officeOpen ? '#006947' : '#BA1A1A',
                  opacity: officeOpen ? pulseAnim : 1,
                },
              ]}
            />
            <View>
              <Text style={styles.officeTitle}>
                Office Hours: {officeOpen ? 'Open' : 'Closed'}
              </Text>
              <Text style={styles.officeSub}>
                {officeOpen
                  ? 'Accepting walk-ins till 4:00 PM'
                  : 'Tap status to reopen walk-in desk'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.roomPill}
            onPress={() => {
              setRoomInput(officeRoom);
              setRoomModalVisible(true);
            }}
          >
            <Text style={styles.roomPillText}>{officeRoom}</Text>
            <Feather name="edit-2" size={12} color="#006947" />
          </TouchableOpacity>
        </View>

        {/* Instant Search Filter */}
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color="#6D7A72" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search students, classes, or discussion queries"
            placeholderTextColor="#6D7A72"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={16} color="#6D7A72" />
            </TouchableOpacity>
          )}
        </View>

        {/* Segmented Navigation Pill */}
        <View style={styles.segmentTrack}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeSegment === 'groups' && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveSegment('groups')}
          >
            <Text
              style={[
                styles.segmentText,
                activeSegment === 'groups' && styles.segmentTextActive,
              ]}
            >
              Class & Subject Groups
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeSegment === 'doubts' && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveSegment('doubts')}
          >
            <Text
              style={[
                styles.segmentText,
                activeSegment === 'doubts' && styles.segmentTextActive,
              ]}
            >
              1-on-1 Student Doubts
            </Text>
          </TouchableOpacity>
        </View>

        {/* Render Sections according to active segment */}
        {activeSegment === 'groups' ? (
          <>
            {ChannelsSection}
            {DoubtsSection}
          </>
        ) : (
          <>
            {DoubtsSection}
            {ChannelsSection}
          </>
        )}
      </ScrollView>

      {/* ==================== BROADCAST PILL FAB ==================== */}
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.broadcastFab}
        onPress={() => setBroadcastModalVisible(true)}
      >
        <Feather name="plus" size={20} color="#FFFFFF" />
        <Text style={styles.broadcastFabText}>Broadcast to Class</Text>
      </TouchableOpacity>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => router.replace('/teacher')}>
          <Feather name="calendar" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Schedule</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/attendance')}
        >
          <MaterialCommunityIcons name="qrcode-scan" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Attendance</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.replace('/teacher/courses')}
        >
          <Feather name="book-open" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Courses</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <View>
            <Feather name="message-square" size={22} color="#006947" />
            <View style={styles.chatActiveDot} />
          </View>
          <Text style={styles.navLabelActive}>Faculty Chat</Text>
        </TouchableOpacity>
      </View>

      {/* ==================== EDIT ROOM MODAL ==================== */}
      <Modal
        visible={roomModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRoomModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Office Hours Location</Text>
            <Text style={styles.modalSub}>Students will see this room for walk-in doubts</Text>
            <TextInput
              style={styles.modalInput}
              value={roomInput}
              onChangeText={setRoomInput}
              placeholder="e.g. Room 304 • CS Block"
              placeholderTextColor="#6D7A72"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRoomModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => {
                  if (roomInput.trim()) setOfficeRoom(roomInput.trim());
                  setRoomModalVisible(false);
                }}
              >
                <Text style={styles.modalPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== QUICK REPLY MODAL ==================== */}
      <Modal
        visible={!!replyTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setReplyTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{replyTarget?.title}</Text>
            <Text style={styles.modalSub} numberOfLines={2}>
              {replyTarget?.subtitle}
            </Text>
            <TextInput
              style={[styles.modalInput, { height: 84, textAlignVertical: 'top', paddingTop: 12 }]}
              placeholder="Write your response..."
              placeholderTextColor="#6D7A72"
              multiline
              value={replyText}
              onChangeText={setReplyText}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setReplyTarget(null);
                  setReplyText('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleSendReply}>
                <Text style={styles.modalPrimaryText}>Send Reply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== BROADCAST TO CLASS MODAL ==================== */}
      <Modal
        visible={broadcastModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBroadcastModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Broadcast to Class</Text>
            <Text style={styles.modalSub}>Select target channel and post an official notice</Text>

            <View style={styles.targetChipsRow}>
              {channels.map((c) => {
                const selected = broadcastTarget === c.name;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.targetChip, selected && styles.targetChipActive]}
                    onPress={() => setBroadcastTarget(c.name)}
                  >
                    <Text
                      style={[styles.targetChipText, selected && styles.targetChipTextActive]}
                      numberOfLines={1}
                    >
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={[styles.modalInput, { height: 84, textAlignVertical: 'top', paddingTop: 12 }]}
              placeholder="Type announcement for students..."
              placeholderTextColor="#6D7A72"
              multiline
              value={broadcastText}
              onChangeText={setBroadcastText}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setBroadcastModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleSendBroadcast}>
                <Text style={styles.modalPrimaryText}>Broadcast</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  avatarWrapper: { position: 'relative' },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#006947',
    borderWidth: 2,
    borderColor: 'rgba(0, 105, 71, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#006947',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#0B1C30', letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 12, color: '#6D7A72' },
  tuneBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF4FF',
  },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 145, gap: 14 },

  // Office Hours Card
  officeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E5EEFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  officeLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  officePulseDot: { width: 11, height: 11, borderRadius: 6 },
  officeTitle: { fontSize: 15, fontWeight: '700', color: '#0B1C30' },
  officeSub: { fontSize: 12, color: '#6D7A72', marginTop: 1 },
  roomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF4FF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  roomPillText: { fontSize: 12, fontWeight: '700', color: '#006947' },

  // Search Bar
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0B1C30' },

  // Segmented Control
  segmentTrack: {
    backgroundColor: '#EFF4FF',
    padding: 4,
    borderRadius: 999,
    flexDirection: 'row',
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: { fontSize: 12, fontWeight: '600', color: '#6D7A72' },
  segmentTextActive: { color: '#0B1C30', fontWeight: '700' },

  // Sections
  sectionBlock: { gap: 10, marginTop: 2 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0B1C30' },
  sectionCountMuted: { fontSize: 11, fontWeight: '600', color: '#6D7A72' },
  urgentBadge: {
    backgroundColor: '#FFDAD6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  urgentBadgeText: { fontSize: 10, fontWeight: '700', color: '#93000A' },
  markReadLink: { fontSize: 11, fontWeight: '700', color: '#006947' },

  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E5EEFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  urgentQueryCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#BA1A1A',
  },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  groupIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatarText: { fontSize: 13, fontWeight: '800' },
  cardMiddle: { flex: 1, gap: 4 },
  titleBadgeWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0B1C30' },
  rollText: { fontSize: 12, color: '#6D7A72' },
  rolePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  rolePillText: { fontSize: 10, fontWeight: '700' },
  taPill: {
    backgroundColor: '#E5EEFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  taPillText: { fontSize: 10, fontWeight: '700', color: '#3D4A42' },
  previewText: { fontSize: 12, color: '#6D7A72' },
  previewSender: { fontWeight: '700', color: '#3D4A42' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  metaText: { fontSize: 11, color: '#6D7A72', fontWeight: '500' },
  rightCol: { alignItems: 'flex-end', gap: 6 },
  timeText: { fontSize: 11, color: '#6D7A72', fontWeight: '500' },
  unreadCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#006947',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCircleText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },

  // Discrepancy & Query Badges
  discrepancyPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(186, 26, 26, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  discrepancyPillText: { fontSize: 10, fontWeight: '700', color: '#BA1A1A' },
  queryMessage: { fontSize: 12, color: '#3D4A42', lineHeight: 17 },
  needsReviewPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFDAD6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 2,
  },
  needsReviewText: { fontSize: 11, fontWeight: '700', color: '#93000A' },

  // Broadcast Pill FAB
  broadcastFab: {
    position: 'absolute',
    bottom: 84,
    right: 20,
    backgroundColor: '#006947',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  broadcastFabText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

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
  navLabel: { fontSize: 11, fontWeight: '500', color: '#3D4A42' },
  navLabelActive: { fontSize: 11, fontWeight: '700', color: '#006947' },
  chatActiveDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#006947',
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 28, 48, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0B1C30' },
  modalSub: { fontSize: 12, color: '#3D4A42', marginTop: 4, marginBottom: 14 },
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
  targetChipsRow: { gap: 6, marginBottom: 12 },
  targetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EFF4FF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.4)',
  },
  targetChipActive: { backgroundColor: '#006947', borderColor: '#006947' },
  targetChipText: { fontSize: 12, fontWeight: '600', color: '#3D4A42' },
  targetChipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16 },
  modalCancelText: { color: '#3D4A42', fontWeight: '700' },
  modalPrimaryBtn: {
    backgroundColor: '#006947',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  modalPrimaryText: { color: '#FFFFFF', fontWeight: '700' },
});