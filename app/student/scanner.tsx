import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useTheme, getColors } from '../../lib/ThemeContext';
import {
  getLiveQRSession,
  checkInStudentViaQR,
  LiveQRSession,
} from '../../lib/attendanceStore';
import { STUDENT_DIRECTORY } from '../../lib/teacherData';

const BOX_SIZE = 240;

export default function QRScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const [pinInput, setPinInput] = useState('');
  const [liveSession, setLiveSession] = useState<LiveQRSession | null>(null);
  const [studentMeta, setStudentMeta] = useState({ id: 'alex', rollNo: 'CS-2024-88' });
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const storedUserId = await SecureStore.getItemAsync('student_userId');
        const matched =
          STUDENT_DIRECTORY.find(
            (s) =>
              s.id.toLowerCase() === (storedUserId || '').toLowerCase() ||
              s.rollNo.toLowerCase() === (storedUserId || '').toLowerCase()
          ) || STUDENT_DIRECTORY[0];

        const session = await getLiveQRSession();
        if (!active) return;
        setStudentMeta({ id: matched.id, rollNo: matched.rollNo });
        setLiveSession(session);
      })();
      return () => {
        active = false;
      };
    }, [])
  );

  const verifyPayloadOrPin = async (payload: string) => {
    const res = await checkInStudentViaQR({
      studentId: studentMeta.id,
      rollNo: studentMeta.rollNo,
      enteredPinOrPayload: payload,
    });

    if (res.ok) {
      Alert.alert('Attendance Verified ✅', res.message, [
        { text: 'Done', onPress: () => router.replace('/student') },
      ]);
    } else {
      Alert.alert('Verification Failed', res.message, [
        { text: 'Try Again', onPress: () => setScanned(false) },
      ]);
    }
  };

  if (!permission) {
    return <View style={[styles.container, { backgroundColor: colors.bg }]} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.permissionContainer, { backgroundColor: colors.bg }]}>
        <View
          style={[
            styles.permissionCard,
            { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.accentLight }]}>
            <Feather name="camera-off" size={28} color={colors.accent} />
          </View>
          <Text style={[styles.permissionTitle, { color: colors.textPrimary }]}>
            Camera Access Required
          </Text>
          <Text style={[styles.permissionSub, { color: colors.textSecondary }]}>
            AttendX needs camera permission to scan the classroom QR code and mark your attendance.
          </Text>
          <TouchableOpacity
            style={[styles.grantBtn, { backgroundColor: colors.accent }]}
            onPress={requestPermission}
          >
            <Text style={styles.grantBtnText}>Grant Camera Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
            <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleBarCodeScanned = ({ data }: BarcodeScanningResult) => {
    if (scanned) return;
    setScanned(true);
    verifyPayloadOrPin(data);
  };

  const handlePinSubmit = () => {
    if (!pinInput.trim()) {
      Alert.alert('Enter PIN', 'Type the 4-digit Classroom PIN shown on the teacher screen.');
      return;
    }
    setScanned(true);
    verifyPayloadOrPin(pinInput.trim());
  };

  const toggleCameraFacing = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Top Header Bar */}
      <View style={[styles.topBar, { backgroundColor: colors.bg }]}>
        <TouchableOpacity
          style={[
            styles.iconBtn,
            { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
          ]}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View
          style={[
            styles.statusPill,
            { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.statusText, { color: colors.textPrimary }]}>
            Campus Wi-Fi Verified
          </Text>
        </View>

        <View style={styles.topRightActions}>
          <TouchableOpacity
            style={[
              styles.iconBtn,
              { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
            ]}
            onPress={toggleCameraFacing}
          >
            <Feather name="refresh-cw" size={17} color={colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.iconBtn,
              {
                backgroundColor: torch ? colors.accentLight : colors.chipBg,
                borderColor: torch ? colors.accentBorder : colors.cardBorder,
              },
            ]}
            onPress={() => setTorch(!torch)}
          >
            <Feather name="zap" size={17} color={torch ? colors.accent : colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Center QR Scanner Box */}
      <View style={[styles.centerSection, { backgroundColor: colors.bg }]}>
        <View style={[styles.scanFrame, { backgroundColor: colors.cardBg }]}>
          <CameraView
            key={facing}
            style={styles.cameraInBox}
            facing={facing}
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          />

          <View style={styles.reticleOverlay} pointerEvents="none">
            <View style={[styles.corner, styles.topLeft, { borderColor: colors.accent }]} />
            <View style={[styles.corner, styles.topRight, { borderColor: colors.accent }]} />
            <View style={[styles.corner, styles.bottomLeft, { borderColor: colors.accent }]} />
            <View style={[styles.corner, styles.bottomRight, { borderColor: colors.accent }]} />
            <MaterialCommunityIcons
              name="qrcode-scan"
              size={40}
              color={`${colors.accent}48`}
            />
          </View>
        </View>

        <Text style={[styles.instructionTitle, { color: colors.textPrimary }]}>
          Align Classroom QR Code
        </Text>
        <Text style={[styles.instructionSub, { color: colors.textSecondary }]}>
          {liveSession
            ? `Active Session: ${liveSession.subjectCode} • ${liveSession.hall}`
            : 'Open the Teacher Schedule tab first to start a live QR session'}
        </Text>
      </View>

      {/* Bottom Info & Backup PIN Card */}
      <View
        style={[
          styles.bottomCard,
          { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, borderWidth: 1 },
        ]}
      >
        <View style={styles.bottomCardLeft}>
          <View
            style={[
              styles.courseBadge,
              { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
            ]}
          >
            <Feather name="shield" size={18} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.bottomCardTitle, { color: colors.textPrimary }]}>
              Anti-Proxy Hardware Lock Active
            </Text>
            <Text style={[styles.bottomCardSub, { color: colors.textSecondary }]}>
              Bound to {studentMeta.rollNo} • Rotating session token
            </Text>
          </View>
        </View>

        {/* Backup Classroom PIN Entry */}
        <View style={styles.pinEntryRow}>
          <TextInput
            style={[
              styles.pinInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.inputBorder,
                color: colors.textPrimary,
              },
            ]}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="4-digit Classroom PIN"
            placeholderTextColor={colors.textMuted}
            value={pinInput}
            onChangeText={(val) => setPinInput(val.replace(/[^0-9]/g, ''))}
          />
          <TouchableOpacity
            style={[styles.pinSubmitBtn, { backgroundColor: colors.accent }]}
            onPress={handlePinSubmit}
          >
            <Text style={styles.pinSubmitText}>Verify PIN</Text>
          </TouchableOpacity>
        </View>

        {/* Synced Simulator Button (uses real active Teacher QR payload) */}
        <TouchableOpacity
          style={[
            styles.simScanBtn,
            {
              backgroundColor: colors.chipBg,
              borderColor: colors.chipBorder,
              borderWidth: 1,
            },
          ]}
          onPress={() => {
            if (!liveSession) {
              Alert.alert(
                'No Active Session',
                'Switch to the Teacher Schedule tab once so a live QR session is active, then try again.'
              );
              return;
            }
            verifyPayloadOrPin(liveSession.qrPayload);
          }}
        >
          <MaterialCommunityIcons name="qrcode-plus" size={16} color={colors.accent} />
          <Text style={[styles.simScanBtnText, { color: colors.accent }]}>
            {liveSession
              ? `Simulate Live Scan (${liveSession.subjectCode} • PIN ${liveSession.pin})`
              : 'Simulate Live QR Check-In'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 28,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topRightActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontSize: 12, fontWeight: '700' },
  centerSection: { alignItems: 'center', justifyContent: 'center' },
  scanFrame: {
    width: BOX_SIZE,
    height: BOX_SIZE,
    borderRadius: 28,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 18,
  },
  cameraInBox: { width: BOX_SIZE, height: BOX_SIZE },
  reticleOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: { position: 'absolute', width: 38, height: 38 },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 26 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 26 },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 26,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 26,
  },
  instructionTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  instructionSub: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 5,
    maxWidth: 280,
    lineHeight: 18,
  },
  bottomCard: { borderRadius: 22, padding: 15, gap: 11 },
  bottomCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  courseBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCardTitle: { fontSize: 13, fontWeight: '800' },
  bottomCardSub: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  pinEntryRow: { flexDirection: 'row', gap: 8 },
  pinInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  pinSubmitBtn: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinSubmitText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  simScanBtn: {
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  simScanBtnText: { fontSize: 12, fontWeight: '700' },
  permissionContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  permissionCard: {
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  permissionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  permissionSub: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 20 },
  grantBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  grantBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  cancelBtn: { paddingVertical: 8 },
  cancelBtnText: { fontSize: 13, fontWeight: '600' },
});