import { useState, useEffect } from 'react';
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
  StatusBar,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../lib/ThemeContext';
import { getDeviceId } from '../lib/deviceId';

export default function LoginScreen() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(colors.bg);
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
    }
  }, [isDark, colors.bg]);
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    const parsedEmail = email.trim().toLowerCase();

    if (!parsedEmail) {
      Alert.alert('Missing Email', 'Please enter your email to continue.');
      return;
    }

    // Test accounts - auto login without password + create dummy profiles
    if (parsedEmail === 'alex' || parsedEmail === 'alex@student.edu') {
      await createStudentDummyProfile();
      router.replace('/student');
      return;
    }
    if (parsedEmail === 'henderson' || parsedEmail === 'henderson@faculty.edu') {
      await createStaffDummyProfile();
      router.replace('/teacher');
      return;
    }
    if (parsedEmail === 'root' || parsedEmail === 'root@admin.edu') {
      router.replace('/admin');
      return;
    }

    // Auto-route based on email keyword for the demo
    if (parsedEmail.includes('faculty') || parsedEmail.includes('teacher')) {
      router.replace('/teacher');
    } else if (parsedEmail.includes('admin')) {
      router.replace('/admin');
    } else {
      // Default to student portal
      router.replace('/student');
    }
  };

  const createStudentDummyProfile = async () => {
    const deviceUUID = await getDeviceId();
    const studentProfile = {
      photoUri: null,
      fullName: 'Alex Johnson',
      userId: 'CS-2024-88',
      dob: '15/03/2004',
      age: '21',
      phone: '+91 98765 43210',
      secondaryPhone: '+91 91234 56789',
      parentName: 'Robert Johnson',
      parentPhone: '+91 94470 12345',
      address: '123 College Street, University District, Tech City - 560001',
      bloodGroup: 'B+',
      gmail: 'alex@student.edu',
      deviceUUID,
    };
    try {
      await SecureStore.setItemAsync('student_userId', 'CS-2024-88');
      await SecureStore.setItemAsync('student_profile_CS-2024-88', JSON.stringify(studentProfile));
    } catch (e) {
      console.error('Failed to create student dummy profile', e);
    }
  };

  const createStaffDummyProfile = async () => {
    const deviceUUID = await getDeviceId();
    const staffProfile = {
      photoUri: null,
      fullName: 'Prof. Dr. Henderson',
      staffId: 'FAC-104',
      address: '45 Faculty Quarters, Campus Road, University City - 560010',
      phone: '+91 99887 76655',
      isClassTeacher: true,
      classYear: 'Year 2',
      subjectYear1: 'Data Structures & Algorithms',
      subjectYear2: 'Operating Systems',
      subjectYear3: 'Computer Networks',
      qualification: 'Ph.D. Computer Science, M.Tech CSE',
      gmail: 'henderson@faculty.edu',
      deviceUUID,
    };
    try {
      await SecureStore.setItemAsync('staff_staffId', 'FAC-104');
      await SecureStore.setItemAsync('staff_profile_FAC-104', JSON.stringify(staffProfile));
    } catch (e) {
      console.error('Failed to create staff dummy profile', e);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.bg }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Brand Header */}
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

        {/* Auth Form Card */}
        <View style={[styles.loginCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, elevation: isDark ? 0 : 3, shadowColor: colors.shadow }]}>
          <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Sign In</Text>
          <Text style={[styles.cardSubheading, { color: colors.textSecondary }]}>
            Enter your email to access your dashboard. Your role is assigned automatically.
          </Text>

          {/* === COMMON FIELDS (EMAIL & PASSWORD) === */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Email Address</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="mail" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={email}
                onChangeText={setEmail}
                placeholder="alex@student.edu"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Password</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
              <Feather name="lock" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {/* Action Button */}
          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.signInBtn, { backgroundColor: colors.accent }]}
            onPress={handleLogin}
          >
            <Text style={styles.signInBtnText}>Secure Sign In</Text>
            <Feather name="arrow-right" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Navigate to Register Choice */}
          <TouchableOpacity
            style={styles.toggleAuthBtn}
            onPress={() => router.push('/register-choice')}
          >
            <Text style={[styles.toggleAuthText, { color: colors.accent }]}>
              Don&apos;t have an account? Register
            </Text>
          </TouchableOpacity>
        </View>

        {/* Helper text for testing */}
        <View style={[styles.helperBox, { backgroundColor: colors.chipBg, borderColor: colors.cardBorder }]}>
            <Text style={[styles.helperTitle, { color: colors.textSecondary }]}>Demo Routing Guide:</Text>
            <Text style={[styles.helperText, { color: colors.textMuted }]}>
              • Type <Text style={[styles.boldText, { color: colors.textPrimary }]}>alex@student.edu</Text> for Student Portal
            </Text>
            <Text style={[styles.helperText, { color: colors.textMuted }]}>
              • Type <Text style={[styles.boldText, { color: colors.textPrimary }]}>henderson@faculty.edu</Text> for Teacher Portal
            </Text>
            <Text style={[styles.helperText, { color: colors.textMuted }]}>
              • Type <Text style={[styles.boldText, { color: colors.textPrimary }]}>root@admin.edu</Text> for Admin Portal
            </Text>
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
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 32,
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
    marginBottom: 24,
    lineHeight: 18,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    marginBottom: 16,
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
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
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
    marginTop: 8,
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
  helperBox: {
    marginTop: 32,
    backgroundColor: '#F1F5F9',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  helperTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  boldText: {
    fontWeight: '800',
    color: '#0F172A',
  },
});