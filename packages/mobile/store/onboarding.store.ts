import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '../lib/storage';
import { config } from '../constants/config';
import type { OnboardingDraft, SubmissionStatus } from '../types';

const initialDraft: OnboardingDraft = {
  profile: {
    fullName: '',
    dateOfBirth: '',
    nationality: '',
  },
  document: {
    documentType: '',
    documentNumber: '',
  },
  address: {
    addressLine1: '',
    city: '',
    country: '',
  },
  consents: {
    termsAccepted: false,
  },
};

interface OnboardingState {
  currentStep: number;
  draft: OnboardingDraft;
  submissionStatus: SubmissionStatus;
  submissionError: string | null;

  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  updateProfile: (data: Partial<OnboardingDraft['profile']>) => void;
  updateDocument: (data: Partial<OnboardingDraft['document']>) => void;
  updateAddress: (data: Partial<OnboardingDraft['address']>) => void;
  updateConsents: (data: Partial<OnboardingDraft['consents']>) => void;
  setSubmitting: () => void;
  setSubmissionSuccess: () => void;
  setSubmissionError: (error: string) => void;
  resetSubmission: () => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      currentStep: 0,
      draft: initialDraft,
      submissionStatus: 'idle',
      submissionError: null,

      setStep: (step) => set({ currentStep: step }),
      nextStep: () => set((state) => ({ currentStep: state.currentStep + 1 })),
      prevStep: () => set((state) => ({ currentStep: Math.max(0, state.currentStep - 1) })),

      updateProfile: (data) =>
        set((state) => ({
          draft: {
            ...state.draft,
            profile: { ...state.draft.profile, ...data },
          },
        })),

      updateDocument: (data) =>
        set((state) => ({
          draft: {
            ...state.draft,
            document: { ...state.draft.document, ...data },
          },
        })),

      updateAddress: (data) =>
        set((state) => ({
          draft: {
            ...state.draft,
            address: { ...state.draft.address, ...data },
          },
        })),

      updateConsents: (data) =>
        set((state) => ({
          draft: {
            ...state.draft,
            consents: { ...state.draft.consents, ...data },
          },
        })),

      setSubmitting: () => set({ submissionStatus: 'submitting', submissionError: null }),
      setSubmissionSuccess: () => set({ submissionStatus: 'success', draft: initialDraft, currentStep: 0 }),
      setSubmissionError: (error) => set({ submissionStatus: 'error', submissionError: error }),
      resetSubmission: () => set({ submissionStatus: 'idle', submissionError: null }),

      reset: () => set({ currentStep: 0, draft: initialDraft, submissionStatus: 'idle', submissionError: null }),
    }),
    {
      name: config.STORAGE_KEYS.ONBOARDING,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        currentStep: state.currentStep,
        draft: state.draft,
      }),
    }
  )
);
