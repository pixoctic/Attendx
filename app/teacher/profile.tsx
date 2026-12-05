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
  Animated,
  Easing,
  StatusBar,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../../lib/ThemeContext';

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
  const { isDark, themeAnim, triggerTransition } = useTheme();
  const colors = getColors(isDark);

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
      <View style={[styles.centerContainer, { backgroundColor: colors.bg }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading profile...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.bg }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>No profile data found</Text>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.accent }]} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <Animated.View style={[styles.container, { backgroundColor: colors.bg }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} animated={true} backgroundColor={colors.bg} />

        {/* Top Header with Back Button & Theme Toggle */}
        <Animated.View style={[styles.topHeader, { backgroundColor: colors.bg }]}>
          <TouchableOpacity style={styles.topLeftBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Animated.Text style={[styles.topTitle, { color: colors.textPrimary }]}>Profile</Animated.Text>
          <TouchableOpacity
            style={styles.topRightBtn}
            onPress={(e) => {
              const origin = e.nativeEvent ? { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY } : { x: 0, y: 0 };
              triggerTransition(origin);
            }}
          >
            <Animated.View
              style={[
                styles.themeBtnInner,
                {
                  backgroundColor: colors.chipBg,
                  transform: [
                    { rotate: themeAnim.current.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) },
                    { scale: themeAnim.current.interpolate({ inputRange: [0, 1], outputRange: [1, 1] }) },
                  ],
                },
              ]}
            >
              <Feather name={isDark ? 'sun' : 'moon'} size={22} color={colors.textPrimary} />
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>

        <Animated.ScrollView contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]} showsVerticalScrollIndicator={false}>
          {/* Professional Header Card - Theme Aware */}
          <Animated.View
            style={[
              styles.headerCard,
              { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, shadowColor: colors.shadow, elevation: isDark ? 0 : 2 },
            ]}
          >
            <Animated.View style={[styles.headerAccent, { backgroundColor: colors.accent }]} />
            <Animated.View style={styles.headerContent}>
              <Animated.View style={styles.avatarWrapper}>
                {profile.photoUri ? (
                  <Image source={{ uri: profile.photoUri }} style={styles.avatar} />
                ) : (
                  <Animated.View
                    style={[
                      styles.avatarPlaceholder,
                      { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
                    ]}
                  >
                    <MaterialCommunityIcons name="account-tie" size={40} color={colors.accent} />
                  </Animated.View>
                )}
                <Animated.View
                  style={[
                    styles.statusRing,
                    { backgroundColor: colors.successText, borderColor: colors.cardBg },
                  ]}
                />
              </Animated.View>
              <Animated.View style={styles.headerInfo}>
                <Animated.Text style={[styles.profileName, { color: colors.textPrimary }]}>{profile.fullName}</Animated.Text>
                <Animated.View style={styles.headerMeta}>
                  <Animated.View
                    style={[
                      styles.metaChip,
                      { backgroundColor: colors.chipBg, borderColor: colors.chipBorder },
                    ]}
                  >
                    <MaterialCommunityIcons name="badge-account" size={11} color={colors.accent} />
                    <Animated.Text style={[styles.metaChipText, { color: colors.chipText }]}>{profile.staffId}</Animated.Text>
                  </Animated.View>
                </Animated.View>
                <Animated.View style={styles.chipRow}>
                  <Animated.View
                    style={[
                      styles.roleChip,
                      { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
                    ]}
                  >
                    <Animated.Text style={[styles.roleChipText, { color: colors.accent }]}>Staff</Animated.Text>
                  </Animated.View>
                  {profile.isClassTeacher && profile.classYear && (
                    <Animated.View
                      style={[
                        styles.classChip,
                        { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
                      ]}
                    >
                      <MaterialCommunityIcons name="account-school" size={11} color={colors.successText} />
                      <Animated.Text style={[styles.classChipText, { color: colors.textSecondary }]}>Class Teacher - {profile.classYear}</Animated.Text>
                    </Animated.View>
                  )}
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* Professional Details Section */}
          <Animated.View style={[styles.section, { backgroundColor: colors.bg }]}>
            <Animated.View
              style={[
                styles.sectionHeader,
                { backgroundColor: colors.bg },
              ]}
            >
              <Animated.View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <MaterialCommunityIcons name="briefcase" size={18} color={colors.accent} />
              </Animated.View>
              <Animated.Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Professional Details</Animated.Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.card,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, shadowColor: colors.shadow, elevation: isDark ? 0 : 2 },
              ]}
            >
              <Animated.View
                style={[
                  styles.cardRow,
                  { backgroundColor: colors.cardBg },
                ]}
              >
                <Animated.View style={[
                  styles.labelGroup,
                  { backgroundColor: colors.cardBg },
                ]}>
                  <MaterialCommunityIcons name="trophy" size={16} color={colors.textMuted} />
                  <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Qualification</Animated.Text>
                </Animated.View>
                <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.qualification}</Animated.Text>
              </Animated.View>
              {profile.isClassTeacher && profile.classYear && (
                <>
                  <Animated.View style={[
                    styles.cardDivider,
                    { backgroundColor: colors.divider },
                  ]} />
                  <Animated.View
                    style={[
                      styles.cardRow,
                      { backgroundColor: colors.cardBg },
                    ]}
                  >
                    <Animated.View style={[
                      styles.labelGroup,
                      { backgroundColor: colors.cardBg },
                    ]}>
                      <MaterialCommunityIcons name="account-school" size={16} color={colors.textMuted} />
                      <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Class Teacher For</Animated.Text>
                    </Animated.View>
                    <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.classYear}</Animated.Text>
                  </Animated.View>
                </>
              )}
            </Animated.View>
          </Animated.View>

          {/* Subjects Taught Section */}
          {(profile.subjectYear1 || profile.subjectYear2 || profile.subjectYear3) && (
            <Animated.View style={[styles.section, { backgroundColor: colors.bg }]}>
              <Animated.View
                style={[
                  styles.sectionHeader,
                  { backgroundColor: colors.bg },
                ]}
              >
                <Animated.View
                  style={[
                    styles.sectionIcon,
                    { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  ]}
                >
                  <MaterialCommunityIcons name="book-open-page-variant" size={18} color={colors.successText} />
                </Animated.View>
                <Animated.Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Subjects Taught</Animated.Text>
              </Animated.View>
              <Animated.View
                style={[
                  styles.card,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, shadowColor: colors.shadow },
                ]}
              >
                {profile.subjectYear1 && (
                  <Animated.View
                    style={[
                      styles.cardRow,
                      { backgroundColor: colors.cardBg },
                    ]}
                  >
                    <Animated.View style={[
                      styles.labelGroup,
                      { backgroundColor: colors.cardBg },
                    ]}>
                      <Animated.View style={[styles.yearBadge, { backgroundColor: colors.chipBg }]}>
                        <Animated.Text style={[styles.yearBadgeText, { color: colors.textMuted }]}>Year 1</Animated.Text>
                      </Animated.View>
                      <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Year 1 Subject</Animated.Text>
                    </Animated.View>
                    <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.subjectYear1}</Animated.Text>
                  </Animated.View>
                )}
                {profile.subjectYear2 && (
                  <>
                    <Animated.View style={[
                      styles.cardDivider,
                      { backgroundColor: colors.divider },
                    ]} />
                    <Animated.View
                      style={[
                        styles.cardRow,
                        { backgroundColor: colors.cardBg },
                      ]}
                    >
                      <Animated.View style={[
                        styles.labelGroup,
                        { backgroundColor: colors.cardBg },
                      ]}>
                        <Animated.View style={[styles.yearBadge, { backgroundColor: colors.chipBg }]}>
                          <Animated.Text style={[styles.yearBadgeText, { color: colors.textMuted }]}>Year 2</Animated.Text>
                        </Animated.View>
                        <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Year 2 Subject</Animated.Text>
                      </Animated.View>
                      <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.subjectYear2}</Animated.Text>
                    </Animated.View>
                  </>
                )}
                {profile.subjectYear3 && (
                  <>
                    <Animated.View style={[
                      styles.cardDivider,
                      { backgroundColor: colors.divider },
                    ]} />
                    <Animated.View
                      style={[
                        styles.cardRow,
                        { backgroundColor: colors.cardBg },
                      ]}
                    >
                      <Animated.View style={[
                        styles.labelGroup,
                        { backgroundColor: colors.cardBg },
                      ]}>
                        <Animated.View style={[styles.yearBadge, { backgroundColor: colors.chipBg }]}>
                          <Animated.Text style={[styles.yearBadgeText, { color: colors.textMuted }]}>Year 3</Animated.Text>
                        </Animated.View>
                        <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Year 3 Subject</Animated.Text>
                      </Animated.View>
                      <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.subjectYear3}</Animated.Text>
                    </Animated.View>
                  </>
                )}
              </Animated.View>
            </Animated.View>
          )}

          {/* Contact Details Section */}
          <Animated.View style={[styles.section, { backgroundColor: colors.bg }]}>
            <Animated.View
              style={[
                styles.sectionHeader,
                { backgroundColor: colors.bg },
              ]}
            >
              <Animated.View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <MaterialCommunityIcons name="email" size={18} color={colors.successText} />
              </Animated.View>
              <Animated.Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Contact Details</Animated.Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.card,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, shadowColor: colors.shadow, elevation: isDark ? 0 : 2 },
              ]}
            >
              <Animated.View
                style={[
                  styles.cardRow,
                  { backgroundColor: colors.cardBg },
                ]}
              >
                <Animated.View style={[
                  styles.labelGroup,
                  { backgroundColor: colors.cardBg },
                ]}>
                  <MaterialCommunityIcons name="phone" size={16} color={colors.textMuted} />
                  <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Phone</Animated.Text>
                </Animated.View>
                <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.phone}</Animated.Text>
              </Animated.View>
              <Animated.View style={[
                styles.cardDivider,
                { backgroundColor: colors.divider },
              ]} />
              <Animated.View
                style={[
                  styles.cardRow,
                  { backgroundColor: colors.cardBg },
                ]}
              >
                <Animated.View style={[
                  styles.labelGroup,
                  { backgroundColor: colors.cardBg },
                ]}>
                  <MaterialCommunityIcons name="email" size={16} color={colors.textMuted} />
                  <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Email</Animated.Text>
                </Animated.View>
                <Animated.Text style={[styles.cardValue, { color: colors.textPrimary }]}>{profile.gmail}</Animated.Text>
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* Address Section */}
          <Animated.View style={[styles.section, { backgroundColor: colors.bg }]}>
            <Animated.View
              style={[
                styles.sectionHeader,
                { backgroundColor: colors.bg },
              ]}
            >
              <Animated.View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <MaterialCommunityIcons name="map-marker" size={18} color={colors.successText} />
              </Animated.View>
              <Animated.Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Address</Animated.Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.addressCard,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, shadowColor: colors.shadow, elevation: isDark ? 0 : 2 },
              ]}
            >
              <Animated.Text style={[styles.addressText, { color: colors.textPrimary }]}>{profile.address}</Animated.Text>
            </Animated.View>
          </Animated.View>

          {/* Device Info Section */}
          <Animated.View style={[styles.section, { backgroundColor: colors.bg }]}>
            <Animated.View
              style={[
                styles.sectionHeader,
                { backgroundColor: colors.bg },
              ]}
            >
              <Animated.View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
              >
                <MaterialCommunityIcons name="cellphone-lock" size={18} color={colors.successText} />
              </Animated.View>
              <Animated.Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Device Information</Animated.Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.card,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, shadowColor: colors.shadow, elevation: isDark ? 0 : 2 },
              ]}
            >
              <Animated.View
                style={[
                  styles.cardRow,
                  { backgroundColor: colors.cardBg },
                ]}
              >
                <Animated.View style={[
                  styles.labelGroup,
                  { backgroundColor: colors.cardBg },
                ]}>
                  <MaterialCommunityIcons name="cellphone-link" size={16} color={colors.textMuted} />
                  <Animated.Text style={[styles.cardLabel, { color: colors.textSecondary }]}>Bound Device</Animated.Text>
                </Animated.View>
                <Animated.Text style={[
                  styles.cardValue,
                  styles.deviceText,
                  { color: colors.textPrimary },
                ]}>{profile.deviceUUID}</Animated.Text>
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* Action Buttons */}
          <Animated.View style={[
            styles.actionsContainer,
            { backgroundColor: colors.bg, borderTopColor: colors.divider },
          ]}>
            <TouchableOpacity style={[styles.helpBtn, { backgroundColor: '#2563EB', elevation: isDark ? 0 : 4 }]} onPress={handleRequestHelp}>
              <View style={styles.btnIcon}>
                <Feather name="help-circle" size={18} color="#FFFFFF" />
              </View>
              <Text style={styles.btnText}>Request Help</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.logoutBtn, { backgroundColor: '#DC2626', elevation: isDark ? 0 : 4 }]} onPress={handleLogout}>
              <View style={styles.btnIcon}>
                <Feather name="log-out" size={18} color="#FFFFFF" />
              </View>
              <Text style={styles.btnText}>Logout</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.ScrollView>

        {/* Help Request Modal */}
        <Modal visible={showHelpModal} animationType="slide" transparent={true} onRequestClose={() => setShowHelpModal(false)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.modalOverlay, { backgroundColor: colors.overlay }]} keyboardVerticalOffset={0}>
            <TouchableOpacity onPress={() => setShowHelpModal(false)} style={styles.modalBackdrop} />
            <Animated.View style={[
              styles.modalContainer,
              { backgroundColor: colors.modalBg, borderWidth: 1, borderColor: colors.cardBorder, elevation: isDark ? 0 : 10 },
            ]}>
              <Animated.View style={[
                styles.modalHeader,
                { backgroundColor: colors.modalBg },
              ]}>
                <Animated.Text style={[styles.modalTitle, { color: colors.modalText }]}>Request Help</Animated.Text>
                <TouchableOpacity onPress={() => setShowHelpModal(false)}>
                  <Feather name="x" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </Animated.View>
              <Animated.Text style={[styles.modalSubtitle, { color: colors.modalSubtext }]}>Describe the issue you need assistance with.</Animated.Text>
              <TextInput
                style={[
                  styles.modalTextInput,
                  { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.modalText },
                ]}
                multiline
                numberOfLines={5}
                placeholder="Type your message here..."
                placeholderTextColor={colors.textMuted}
                value={helpMessage}
                onChangeText={setHelpMessage}
                autoFocus={true}
              />
              <Animated.View style={[
                styles.modalActions,
                { backgroundColor: colors.modalBg },
              ]}>
                <TouchableOpacity style={[styles.modalCancelBtn, { backgroundColor: colors.chipBg }]} onPress={() => setShowHelpModal(false)}>
                  <Text style={[styles.modalCancelText, { color: colors.chipText }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalSendBtn, { backgroundColor: '#2563EB' }]} onPress={handleSendHelp} disabled={sendingHelp || !helpMessage.trim()}>
                  <Text style={styles.modalSendText}>{sendingHelp ? 'Sending...' : 'Send'}</Text>
                </TouchableOpacity>
              </Animated.View>
            </Animated.View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Logout Confirmation Modal */}
        <Modal
          visible={showLogoutModal}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowLogoutModal(false)}
          presentationStyle="overFullScreen"
        >
          <View style={[styles.logoutModalOverlay, { backgroundColor: colors.overlay }]}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setShowLogoutModal(false)}
              style={styles.modalBackdrop}
            />

            <View
              style={[
                styles.logoutModalContainer,
                {
                  backgroundColor: colors.modalBg,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  elevation: isDark ? 0 : 10,
                },
              ]}
            >
              <View
                style={[
                  styles.logoutModalIcon,
                  {
                    backgroundColor: colors.dangerBg,
                    borderWidth: 1,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <Feather name="log-out" size={26} color="#EF4444" />
              </View>

              <Text style={[styles.logoutModalTitle, { color: colors.modalText }]}>
                Log Out
              </Text>
              <Text style={[styles.logoutModalMessage, { color: colors.modalSubtext }]}>
                Are you sure you want to log out of your account?
              </Text>

              <View style={styles.logoutModalActions}>
                <TouchableOpacity
                  style={[
                    styles.logoutModalCancel,
                    {
                      backgroundColor: colors.chipBg,
                      borderWidth: 1,
                      borderColor: colors.chipBorder,
                    },
                  ]}
                  onPress={() => setShowLogoutModal(false)}
                >
                  <Text style={[styles.logoutModalCancelText, { color: colors.chipText }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.logoutModalConfirm, { backgroundColor: colors.dangerBtn }]}
                  onPress={confirmLogout}
                >
                  <Text style={styles.logoutModalConfirmText}>Log Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    marginBottom: 16,
  },
  backBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  /* Main Container */
  container: {
    flex: 1,
  },

  /* Top Header with Back Button & Theme Toggle */
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    zIndex: 10,
  },
  topLeftBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  topRightBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeBtnInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    paddingBottom: 100,
  },

  /* Header Card */
  headerCard: {
    marginBottom: 24,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 24,
    borderWidth: 1,
  },
  headerAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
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
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  statusRing: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 3,
  },
  headerInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  roleChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  classChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  classChipText: {
    fontSize: 11,
    fontWeight: '800',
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },

  /* Cards */
  card: {
    borderRadius: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  addressCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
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
  },
  cardValue: {
    fontSize: 13,
    fontWeight: '600',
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
    marginHorizontal: 16,
  },
  addressText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 22,
  },
  yearBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  yearBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  /* Action Buttons */
  actionsContainer: {
    marginTop: 28,
    gap: 12,
    paddingTop: 20,
    borderTopWidth: 1,
  },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 12,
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
    paddingVertical: 16,
    borderRadius: 12,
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
  },
  modalContainer: {
    borderRadius: 20,
    padding: 24,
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
  },
  modalSubtitle: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  modalTextInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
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
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
  modalSendBtn: {
    flex: 1,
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
    borderRadius: 24,
    padding: 28,
    marginHorizontal: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 40,
    elevation: 10,
  },
  logoutModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoutModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  logoutModalMessage: {
    fontSize: 15,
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
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutModalCancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
  logoutModalConfirm: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutModalConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
});