import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { storage } from './storage';
import { StateStorage } from 'zustand/middleware';

const isSecureStoreAvailable = Platform.OS !== 'web';

export const secureStorage = {
  async get(key: string): Promise<string | null> {
    try {
      if (isSecureStoreAvailable) {
        return await SecureStore.getItemAsync(key);
      }
      // Fallback for web
      return await storage.get<string>(key);
    } catch {
      return null;
    }
  },

  async set(key: string, value: string): Promise<void> {
    try {
      if (isSecureStoreAvailable) {
        await SecureStore.setItemAsync(key, value);
      } else {
        await storage.set(key, value);
      }
    } catch {}
  },

  async remove(key: string): Promise<void> {
    try {
      if (isSecureStoreAvailable) {
        await SecureStore.deleteItemAsync(key);
      } else {
        await storage.remove(key);
      }
    } catch {}
  },
};

// Zustand persist storage adapter for secure storage
export const zustandSecureStorage: StateStorage = {
  getItem: async (name: string) => {
    return secureStorage.get(name);
  },
  setItem: async (name: string, value: string) => {
    await secureStorage.set(name, value);
  },
  removeItem: async (name: string) => {
    await secureStorage.remove(name);
  },
};
