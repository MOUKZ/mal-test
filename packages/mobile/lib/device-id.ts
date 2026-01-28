import * as Crypto from 'expo-crypto';
import { secureStorage } from './secure-storage';
import { config } from '../constants/config';

let cachedDeviceId: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) {
    return cachedDeviceId;
  }

  let deviceId = await secureStorage.get(config.STORAGE_KEYS.DEVICE_ID);

  if (!deviceId) {
    deviceId = Crypto.randomUUID();
    await secureStorage.set(config.STORAGE_KEYS.DEVICE_ID, deviceId);
  }

  cachedDeviceId = deviceId;
  return deviceId;
}
