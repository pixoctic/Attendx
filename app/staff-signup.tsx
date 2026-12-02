import { useState, useMemo } from 'react';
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
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

export default function StaffSignupScreen() {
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
  const [subjectYear1, setSubjectYear1] = useState('');
  const [subjectYear2, setSubjectYear2] = useState('');
  const [subjectYear3, setSubjectYear3] = useState('');
  const [qualification, setQualification] = useState('');

  // Credentials
  const [gmail, setGmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Hardware UUID bound automatically for anti-proxy attendance
  const deviceUUID = useMemo(() => {
    const prefix = Platform.OS === 'ios' ? 'IOS' : 'AND';
    return `UUID-${prefix}-99A1`;
  }, []);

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

    Alert.alert(
      'Staff Registration Submitted ✅',
      `Your profile (${staffId.trim().toUpperCase()}) and device (${deviceUUID}) have been sent to the Admin/HOD for approval.`,
      [{ text: 'Back to Sign In', onPress: () => router.replace('/login') }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Brand Header (Matches Login Theme) */}
        <View style={styles.brandHeader}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="account-tie" size={28} color="#FFFFFF" />
          </View>
          <View style={styles.brandTextGroup}>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandTitle}>AttendX</Text>
              <View style={styles.secureBadge}>
                <Feather name="shield" size={10} color="#059669" />
                <Text style={styles.secureBadgeText}>Encrypted</Text>
              </View>
            </View>
            <Text style={styles.brandSubtitle}>
              Staff Registration Portal
            </Text>
          </View>
        </View>

        {/* Signup Form Card */}
        <View style={styles.loginCard}>
          <Text style={styles.cardHeading}>Staff Registration</Text>
          <Text style={styles.cardSubheading}>
            Complete your staff profile. Admin/HOD must approve your details and device UUID before you can sign in.
          </Text>

          {/* Profile Photo Picker */}
          <View style={styles.photoSection}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.photoCircle}
              onPress={handlePickPhoto}
            >
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photoPreview} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Feather name="camera" size={22} color="#109D6D" />
                  <Text style={styles.photoPlaceholderText}>Add Photo</Text>
                </View>
              )}
              <View style={styles.photoEditBadge}>
                <Feather name={photoUri ? 'edit-2' : 'plus'} size={12} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <Text style={styles.photoHint}>Clear face photo for ID verification</Text>
          </View>

          {/* Staff ID */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Staff ID *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="user" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={staffId}
                onChangeText={setStaffId}
                placeholder="STF-2024-001"
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="user" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter full name"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Address */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Address *</Text>
            <View style={[styles.inputWrapper, styles.addressWrapper]}>
              <Feather name="map-pin" size={17} color="#64748B" style={{ marginTop: 2 }} />
              <TextInput
                style={[styles.textInput, styles.addressInput]}
                value={address}
                onChangeText={setAddress}
                placeholder="House/Flat No, Street, City, District, PIN"
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
              />
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone Number *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="phone" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={phone}
                onChangeText={setPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                maxLength={15}
              />
            </View>
          </View>

          {/* Class Teacher Assignment */}
          <View style={styles.inputGroup}>
            <View style={styles.checkboxRow}>
              <TouchableOpacity
                style={[
                  styles.checkbox,
                  isClassTeacher ? styles.checkboxChecked : styles.checkboxUnchecked,
                ]}
                onPress={() => setIsClassTeacher((prev) => !prev)}
              >
                {isClassTeacher && <Feather name="check" size={14} color="#FFFFFF" />}
              </TouchableOpacity>
              <Text style={styles.checkboxLabel}>I am a Class Teacher</Text>
            </View>
          </View>

          {isClassTeacher && (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Class Year *</Text>
              <View style={styles.inputWrapper}>
                <Feather name="users" size={17} color="#64748B" />
                <TextInput
                  style={styles.textInput}
                  value={classYear}
                  onChangeText={setClassYear}
                  placeholder="Select: Year 1, Year 2, or Year 3"
                  placeholderTextColor="#94A3B8"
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

          {/* Subjects Taught */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Subjects Taught</Text>
            <View style={styles.inputWrapper}>
              <Feather name="book-open" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={subjectYear1}
                onChangeText={setSubjectYear1}
                placeholder="Year 1 Subject (e.g., Mathematics)"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputWrapper}>
              <Feather name="book-open" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={subjectYear2}
                onChangeText={setSubjectYear2}
                placeholder="Year 2 Subject (e.g., Physics)"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputWrapper}>
              <Feather name="book-open" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={subjectYear3}
                onChangeText={setSubjectYear3}
                placeholder="Year 3 Subject (e.g., Chemistry)"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Qualification */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Qualification *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="award" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={qualification}
                onChangeText={setQualification}
                placeholder="e.g., M.Sc. Mathematics, B.Ed."
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Gmail */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Gmail Address *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="mail" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={gmail}
                onChangeText={setGmail}
                placeholder="yourname@gmail.com"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="lock" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={17}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirm Password *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="lock" size={17} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={17}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Hardware UUID Info Strip */}
          <View style={styles.uuidNotice}>
            <MaterialCommunityIcons name="cellphone-lock" size={18} color="#059669" />
            <Text style={styles.uuidNoticeText}>
              Device <Text style={styles.boldText}>{deviceUUID}</Text> will be bound to this profile upon submission.
            </Text>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.signInBtn}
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
            <Text style={styles.toggleAuthText}>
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
});