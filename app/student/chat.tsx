import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../../lib/ThemeContext';
import {
  ChatThread,
  OfficeHoursState,
  getThreadsForStudent,
  sendChatMessage,
  markThreadRead,
  getOfficeHours,
} from '../../lib/chatStore';
import { STUDENT_DIRECTORY } from '../../lib/teacherData';

type ChatTab = 'All' | 'Faculty 1-on-1' | 'Groups';

export default function ChatScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [activeTab, setActiveTab] = useState<ChatTab>('All');
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [officeHours, setOfficeHours] = useState<OfficeHoursState>({
    isOpen: true,
    room: 'Room 304',
    teacherName: 'Prof. Dr. Henderson',
    hoursLabel: 'Accepting walk-ins till 4:00 PM',
  });
  const [studentMeta, setStudentMeta] = useState({
    id: 'alex',
    name: 'Alex Chen',
    rollNo: 'CS-2024-88',
  });

  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const loadChat = useCallback(async () => {
    const storedUserId = await SecureStore.getItemAsync('student_userId');
    const matched =
      STUDENT_DIRECTORY.find(
        (s) =>
          s.id.toLowerCase() === (storedUserId || '').toLowerCase() ||
          s.rollNo.toLowerCase() === (storedUserId || '').toLowerCase()
      ) || STUDENT_DIRECTORY[0];

    const subjectCodes = Object.keys(matched.subjectAttendance);
    setStudentMeta({ id: matched.id, name: matched.name, rollNo: matched.rollNo });

    const [studentThreads, office] = await Promise.all([
      getThreadsForStudent({
        studentId: matched.id,
        year: matched.year,
        subjectCodes,
      }),
      getOfficeHours(),
    ]);

    setThreads(studentThreads);
    setOfficeHours(office);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadChat();
    }, [loadChat])
  );

  const displayedThreads = useMemo(() => {
    return threads
      .filter((th) => {
        if (activeTab === 'Faculty 1-on-1') return th.kind === 'direct';
        if (activeTab === 'Groups') return th.kind !== 'direct';
        return true;
      })
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  }, [threads, activeTab]);

  const openThread = useMemo(
    () => threads.find((th) => th.id === openThreadId) || null,
    [threads, openThreadId]
  );

  const handleOpenThread = async (threadId: string) => {
    await markThreadRead(threadId, 'student');
    await loadChat();
    setDraftText('');
    setOpenThreadId(threadId);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 60);
  };

  const handleMarkAllRead = async () => {
    for (const th of threads) {
      if (th.unreadForStudent > 0) {
        await markThreadRead(th.id, 'student');
      }
    }
    await loadChat();
  };

  const handleSend = async () => {
    const clean = draftText.trim();
    if (!openThread || !clean) return;
    await sendChatMessage({
      threadId: openThread.id,
      senderRole: 'student',
      senderName: `${studentMeta.name} (${studentMeta.rollNo})`,
      text: clean,
    });
    setDraftText('');
    await loadChat();
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const getThreadDisplayTitle = (th: ChatThread) =>
    th.kind === 'direct' ? officeHours.teacherName : th.title;

  const getThreadDisplaySub = (th: ChatThread) =>
    th.kind === 'direct'
      ? `Direct Faculty Chat • ${officeHours.room}`
      : th.subtitle;

  const myBubbleBg = isDark ? '#1D4ED8' : '#DBEAFE';
  const myBubbleText = isDark ? '#FFFFFF' : '#0F172A';
  const otherBubbleBg = isDark ? '#141417' : '#FFFFFF';
  const chatCanvasBg = isDark ? '#050507' : '#F1F5F9';

  return (
    <View style={[styles.screenWrapper, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Screen Header */}
        <View style={styles.headerSection}>
          <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>Academic Chat</Text>
          <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
            Official class channel, subject groups & direct faculty doubts
          </Text>
        </View>

        {/* Segmented Control Tabs */}
        <View style={[styles.segmentedContainer, { backgroundColor: colors.chipBg }]}>
          {(['All', 'Groups', 'Faculty 1-on-1'] as ChatTab[]).map((tab) => {
            const active = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.segmentBtn,
                  active && styles.segmentBtnActive,
                  active && { backgroundColor: colors.cardBg },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.accent : colors.textSecondary },
                    active && { fontWeight: '700' },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Live Faculty Office Hours Strip (Synced from Teacher Chat) */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.officeBanner,
            { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
          ]}
          onPress={() =>
            Alert.alert(
              officeHours.teacherName,
              `Status: ${officeHours.isOpen ? 'Open' : 'Closed'}\nLocation: ${officeHours.room}\n${officeHours.hoursLabel}`
            )
          }
        >
          <View style={styles.officeLeft}>
            <View
              style={[
                styles.officeAvatar,
                { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
              ]}
            >
              <Text style={[styles.officeAvatarText, { color: colors.accent }]}>PH</Text>
              <View
                style={[
                  styles.officeDot,
                  {
                    backgroundColor: officeHours.isOpen ? '#10B981' : '#EF4444',
                    borderColor: colors.cardBg,
                  },
                ]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.officeName, { color: colors.textPrimary }]}>
                {officeHours.teacherName}
              </Text>
              <Text style={[styles.officeMeta, { color: colors.textSecondary }]}>
                Office Hours: {officeHours.isOpen ? `Open • ${officeHours.room}` : 'Closed'}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.officeStatusPill,
              {
                backgroundColor: officeHours.isOpen ? colors.successBg : colors.dangerBg,
                borderColor: officeHours.isOpen ? colors.successBorder : colors.dangerBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.officeStatusText,
                { color: officeHours.isOpen ? colors.successText : colors.dangerText },
              ]}
            >
              {officeHours.isOpen ? 'Available' : 'Busy'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Recent Conversations Header */}
        <View style={styles.conversationsHeaderRow}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            CONVERSATIONS ({displayedThreads.length})
          </Text>
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={[styles.sectionActionLink, { color: colors.accent }]}>Mark all read</Text>
          </TouchableOpacity>
        </View>

        {/* Synced Chat Thread Cards */}
        <View style={styles.threadsList}>
          {displayedThreads.map((th) => {
            const lastMsg = th.messages[th.messages.length - 1];
            const isMine = lastMsg?.senderRole === 'student';
            const preview = lastMsg
              ? isMine
                ? `You: ${lastMsg.text}`
                : `${lastMsg.senderName.split(' ')[0]}: ${lastMsg.text}`
              : 'Tap to start messaging';

            const isOfficial = th.kind === 'class_teacher';
            const iconBg = isOfficial
              ? isDark
                ? '#1F1607'
                : '#FEF3C7'
              : colors.accentLight;
            const iconColor = isOfficial
              ? isDark
                ? '#FBBF24'
                : '#B45309'
              : colors.accent;

            return (
              <TouchableOpacity
                key={th.id}
                activeOpacity={0.85}
                onPress={() => handleOpenThread(th.id)}
                style={[
                  styles.threadCard,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: colors.cardBorder,
                    elevation: isDark ? 0 : 1,
                  },
                ]}
              >
                <View style={styles.threadAvatarWrapper}>
                  <View
                    style={[
                      styles.threadAvatarBox,
                      { backgroundColor: iconBg, borderColor: colors.cardBorder },
                    ]}
                  >
                    {th.kind === 'direct' ? (
                      <Text style={[styles.threadAvatarText, { color: iconColor }]}>PH</Text>
                    ) : (
                      <MaterialCommunityIcons
                        name={(th.iconName || 'account-group') as any}
                        size={21}
                        color={iconColor}
                      />
                    )}
                  </View>
                </View>

                <View style={styles.threadContentCol}>
                  <View style={styles.threadTitleRow}>
                    <Text
                      style={[styles.threadName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {getThreadDisplayTitle(th)}
                    </Text>
                    <Text
                      style={[
                        styles.threadTime,
                        { color: th.unreadForStudent > 0 ? colors.accent : colors.textMuted },
                        th.unreadForStudent > 0 && { fontWeight: '700' },
                      ]}
                    >
                      {th.lastTime}
                    </Text>
                  </View>

                  <Text
                    style={[styles.threadSubtitle, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {getThreadDisplaySub(th)}
                  </Text>

                  <View style={styles.threadPreviewRow}>
                    <Text
                      style={[
                        styles.threadMessage,
                        {
                          color:
                            th.unreadForStudent > 0 ? colors.textPrimary : colors.textSecondary,
                        },
                        th.unreadForStudent > 0 && { fontWeight: '600' },
                      ]}
                      numberOfLines={1}
                    >
                      {preview}
                    </Text>

                    {th.unreadForStudent > 0 && (
                      <View style={[styles.unreadBadge, { backgroundColor: colors.accent }]}>
                        <Text style={styles.unreadBadgeText}>{th.unreadForStudent}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Full-Screen WhatsApp-Style Chat Room Modal */}
      <Modal
        visible={openThread !== null}
        animationType="slide"
        onRequestClose={() => setOpenThreadId(null)}
      >
        {openThread && (
          <KeyboardAvoidingView
            style={[styles.roomRoot, { backgroundColor: chatCanvasBg }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            {/* Room Header */}
            <View
              style={[
                styles.roomHeader,
                { backgroundColor: colors.bg, borderBottomColor: colors.divider },
              ]}
            >
              <TouchableOpacity
                style={styles.roomBackBtn}
                onPress={() => setOpenThreadId(null)}
              >
                <Feather name="arrow-left" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={[styles.roomTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {getThreadDisplayTitle(openThread)}
                </Text>
                <Text
                  style={[styles.roomSubtitle, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {getThreadDisplaySub(openThread)}
                </Text>
              </View>
            </View>

            {/* Message Bubbles */}
            <ScrollView
              ref={scrollRef}
              style={{ flex: 1 }}
              contentContainerStyle={styles.messagesContainer}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() =>
                scrollRef.current?.scrollToEnd({ animated: true })
              }
            >
              {openThread.messages.map((msg) => {
                const isMe = msg.senderRole === 'student';
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubbleRow,
                      isMe ? styles.bubbleRowRight : styles.bubbleRowLeft,
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isMe
                          ? [
                              styles.bubbleMe,
                              { backgroundColor: myBubbleBg, borderColor: colors.accentBorder },
                            ]
                          : [
                              styles.bubbleOther,
                              { backgroundColor: otherBubbleBg, borderColor: colors.cardBorder },
                            ],
                      ]}
                    >
                      {!isMe && (
                        <Text style={[styles.bubbleSender, { color: colors.accent }]}>
                          {msg.senderName}
                        </Text>
                      )}
                      {msg.isNotice && (
                        <View
                          style={[
                            styles.noticePill,
                            { backgroundColor: colors.dangerBg },
                          ]}
                        >
                          <Text style={[styles.noticePillText, { color: colors.dangerText }]}>
                            OFFICIAL NOTICE
                          </Text>
                        </View>
                      )}
                      <Text
                        style={[
                          styles.bubbleText,
                          { color: isMe ? myBubbleText : colors.textPrimary },
                        ]}
                      >
                        {msg.text}
                      </Text>
                      <Text
                        style={[
                          styles.bubbleTime,
                          { color: isMe && isDark ? 'rgba(255,255,255,0.72)' : colors.textMuted },
                        ]}
                      >
                        {msg.time}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            {/* Bottom Composer Bar */}
            <View
              style={[
                styles.composerBar,
                { backgroundColor: colors.bg, borderTopColor: colors.divider },
              ]}
            >
              <TextInput
                style={[
                  styles.composerInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
                placeholder="Write a message or ask a doubt..."
                placeholderTextColor={colors.textMuted}
                multiline
                value={draftText}
                onChangeText={setDraftText}
              />
              <TouchableOpacity
                disabled={!draftText.trim()}
                style={[
                  styles.composerSendBtn,
                  {
                    backgroundColor: draftText.trim() ? colors.accent : colors.chipBg,
                  },
                ]}
                onPress={handleSend}
              >
                <Feather
                  name="send"
                  size={17}
                  color={draftText.trim() ? '#FFFFFF' : colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 150 },
  headerSection: { marginTop: 34, marginBottom: 16 },
  screenTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  screenSubtitle: { fontSize: 12, marginTop: 3, fontWeight: '500' },

  segmentedContainer: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 12 },
  segmentBtnActive: { elevation: 2 },
  segmentText: { fontSize: 12, fontWeight: '600' },

  officeBanner: {
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 10,
  },
  officeLeft: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  officeAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  officeAvatarText: { fontSize: 14, fontWeight: '800' },
  officeDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  officeName: { fontSize: 14, fontWeight: '700' },
  officeMeta: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  officeStatusPill: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  officeStatusText: { fontSize: 10, fontWeight: '800' },

  conversationsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  sectionLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  sectionActionLink: { fontSize: 11, fontWeight: '700' },
  threadsList: { gap: 10 },
  threadCard: {
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  threadAvatarWrapper: { marginRight: 13 },
  threadAvatarBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadAvatarText: { fontSize: 14, fontWeight: '800' },
  threadContentCol: { flex: 1 },
  threadTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 2,
  },
  threadName: { fontSize: 14, fontWeight: '700', flex: 1, marginRight: 8 },
  threadTime: { fontSize: 11, fontWeight: '500' },
  threadSubtitle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  threadPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  threadMessage: { fontSize: 12, flex: 1, paddingRight: 8 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },

  // Chat Room Modal
  roomRoot: { flex: 1 },
  roomHeader: {
    paddingTop: 50,
    paddingHorizontal: 14,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
  },
  roomBackBtn: { padding: 6 },
  roomTitle: { fontSize: 16, fontWeight: '800' },
  roomSubtitle: { fontSize: 11, marginTop: 1 },
  messagesContainer: { padding: 14, gap: 8 },
  bubbleRow: { flexDirection: 'row', width: '100%' },
  bubbleRowRight: { justifyContent: 'flex-end' },
  bubbleRowLeft: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '82%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    gap: 3,
  },
  bubbleMe: { borderTopRightRadius: 4 },
  bubbleOther: { borderTopLeftRadius: 4 },
  bubbleSender: { fontSize: 11, fontWeight: '800' },
  noticePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 2,
  },
  noticePillText: { fontSize: 9, fontWeight: '800' },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTime: { fontSize: 10, textAlign: 'right', marginTop: 2 },

  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    borderTopWidth: 1,
    gap: 8,
  },
  composerInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
  },
  composerSendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});