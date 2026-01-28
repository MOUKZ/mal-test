import { create } from 'zustand';
import type { VerificationStatus } from '../types';

// NO PERSISTENCE - Backend is source of truth
interface VerificationState {
  status: VerificationStatus | null;
  isLoading: boolean;
  error: string | null;

  setLoading: () => void;
  setStatus: (status: VerificationStatus) => void;
  setError: (error: string) => void;
  clear: () => void;
}

export const useVerificationStore = create<VerificationState>()((set) => ({
  status: null,
  isLoading: false,
  error: null,

  setLoading: () => set({ isLoading: true, error: null }),
  setStatus: (status) => set({ status, isLoading: false, error: null }),
  setError: (error) => set({ error, isLoading: false }),
  clear: () => set({ status: null, isLoading: false, error: null }),
}));
