import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandSecureStorage } from '../lib/secure-storage';
import { config } from '../constants/config';
import type { User, Session, AuthStatus } from '../types';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  session: Session | null;
  logoutMessage: string | null;
  _hasHydrated: boolean;

  setLoading: () => void;
  setAuthenticated: (user: User, session: Session) => void;
  setUnauthenticated: () => void;
  updateSession: (session: Session) => void;
  logout: (message?: string) => void;
  clearLogoutMessage: () => void;
  reset: () => void;
  setHasHydrated: (value: boolean) => void;
}

const initialState = {
  status: 'idle' as AuthStatus,
  user: null,
  session: null,
  logoutMessage: null,
  _hasHydrated: false,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...initialState,

      setLoading: () => set({ status: 'loading' }),

      setAuthenticated: (user, session) =>
        set({
          status: 'authenticated',
          user,
          session,
          logoutMessage: null,
        }),

      setUnauthenticated: () =>
        set({
          status: 'unauthenticated',
          user: null,
          session: null,
        }),

      updateSession: (session) => set({ session }),

      logout: (message) =>
        set({
          status: 'unauthenticated',
          user: null,
          session: null,
          logoutMessage: message || null,
        }),

      clearLogoutMessage: () => set({ logoutMessage: null }),

      reset: () => set(initialState),

      setHasHydrated: (value) => set({ _hasHydrated: value }),
    }),
    {
      name: config.STORAGE_KEYS.SESSION,
      storage: createJSONStorage(() => zustandSecureStorage),
      partialize: (state) => ({
        user: state.user,
        session: state.session,
        status:
          state.status === 'authenticated' ? 'authenticated' : 'unauthenticated',
      }),
      onRehydrateStorage: () => (state) => {
        // After hydration, if status is still 'idle', set to 'unauthenticated'
        if (state) {
          state.setHasHydrated(true);
          if (state.status === 'idle') {
            state.setUnauthenticated();
          }
        }
      },
    }
  )
);
