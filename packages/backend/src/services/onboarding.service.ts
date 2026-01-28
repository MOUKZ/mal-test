import { prisma } from '../lib/db.js';
import { AppError } from '../types/index.js';
import { OnboardingDraft } from '../schemas/onboarding.schema.js';
import { logger } from '../lib/logger.js';
import { config } from '../config/index.js';

// Demo: Auto-approve after configured delay (default 1 minute)
const DEMO_AUTO_APPROVE_DELAY_MS = config.DEMO_AUTO_APPROVE_DELAY_MS || 60000;

export const onboardingService = {
  async submit(userId: string, deviceId: string, draft: OnboardingDraft) {
    // Check if already submitted
    const existing = await prisma.onboardingSubmission.findUnique({
      where: { userId },
    });

    if (existing) {
      logger.warn(
        { event: 'onboarding_duplicate', userId, submissionId: existing.id },
        'Duplicate onboarding submission attempted'
      );
      throw new AppError('ALREADY_SUBMITTED', 'Onboarding already submitted', 409);
    }

    // Create submission and update verification status in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const submission = await tx.onboardingSubmission.create({
        data: {
          userId,
          deviceId,
          fullName: draft.profile.fullName,
          dateOfBirth: draft.profile.dateOfBirth,
          nationality: draft.profile.nationality,
          documentType: draft.document.documentType,
          documentNumber: draft.document.documentNumber,
          addressLine1: draft.address.addressLine1,
          city: draft.address.city,
          country: draft.address.country,
          termsAccepted: draft.consents.termsAccepted,
        },
      });

      // Update verification status to IN_PROGRESS
      await tx.verificationStatus.upsert({
        where: { userId },
        update: { status: 'IN_PROGRESS' },
        create: { userId, status: 'IN_PROGRESS' },
      });

      return submission;
    });

    logger.info(
      { event: 'onboarding_submitted', userId, submissionId: result.id },
      'Onboarding submission received'
    );

    // Demo: Schedule auto-approval after delay
    if (DEMO_AUTO_APPROVE_DELAY_MS > 0) {
      setTimeout(async () => {
        try {
          // Only approve if still IN_PROGRESS
          const current = await prisma.verificationStatus.findUnique({ where: { userId } });
          if (current?.status === 'IN_PROGRESS') {
            await prisma.verificationStatus.update({
              where: { userId },
              data: { status: 'APPROVED' },
            });
            logger.info(
              { event: 'verification_auto_approved', userId, delayMs: DEMO_AUTO_APPROVE_DELAY_MS },
              'Verification auto-approved (demo mode)'
            );
          }
        } catch (error) {
          // Silently ignore errors (e.g., record deleted during tests)
          logger.debug({ event: 'verification_auto_approve_skipped', userId }, 'Auto-approve skipped');
        }
      }, DEMO_AUTO_APPROVE_DELAY_MS);
    }

    return {
      submissionId: result.id,
      status: 'RECEIVED' as const,
    };
  },

  async getVerificationStatus(userId: string) {
    const status = await prisma.verificationStatus.findUnique({
      where: { userId },
    });

    if (!status) {
      logger.debug({ event: 'verification_status_query', userId, status: 'NOT_STARTED' }, 'Verification status queried');
      return {
        status: 'NOT_STARTED' as const,
        updatedAt: new Date().toISOString(),
        details: { reasons: [] },
      };
    }

    logger.debug({ event: 'verification_status_query', userId, status: status.status }, 'Verification status queried');

    return {
      status: status.status,
      updatedAt: status.updatedAt.toISOString(),
      details: {
        reasons: status.reasons ? JSON.parse(status.reasons) : [],
      },
    };
  },
};
