import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme, getColors } from '../../lib/ThemeContext';
import {
  MaterialItem,
  AssignmentItem,
  StudentSubmission,
  getStudentCoursesBundle,
  incrementMaterialDownload,
  submitStudentAssignment,
} from '../../lib/coursesStore';
import { STUDENT_DIRECTORY, SUBJECT_LABELS } from '../../lib/teacherData';

type CategoryType = 'All' | 'Assignments' | 'Notes & Slides';
type StudentAssignmentRow = AssignmentItem & { mySubmission: StudentSubmission | null };

interface PickedPdfFile {
  name: string;
  uri: string;
  sizeLabel: string;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'PDF Document';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CoursesScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('All');
  const [selectedSubject, setSelectedSubject] = useState<string>('All Courses');
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [assignments, setAssignments] = useState<StudentAssignmentRow[]>([]);
  const [studentInfo, setStudentInfo] = useState({
    id: 'alex',
    name: 'Alex Chen',
    rollNo: 'CS-2024-88',
    subjectCodes: ['CS301', 'CS308', 'CS302', 'CS305'],
  });

  // PDF-Only Upload Back Modal State
  const [uploadTarget, setUploadTarget] = useState<StudentAssignmentRow | null>(null);
  const [pickedPdf, setPickedPdf] = useState<PickedPdfFile | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadCourses = useCallback(async () => {
    const storedUserId = await SecureStore.getItemAsync('student_userId');
    const matched =
      STUDENT_DIRECTORY.find(
        (s) =>
          s.id.toLowerCase() === (storedUserId || '').toLowerCase() ||
          s.rollNo.toLowerCase() === (storedUserId || '').toLowerCase()
      ) || STUDENT_DIRECTORY[0];

    const codes = Object.keys(matched.subjectAttendance);
    setStudentInfo({
      id: matched.id,
      name: matched.name,
      rollNo: matched.rollNo,
      subjectCodes: codes,
    });

    const bundle = await getStudentCoursesBundle(matched.id, codes);
    setMaterials(bundle.materials);
    setAssignments(bundle.assignments);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCourses();
    }, [loadCourses])
  );

  const subjectChips = useMemo(
    () => ['All Courses', ...studentInfo.subjectCodes],
    [studentInfo.subjectCodes]
  );

  const visibleAssignments = useMemo(() => {
    if (selectedSubject === 'All Courses') return assignments;
    return assignments.filter((a) => a.subjectCode === selectedSubject);
  }, [assignments, selectedSubject]);

  const visibleMaterials = useMemo(() => {
    if (selectedSubject === 'All Courses') return materials;
    return materials.filter((m) => m.subjectCode === selectedSubject);
  }, [materials, selectedSubject]);

  const handleDownloadMaterial = async (item: MaterialItem) => {
    await incrementMaterialDownload(item.id);
    await loadCourses();
    Alert.alert('Downloaded', `${item.title} saved for offline viewing.`);
  };

  const handleOpenUploadModal = (assign: StudentAssignmentRow) => {
    setUploadTarget(assign);
    setPickedPdf(null);
  };

  const handlePickPdfOnly = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const file = result.assets[0];
      const name = file.name || 'submission.pdf';
      const isPdfExt = name.toLowerCase().endsWith('.pdf');
      const isPdfMime = !file.mimeType || file.mimeType === 'application/pdf';

      if (!isPdfExt || !isPdfMime) {
        Alert.alert(
          'PDF Files Only',
          'Only .pdf files are allowed for assignment uploads. Please select a valid PDF document.'
        );
        return;
      }

      setPickedPdf({
        name,
        uri: file.uri,
        sizeLabel: formatFileSize(file.size),
      });
    } catch {
      Alert.alert('Picker Error', 'Could not open file picker. Please try again.');
    }
  };

  const handleConfirmPdfUpload = async () => {
    if (!uploadTarget || !pickedPdf) return;
    setSubmitting(true);
    try {
      await submitStudentAssignment({
        assignmentId: uploadTarget.id,
        studentId: studentInfo.id,
        studentName: studentInfo.name,
        rollNo: studentInfo.rollNo,
        fileName: pickedPdf.name,
      });
      await loadCourses();
      const title = uploadTarget.title;
      setUploadTarget(null);
      setPickedPdf(null);
      Alert.alert(
        'Assignment Uploaded',
        `${pickedPdf.name} submitted for "${title}". Your teacher can now review and grade it.`
      );
    } catch {
      Alert.alert('Upload Failed', 'Could not submit your PDF. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const showAssignments = selectedCategory === 'All' || selectedCategory === 'Assignments';
  const showMaterials = selectedCategory === 'All' || selectedCategory === 'Notes & Slides';

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Screen Header */}
        <View style={styles.headerSection}>
          <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>Courses</Text>
          <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
            Download lecture notes, get assignments & upload PDF submissions
          </Text>
        </View>

        {/* Category Filter Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {(['All', 'Assignments', 'Notes & Slides'] as CategoryType[]).map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: isActive ? colors.accent : colors.cardBg,
                    borderColor: isActive ? colors.accent : colors.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: isActive ? '#FFFFFF' : colors.textSecondary },
                    isActive && { fontWeight: '700' },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Subject Chip Filter Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.courseChipScroll}
        >
          {subjectChips.map((code) => {
            const isActive = selectedSubject === code;
            return (
              <TouchableOpacity
                key={code}
                activeOpacity={0.8}
                onPress={() => setSelectedSubject(code)}
                style={[
                  styles.courseChip,
                  {
                    backgroundColor: isActive ? colors.textPrimary : colors.cardBg,
                    borderColor: isActive ? colors.textPrimary : colors.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.courseChipText,
                    { color: isActive ? (isDark ? colors.bg : '#FFFFFF') : colors.textSecondary },
                    isActive && { fontWeight: '700' },
                  ]}
                >
                  {code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ==================== ASSIGNMENTS & PDF UPLOAD BACK SECTION ==================== */}
        {showAssignments && (
          <View style={styles.sectionBlock}>
            <View style={styles.repoHeaderRow}>
              <View style={styles.repoTitleLeft}>
                <Text style={[styles.repoTitle, { color: colors.textPrimary }]}>
                  Assignments & Submissions
                </Text>
                <View style={[styles.fileCountBadge, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.fileCountText, { color: colors.accent }]}>
                    {visibleAssignments.length}
                  </Text>
                </View>
              </View>
              <Text style={[styles.pdfOnlyBadgeText, { color: colors.dangerText }]}>PDF Only</Text>
            </View>

            {visibleAssignments.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <Text style={[styles.emptyCardText, { color: colors.textMuted }]}>
                  No assignments posted for this filter yet.
                </Text>
              </View>
            ) : (
              visibleAssignments.map((assign) => {
                const sub = assign.mySubmission;
                const status = sub?.status || 'Pending';
                const isClosed = assign.status === 'Closed';

                const badgeBg =
                  status === 'Graded'
                    ? colors.successBg
                    : status === 'Submitted'
                    ? colors.accentLight
                    : colors.dangerBg;
                const badgeFg =
                  status === 'Graded'
                    ? colors.successText
                    : status === 'Submitted'
                    ? colors.accent
                    : colors.dangerText;

                return (
                  <View
                    key={assign.id}
                    style={[
                      styles.assignmentCard,
                      {
                        backgroundColor: colors.cardBg,
                        borderColor: colors.cardBorder,
                        elevation: isDark ? 0 : 2,
                      },
                    ]}
                  >
                    <View style={styles.assignTopRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.courseHeaderLabel, { color: colors.accent }]}>
                          {assign.subjectCode} • {SUBJECT_LABELS[assign.subjectCode] || 'Course'}
                        </Text>
                        <Text style={[styles.assignTitle, { color: colors.textPrimary }]}>
                          {assign.title}
                        </Text>
                        <Text style={[styles.materialMeta, { color: colors.textMuted }]}>
                          Due: {assign.dueDate} • Weight {assign.weightage} • Max {assign.maxMarks} pts
                        </Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.statusBadgeText, { color: badgeFg }]}>
                          {status === 'Graded' && sub?.marks !== undefined
                            ? `${sub.marks}/${assign.maxMarks}`
                            : status}
                        </Text>
                      </View>
                    </View>

                    {/* Submitted PDF & Teacher Remark Strip */}
                    {sub?.fileName && (
                      <View
                        style={[
                          styles.submittedBox,
                          { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
                        ]}
                      >
                        <View style={styles.submittedFileRow}>
                          <MaterialCommunityIcons
                            name="file-pdf-box"
                            size={18}
                            color={colors.dangerText}
                          />
                          <Text
                            style={[styles.submittedFileName, { color: colors.textPrimary }]}
                            numberOfLines={1}
                          >
                            {sub.fileName}
                          </Text>
                        </View>
                        {sub.submittedAt && (
                          <Text style={[styles.submittedMeta, { color: colors.textMuted }]}>
                            {sub.submittedAt}
                          </Text>
                        )}
                        {sub.remark && (
                          <Text style={[styles.teacherRemarkText, { color: colors.successText }]}>
                            Teacher Remark: {sub.remark}
                          </Text>
                        )}
                      </View>
                    )}

                    {/* Download Prompt + Upload Back (PDF Only) Actions */}
                    <View style={[styles.assignActionsRow, { borderTopColor: colors.divider }]}>
                      <TouchableOpacity
                        style={[
                          styles.downloadPromptBtn,
                          { backgroundColor: colors.chipBg, borderColor: colors.chipBorder },
                        ]}
                        onPress={() =>
                          Alert.alert(
                            'Assignment Downloaded',
                            `Downloaded question sheet for "${assign.title}".`
                          )
                        }
                      >
                        <Feather name="download" size={14} color={colors.textPrimary} />
                        <Text style={[styles.downloadPromptText, { color: colors.textPrimary }]}>
                          Download Brief
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={isClosed && status === 'Graded'}
                        style={[
                          styles.uploadPdfBtn,
                          {
                            backgroundColor:
                              isClosed && status === 'Graded' ? colors.chipBg : colors.accent,
                          },
                        ]}
                        onPress={() => handleOpenUploadModal(assign)}
                      >
                        <Feather
                          name="upload"
                          size={14}
                          color={isClosed && status === 'Graded' ? colors.textMuted : '#FFFFFF'}
                        />
                        <Text
                          style={[
                            styles.uploadPdfBtnText,
                            {
                              color:
                                isClosed && status === 'Graded' ? colors.textMuted : '#FFFFFF',
                            },
                          ]}
                        >
                          {status === 'Pending'
                            ? 'Upload PDF'
                            : isClosed && status === 'Graded'
                            ? 'Evaluated'
                            : 'Re-upload PDF'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* ==================== STUDY REPOSITORY (TEACHER NOTES) ==================== */}
        {showMaterials && (
          <View style={styles.sectionBlock}>
            <View style={styles.repoHeaderRow}>
              <View style={styles.repoTitleLeft}>
                <Text style={[styles.repoTitle, { color: colors.textPrimary }]}>
                  Study Repository
                </Text>
                <View style={[styles.fileCountBadge, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.fileCountText, { color: colors.accent }]}>
                    {visibleMaterials.length} Files
                  </Text>
                </View>
              </View>
            </View>

            {visibleMaterials.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <Text style={[styles.emptyCardText, { color: colors.textMuted }]}>
                  No lecture notes uploaded for this course yet.
                </Text>
              </View>
            ) : (
              visibleMaterials.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.materialCard,
                    {
                      backgroundColor: colors.cardBg,
                      borderColor: colors.cardBorder,
                      elevation: isDark ? 0 : 2,
                    },
                  ]}
                >
                  <View style={styles.cardTopRow}>
                    <View
                      style={[
                        styles.iconBox,
                        {
                          backgroundColor:
                            item.format === 'PDF' ? colors.dangerBg : colors.accentLight,
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={
                          item.format === 'PDF'
                            ? 'file-pdf-box'
                            : item.format === 'PPTX'
                            ? 'presentation'
                            : 'folder-zip-outline'
                        }
                        size={22}
                        color={item.format === 'PDF' ? colors.dangerText : colors.accent}
                      />
                    </View>
                    <View style={styles.cardTextCol}>
                      <Text style={[styles.courseHeaderLabel, { color: colors.textSecondary }]}>
                        {item.subjectCode} • {SUBJECT_LABELS[item.subjectCode] || 'Course'}
                      </Text>
                      <Text
                        style={[styles.materialTitle, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text style={[styles.materialMeta, { color: colors.textMuted }]}>
                        {item.uploadedAt} • {item.size}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.cardBottomRow, { borderTopColor: colors.divider }]}>
                    <View style={[styles.typeTag, { backgroundColor: colors.chipBg }]}>
                      <Text style={[styles.typeTagText, { color: colors.chipText }]}>
                        {item.format} Material
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                      onPress={() => handleDownloadMaterial(item)}
                    >
                      <Feather name="download" size={13} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Download</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* ==================== PDF-ONLY ASSIGNMENT UPLOAD MODAL ==================== */}
      <Modal
        visible={uploadTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setUploadTarget(null)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.modalBg,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.modalText }]}>
                  Upload Assignment (PDF Only)
                </Text>
                <Text style={[styles.modalSub, { color: colors.modalSubtext }]} numberOfLines={2}>
                  {uploadTarget?.subjectCode} • {uploadTarget?.title}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: colors.chipBg }]}
                onPress={() => setUploadTarget(null)}
              >
                <Feather name="x" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Dropzone / File Picker Trigger */}
            <TouchableOpacity
              activeOpacity={0.82}
              style={[
                styles.pdfDropzone,
                {
                  backgroundColor: colors.chipBg,
                  borderColor: pickedPdf ? colors.accent : colors.chipBorder,
                },
              ]}
              onPress={handlePickPdfOnly}
            >
              <View
                style={[
                  styles.pdfDropIcon,
                  {
                    backgroundColor: pickedPdf ? colors.successBg : colors.dangerBg,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={pickedPdf ? 'file-check-outline' : 'file-pdf-box'}
                  size={28}
                  color={pickedPdf ? colors.successText : colors.dangerText}
                />
              </View>

              {pickedPdf ? (
                <>
                  <Text
                    style={[styles.pickedFileName, { color: colors.modalText }]}
                    numberOfLines={1}
                  >
                    {pickedPdf.name}
                  </Text>
                  <Text style={[styles.pickedFileMeta, { color: colors.successText }]}>
                    {pickedPdf.sizeLabel} • Valid PDF ready to submit (tap to change)
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[styles.dropzoneTitle, { color: colors.modalText }]}>
                    Tap to Select PDF Document
                  </Text>
                  <Text style={[styles.dropzoneSub, { color: colors.modalSubtext }]}>
                    Strict .pdf format only • Max 25 MB
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: colors.chipBg }]}
                onPress={() => setUploadTarget(null)}
              >
                <Text style={[styles.modalCancelText, { color: colors.chipText }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={!pickedPdf || submitting}
                style={[
                  styles.modalSubmitBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: pickedPdf && !submitting ? 1 : 0.45,
                  },
                ]}
                onPress={handleConfirmPdfUpload}
              >
                <Text style={styles.modalSubmitText}>
                  {submitting ? 'Uploading...' : 'Submit PDF'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 145 },
  headerSection: { marginTop: 34, marginBottom: 16 },
  screenTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  screenSubtitle: { fontSize: 13, fontWeight: '500', marginTop: 4 },

  categoryScroll: { paddingBottom: 12, gap: 8 },
  categoryPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  categoryPillText: { fontSize: 12, fontWeight: '600' },

  courseChipScroll: { paddingBottom: 18, gap: 6 },
  courseChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 6,
  },
  courseChipText: { fontSize: 11, fontWeight: '600' },

  sectionBlock: { marginBottom: 18 },
  repoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  repoTitleLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  repoTitle: { fontSize: 16, fontWeight: '800' },
  fileCountBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  fileCountText: { fontSize: 11, fontWeight: '700' },
  pdfOnlyBadgeText: { fontSize: 11, fontWeight: '800' },

  emptyCard: { borderRadius: 18, padding: 18, borderWidth: 1, alignItems: 'center' },
  emptyCardText: { fontSize: 12, fontWeight: '500' },

  assignmentCard: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 10,
  },
  assignTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  assignTitle: { fontSize: 15, fontWeight: '800', marginTop: 2, lineHeight: 20 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusBadgeText: { fontSize: 11, fontWeight: '800' },

  submittedBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  submittedFileRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  submittedFileName: { fontSize: 12, fontWeight: '700', flex: 1 },
  submittedMeta: { fontSize: 10, fontWeight: '500' },
  teacherRemarkText: { fontSize: 11, fontWeight: '700', marginTop: 2 },

  assignActionsRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 11,
  },
  downloadPromptBtn: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  downloadPromptText: { fontSize: 12, fontWeight: '700' },
  uploadPdfBtn: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadPdfBtnText: { fontSize: 12, fontWeight: '700' },

  materialCard: { borderRadius: 22, padding: 16, borderWidth: 1, marginBottom: 12 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  cardTextCol: { flex: 1 },
  courseHeaderLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3, marginBottom: 2 },
  materialTitle: { fontSize: 13, fontWeight: '700' },
  materialMeta: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 12,
  },
  typeTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  typeTagText: { fontSize: 10, fontWeight: '700' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 5,
  },
  primaryBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  // PDF Upload Modal
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 24, padding: 20, gap: 14 },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 3 },
  pdfDropzone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 18,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  pdfDropIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  dropzoneTitle: { fontSize: 14, fontWeight: '800' },
  dropzoneSub: { fontSize: 11, fontWeight: '500' },
  pickedFileName: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  pickedFileMeta: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: { fontSize: 13, fontWeight: '700' },
  modalSubmitBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
});