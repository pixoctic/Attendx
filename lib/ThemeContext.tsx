import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';

const THEME_STORAGE_KEY = 'attendx_theme_mode';

export interface ThemeColors {
  bg: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentLight: string;
  accentBorder: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  divider: string;
  shadow: string;
  overlay: string;
  modalBg: string;
  modalText: string;
  modalSubtext: string;
  modalBackdrop: string;
  inputBg: string;
  inputBorder: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
  successBg: string;
  successBorder: string;
  successText: string;
  primaryBtn: string;
  dangerBtn: string;
}

export function getColors(isDark: boolean): ThemeColors {
  if (isDark) {
    return {
      bg: '#000000',
      cardBg: '#0C0C0E',
      cardBorder: '#1F1F24',
      textPrimary: '#FFFFFF',
      textSecondary: '#A1A1AA',
      textMuted: '#71717A',
      accent: '#3B82F6',
      accentLight: '#0C1A36',
      accentBorder: '#1D4ED8',
      chipBg: '#141417',
      chipBorder: '#27272A',
      chipText: '#E4E4E7',
      divider: '#1C1C21',
      shadow: '#000000',
      overlay: 'rgba(0, 0, 0, 0.82)',
      modalBg: '#0E0E11',
      modalText: '#FFFFFF',
      modalSubtext: '#A1A1AA',
      modalBackdrop: 'rgba(0, 0, 0, 0.82)',
      inputBg: '#0A0A0C',
      inputBorder: '#27272A',
      dangerBg: '#1C0A0D',
      dangerBorder: '#7F1D1D',
      dangerText: '#F87171',
      successBg: '#071A12',
      successBorder: '#065F46',
      successText: '#34D399',
      primaryBtn: '#2563EB',
      dangerBtn: '#DC2626',
    };
  }

  return {
    bg: '#F8FAFC',
    cardBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    accent: '#2563EB',
    accentLight: '#EFF6FF',
    accentBorder: '#BFDBFE',
    chipBg: '#F1F5F9',
    chipBorder: '#CBD5E1',
    chipText: '#334155',
    divider: '#E2E8F0',
    shadow: '#0F172A',
    overlay: 'rgba(15, 23, 42, 0.55)',
    modalBg: '#FFFFFF',
    modalText: '#0F172A',
    modalSubtext: '#64748B',
    modalBackdrop: 'rgba(15, 23, 42, 0.55)',
    inputBg: '#F8FAFC',
    inputBorder: '#CBD5E1',
    dangerBg: '#FEF2F2',
    dangerBorder: '#FECACA',
    dangerText: '#EF4444',
    successBg: '#ECFDF5',
    successBorder: '#A7F3D0',
    successText: '#059669',
    primaryBtn: '#2563EB',
    dangerBtn: '#DC2626',
  };
}

interface OriginPoint {
  x: number;
  y: number;
}

interface ThemeContextValue {
  isDark: boolean;
  isTransitioning: boolean;
  themeAnim: React.MutableRefObject<Animated.Value>;
  transitionAnim: React.MutableRefObject<Animated.Value>;
  transitionProgress: React.MutableRefObject<Animated.Value>;
  screenWidth: number;
  screenHeight: number;
  triggerTransition: (origin?: OriginPoint) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();

  const [isDark, setIsDark] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [targetDark, setTargetDark] = useState(false);
  const [origin, setOrigin] = useState<OriginPoint>({ x: width - 38, y: 72 });

  // Rotates the sun/moon icon in Profile
  const themeAnim = useRef(new Animated.Value(0));

  // Drives the circular sweep from button -> opposite corner
  const waveScale = useRef(new Animated.Value(0)).current;
  const waveOpacity = useRef(new Animated.Value(0)).current;
  const busyRef = useRef(false);

  // Restore saved theme on app launch
  useEffect(() => {
    SecureStore.getItemAsync(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'dark') {
          setIsDark(true);
          themeAnim.current.setValue(1);
        }
      })
      .catch(() => {});
  }, []);

  // Expose transitionAnim and transitionProgress for the diagonal wipe overlay
  const transitionAnim = useRef(new Animated.Value(0));
  const transitionProgress = useRef(new Animated.Value(0));

  const triggerTransition = useCallback(
    (tapOrigin?: OriginPoint) => {
      if (busyRef.current) return;
      busyRef.current = true;

      const startPoint =
        tapOrigin && (tapOrigin.x > 0 || tapOrigin.y > 0)
          ? tapOrigin
          : { x: width - 38, y: 72 };

      const nextDark = !isDark;

      setOrigin(startPoint);
      setTargetDark(nextDark);
      setIsTransitioning(true);

      waveScale.setValue(0.001);
      waveOpacity.setValue(1);

      // Phase 1: Expand wave from the button to the farthest opposite corner
      Animated.parallel([
        Animated.timing(waveScale, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(themeAnim.current, {
          toValue: nextDark ? 1 : 0,
          duration: 420,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Flip global theme once the screen is fully covered
        setIsDark(nextDark);
        SecureStore.setItemAsync(THEME_STORAGE_KEY, nextDark ? 'dark' : 'light').catch(() => {});

        // Phase 2: Smoothly dissolve overlay to reveal the newly themed screens
        Animated.timing(waveOpacity, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start(() => {
          setIsTransitioning(false);
          busyRef.current = false;
        });
      });
    },
    [isDark, width, waveScale, waveOpacity]
  );

  // Radius large enough to travel from the tapped button past the opposite corner
  const maxRadius = Math.hypot(
    Math.max(origin.x, width - origin.x),
    Math.max(origin.y, height - origin.y)
  );

  const waveFill = targetDark ? '#000000' : '#F8FAFC';
  const waveRing = targetDark ? '#3B82F6' : '#93C5FD';

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        isTransitioning,
        themeAnim,
        transitionAnim,
        transitionProgress,
        screenWidth: width,
        screenHeight: height,
        triggerTransition,
      }}
    >
      <View style={styles.root}>
        {children}

        {isTransitioning && (
          <View style={styles.overlayContainer} pointerEvents="none">
            <Animated.View
              style={[
                styles.rippleCircle,
                {
                  width: maxRadius * 2,
                  height: maxRadius * 2,
                  borderRadius: maxRadius,
                  left: origin.x - maxRadius,
                  top: origin.y - maxRadius,
                  backgroundColor: waveFill,
                  borderColor: waveRing,
                  opacity: waveOpacity,
                  transform: [{ scale: waveScale }],
                },
              ]}
            />
          </View>
        )}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 9999,
    overflow: 'hidden',
  },
  rippleCircle: {
    position: 'absolute',
    borderWidth: 3,
  },
});