import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../lib/ThemeContext';
import { getTeacherColors } from '../lib/teacherTheme';

export type TeacherNavTab = 'schedule' | 'attendance' | 'courses' | 'chat' | 'my-class';

interface TeacherBottomNavProps {
  activeTab: TeacherNavTab;
  isClassTeacher: boolean;
  hasUnreadChat?: boolean;
}

export default function TeacherBottomNav({
  activeTab,
  isClassTeacher,
  hasUnreadChat = true,
}: TeacherBottomNavProps) {
  const { isDark } = useTheme();
  const t = getTeacherColors(isDark);

  const navigate = (tab: TeacherNavTab, path: string) => {
    if (activeTab === tab) return;
    router.replace(path as any);
  };

  const renderIconWrap = (active: boolean, children: React.ReactNode) => (
    <View
      style={[
        styles.iconWrap,
        active && {
          backgroundColor: isDark ? t.brandSoftBg : 'rgba(130, 249, 193, 0.5)',
        },
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={[styles.bottomNav, { backgroundColor: t.navBg, borderTopColor: t.navBorder }]}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navigate('schedule', '/teacher')}
      >
        {renderIconWrap(
          activeTab === 'schedule',
          <Feather
            name="calendar"
            size={20}
            color={activeTab === 'schedule' ? t.brandText : t.textMuted}
          />
        )}
        <Text
          style={[
            styles.navLabel,
            { color: activeTab === 'schedule' ? t.brandText : t.textMuted },
            activeTab === 'schedule' && styles.navLabelActive,
          ]}
          numberOfLines={1}
        >
          Schedule
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navigate('attendance', '/teacher/attendance')}
      >
        {renderIconWrap(
          activeTab === 'attendance',
          <MaterialCommunityIcons
            name="qrcode-scan"
            size={20}
            color={activeTab === 'attendance' ? t.brandText : t.textMuted}
          />
        )}
        <Text
          style={[
            styles.navLabel,
            { color: activeTab === 'attendance' ? t.brandText : t.textMuted },
            activeTab === 'attendance' && styles.navLabelActive,
          ]}
          numberOfLines={1}
        >
          Attendance
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navigate('courses', '/teacher/courses')}
      >
        {renderIconWrap(
          activeTab === 'courses',
          <Feather
            name="book-open"
            size={20}
            color={activeTab === 'courses' ? t.brandText : t.textMuted}
          />
        )}
        <Text
          style={[
            styles.navLabel,
            { color: activeTab === 'courses' ? t.brandText : t.textMuted },
            activeTab === 'courses' && styles.navLabelActive,
          ]}
          numberOfLines={1}
        >
          Courses
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navigate('chat', '/teacher/chat')}
      >
        {renderIconWrap(
          activeTab === 'chat',
          <View>
            <Feather
              name="message-square"
              size={20}
              color={activeTab === 'chat' ? t.brandText : t.textMuted}
            />
            {hasUnreadChat && activeTab !== 'chat' && (
              <View
                style={[
                  styles.unreadDot,
                  { backgroundColor: t.dangerSolid, borderColor: t.navBg },
                ]}
              />
            )}
          </View>
        )}
        <Text
          style={[
            styles.navLabel,
            { color: activeTab === 'chat' ? t.brandText : t.textMuted },
            activeTab === 'chat' && styles.navLabelActive,
          ]}
          numberOfLines={1}
        >
          Chat
        </Text>
      </TouchableOpacity>

      {isClassTeacher && (
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigate('my-class', '/teacher/my-class')}
        >
          {renderIconWrap(
            activeTab === 'my-class',
            <MaterialCommunityIcons
              name="account-school-outline"
              size={21}
              color={activeTab === 'my-class' ? t.brandText : t.textMuted}
            />
          )}
          <Text
            style={[
              styles.navLabel,
              { color: activeTab === 'my-class' ? t.brandText : t.textMuted },
              activeTab === 'my-class' && styles.navLabelActive,
            ]}
            numberOfLines={1}
          >
            My Class
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 20,
    paddingHorizontal: 6,
    borderTopWidth: 1,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 40,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  navLabelActive: {
    fontWeight: '800',
  },
  unreadDot: {
    position: 'absolute',
    top: -1,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
});