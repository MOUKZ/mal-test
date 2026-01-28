export const config = {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  API_TIMEOUT: 10000,
  STORAGE_KEYS: {
    DEVICE_ID: 'device_id',
    SESSION: 'auth_session',
    ONBOARDING: 'onboarding_draft',
    THEME: 'theme_preference',
  },
} as const;
