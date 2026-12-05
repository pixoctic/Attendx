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
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../lib/ThemeContext';
import { getDeviceId } from '../lib/deviceId';

export default function SignupScreen() {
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
  const [userId, setUserId] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [address, setAddress] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');

  // Credentials
  const [gmail, setGmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Hardware UUID bound automatically for anti-proxy attendance
  const [deviceUUID, setDeviceUUID] = useState<string>('');

  useEffect(() => {
    getDeviceId().then(setDeviceUUID);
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

  // Auto-format DD/MM/YYYY and calculate Age
  const handleDobChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setDob(formatted);

    if (digits.length === 8) {
      const day = parseInt(digits.slice(0, 2), 10);
      const month = parseInt(digits.slice(2, 4), 10) - 1;
      const year = parseInt(digits.slice(4, 8), 10);
      const birthDate = new Date(year, month, day);
      if (!isNaN(birthDate.getTime()) && year > 1950 && year <= new Date().getFullYear()) {
        const today = new Date();
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const mDiff = today.getMonth() - birthDate.getMonth();
        if (mDiff < 0 || (mDiff === 0 && today.getDate() < birthDate.getDate())) {
          calculatedAge--;
        }
        if (calculatedAge > 0 && calculatedAge < 100) {
          setAge(String(calculatedAge));
        }
      }
    }
  };

  const handleRegister = async () => {
    if (!photoUri) {
      Alert.alert('Photo Required', 'Please upload or capture your profile photo.');
      return;
    }
    if (!fullName.trim() || !userId.trim()) {
      Alert.alert('Missing Details', 'Please enter your Full Name and ID.');
      return;
    }
    if (!dob.trim() || !age.trim()) {
      Alert.alert('Missing Birth Details', 'Please enter your Date of Birth and Age.');
      return;
    }
    if (!phone.trim() || !parentPhone.trim()) {
      Alert.alert('Missing Phone Numbers', 'Primary Phone Number and Parent Phone Number are required.');
      return;
    }
    if (!parentName.trim()) {
      Alert.alert('Missing Parent Details', 'Please enter Parent / Guardian Name.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Missing Address', 'Please enter your residential address.');
      return;
    }
    if (!bloodGroup.trim()) {
      Alert.alert('Missing Blood Group', 'Please enter your Blood Group.');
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

    const profileData = {
      photoUri,
      fullName: fullName.trim(),
      userId: userId.trim().toUpperCase(),
      dob,
      age,
      phone,
      secondaryPhone,
      parentName: parentName.trim(),
      parentPhone,
      address: address.trim(),
      bloodGroup,
      gmail: cleanGmail,
      deviceUUID,
    };
    try {
      await SecureStore.setItemAsync('student_userId', userId.trim().toUpperCase());
      await SecureStore.setItemAsync(`student_profile_${userId.trim().toUpperCase()}`, JSON.stringify(profileData));
    } catch (e) {
      console.error('Failed to save profile', e);
    }

    Alert.alert(
      'Registration Submitted ✅',
      `Your profile (${userId.trim().toUpperCase()}) and device (${deviceUUID}) have been sent to the HOD/Admin for approval.`,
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
            <MaterialCommunityIcons name="qrcode-scan" size={28} color={isDark ? colors.accent : '#FFFFFF'} />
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
              Unified Academic & Attendance Portal
            </Text>
          </View>
        </View>

        {/* Signup Form Card */}
        <View style={[styles.loginCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, elevation: isDark ? 0 : 3, shadowColor: colors.shadow }]}>
          <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Request Access</Text>
          <Text style={[styles.cardSubheading, { color: colors.textSecondary }]}>
            Complete your profile. An admin/HOD must approve your details and device UUID before you can sign in.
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

          {/* College / Department ID */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>ID (Admission / Roll / Staff ID) *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="hash" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={userId}
                onChangeText={setUserId}
                placeholder="CS-2024-19"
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
                placeholder="Noyal Shinil"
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

          {/* Primary Phone Number */}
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

          {/* Secondary Phone Number (Optional) */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Secondary Phone Number (Optional)</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="phone-call" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={secondaryPhone}
                onChangeText={setSecondaryPhone}
                placeholder="+91 91234 56789"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                maxLength={15}
              />
            </View>
          </View>

          {/* DOB & Age Row */}
          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1.4 }]}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Date of Birth *</Text>
              <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="calendar" size={17} color={colors.textMuted} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={dob}
                  onChangeText={handleDobChange}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={10}
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 0.8 }]}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Age *</Text>
              <View style={[styles.inputWrapper, { backgroundColor: colors.chipBg, borderColor: colors.inputBorder }]}>
                <Feather name="clock" size={17} color={colors.textMuted} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary, backgroundColor: colors.chipBg }]}
                  value={age}
                  editable={false}
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>
          </View>

          {/* Parent Name */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Parent / Guardian Name *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="user" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={parentName}
                onChangeText={setParentName}
                placeholder="Enter parent/guardian full name"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {/* Parent Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Parent Phone Number *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="users" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={parentPhone}
                onChangeText={setParentPhone}
                placeholder="+91 94470 12345"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                maxLength={15}
              />
            </View>
          </View>

          {/* Blood Group */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Blood Group *</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="droplet" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={bloodGroup}
                onChangeText={setBloodGroup}
                placeholder="A+, B+, O+, AB+ etc."
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                maxLength={3}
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
  inputRow: {
    flexDirection: 'row',
    gap: 12,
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