import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

interface StaffProfile {
  photoUri?: string;
  fullName: string;
  staffId: string;
  address: string;
  phone: string;
  isClassTeacher: boolean;
  classYear?: string;
  subjectYear1?: string;
  subjectYear2?: string;
  subjectYear3?: string;
  qualification: string;
  gmail: string;
  deviceUUID: string;
}

export default function StaffProfileScreen() {
  const { staffId } = useLocalSearchParams<{ staffId?: string }>();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');
  const [sendingHelp, setSendingHelp] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [staffId]);

  const loadProfile = async () => {
    try {
      const storedStaffId = staffId || (await SecureStore.getItemAsync('staff_staffId'));
      if (storedStaffId) {
        const profileData = await SecureStore.getItemAsync(`staff_profile_${storedStaffId}`);
        if (profileData) {
          setProfile(JSON.parse(profileData));
        }
      }
    } catch (e) {
      console.error('Failed to load profile', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestHelp = () => {
    setHelpMessage('');
    setShowHelpModal(true);
  };

  const handleSendHelp = async () => {
    if (!helpMessage.trim()) return;
    setSendingHelp(true);
    try {
      const helpRequests = await SecureStore.getItemAsync('admin_help_requests');
      const requests = helpRequests ? JSON.parse(helpRequests) : [];
      requests.push({
        from: 'staff',
        staffId: profile?.staffId,
        name: profile?.fullName,
        message: helpMessage.trim(),
        timestamp: new Date().toISOString(),
        status: 'pending',
      });
      await SecureStore.setItemAsync('admin_help_requests', JSON.stringify(requests));
      setShowHelpModal(false);
    } catch (e) {
      Alert.alert('Error', 'Failed to send help request. Please try again.');
    } finally {
      setSendingHelp(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    router.replace('/login');
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>No profile data found</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Professional Header Card - Light Theme */}
        <View style={styles.headerCard}>
          <View style={styles.headerAccent} />
          <View style={styles.headerContent}>
            <View style={styles.avatarWrapper}>
              {profile.photoUri ? (
                <Image source={{ uri: profile.photoUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <MaterialCommunityIcons name="account-tie" size={40} color="#2563EB" />
                </View>
              )}
              <View style={styles.statusRing} />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.profileName}>{profile.fullName}</Text>
              <View style={styles.headerMeta}>
                <View style={styles.metaChip}>
                  <MaterialCommunityIcons name="badge-account" size={11} color="#2563EB" />
                  <Text style={styles.metaChipText}>{profile.staffId}</Text>
                </View>
              </View>
              <View style={styles.chipRow}>
                <View style={styles.roleChip}>
                  <Text style={styles.roleChipText}>Staff</Text>
                </View>
                {profile.isClassTeacher && profile.classYear && (
                  <View style={styles.classChip}>
                    <MaterialCommunityIcons name="account-school" size={11} color="#F59E0B" />
                    <Text style={styles.classChipText}>Class Teacher - {profile.classYear}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>

        {/* Professional Details Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <MaterialCommunityIcons name="briefcase" size={18} color="#2563EB" />
            </View>
            <Text style={styles.sectionTitle}>Professional Details</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.labelGroup}>
                <MaterialCommunityIcons name="trophy" size={16} color="#64748B" />
                <Text style={styles.cardLabel}>Qualification</Text>
              </View>
              <Text style={styles.cardValue}>{profile.qualification}</Text>
            </View>
            {profile.isClassTeacher && profile.classYear && (
              <>
                <View style={styles.cardDivider} />
                <View style={styles.cardRow}>
                  <View style={styles.labelGroup}>
                    <MaterialCommunityIcons name="account-school" size={16} color="#64748B" />
                    <Text style={styles.cardLabel}>Class Teacher For</Text>
                  </View>
                  <Text style={styles.cardValue}>{profile.classYear}</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Subjects Taught Section */}
        {(profile.subjectYear1 || profile.subjectYear2 || profile.subjectYear3) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <MaterialCommunityIcons name="book-open-page-variant" size={18} color="#7C3AED" />
              </View>
              <Text style={styles.sectionTitle}>Subjects Taught</Text>
            </View>
            <View style={styles.card}>
              {profile.subjectYear1 && (
                <View style={styles.cardRow}>
                  <View style={styles.labelGroup}>
                    <View style={styles.yearBadge}>
                      <Text style={styles.yearBadgeText}>Year 1</Text>
                    </View>
                    <Text style={styles.cardLabel}>Year 1 Subject</Text>
                  </View>
                  <Text style={styles.cardValue}>{profile.subjectYear1}</Text>
                </View>
              )}
              {profile.subjectYear2 && (
                <>
                  <View style={styles.cardDivider} />
                  <View style={styles.cardRow}>
                    <View style={styles.labelGroup}>
                      <View style={styles.yearBadge}>
                        <Text style={styles.yearBadgeText}>Year 2</Text>
                      </View>
                      <Text style={styles.cardLabel}>Year 2 Subject</Text>
                    </View>
                    <Text style={styles.cardValue}>{profile.subjectYear2}</Text>
                  </View>
                </>
              )}
              {profile.subjectYear3 && (
                <>
                  <View style={styles.cardDivider} />
                  <View style={styles.cardRow}>
                    <View style={styles.labelGroup}>
                      <View style={styles.yearBadge}>
                        <Text style={styles.yearBadgeText}>Year 3</Text>
                      </View>
                      <Text style={styles.cardLabel}>Year 3 Subject</Text>
                    </View>
                    <Text style={styles.cardValue}>{profile.subjectYear3}</Text>
                  </View>
                </>
              )}
            </View>
          </View>
        )}

        {/* Contact Details Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <MaterialCommunityIcons name="email" size={18} color="#7C3AED" />
            </View>
            <Text style={styles.sectionTitle}>Contact Details</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.labelGroup}>
                <MaterialCommunityIcons name="phone" size={16} color="#64748B" />
                <Text style={styles.cardLabel}>Phone</Text>
              </View>
              <Text style={styles.cardValue}>{profile.phone}</Text>
            </View>
            <View style={styles.cardDivider} />
            <View style={styles.cardRow}>
              <View style={styles.labelGroup}>
                <MaterialCommunityIcons name="email" size={16} color="#64748B" />
                <Text style={styles.cardLabel}>Email</Text>
              </View>
              <Text style={styles.cardValue}>{profile.gmail}</Text>
            </View>
          </View>
        </View>

        {/* Address Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <MaterialCommunityIcons name="map-marker" size={18} color="#F59E0B" />
            </View>
            <Text style={styles.sectionTitle}>Address</Text>
          </View>
          <View style={styles.addressCard}>
            <Text style={styles.addressText}>{profile.address}</Text>
          </View>
        </View>

        {/* Device Info Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <MaterialCommunityIcons name="cellphone-lock" size={18} color="#059669" />
            </View>
            <Text style={styles.sectionTitle}>Device Information</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.labelGroup}>
                <MaterialCommunityIcons name="cellphone-link" size={16} color="#64748B" />
                <Text style={styles.cardLabel}>Bound Device</Text>
              </View>
              <Text style={[styles.cardValue, styles.deviceText]}>{profile.deviceUUID}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.helpBtn} onPress={handleRequestHelp}>
            <View style={styles.btnIcon}>
              <Feather name="help-circle" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.btnText}>Request Help</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <View style={styles.btnIcon}>
              <Feather name="log-out" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.btnText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Help Request Modal */}
      <Modal visible={showHelpModal} animationType="slide" transparent={true} onRequestClose={() => setShowHelpModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay} keyboardVerticalOffset={0}>
          <TouchableOpacity onPress={() => setShowHelpModal(false)} style={styles.modalBackdrop} />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Help</Text>
              <TouchableOpacity onPress={() => setShowHelpModal(false)}>
                <Feather name="x" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Describe the issue you need assistance with.</Text>
            <TextInput
              style={styles.modalTextInput}
              multiline
              numberOfLines={5}
              placeholder="Type your message here..."
              placeholderTextColor="#94A3B8"
              value={helpMessage}
              onChangeText={setHelpMessage}
              autoFocus={true}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowHelpModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSendBtn} onPress={handleSendHelp} disabled={sendingHelp || !helpMessage.trim()}>
                <Text style={styles.modalSendText}>{sendingHelp ? 'Sending...' : 'Send'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal visible={showLogoutModal} animationType="fade" transparent={true} onRequestClose={() => setShowLogoutModal(false)} presentationStyle="overFullScreen">
        <View style={styles.logoutModalOverlay}>
          <View style={styles.modalBackdropBlur} />
          <TouchableOpacity onPress={() => setShowLogoutModal(false)} style={styles.modalBackdrop} />
          <View style={styles.logoutModalContainer}>
            <View style={styles.logoutModalIcon}>
              <Feather name="log-out" size={28} color="#DC2626" />
            </View>
            <Text style={styles.logoutModalTitle}>Log Out</Text>
            <Text style={styles.logoutModalMessage}>Are you sure you want to log out of your account?</Text>
            <View style={styles.logoutModalActions}>
              <TouchableOpacity style={styles.logoutModalCancel} onPress={() => setShowLogoutModal(false)}>
                <Text style={styles.logoutModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.logoutModalConfirm} onPress={confirmLogout}>
                <Text style={styles.logoutModalConfirmText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    paddingBottom: 100,
  },

  /* Header Card - Light Professional */
  headerCard: {
    marginBottom: 24,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  headerAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#2563EB',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    zIndex: 1,
  },
  avatarWrapper: {
    position: 'relative',
    width: 88,
    height: 88,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: '#E2E8F0',
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#DBEAFE',
  },
  statusRing: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#10B981',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  headerInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerMeta: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  roleChip: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  roleChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  classChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  classChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  /* Sections */
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },

  /* Cards */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  cardValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  deviceText: {
    fontFamily: 'monospace',
    fontSize: 11,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 16,
  },
  addressText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0F172A',
    lineHeight: 22,
  },
  yearBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  yearBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  /* Action Buttons */
  actionsContainer: {
    marginTop: 28,
    gap: 12,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  btnIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  /* Help Modal */
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 40,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 16,
    lineHeight: 20,
  },
  modalTextInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  modalSendBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSendText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Logout Modal */
  logoutModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    marginHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 40,
    elevation: 10,
  },
  logoutModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoutModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  logoutModalMessage: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  logoutModalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  logoutModalCancel: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutModalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  logoutModalConfirm: {
    flex: 1,
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutModalConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBackdropBlur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  logoutModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
});