import { useState, useCallback, useMemo, useRef } from 'react';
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
  ClassStudentDetail,
  TeacherSessionContext,
  loadTeacherContext,
} from '../../lib/teacherData';
import {
  ChatThread,
  ToneType,
  getChatThreads,
  sendChatMessage,
  markThreadRead,
  getOrCreateDirectThread,
  getOfficeHours,
  saveOfficeHours,
} from '../../lib/chatStore';

type ChatCategory = 'All' | 'Subjects' | 'Years' | '1-on-1';
type YearFilter = 'All Years' | YearKey;

export default function TeacherChatScreen() {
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

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeCategory, setActiveCategory] = useState<ChatCategory>('All');
  const [selectedYear, setSelectedYear] = useState<YearFilter>('All Years');
  const [searchQuery, setSearchQuery] = useState('');

  // Active WhatsApp-style Conversation View
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [sendAsNotice, setSendAsNotice] = useState(false);
  const chatScrollRef = useRef<ScrollView | null>(null);

  // Office Hours Quick State
  const [officeOpen, setOfficeOpen] = useState(true);
  const [officeRoom, setOfficeRoom] = useState('Room 304');

  // New 1-on-1 Student Chat Modal
  const [newChatModalVisible, setNewChatModalVisible] = useState(false);
  const [newChatYearFilter, setNewChatYearFilter] = useState<YearFilter>('All Years');
  const [newChatSearch, setNewChatSearch] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadTeacherContext().then((ctx) => {
        if (active) setTeacher(ctx);
      });

      // Hydrate threads from storage
      getChatThreads().then((loaded) => {
        if (active) setThreads(loaded);
      });

      // Hydrate office hours from storage
      getOfficeHours().then((oh) => {
        if (active) {
          setOfficeOpen(oh.isOpen);
          setOfficeRoom(oh.room);
        }
      });

      return () => {
        active = false;
      };
    }, [])
  );

  const getToneColors = (tone: ToneType) => {
    switch (tone) {
      case 'brand':
        return { bg: t.brandSoftBg, fg: t.brandText };
      case 'indigo':
        return { bg: t.indigoSoftBg, fg: t.indigoText };
      case 'warning':
        return { bg: t.warningSoftBg, fg: t.warningText };
      case 'danger':
        return { bg: t.dangerSoftBg, fg: t.dangerText };
      default:
        return { bg: t.surfaceSoft, fg: t.textSecondary };
    }
  };

  // Enforce Class Teacher visibility on the exclusive Official Class Group
  const roleVisibleThreads = useMemo(() => {
    return threads
      .filter((th) => th.kind !== 'class_teacher' || teacher.isClassTeacher)
      .map((th) =>
        th.kind === 'class_teacher'
          ? {
              ...th,
              title: `${teacher.classYear} • ${teacher.classSection} (Official Class)`,
              year: teacher.classYear,
            }
          : th
      );
  }, [threads, teacher.isClassTeacher, teacher.classYear, teacher.classSection]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleVisibleThreads
      .filter((th) => {
        if (activeCategory === 'Subjects' && th.kind !== 'subject') return false;
        if (
          activeCategory === 'Years' &&
          th.kind !== 'year' &&
          th.kind !== 'class_teacher'
        ) {
          return false;
        }
        if (activeCategory === '1-on-1' && th.kind !== 'direct') return false;

        if (selectedYear !== 'All Years' && th.year !== selectedYear) return false;

        if (!q) return true;
        const lastMsg = th.messages[th.messages.length - 1]?.text || '';
        return (
          th.title.toLowerCase().includes(q) ||
          th.subtitle.toLowerCase().includes(q) ||
          lastMsg.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  }, [roleVisibleThreads, activeCategory, selectedYear, searchQuery]);

  const totalUnread = useMemo(
    () => roleVisibleThreads.reduce((sum, th) => sum + th.unreadForTeacher, 0),
    [roleVisibleThreads]
  );

  const openThread = useMemo(
    () => roleVisibleThreads.find((th) => th.id === openThreadId) || null,
    [roleVisibleThreads, openThreadId]
  );

  const handleOpenThread = async (threadId: string) => {
    // Mark thread as read for teacher
    const updated = await markThreadRead(threadId, 'teacher');
    setThreads(updated);
    setSendAsNotice(false);
    setDraftMessage('');
    setOpenThreadId(threadId);
    setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: false }), 60);
  };

  const handleSendMessage = async () => {
    const text = draftMessage.trim();
    if (!openThread || !text) return;

    // Use store function to persist message
    const updated = await sendChatMessage({
      threadId: openThread.id,
      senderRole: 'teacher',
      senderName: teacher.fullName,
      text,
      isNotice: openThread.kind !== 'direct' && sendAsNotice,
    });
    setThreads(updated);
    setDraftMessage('');
    setSendAsNotice(false);
    setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const handleStartDirectChat = async (student: ClassStudentDetail) => {
    setNewChatModalVisible(false);

    const result = await getOrCreateDirectThread(student);
    setThreads(result.threads);
    setOpenThreadId(result.thread.id);
  };

  const pickerStudents = useMemo(() => {
    const q = newChatSearch.trim().toLowerCase();
    return STUDENT_DIRECTORY.filter((s) => {
      if (newChatYearFilter !== 'All Years' && s.year !== newChatYearFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q)
      );
    });
  }, [newChatYearFilter, newChatSearch]);

  // =========================================================================
  // 1. WHATSAPP-STYLE ACTIVE CHAT CONVERSATION VIEW
  // =========================================================================
  if (openThread) {
    const tone = getToneColors(openThread.tone);
    const isGroup = openThread.kind !== 'direct';
    const myBubbleBg = isDark ? '#005C4B' : '#DCF8C6';
    const myBubbleText = isDark ? '#FFFFFF' : '#0B1C30';
    const myTimeText = isDark ? 'rgba(255,255,255,0.72)' : '#4B5563';
    const otherBubbleBg = isDark ? '#141417' : '#FFFFFF';
    const chatCanvasBg = isDark ? '#050507' : '#ECE5DD';

    return (
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: chatCanvasBg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={t.headerBg}
        />

        {/* Chat Conversation Header */}
        <View
          style={[
            styles.chatRoomHeader,
            { backgroundColor: t.headerBg, borderBottomColor: t.headerBorder },
          ]}
        >
          <TouchableOpacity
            style={styles.backIconBtn}
            onPress={() => setOpenThreadId(null)}
          >
            <Feather name="arrow-left" size={22} color={t.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.roomAvatar, { backgroundColor: tone.bg }]}>
            {openThread.avatarText ? (
              <Text style={[styles.roomAvatarText, { color: tone.fg }]}>
                {openThread.avatarText}
              </Text>
            ) : (
              <MaterialCommunityIcons
                name={(openThread.iconName || 'account-group') as any}
                size={20}
                color={tone.fg}
              />
            )}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.roomTitle, { color: t.textPrimary }]} numberOfLines={1}>
              {openThread.title}
            </Text>
            <Text style={[styles.roomSubtitle, { color: t.textMuted }]} numberOfLines={1}>
              {openThread.subtitle}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.roomActionBtn, { backgroundColor: t.surfaceSoft }]}
            onPress={() =>
              Alert.alert(
                openThread.title,
                `${openThread.subtitle}\nType: ${
                  openThread.kind === 'class_teacher'
                    ? 'Class Teacher Official Group'
                    : openThread.kind === 'subject'
                    ? 'Subject Group'
                    : openThread.kind === 'year'
                    ? 'Year-Wide Group'
                    : '1-on-1 Direct Student Chat'
                }`
              )
            }
          >
            <Feather name="info" size={18} color={t.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Chat Messages Feed */}
        <ScrollView
          ref={chatScrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            chatScrollRef.current?.scrollToEnd({ animated: true })
          }
        >
          <View style={styles.datePillWrap}>
            <View
              style={[
                styles.datePill,
                {
                  backgroundColor: isDark ? '#141417' : 'rgba(255,255,255,0.9)',
                  borderColor: t.cardBorder,
                },
              ]}
            >
              <Text style={[styles.datePillText, { color: t.textMuted }]}>TODAY</Text>
            </View>
          </View>

          {openThread.messages.length === 0 ? (
            <View style={styles.emptyChatWrap}>
              <View
                style={[
                  styles.emptyChatNotice,
                  { backgroundColor: t.cardBg, borderColor: t.cardBorder },
                ]}
              >
                <Feather name="lock" size={13} color={t.textMuted} />
                <Text style={[styles.emptyChatNoticeText, { color: t.textSecondary }]}>
                  Start a direct conversation with {openThread.title}.
                </Text>
              </View>
            </View>
          ) : (
            openThread.messages.map((msg) => {
              const isMe = msg.senderRole === 'teacher';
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
                          {
                            backgroundColor: myBubbleBg,
                            borderColor: isDark ? '#065F46' : '#C6EBC5',
                          },
                        ]
                      : [
                          styles.bubbleOther,
                          {
                            backgroundColor: otherBubbleBg,
                            borderColor: t.cardBorder,
                          },
                        ],
                  ]}
                >
                  {isGroup && !isMe && (
                    <Text style={[styles.bubbleSenderName, { color: t.brandText }]}>
                      {msg.senderName}
                    </Text>
                  )}

                  {msg.isNotice && (
                    <View
                      style={[
                        styles.noticeTag,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.14)'
                            : 'rgba(0,105,71,0.12)',
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="bullhorn-outline"
                        size={11}
                        color={isMe && isDark ? '#82F9C1' : t.brandText}
                      />
                      <Text
                        style={[
                          styles.noticeTagText,
                          { color: isMe && isDark ? '#82F9C1' : t.brandText },
                        ]}
                      >
                        OFFICIAL NOTICE
                      </Text>
                    </View>
                  )}

                  <Text
                    style={[
                      styles.bubbleText,
                      { color: isMe ? myBubbleText : t.textPrimary },
                    ]}
                  >
                    {msg.text}
                  </Text>

                  <View style={styles.bubbleMetaRow}>
                    <Text
                      style={[
                        styles.bubbleTime,
                        { color: isMe ? myTimeText : t.textMuted },
                      ]}
                    >
                      {msg.time}
                    </Text>
                    {isMe && (
                      <MaterialCommunityIcons
                        name="check-all"
                        size={14}
                        color={isDark ? '#60A5FA' : '#2563EB'}
                      />
                    )}
                  </View>
                </View>
              </View>
              );
            })
          )}
        </ScrollView>

        {/* Bottom WhatsApp-style Composer Bar */}
        <View
          style={[
            styles.composerBar,
            { backgroundColor: t.headerBg, borderTopColor: t.headerBorder },
          ]}
        >
          {isGroup && (
            <TouchableOpacity
              style={[
                styles.noticeToggleBtn,
                {
                  backgroundColor: sendAsNotice ? t.warningSoftBg : t.surfaceSoft,
                  borderColor: sendAsNotice ? t.warningSolid : t.surfaceSoftBorder,
                },
              ]}
              onPress={() => setSendAsNotice((prev) => !prev)}
            >
              <MaterialCommunityIcons
                name="bullhorn-outline"
                size={18}
                color={sendAsNotice ? t.warningText : t.textSecondary}
              />
            </TouchableOpacity>
          )}

          <View
            style={[
              styles.composerInputWrap,
              { backgroundColor: t.inputBg, borderColor: t.inputBorder },
            ]}
          >
            <TextInput
              style={[styles.composerInput, { color: t.textPrimary }]}
              placeholder={
                sendAsNotice ? 'Type official notice...' : 'Message...'
              }
              placeholderTextColor={t.textMuted}
              multiline
              value={draftMessage}
              onChangeText={setDraftMessage}
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.sendCircleBtn,
              {
                backgroundColor: draftMessage.trim() ? t.brandSolid : t.surfaceSoft,
              },
            ]}
            disabled={!draftMessage.trim()}
            onPress={handleSendMessage}
          >
            <Feather
              name="send"
              size={18}
              color={draftMessage.trim() ? '#FFFFFF' : t.textMuted}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // =========================================================================
  // 2. WHATSAPP-STYLE MAIN CHAT LIST INTERFACE
  // =========================================================================
  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={t.headerBg} />

      {/* Top App Bar */}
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
            <Text style={[styles.headerTitle, { color: t.textPrimary }]}>Faculty Chat</Text>
            <TouchableOpacity onPress={async () => {
                const nextOpen = !officeOpen;
                setOfficeOpen(nextOpen);
                await saveOfficeHours({ isOpen: nextOpen, room: officeRoom, teacherName: teacher.fullName, hoursLabel: nextOpen ? `Accepting walk-ins till 4:00 PM` : 'Closed' });
              }}>
              <Text
                style={[
                  styles.officeInlineStatus,
                  { color: officeOpen ? t.brandText : t.dangerText },
                ]}
              >
                ● Office Hours {officeOpen ? `Open (${officeRoom})` : 'Closed'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.newChatHeaderBtn, { backgroundColor: t.brandSoftBg }]}
          onPress={() => {
            setNewChatYearFilter(selectedYear);
            setNewChatSearch('');
            setNewChatModalVisible(true);
          }}
        >
          <Feather name="edit" size={17} color={t.brandText} />
        </TouchableOpacity>
      </View>

      {/* Search + WhatsApp Filter Pills */}
      <View style={[styles.topControls, { backgroundColor: t.bg }]}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: t.cardBg, borderColor: t.cardBorder },
          ]}
        >
          <Feather name="search" size={16} color={t.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: t.textPrimary }]}
            placeholder="Search subjects, years, or students..."
            placeholderTextColor={t.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={15} color={t.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Primary Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {(['All', 'Subjects', 'Years', '1-on-1'] as ChatCategory[]).map((cat) => {
            const active = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? t.brandSolid : t.cardBg,
                    borderColor: active ? t.brandSolid : t.cardBorder,
                  },
                ]}
                onPress={() => setActiveCategory(cat)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? '#FFFFFF' : t.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Year Filter Pills (works across 1-on-1, Subjects, and Years) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.yearPillsRow}
        >
          {(['All Years', ...YEARS] as YearFilter[]).map((yr) => {
            const active = selectedYear === yr;
            return (
              <TouchableOpacity
                key={yr}
                style={[
                  styles.yearMiniPill,
                  {
                    backgroundColor: active ? t.indigoSoftBg : t.surfaceSoft,
                    borderColor: active ? t.indigoSolid : t.surfaceSoftBorder,
                  },
                ]}
                onPress={() => setSelectedYear(yr)}
              >
                <Text
                  style={[
                    styles.yearMiniPillText,
                    { color: active ? t.indigoText : t.textMuted },
                  ]}
                >
                  {yr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* WhatsApp-Style Chat Rows List */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredThreads.length === 0 ? (
          <View style={styles.emptyListBox}>
            <Feather name="message-circle" size={28} color={t.textMuted} />
            <Text style={[styles.emptyListText, { color: t.textMuted }]}>
              No conversations match this filter.
            </Text>
          </View>
        ) : (
          filteredThreads.map((th) => {
            const tone = getToneColors(th.tone);
            const lastMsg = th.messages[th.messages.length - 1];
            const isLastMsgFromTeacher = lastMsg?.senderRole === 'teacher';
            const preview = lastMsg
              ? isLastMsgFromTeacher
                ? lastMsg.text
                : th.kind === 'direct'
                ? lastMsg.text
                : `${lastMsg.senderName.split(' ')[0]}: ${lastMsg.text}`
              : 'Tap to start chatting';

            const tagLabel =
              th.kind === 'class_teacher'
                ? 'Class Teacher'
                : th.kind === 'subject'
                ? th.year
                : th.kind === 'year'
                ? 'Year Group'
                : th.year;

            const unreadCount = th.unreadForTeacher;

            return (
              <TouchableOpacity
                key={th.id}
                activeOpacity={0.75}
                style={[styles.chatRow, { borderBottomColor: t.divider }]}
                onPress={() => handleOpenThread(th.id)}
              >
                <View style={[styles.rowAvatar, { backgroundColor: tone.bg }]}>
                  {th.avatarText ? (
                    <Text style={[styles.rowAvatarText, { color: tone.fg }]}>
                      {th.avatarText}
                    </Text>
                  ) : (
                    <MaterialCommunityIcons
                      name={(th.iconName || 'account-group') as any}
                      size={22}
                      color={tone.fg}
                    />
                  )}
                </View>

                <View style={styles.rowBody}>
                  <View style={styles.rowTopLine}>
                    <View style={styles.rowTitleGroup}>
                      <Text
                        style={[styles.rowTitle, { color: t.textPrimary }]}
                        numberOfLines={1}
                      >
                        {th.title}
                      </Text>
                      <View
                        style={[
                          styles.rowTagPill,
                          {
                            backgroundColor:
                              th.kind === 'class_teacher'
                                ? t.warningSoftBg
                                : t.surfaceSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.rowTagText,
                            {
                              color:
                                th.kind === 'class_teacher'
                                  ? t.warningText
                                  : t.textMuted,
                            },
                          ]}
                        >
                          {tagLabel}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.rowTime,
                        { color: unreadCount > 0 ? t.brandText : t.textMuted },
                        unreadCount > 0 && { fontWeight: '700' },
                      ]}
                    >
                      {th.lastTime}
                    </Text>
                  </View>

                  <View style={styles.rowBottomLine}>
                    <View style={styles.previewWrap}>
                      {isLastMsgFromTeacher && (
                        <MaterialCommunityIcons
                          name="check-all"
                          size={15}
                          color={isDark ? '#60A5FA' : '#2563EB'}
                        />
                      )}
                      <Text
                        style={[
                          styles.rowPreview,
                          { color: unreadCount > 0 ? t.textPrimary : t.textMuted },
                          unreadCount > 0 && { fontWeight: '600' },
                        ]}
                        numberOfLines={1}
                      >
                        {preview}
                      </Text>
                    </View>

                    <View style={styles.rowBadgesRight}>
                      {th.pinned && (
                        <MaterialCommunityIcons
                          name="pin"
                          size={14}
                          color={t.textMuted}
                        />
                      )}
                      {unreadCount > 0 && (
                        <View
                          style={[
                            styles.unreadBadge,
                            { backgroundColor: t.brandSolid },
                          ]}
                        >
                          <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Floating Action Button: New 1-on-1 Student Chat */}
      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.fab,
          { backgroundColor: t.brandSolid, elevation: isDark ? 0 : 6 },
        ]}
        onPress={() => {
          setNewChatYearFilter(selectedYear);
          setNewChatSearch('');
          setNewChatModalVisible(true);
        }}
      >
        <MaterialCommunityIcons name="message-plus-outline" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Bottom Navigation Bar */}
      <TeacherBottomNav
        activeTab="chat"
        isClassTeacher={teacher.isClassTeacher}
        hasUnreadChat={totalUnread > 0}
      />

      {/* ==================== NEW 1-ON-1 STUDENT CHAT MODAL ==================== */}
      <Modal
        visible={newChatModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNewChatModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: t.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: t.modalBg, borderColor: t.cardBorder, borderWidth: 1 },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={[styles.modalTitle, { color: t.textPrimary }]}>
                  New 1-on-1 Student Chat
                </Text>
                <Text style={[styles.modalSub, { color: t.textSecondary }]}>
                  Filter students by year and tap to start messaging
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.closeCircle, { backgroundColor: t.surfaceSoft }]}
                onPress={() => setNewChatModalVisible(false)}
              >
                <Feather name="x" size={16} color={t.textSecondary} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.modalSearchBox,
                { backgroundColor: t.inputBg, borderColor: t.inputBorder },
              ]}
            >
              <Feather name="search" size={15} color={t.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: t.textPrimary }]}
                placeholder="Search student name or roll no..."
                placeholderTextColor={t.textMuted}
                value={newChatSearch}
                onChangeText={setNewChatSearch}
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.modalYearRow}
            >
              {(['All Years', ...YEARS] as YearFilter[]).map((yr) => {
                const active = newChatYearFilter === yr;
                return (
                  <TouchableOpacity
                    key={yr}
                    style={[
                      styles.yearMiniPill,
                      {
                        backgroundColor: active ? t.brandSolid : t.surfaceSoft,
                        borderColor: active ? t.brandSolid : t.surfaceSoftBorder,
                      },
                    ]}
                    onPress={() => setNewChatYearFilter(yr)}
                  >
                    <Text
                      style={[
                        styles.yearMiniPillText,
                        { color: active ? '#FFFFFF' : t.textSecondary },
                      ]}
                    >
                      {yr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <ScrollView style={styles.studentPickerList} showsVerticalScrollIndicator={false}>
              {pickerStudents.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.studentPickRow,
                    { backgroundColor: t.surfaceSoft, borderColor: t.surfaceSoftBorder },
                  ]}
                  onPress={() => handleStartDirectChat(s)}
                >
                  <View style={[styles.pickAvatar, { backgroundColor: t.brandSoftBg }]}>
                    <Text style={[styles.pickAvatarText, { color: t.brandText }]}>
                      {s.initials}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickName, { color: t.textPrimary }]}>{s.name}</Text>
                    <Text style={[styles.pickMeta, { color: t.textMuted }]}>
                      {s.rollNo} • {s.year} {s.section}
                    </Text>
                  </View>
                  <Feather name="message-circle" size={17} color={t.brandText} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Main List Header
  header: {
    paddingTop: 46,
    paddingHorizontal: 18,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  headerTitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  officeInlineStatus: { fontSize: 11, fontWeight: '700', marginTop: 1 },
  newChatHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Search & Filter Pills
  topControls: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6, gap: 9 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13 },
  pillsRow: { gap: 8 },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillText: { fontSize: 12, fontWeight: '700' },
  yearPillsRow: { gap: 7 },
  yearMiniPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  yearMiniPillText: { fontSize: 11, fontWeight: '700' },

  // WhatsApp-style Chat List Rows
  listContent: { paddingBottom: 140 },
  emptyListBox: { alignItems: 'center', paddingTop: 50, gap: 8 },
  emptyListText: { fontSize: 13, fontWeight: '600' },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowAvatarText: { fontSize: 15, fontWeight: '800' },
  rowBody: { flex: 1, gap: 4 },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  rowTagPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  rowTagText: { fontSize: 9, fontWeight: '800' },
  rowTime: { fontSize: 11, fontWeight: '500' },
  rowBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  rowPreview: { fontSize: 13, flex: 1 },
  rowBadgesRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 84,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#006947',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
  },

  // Active Chat Conversation Room
  chatRoomHeader: {
    paddingTop: 46,
    paddingHorizontal: 12,
    paddingBottom: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
  },
  backIconBtn: { padding: 6 },
  roomAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomAvatarText: { fontSize: 13, fontWeight: '800' },
  roomTitle: { fontSize: 15, fontWeight: '800' },
  roomSubtitle: { fontSize: 11, marginTop: 1 },
  roomActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  messagesContainer: { paddingHorizontal: 14, paddingVertical: 14, gap: 8 },
  datePillWrap: { alignItems: 'center', marginBottom: 6 },
  datePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  datePillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  emptyChatWrap: { alignItems: 'center', marginTop: 24 },
  emptyChatNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyChatNoticeText: { fontSize: 12, fontWeight: '600' },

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
  bubbleSenderName: { fontSize: 11, fontWeight: '800', marginBottom: 1 },
  noticeTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 2,
  },
  noticeTagText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 2,
  },
  bubbleTime: { fontSize: 10, fontWeight: '500' },

  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 26 : 12,
    borderTopWidth: 1,
    gap: 8,
  },
  noticeToggleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInputWrap: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    borderRadius: 21,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  composerInput: { fontSize: 14, maxHeight: 92 },
  sendCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // New Chat Modal
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 18 },
  modalCard: { borderRadius: 22, padding: 18, maxHeight: '80%' },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  closeCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 3 },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    marginBottom: 10,
  },
  modalYearRow: { gap: 7, paddingBottom: 10 },
  studentPickerList: { maxHeight: 300 },
  studentPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 13,
    padding: 10,
    marginBottom: 7,
  },
  pickAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickAvatarText: { fontSize: 12, fontWeight: '800' },
  pickName: { fontSize: 14, fontWeight: '700' },
  pickMeta: { fontSize: 11, marginTop: 1 },
});