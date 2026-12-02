import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

export default function RegisterChoiceScreen() {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Brand Header */}
        <View style={styles.brandHeader}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="account-plus" size={28} color="#FFFFFF" />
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
              Register Your Account
            </Text>
          </View>
        </View>

        {/* Choice Cards */}
        <View style={styles.loginCard}>
          <Text style={styles.cardHeading}>Who are you registering for?</Text>
          <Text style={styles.cardSubheading}>
            Select your role to continue with the appropriate registration form.
          </Text>

          {/* Student Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.choiceCard}
            onPress={() => router.push('/signup')}
          >
            <View style={styles.choiceIconBox}>
              <MaterialCommunityIcons name="account-school" size={32} color="#109D6D" />
            </View>
            <View style={styles.choiceTextGroup}>
              <Text style={styles.choiceTitle}>Student</Text>
              <Text style={styles.choiceDescription}>
                Register as a student with personal details, academic ID, and contact information.
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color="#94A3B8" />
          </TouchableOpacity>

          {/* Staff Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.choiceCard}
            onPress={() => router.push('/staff-signup')}
          >
            <View style={styles.choiceIconBox}>
              <MaterialCommunityIcons name="account-tie" size={32} color="#2563EB" />
            </View>
            <View style={styles.choiceTextGroup}>
              <Text style={styles.choiceTitle}>Staff</Text>
              <Text style={styles.choiceDescription}>
                Register as faculty with professional details, qualifications, subjects, and class assignments.
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color="#94A3B8" />
          </TouchableOpacity>

          {/* Back to Login */}
          <TouchableOpacity
            style={styles.toggleAuthBtn}
            onPress={() => router.replace('/login')}
          >
            <Text style={styles.toggleAuthText}>
              ← Back to Sign In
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
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  choiceIconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  choiceTextGroup: {
    flex: 1,
  },
  choiceTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  choiceDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  toggleAuthBtn: {
    marginTop: 24,
    alignItems: 'center',
  },
  toggleAuthText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
});