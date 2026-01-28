import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '../lib/storage';
import { config } from '../constants/config';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  resolvedTheme: 'light' | 'dark';

  setMode: (mode: ThemeMode) => void;
  setResolvedTheme: (theme: 'light' | 'dark') => void;
  toggle: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      mode: 'system',
      resolvedTheme: 'light',

      setMode: (mode) => set({ mode }),

      setResolvedTheme: (theme) => set({ resolvedTheme: theme }),

      toggle: () => {
        const current = get().resolvedTheme;
        set({
          mode: current === 'light' ? 'dark' : 'light',
          resolvedTheme: current === 'light' ? 'dark' : 'light',
        });
      },
    }),
    {
      name: config.STORAGE_KEYS.THEME,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        mode: state.mode,
        resolvedTheme: state.resolvedTheme,
      }),
    }
  )
);
