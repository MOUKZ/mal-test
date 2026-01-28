import { z } from 'zod';

export const profileSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  nationality: z.string().min(2, 'Nationality is required'),
});

export const documentSchema = z.object({
  documentType: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'], {
    errorMap: () => ({ message: 'Invalid document type' }),
  }),
  documentNumber: z.string().min(1, 'Document number is required'),
});

export const addressSchema = z.object({
  addressLine1: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  country: z.string().min(2, 'Country is required'),
});

export const consentsSchema = z.object({
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms' }),
  }),
});

export const onboardingDraftSchema = z.object({
  profile: profileSchema,
  document: documentSchema,
  address: addressSchema,
  consents: consentsSchema,
});

export const submitOnboardingSchema = z.object({
  deviceId: z.string().min(1, 'Device ID is required'),
  draft: onboardingDraftSchema,
});

export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;
export type SubmitOnboardingInput = z.infer<typeof submitOnboardingSchema>;
