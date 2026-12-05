import { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useTheme, getColors } from '../lib/ThemeContext';
import { getDeviceId } from '../lib/deviceId';

export default function StaffSignupScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(colors.bg);
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
    }
  }, [isDark, colors.bg]);
  // Profile Photo
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  // Personal & Contact Details
  const [fullName, setFullName] = useState('');
  const [staffId, setStaffId] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  // Professional Details
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [classYear, setClassYear] = useState('');

  // Semester-based Subject Assignment (3 Years × 2 Semesters = 6 Semesters)
  const [semesterSubjects, setSemesterSubjects] = useState<Record<string, string>>({
    '1-1': '', '1-2': '',
    '2-1': '', '2-2': '',
    '3-1': '', '3-2': '',
  });
  const [qualification, setQualification] = useState('');

  // Credentials
  const [gmail, setGmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Hardware UUID bound automatically for anti-proxy attendance
  const [deviceUUID, setDeviceUUID] = useState<string>('');

  useEffect(() => {
    getDeviceId().then(setDeviceUUID);
  }, []);

  // Semester Configuration
  const SEMESTERS = [
    { year: 1, semester: 1, key: '1-1', label: 'Year 1 - Semester 1' },
    { year: 1, semester: 2, key: '1-2', label: 'Year 1 - Semester 2' },
    { year: 2, semester: 1, key: '2-1', label: 'Year 2 - Semester 1' },
    { year: 2, semester: 2, key: '2-2', label: 'Year 2 - Semester 2' },
    { year: 3, semester: 1, key: '3-1', label: 'Year 3 - Semester 1' },
    { year: 3, semester: 2, key: '3-2', label: 'Year 3 - Semester 2' },
  ] as const;

  // Pick or Capture Profile Photo
  const handlePickPhoto = () => {
    Alert.alert('Profile Photo', 'Choose how you want to add your photo', [
      {
        text: 'Take Photo',
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission Needed', 'Camera permission is required to take a photo.');
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
          });
          if (!result.canceled && result.assets[0]?.uri) {
            setPhotoUri(result.assets[0].uri);
          }
        },
      },
      {
        text: 'Choose from Gallery',
        onPress: async () => {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission Needed', 'Gallery access is required to choose a photo.');
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
          });
          if (!result.canceled && result.assets[0]?.uri) {
            setPhotoUri(result.assets[0].uri);
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleRegister = () => {
    if (!photoUri) {
      Alert.alert('Photo Required', 'Please upload or capture your profile photo.');
      return;
    }
    if (!fullName.trim() || !staffId.trim()) {
      Alert.alert('Missing Details', 'Please enter your Full Name and Staff ID.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Missing Address', 'Please enter your residential address.');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Missing Phone Number', 'Please enter your phone number.');
      return;
    }
    if (!qualification.trim()) {
      Alert.alert('Missing Qualification', 'Please enter your qualification.');
      return;
    }
    if (isClassTeacher && !classYear.trim()) {
      Alert.alert('Missing Class Assignment', 'Please select the year you are class teacher for.');
      return;
    }
    const cleanGmail = gmail.trim().toLowerCase();
    if (!cleanGmail || !cleanGmail.endsWith('@gmail.com')) {
      Alert.alert('Invalid Gmail', 'Please enter a valid @gmail.com address.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords Do Not Match', 'Please ensure both password fields match.');
      return;
    }

    // Collect assigned subjects for submission
    const assignedSubjects = Object.entries(semesterSubjects)
      .filter(([, subject]) => subject.trim())
      .map(([key, subject]) => {
        const sem = SEMESTERS.find(s => s.key === key);
        return sem ? `${sem.label}: ${subject.trim()}` : subject.trim();
      });

    Alert.alert(
      'Staff Registration Submitted ✅',
      `Your profile (${staffId.trim().toUpperCase()}) and device (${deviceUUID}) have been sent to the Admin/HOD for approval.${assignedSubjects.length ? `\n\nSubjects Assigned:\n${assignedSubjects.join('\n')}` : ''}`,
      [{ text: 'Back to Sign In', onPress: () => router.replace('/login') }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Brand Header (Matches Login Theme) */}
        <View style={styles.brandHeader}>
          <View style={[styles.logoBox, { backgroundColor: isDark ? '#000000' : '#0F172A', elevation: isDark ? 0 : 4, shadowColor: colors.shadow }]}>
            <MaterialCommunityIcons name="account-tie" size={28} color={isDark ? colors.accent : '#FFFFFF'} />
          </View>
          <View style={styles.brandTextGroup}>
            <View style={styles.brandTitleRow}>
              <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>AttendX</Text>
              <View style={[styles.secureBadge, { backgroundColor: isDark ? colors.successBg : '#ECFDF5', borderColor: isDark ? colors.successBorder : '#A7F3D0' }]}>
                <Feather name="shield" size={10} color={isDark ? colors.successText : '#059669'} />
                <Text style={[styles.secureBadgeText, { color: isDark ? colors.successText : '#059669' }]}>Encrypted</Text>
              </View>
            </View>
            <Text style={[styles.brandSubtitle, { color: colors.textSecondary }]}>
              Staff Registration Portal
            </Text>
          </View>
        </View>

        {/* Signup Form Card */}
        <View style={[styles.loginCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, elevation: isDark ? 0 : 3, shadowColor: colors.shadow }]}>
          <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Staff Registration</Text>
          <Text style={[styles.cardSubheading, { color: colors.textSecondary }]}>
            Complete your staff profile. Admin/HOD must approve your details and device UUID before you can sign in.
          </Text>

          {/* Profile Photo Picker */}
          <View style={styles.photoSection}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.photoCircle, { backgroundColor: colors.chipBg, borderColor: colors.accentBorder }]}
              onPress={handlePickPhoto}
            >
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photoPreview} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Feather name="camera" size={22} color={colors.accent} />
                  <Text style={[styles.photoPlaceholderText, { color: colors.accent }]}>Add Photo</Text>
                </View>
              )}
              <View style={[styles.photoEditBadge, { backgroundColor: colors.accent }]}>
                <Feather name={photoUri ? 'edit-2' : 'plus'} size={12} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <Text style={[styles.photoHint, { color: colors.textMuted }]}>Clear face photo for ID verification</Text>
          </View>

          {/* Staff ID */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Staff ID *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="user" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={staffId}
                onChangeText={setStaffId}
                placeholder="STF-2024-001"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Full Name *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="user" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter full name"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {/* Address */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Address *</Text>
            <View style={[styles.inputWrapper, styles.addressWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="map-pin" size={17} color={colors.textMuted} style={{ marginTop: 2 }} />
              <TextInput
                style={[styles.textInput, styles.addressInput, { color: colors.textPrimary }]}
                value={address}
                onChangeText={setAddress}
                placeholder="House/Flat No, Street, City, District, PIN"
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Phone Number *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="phone" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={phone}
                onChangeText={setPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                maxLength={15}
              />
            </View>
          </View>

          {/* Class Teacher Assignment */}
          <View style={styles.inputGroup}>
            <View style={[styles.checkboxRow, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <TouchableOpacity
                style={[
                  styles.checkbox,
                  isClassTeacher ? styles.checkboxChecked : styles.checkboxUnchecked,
                ]}
                onPress={() => setIsClassTeacher((prev) => !prev)}
              >
                {isClassTeacher && <Feather name="check" size={14} color="#FFFFFF" />}
              </TouchableOpacity>
              <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>I am a Class Teacher</Text>
            </View>
          </View>

          {isClassTeacher && (
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Class Year *</Text>
              <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="users" size={17} color={colors.textMuted} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={classYear}
                  onChangeText={setClassYear}
                  placeholder="Select: Year 1, Year 2, or Year 3"
                  placeholderTextColor={colors.textMuted}
                  editable={false}
                  onFocus={() => {
                    Alert.alert('Select Class Year', 'Choose the year you are class teacher for', [
                      { text: 'Year 1', onPress: () => setClassYear('Year 1') },
                      { text: 'Year 2', onPress: () => setClassYear('Year 2') },
                      { text: 'Year 3', onPress: () => setClassYear('Year 3') },
                      { text: 'Cancel', style: 'cancel' },
                    ]);
                  }}
                />
              </View>
            </View>
          )}

          {/* Subjects Taught - Semester-wise (6 Semesters: 3 Years × 2 Semesters) */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Subjects Taught <Text style={[styles.optionalText, { color: colors.textMuted }]}>(Optional)</Text></Text>
            <View style={[styles.semesterSubjectsContainer, { backgroundColor: colors.chipBg }]}>
              {SEMESTERS.map((sem) => (
                <View key={sem.key} style={[styles.semesterSubjectRow, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                  <View style={[styles.semesterLabel, { backgroundColor: colors.chipBg }]}>
                    <Text style={[styles.semesterYearText, { color: colors.textMuted }]}>Year {sem.year}</Text>
                    <Text style={[styles.semesterSemText, { color: colors.accent }]}>Sem {sem.semester}</Text>
                  </View>
                  <View style={styles.semesterInputWrapper}>
                    <Feather name="book-open" size={15} color={colors.textMuted} />
                    <TextInput
                      style={[styles.semesterTextInput, { color: colors.textPrimary }]}
                      value={semesterSubjects[sem.key]}
                      onChangeText={(text) => setSemesterSubjects((prev) => ({ ...prev, [sem.key]: text }))}
                      placeholder={`Subject`}
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="words"
                    />
                  </View>
                </View>
              ))}
            </View>
            <Text style={[styles.semesterHint, { color: colors.textMuted }]}>Assign subjects per semester. Leave blank for semesters you don&apos;t teach.</Text>
          </View>

          {/* Qualification */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Qualification *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="award" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={qualification}
                onChangeText={setQualification}
                placeholder="e.g., M.Sc. Mathematics, B.Ed."
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {/* Gmail */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Gmail Address *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="mail" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={gmail}
                onChangeText={setGmail}
                placeholder="yourname@gmail.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Password *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="lock" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={17}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Confirm Password *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="lock" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={17}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Hardware UUID Info Strip */}
          <View style={[styles.uuidNotice, { backgroundColor: isDark ? colors.successBg : '#ECFDF5', borderColor: isDark ? colors.successBorder : '#A7F3D0' }]}>
            <MaterialCommunityIcons name="cellphone-lock" size={18} color={isDark ? colors.successText : '#059669'} />
            <Text style={[styles.uuidNoticeText, { color: isDark ? colors.successText : '#065F46' }]}>
              Device <Text style={[styles.boldText, { color: isDark ? colors.successText : '#0F172A' }]}>{deviceUUID}</Text> will be bound to this profile upon submission.
            </Text>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.signInBtn, { backgroundColor: colors.accent }]}
            onPress={handleRegister}
          >
            <Text style={styles.signInBtnText}>Submit for Approval</Text>
            <Feather name="check" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Back to Login */}
          <TouchableOpacity
            style={styles.toggleAuthBtn}
            onPress={() => router.replace('/login')}
          >
            <Text style={[styles.toggleAuthText, { color: colors.accent }]}>
              Already registered? Sign in instead
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 44,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 24,
  },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  brandTextGroup: {
    flex: 1,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.6,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  secureBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 3,
  },
  loginCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  cardHeading: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSubheading: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  photoSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  photoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  photoPreview: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  photoPlaceholder: {
    alignItems: 'center',
    gap: 4,
  },
  photoPlaceholderText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  photoEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#109D6D',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoHint: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 8,
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  addressWrapper: {
    height: 82,
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  addressInput: {
    textAlignVertical: 'top',
    height: 58,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#109D6D',
    borderColor: '#109D6D',
  },
  checkboxUnchecked: {
    borderColor: '#94A3B8',
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  uuidNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  uuidNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#065F46',
    lineHeight: 16,
  },
  boldText: {
    fontWeight: '800',
    color: '#0F172A',
  },
  signInBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#109D6D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  signInBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  toggleAuthBtn: {
    marginTop: 20,
    alignItems: 'center',
  },
  toggleAuthText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  // Semester Subject Picker Styles
  optionalText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    marginLeft: 4,
  },
  semesterSubjectsContainer: {
    gap: 8,
    marginTop: 4,
  },
  semesterSubjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  semesterLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    minWidth: 90,
  },
  semesterYearText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  semesterSemText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#109D6D',
  },
  semesterInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  semesterTextInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  semesterHint: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 6,
    fontStyle: 'italic',
  },
});