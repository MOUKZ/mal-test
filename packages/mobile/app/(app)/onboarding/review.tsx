import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '../../../store/onboarding.store';
import { useVerificationStore } from '../../../store/verification.store';
import { OnboardingLayout } from '../../../components/OnboardingLayout';
import { apiClient } from '../../../lib/api/client';
import { getDeviceId } from '../../../lib/device-id';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

interface ReviewSectionProps {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}

function ReviewSection({ title, onEdit, children }: ReviewSectionProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
        <TouchableOpacity onPress={onEdit} style={styles.editButton}>
          <Text style={[styles.editText, { color: colors.primary }]}>Edit</Text>
          <Ionicons name="pencil" size={14} color={colors.primary} />
        </TouchableOpacity>
      </View>
      <View style={[styles.sectionContent, { backgroundColor: colors.surfaceSecondary }]}>
        {children}
      </View>
    </View>
  );
}

interface ReviewFieldProps {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

function ReviewField({ label, value, icon }: ReviewFieldProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      {icon && (
        <View style={[styles.fieldIcon, { backgroundColor: `${colors.primary}10` }]}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
      )}
      <View style={icon ? styles.fieldContentWithIcon : styles.fieldContent}>
        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.fieldValue, { color: colors.text }]}>{value}</Text>
      </View>
    </View>
  );
}

export default function ReviewScreen() {
  const { draft, setSubmitting, setSubmissionSuccess, setSubmissionError } = useOnboardingStore();
  const { setStatus } = useVerificationStore();
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { colors } = useTheme();

  const handleSubmit = async () => {
    if (!agreed) {
      Alert.alert('Agreement Required', 'Please confirm that the information is accurate.');
      return;
    }

    setIsSubmitting(true);
    setSubmitting();

    try {
      const deviceId = await getDeviceId();
      await apiClient.post('/v1/onboarding/submit', {
        deviceId,
        draft,
      });

      setSubmissionSuccess();
      setStatus({
        status: 'IN_PROGRESS',
        updatedAt: new Date().toISOString(),
        details: { reasons: [] },
      });

      Alert.alert(
        'Submission Successful',
        'Your verification is now in progress. We\'ll notify you when it\'s complete.',
        [{ text: 'OK', onPress: () => router.replace('/(app)/(tabs)') }]
      );
    } catch (error: any) {
      const message = error.response?.data?.error?.message || 'Submission failed';
      setSubmissionError(message);
      Alert.alert('Submission Failed', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDocumentTypeLabel = (type: string) => {
    switch (type) {
      case 'PASSPORT': return 'Passport';
      case 'NATIONAL_ID': return 'ID Card';
      case 'DRIVERS_LICENSE': return "Driver's License";
      default: return type;
    }
  };

  return (
    <OnboardingLayout
      step={5}
      totalSteps={5}
      title="Final Review"
      subtitle="Please check your details carefully before submitting. Once submitted, information cannot be edited during the review process."
      onNext={handleSubmit}
      nextLabel="Submit for Verification"
      isNextDisabled={!agreed}
      isLoading={isSubmitting}
    >
      <ReviewSection title="Personal Information" onEdit={() => router.push('/(app)/onboarding/profile')}>
        <ReviewField label="FULL NAME" value={draft.profile.fullName || 'Not provided'} />
        <View style={styles.fieldRow}>
          <View style={styles.fieldHalf}>
            <ReviewField label="DATE OF BIRTH" value={draft.profile.dateOfBirth || 'Not provided'} />
          </View>
          <View style={styles.fieldHalf}>
            <ReviewField label="NATIONALITY" value={draft.profile.nationality || 'Not provided'} />
          </View>
        </View>
      </ReviewSection>

      <ReviewSection title="Identity Document" onEdit={() => router.push('/(app)/onboarding/document')}>
        <ReviewField
          label="DOCUMENT TYPE"
          value={getDocumentTypeLabel(draft.document.documentType) || 'Not provided'}
          icon="card-outline"
        />
        <ReviewField label="DOCUMENT NUMBER" value={draft.document.documentNumber || 'Not provided'} />
      </ReviewSection>

      <ReviewSection title="Address" onEdit={() => router.push('/(app)/onboarding/address')}>
        <ReviewField label="ADDRESS" value={draft.address.addressLine1 || 'Not provided'} />
        <View style={styles.fieldRow}>
          <View style={styles.fieldHalf}>
            <ReviewField label="CITY" value={draft.address.city || 'Not provided'} />
          </View>
          <View style={styles.fieldHalf}>
            <ReviewField label="COUNTRY" value={draft.address.country || 'Not provided'} />
          </View>
        </View>
      </ReviewSection>

      {/* Agreement Checkbox */}
      <TouchableOpacity
        style={styles.agreementRow}
        onPress={() => setAgreed(!agreed)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.checkbox,
            { borderColor: agreed ? colors.primary : colors.border },
            agreed && { backgroundColor: colors.primary },
          ]}
        >
          {agreed && <Ionicons name="checkmark" size={14} color="#fff" />}
        </View>
        <Text style={[styles.agreementText, { color: colors.textSecondary }]}>
          I hereby declare that the information provided is true and accurate to the best of my knowledge. I agree to the{' '}
          <Text style={{ color: colors.primary }}>Terms of Service</Text> and{' '}
          <Text style={{ color: colors.primary }}>Privacy Policy</Text>.
        </Text>
      </TouchableOpacity>

      <Text style={[styles.timeNote, { color: colors.textTertiary }]}>
        Verification typically takes 24-48 hours
      </Text>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  sectionContent: {
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    gap: spacing.md,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  fieldContent: {
    flex: 1,
  },
  fieldContentWithIcon: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  fieldValue: {
    fontSize: fontSize.base,
    fontWeight: '500',
    marginTop: 2,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  fieldHalf: {
    flex: 1,
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  agreementText: {
    flex: 1,
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  timeNote: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    fontWeight: '500',
  },
});
