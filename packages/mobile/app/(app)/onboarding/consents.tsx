import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '../../../store/onboarding.store';
import { OnboardingLayout } from '../../../components/OnboardingLayout';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

interface ConsentItemProps {
  title: string;
  subtitle?: string;
  linkText?: string;
  checked: boolean;
  onToggle: () => void;
  required?: boolean;
}

function ConsentItem({ title, subtitle, linkText, checked, onToggle, required = true }: ConsentItemProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.consentItem, { borderBottomColor: colors.borderLight }]}
      onPress={onToggle}
      activeOpacity={0.7}
    >
      <View style={styles.consentContent}>
        <Text style={[styles.consentTitle, { color: colors.text }]}>{title}</Text>
        {linkText && (
          <Text style={[styles.consentLink, { color: colors.primary }]}>{linkText}</Text>
        )}
        {subtitle && (
          <Text style={[styles.consentSubtitle, { color: colors.textTertiary }]}>{subtitle}</Text>
        )}
      </View>
      <View
        style={[
          styles.checkbox,
          { borderColor: checked ? colors.primary : colors.border },
          checked && { backgroundColor: colors.primary },
        ]}
      >
        {checked && <Ionicons name="checkmark" size={16} color="#fff" />}
      </View>
    </TouchableOpacity>
  );
}

export default function ConsentsScreen() {
  const { draft, updateConsents } = useOnboardingStore();
  const [termsAccepted, setTermsAccepted] = useState(draft.consents.termsAccepted);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [dataProcessingAccepted, setDataProcessingAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);
  const { colors } = useTheme();

  const handleNext = () => {
    updateConsents({ termsAccepted });
    router.push('/(app)/onboarding/review');
  };

  const isValid = termsAccepted && privacyAccepted && dataProcessingAccepted;

  return (
    <OnboardingLayout
      step={4}
      totalSteps={5}
      title="Review and Consent"
      subtitle="To proceed with your identity verification, please review and accept the following legal documents."
      onNext={handleNext}
      nextLabel="Confirm & Continue"
      isNextDisabled={!isValid}
    >
      <View style={styles.consentList}>
        <ConsentItem
          title="I agree to the Terms of Service"
          linkText="View Terms"
          checked={termsAccepted}
          onToggle={() => setTermsAccepted(!termsAccepted)}
        />
        <ConsentItem
          title="I agree to the Privacy Policy"
          linkText="View Policy"
          checked={privacyAccepted}
          onToggle={() => setPrivacyAccepted(!privacyAccepted)}
        />
        <ConsentItem
          title="I consent to Data Processing"
          linkText="View Agreement"
          checked={dataProcessingAccepted}
          onToggle={() => setDataProcessingAccepted(!dataProcessingAccepted)}
        />
        <ConsentItem
          title="Marketing Communications"
          subtitle="Optional - receive news and updates"
          checked={marketingAccepted}
          onToggle={() => setMarketingAccepted(!marketingAccepted)}
          required={false}
        />
      </View>

      {/* Info Card */}
      <View style={[styles.infoCard, { backgroundColor: `${colors.primary}08`, borderColor: `${colors.primary}20` }]}>
        <Ionicons name="information-circle" size={20} color={colors.primary} />
        <Text style={[styles.infoText, { color: colors.text }]}>
          Your data is encrypted and stored securely in accordance with industry standards.
        </Text>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  consentList: {
    marginBottom: spacing.lg,
  },
  consentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  consentContent: {
    flex: 1,
    gap: 2,
  },
  consentTitle: {
    fontSize: fontSize.base,
    fontWeight: '500',
  },
  consentLink: {
    fontSize: fontSize.xs,
    fontWeight: '500',
    marginTop: 2,
  },
  consentSubtitle: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
  },
  infoText: {
    flex: 1,
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
});
