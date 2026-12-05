import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = 'attendx_device_id_v1';

export async function getDeviceId(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (existing) return existing;

    // Generate a new persistent UUID for this install
    const uuid = generateDeviceUUID();
    await SecureStore.setItemAsync(DEVICE_ID_KEY, uuid);
    return uuid;
  } catch {
    // Fallback if SecureStore unavailable
    return generateDeviceUUID();
  }
}

export async function clearDeviceId(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(DEVICE_ID_KEY);
  } catch {
    // Ignore errors
  }
}

function generateDeviceUUID(): string {
  const prefix = Platform.OS === 'ios' ? 'IOS' : 'AND';
  // Generate a random 4-character hex suffix for uniqueness per install
  const suffix = Array.from({ length: 4 }, () =>
    Math.floor(Math.random() * 16).toString(16).toUpperCase()
  ).join('');
  return `UUID-${prefix}-${suffix}`;
}