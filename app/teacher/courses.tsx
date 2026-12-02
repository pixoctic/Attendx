import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

type CategoryFilter = 'All' | 'Notes & Slides' | 'Assignments' | 'Exams';

interface MaterialItem {
  id: string;
  course: string;
  badge: string;
  isNew: boolean;
  title: string;
  uploadedAt: string;
  size: string;
  downloads: string;
}

const INITIAL_MATERIALS: MaterialItem[] = [
  {
    id: 'm1',
    course: 'CS301 • OPERATING SYSTEMS',
    badge: 'New Today',
    isNew: true,
    title: 'Lecture 15: Virtual Memory & Page Replacement.pdf',
    uploadedAt: 'Uploaded Today 09:15 AM',
    size: '4.8 MB',
    downloads: '51/56',
  },
  {
    id: 'm2',
    course: 'CS301 • OPERATING SYSTEMS',
    badge: 'Oct 12',
    isNew: false,
    title: 'Lecture 14: Semaphore & Mutex Synchronization.pdf',
    uploadedAt: 'Oct 12, 11:30 AM',
    size: '3.2 MB',
    downloads: '55/56',
  },
];

const CATEGORIES: CategoryFilter[] = ['All', 'Notes & Slides', 'Assignments', 'Exams'];

export default function TeacherCoursesScreen() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [materials, setMaterials] = useState<MaterialItem[]>(INITIAL_MATERIALS);

  // Modals
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [newMaterialTitle, setNewMaterialTitle] = useState('');
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [newAssignTitle, setNewAssignTitle] = useState('');

  const handleProfilePress = () => {
    Alert.alert(
      'Faculty Portal',
      'Prof. Dr. Henderson • FAC-104\nComputer Science & Engineering',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: () => router.replace('/login') },
      ]
    );
  };

  const handleAddMaterial = () => {
    if (!newMaterialTitle.trim()) {
      Alert.alert('Missing Title', 'Enter a file name or lecture title.');
      return;
    }
    const item: MaterialItem = {
      id: `m-${Date.now()}`,
      course: 'CS301 • OPERATING SYSTEMS',
      badge: 'New Today',
      isNew: true,
      title: newMaterialTitle.trim().endsWith('.pdf')
        ? newMaterialTitle.trim()
        : `${newMaterialTitle.trim()}.pdf`,
      uploadedAt: 'Uploaded Just Now',
      size: '2.4 MB',
      downloads: '0/56',
    };
    setMaterials((prev) => [item, ...prev]);
    setNewMaterialTitle('');
    setUploadModalVisible(false);
    Alert.alert('Material Published ✅', 'Students in CS301 have been notified.');
  };

  const handlePushAssignment = () => {
    if (!newAssignTitle.trim()) {
      Alert.alert('Missing Title', 'Enter an assignment title to push.');
      return;
    }
    setAssignModalVisible(false);
    setNewAssignTitle('');
    Alert.alert('Assignment Pushed ✅', `"${newAssignTitle.trim()}" pushed to CS301 with auto-rubric enabled.`);
  };

  const showNotes = selectedCategory === 'All' || selectedCategory === 'Notes & Slides';
  const showAssignments =
    selectedCategory === 'All' || selectedCategory === 'Assignments' || selectedCategory === 'Exams';

  return (
    <View style={styles.root}>
      {/* ==================== TOP APP BAR ==================== */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity activeOpacity={0.8} style={styles.avatarCircle} onPress={handleProfilePress}>
            <Text style={styles.avatarText}>AL</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.portalKicker}>Faculty Portal</Text>
            <Text style={styles.portalTitle}>Faculty Companion</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.tuneBtn}
          onPress={() => Alert.alert('Filters', 'Active Term: Semester Fall \'26 • Cohort: CS301 & CS201')}
        >
          <Feather name="sliders" size={20} color="#3D4A42" />
        </TouchableOpacity>
      </View>

      {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title & Semester Pill */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <Text style={styles.pageTitle}>Curriculum Manager</Text>
            <View style={styles.semesterPill}>
              <View style={styles.semesterDot} />
              <Text style={styles.semesterPillText}>Semester Fall '26</Text>
            </View>
          </View>
          <Text style={styles.pageSubtitle}>
            Publish notes, lecture slides & push assignments to cohorts
          </Text>
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryStrip}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ==================== BENTO DUAL ACTION CARDS ==================== */}
        <View style={styles.bentoGrid}>
          {/* Dual Action 1: Upload Lecture Notes */}
          <View style={styles.bentoCard}>
            <View>
              <View style={[styles.bentoIconBox, { backgroundColor: '#EFF4FF' }]}>
                <Feather name="upload-cloud" size={20} color="#006947" />
              </View>
              <Text style={styles.bentoTitle}>Upload Lecture Notes</Text>
              <Text style={styles.bentoSub}>PDF, PPTX, or ZIP files</Text>
            </View>

            <View style={styles.bentoFooter}>
              <View style={styles.targetRow}>
                <Text style={styles.targetLabel}>To:</Text>
                <View style={styles.codeChipPrimary}>
                  <Text style={styles.codeChipPrimaryText}>CS301</Text>
                </View>
                <View style={styles.codeChipMuted}>
                  <Text style={styles.codeChipMutedText}>CS201</Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.bentoPrimaryBtn}
                onPress={() => setUploadModalVisible(true)}
              >
                <Feather name="file-plus" size={14} color="#FFFFFF" />
                <Text style={styles.bentoBtnText}>Add Material</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Dual Action 2: Push Assignment */}
          <View style={styles.bentoCard}>
            <View>
              <View style={[styles.bentoIconBox, { backgroundColor: 'rgba(226, 223, 255, 0.7)' }]}>
                <MaterialCommunityIcons name="clipboard-plus-outline" size={20} color="#4B41E1" />
              </View>
              <Text style={styles.bentoTitle}>Push Assignment</Text>
              <Text style={styles.bentoSub}>Deadlines & weightage</Text>
            </View>

            <View style={styles.bentoFooter}>
              <View style={styles.rubricRow}>
                <Text style={styles.targetLabel}>Auto-rubric</Text>
                <Text style={styles.rubricActive}>Active</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.bentoSecondaryBtn}
                onPress={() => setAssignModalVisible(true)}
              >
                <Feather name="send" size={14} color="#FFFFFF" />
                <Text style={styles.bentoBtnText}>Create & Push</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ==================== ACTIVE COURSE MATERIALS ==================== */}
        {showNotes && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <Feather name="folder" size={18} color="#006947" />
                <Text style={styles.sectionTitle}>Active Course Materials</Text>
              </View>
              <TouchableOpacity
                style={styles.courseDropdownPill}
                onPress={() => Alert.alert('Course Filter', 'Showing materials for CS301 OS')}
              >
                <Text style={styles.courseDropdownText}>CS301 OS</Text>
                <Feather name="chevron-down" size={14} color="#006947" />
              </TouchableOpacity>
            </View>

            {materials.map((item) => (
              <View key={item.id} style={styles.materialCard}>
                <View style={styles.materialTop}>
                  <View style={styles.pdfIconBox}>
                    <MaterialCommunityIcons name="file-pdf-box" size={26} color="#BA1A1A" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.materialMetaRow}>
                      <Text
                        style={[
                          styles.materialCourse,
                          item.isNew ? { color: '#006947' } : { color: '#6D7A72' },
                        ]}
                      >
                        {item.course}
                      </Text>
                      {item.isNew ? (
                        <View style={styles.newTodayPill}>
                          <Text style={styles.newTodayText}>{item.badge}</Text>
                        </View>
                      ) : (
                        <Text style={styles.dateMutedText}>{item.badge}</Text>
                      )}
                    </View>
                    <Text style={styles.materialTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.materialSub}>
                      {item.uploadedAt} • {item.size}
                    </Text>
                  </View>
                </View>

                <View style={styles.materialFooter}>
                  <View style={styles.downloadStats}>
                    <Feather name="check-circle" size={14} color="#006947" />
                    <Text style={styles.downloadText}>
                      Downloaded by <Text style={styles.downloadBold}>{item.downloads}</Text> students
                    </Text>
                  </View>

                  <View style={styles.materialActions}>
                    <TouchableOpacity
                      style={styles.editLinkBtn}
                      onPress={() => Alert.alert('Edit Material', `Editing ${item.title}`)}
                    >
                      <Text style={styles.editLinkText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.viewsBtn}
                      onPress={() => Alert.alert('Analytics', `${item.downloads} students viewed this PDF.`)}
                    >
                      <Feather name="eye" size={13} color="#006947" />
                      <Text style={styles.viewsBtnText}>Views</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ==================== ASSIGNMENT PUSH & REVIEW STATUS ==================== */}
        {showAssignments && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <MaterialCommunityIcons name="clipboard-check-outline" size={19} color="#4B41E1" />
                <Text style={styles.sectionTitle}>Assignment Push & Review Status</Text>
              </View>
              <TouchableOpacity onPress={() => Alert.alert('History', 'Showing past semester assignments.')}>
                <Text style={styles.viewHistoryLink}>View History</Text>
              </TouchableOpacity>
            </View>

            {/* Assignment Card 1: Active Submission Window */}
            <View style={styles.assignmentCard}>
              <View style={styles.assignTopRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.activeWindowPill}>
                    <View style={styles.activeWindowDot} />
                    <Text style={styles.activeWindowText}>Active Submission Window</Text>
                  </View>
                  <Text style={styles.assignTitle}>OS Kernel Threading Lab (Assignment 04)</Text>
                </View>
                <View style={styles.weightBox}>
                  <Text style={styles.weightLabel}>WEIGHT</Text>
                  <Text style={styles.weightVal}>15%</Text>
                </View>
              </View>

              <View style={styles.dueBanner}>
                <Feather name="clock" size={14} color="#BA1A1A" />
                <Text style={styles.dueBannerText}>Due in 2 Days (Nov 16, 11:59 PM)</Text>
              </View>

              <View style={styles.progressCard}>
                <View style={styles.progressTopRow}>
                  <Text style={styles.progressSubmitted}>42 / 56 Submitted</Text>
                  <Text style={styles.progressPct}>75%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: '75%' }]} />
                </View>
                <View style={styles.progressLegendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.dotSmall, { backgroundColor: '#BCCAC0' }]} />
                    <Text style={styles.legendText}>14 Pending</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.dotSmall, { backgroundColor: '#4B41E1' }]} />
                    <Text style={styles.legendText}>38 Graded</Text>
                  </View>
                </View>
              </View>

              <View style={styles.assignBtnRow}>
                <TouchableOpacity
                  style={styles.gradeBtn}
                  onPress={() => Alert.alert('Grading Queue', 'Opening 38 submitted OS Lab files...')}
                >
                  <Feather name="edit-3" size={14} color="#FFFFFF" />
                  <Text style={styles.gradeBtnText}>Grade Submissions (38)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.reminderBtn}
                  onPress={() => Alert.alert('Reminder Pushed ✅', 'Due reminder sent to 14 pending students.')}
                >
                  <Feather name="bell" size={14} color="#4B41E1" />
                  <Text style={styles.reminderBtnText}>Due Reminder Push</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Assignment Card 2: Closed & Evaluated */}
            <View style={styles.assignmentCard}>
              <View style={styles.assignTopRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.closedPill}>
                    <Text style={styles.closedPillText}>Closed & Evaluated</Text>
                  </View>
                  <Text style={styles.assignTitle}>
                    DBMS Relational Normalization BCNF Problem Set
                  </Text>
                </View>
                <View style={[styles.weightBox, { backgroundColor: 'rgba(130, 249, 193, 0.35)' }]}>
                  <Text style={[styles.weightLabel, { color: '#006947' }]}>AVG</Text>
                  <Text style={styles.weightVal}>82/100</Text>
                </View>
              </View>

              <View style={styles.evaluatedStrip}>
                <View style={styles.evaluatedLeft}>
                  <Feather name="check-circle" size={17} color="#006947" />
                  <Text style={styles.evaluatedText}>54 / 54 Evaluated</Text>
                </View>
                <Text style={styles.classAvgText}>Class Average: 82/100</Text>
              </View>

              <View style={styles.closedFooter}>
                <TouchableOpacity
                  onPress={() => Alert.alert('Export', 'Downloading DBMS_BCNF_Gradebook.csv...')}
                >
                  <Text style={styles.downloadCsvText}>Download Gradebook (.csv)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.analyticsPill}
                  onPress={() => Alert.alert('Analytics', 'Median: 84 • Highest: 98 • Lowest: 61')}
                >
                  <Text style={styles.analyticsPillText}>Analytics →</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ==================== BOTTOM NAVIGATION BAR ==================== */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => router.replace('/teacher')}>
          <Feather name="calendar" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Schedule</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => router.replace('/teacher/attendance')}>
          <MaterialCommunityIcons name="qrcode-scan" size={22} color="#3D4A42" />
          <Text style={styles.navLabel}>Attendance</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <View style={styles.navActivePill}>
            <Feather name="book-open" size={20} color="#006947" />
          </View>
          <Text style={styles.navLabelActive}>Courses</Text>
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

      {/* ==================== UPLOAD MATERIAL MODAL ==================== */}
      <Modal
        visible={uploadModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUploadModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Upload Lecture Material</Text>
            <Text style={styles.modalSub}>Publish PDF or slides directly to CS301 students</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Lecture 16: Deadlock Avoidance.pdf"
              placeholderTextColor="#6D7A72"
              value={newMaterialTitle}
              onChangeText={setNewMaterialTitle}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setUploadModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleAddMaterial}>
                <Text style={styles.modalPrimaryText}>Publish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================== PUSH ASSIGNMENT MODAL ==================== */}
      <Modal
        visible={assignModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Push New Assignment</Text>
            <Text style={styles.modalSub}>Creates a submission window with auto-rubric</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Assignment 05: Memory Paging Simulator"
              placeholderTextColor="#6D7A72"
              value={newAssignTitle}
              onChangeText={setNewAssignTitle}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAssignModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: '#4B41E1' }]}
                onPress={handlePushAssignment}
              >
                <Text style={styles.modalPrimaryText}>Push Now</Text>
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  portalKicker: { fontSize: 11, fontWeight: '500', color: '#3D4A42' },
  portalTitle: { fontSize: 17, fontWeight: '800', color: '#0B1C30', letterSpacing: -0.3 },
  tuneBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF4FF',
  },

  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 110, gap: 16 },

  // Title Section
  titleSection: { gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pageTitle: { fontSize: 23, fontWeight: '800', color: '#0B1C30', letterSpacing: -0.4, flexShrink: 1 },
  semesterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E5EEFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  semesterDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#006947' },
  semesterPillText: { fontSize: 11, fontWeight: '700', color: '#006947' },
  pageSubtitle: { fontSize: 12, color: '#3D4A42' },

  // Category Filter Pills
  categoryStrip: { gap: 8, paddingVertical: 2 },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.45)',
  },
  categoryChipActive: { backgroundColor: '#006947', borderColor: '#006947' },
  categoryChipText: { fontSize: 12, fontWeight: '600', color: '#3D4A42' },
  categoryChipTextActive: { color: '#FFFFFF', fontWeight: '700' },

  // Bento Dual Action Cards
  bentoGrid: { flexDirection: 'row', gap: 12 },
  bentoCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.35)',
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  bentoIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  bentoTitle: { fontSize: 15, fontWeight: '700', color: '#0B1C30', lineHeight: 20 },
  bentoSub: { fontSize: 11, color: '#3D4A42', marginTop: 2 },
  bentoFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(229, 238, 255, 0.8)',
    gap: 8,
  },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  targetLabel: { fontSize: 11, color: '#3D4A42', fontWeight: '500' },
  codeChipPrimary: { backgroundColor: '#E5EEFF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  codeChipPrimaryText: { fontSize: 10, fontWeight: '700', color: '#006947' },
  codeChipMuted: { backgroundColor: '#E5EEFF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  codeChipMutedText: { fontSize: 10, fontWeight: '600', color: '#3D4A42' },
  rubricRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rubricActive: { fontSize: 11, fontWeight: '800', color: '#4B41E1' },
  bentoPrimaryBtn: {
    height: 36,
    borderRadius: 10,
    backgroundColor: '#006947',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bentoSecondaryBtn: {
    height: 36,
    borderRadius: 10,
    backgroundColor: '#4B41E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bentoBtnText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },

  // Section Headers
  sectionBlock: { gap: 10 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0B1C30' },
  courseDropdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF4FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  courseDropdownText: { fontSize: 11, fontWeight: '700', color: '#006947' },
  viewHistoryLink: { fontSize: 11, fontWeight: '700', color: '#006947' },

  // Material Cards
  materialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.35)',
  },
  materialTop: { flexDirection: 'row', gap: 12 },
  pdfIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 218, 214, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  materialCourse: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  newTodayPill: {
    backgroundColor: 'rgba(130, 249, 193, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  newTodayText: { fontSize: 10, fontWeight: '700', color: '#006947' },
  dateMutedText: { fontSize: 10, fontWeight: '600', color: '#3D4A42' },
  materialTitle: { fontSize: 14, fontWeight: '700', color: '#0B1C30', marginTop: 3 },
  materialSub: { fontSize: 11, color: '#3D4A42', marginTop: 3 },
  materialFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(229, 238, 255, 0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  downloadStats: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  downloadText: { fontSize: 11, color: '#3D4A42' },
  downloadBold: { fontWeight: '800', color: '#0B1C30' },
  materialActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editLinkBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  editLinkText: { fontSize: 11, fontWeight: '600', color: '#3D4A42' },
  viewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF4FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  viewsBtnText: { fontSize: 11, fontWeight: '700', color: '#006947' },

  // Assignment Cards
  assignmentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(188, 202, 192, 0.4)',
    gap: 12,
  },
  assignTopRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  activeWindowPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  activeWindowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#006947' },
  activeWindowText: { fontSize: 10, fontWeight: '800', color: '#065F46' },
  closedPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5EEFF',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  closedPillText: { fontSize: 10, fontWeight: '700', color: '#3D4A42' },
  assignTitle: { fontSize: 15, fontWeight: '800', color: '#0B1C30', marginTop: 6, lineHeight: 21 },
  weightBox: {
    backgroundColor: '#EFF4FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignItems: 'flex-end',
  },
  weightLabel: { fontSize: 9, fontWeight: '800', color: '#3D4A42' },
  weightVal: { fontSize: 12, fontWeight: '800', color: '#006947', marginTop: 1 },
  dueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 218, 214, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  dueBannerText: { fontSize: 11, fontWeight: '700', color: '#BA1A1A' },
  progressCard: {
    backgroundColor: 'rgba(239, 244, 255, 0.7)',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  progressTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressSubmitted: { fontSize: 12, fontWeight: '700', color: '#0B1C30' },
  progressPct: { fontSize: 12, fontWeight: '800', color: '#006947' },
  progressTrack: {
    height: 8,
    backgroundColor: '#E5EEFF',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#006947', borderRadius: 4 },
  progressLegendRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dotSmall: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, color: '#3D4A42', fontWeight: '500' },
  assignBtnRow: { flexDirection: 'row', gap: 8 },
  gradeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#006947',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  gradeBtnText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  reminderBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#E5EEFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reminderBtnText: { fontSize: 11, fontWeight: '700', color: '#0B1C30' },
  evaluatedStrip: {
    backgroundColor: 'rgba(239, 244, 255, 0.7)',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  evaluatedLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  evaluatedText: { fontSize: 12, fontWeight: '600', color: '#0B1C30' },
  classAvgText: { fontSize: 12, fontWeight: '800', color: '#006947' },
  closedFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 },
  downloadCsvText: { fontSize: 11, fontWeight: '600', color: '#3D4A42' },
  analyticsPill: { backgroundColor: '#EFF4FF', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 8 },
  analyticsPillText: { fontSize: 11, fontWeight: '800', color: '#006947' },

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
    backgroundColor: '#4B41E1',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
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