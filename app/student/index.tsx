import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';

import HomeScreen from './home';
import AttendanceScreen from './attendance';
import CoursesScreen from './courses';
import ChatScreen from './chat';
import { useTheme, getColors } from '../../lib/ThemeContext';

export default function StudentShell() {
  const [bottomTab, setBottomTab] = useState<'Home' | 'Attendance' | 'Courses' | 'Chat'>('Home');
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  useEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(colors.bg);
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
    }
  }, [isDark, colors.bg]);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {bottomTab === 'Home' && <HomeScreen />}
      {bottomTab === 'Attendance' && <AttendanceScreen />}
      {bottomTab === 'Courses' && <CoursesScreen />}
      {bottomTab === 'Chat' && <ChatScreen />}

      <TouchableOpacity
        style={[styles.floatingScanBtn, { backgroundColor: colors.accent, elevation: isDark ? 0 : 6 }]}
        onPress={() => router.push('/student/scanner')}
      >
        <Feather name="maximize" size={20} color="#FFF" />
        <Text style={styles.floatingScanText}>Scan In</Text>
      </TouchableOpacity>

      <View
        style={[
          styles.bottomNav,
          { backgroundColor: colors.cardBg, borderTopColor: colors.cardBorder, borderTopWidth: 1, elevation: isDark ? 0 : 8 },
        ]}
      >
        <TouchableOpacity style={styles.navItem} onPress={() => setBottomTab('Home')}>
          <Feather name="home" size={22} color={bottomTab === 'Home' ? colors.accent : colors.textMuted} />
          <Text style={[styles.navText, { color: bottomTab === 'Home' ? colors.accent : colors.textMuted }]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => setBottomTab('Attendance')}>
          <View style={[styles.navBadge, { borderColor: colors.cardBg }]} />
          <Feather
            name="check-square"
            size={22}
            color={bottomTab === 'Attendance' ? colors.accent : colors.textMuted}
          />
          <Text
            style={[
              styles.navText,
              { color: bottomTab === 'Attendance' ? colors.accent : colors.textMuted },
            ]}
          >
            Attendance
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => setBottomTab('Courses')}>
          <Feather
            name="book-open"
            size={22}
            color={bottomTab === 'Courses' ? colors.accent : colors.textMuted}
          />
          <Text
            style={[
              styles.navText,
              { color: bottomTab === 'Courses' ? colors.accent : colors.textMuted },
            ]}
          >
            Courses
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => setBottomTab('Chat')}>
          <Feather
            name="message-circle"
            size={22}
            color={bottomTab === 'Chat' ? colors.accent : colors.textMuted}
          />
          <Text
            style={[
              styles.navText,
              { color: bottomTab === 'Chat' ? colors.accent : colors.textMuted },
            ]}
          >
            Chat
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  floatingScanBtn: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    gap: 8,
    zIndex: 100,
  },
  floatingScanText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    paddingBottom: 25,
    borderTopWidth: 1,
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 100,
  },
  navItem: { alignItems: 'center', position: 'relative' },
  navText: { fontSize: 10, marginTop: 4, fontWeight: '600' },
  navBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
    borderWidth: 1.5,
    zIndex: 1,
  },
});