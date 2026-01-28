import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '../../../store/onboarding.store';
import { OnboardingLayout } from '../../../components/OnboardingLayout';
import { FormInput } from '../../../components/FormInput';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

const NATIONALITIES = [
  { value: 'US', label: 'United States' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'CA', label: 'Canada' },
  { value: 'AU', label: 'Australia' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
];

export default function ProfileScreen() {
  const { draft, updateProfile } = useOnboardingStore();
  const [fullName, setFullName] = useState(draft.profile.fullName);
  const [dateOfBirth, setDateOfBirth] = useState(draft.profile.dateOfBirth);
  const [nationality, setNationality] = useState(draft.profile.nationality);
  const [showNationalityPicker, setShowNationalityPicker] = useState(false);
  const { colors } = useTheme();

  const handleNext = () => {
    updateProfile({ fullName, dateOfBirth, nationality });
    router.push('/(app)/onboarding/document');
  };

  const selectedNationality = NATIONALITIES.find((n) => n.value === nationality);
  const isValid = fullName.trim() && dateOfBirth.trim() && nationality;

  return (
    <OnboardingLayout
      step={1}
      totalSteps={5}
      title="Profile Information"
      subtitle="Please provide your details exactly as they appear on your official identity document to avoid delays."
      onNext={handleNext}
      showBack={false}
      isNextDisabled={!isValid}
    >
      <FormInput
        label="Full Name"
        value={fullName}
        onChangeText={setFullName}
        placeholder="e.g. John Doe"
        autoCapitalize="words"
        autoComplete="name"
      />

      <FormInput
        label="Date of Birth"
        value={dateOfBirth}
        onChangeText={setDateOfBirth}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
      />

      <View style={styles.selectContainer}>
        <Text style={[styles.label, { color: colors.text }]}>Nationality</Text>
        <TouchableOpacity
          style={[
            styles.selectButton,
            { backgroundColor: colors.inputBackground, borderColor: colors.border },
          ]}
          onPress={() => setShowNationalityPicker(!showNationalityPicker)}
        >
          <Text
            style={[
              styles.selectText,
              { color: nationality ? colors.text : colors.textSecondary },
            ]}
          >
            {selectedNationality?.label || 'Select country'}
          </Text>
          <Ionicons
            name={showNationalityPicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {showNationalityPicker && (
          <View style={[styles.picker, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {NATIONALITIES.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.pickerItem,
                  nationality === item.value && { backgroundColor: `${colors.primary}10` },
                ]}
                onPress={() => {
                  setNationality(item.value);
                  setShowNationalityPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    { color: nationality === item.value ? colors.primary : colors.text },
                  ]}
                >
                  {item.label}
                </Text>
                {nationality === item.value && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  selectContainer: {
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  selectButton: {
    height: 56,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: fontSize.base,
  },
  picker: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  pickerItemText: {
    fontSize: fontSize.base,
  },
});
