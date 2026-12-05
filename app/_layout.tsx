import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider } from '../lib/ThemeContext';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <StatusBar style="light" />
      {/* Leaving the Stack empty lets Expo Router auto-detect all your index.tsx files */}
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}