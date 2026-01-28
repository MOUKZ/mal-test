import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '../../../store/onboarding.store';
import { OnboardingLayout } from '../../../components/OnboardingLayout';
import { FormInput } from '../../../components/FormInput';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

const COUNTRIES = [
  { value: 'US', label: 'United States' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'CA', label: 'Canada' },
  { value: 'AU', label: 'Australia' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
];

export default function AddressScreen() {
  const { draft, updateAddress } = useOnboardingStore();
  const [addressLine1, setAddressLine1] = useState(draft.address.addressLine1);
  const [city, setCity] = useState(draft.address.city);
  const [country, setCountry] = useState(draft.address.country);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const { colors } = useTheme();

  const handleNext = () => {
    updateAddress({ addressLine1, city, country });
    router.push('/(app)/onboarding/consents');
  };

  const selectedCountry = COUNTRIES.find((c) => c.value === country);
  const isValid = addressLine1.trim() && city.trim() && country;

  return (
    <OnboardingLayout
      step={3}
      totalSteps={5}
      title="Address Details"
      subtitle="Please provide your current residential address for verification purposes."
      onNext={handleNext}
      isNextDisabled={!isValid}
    >
      <FormInput
        label="Address Line"
        value={addressLine1}
        onChangeText={setAddressLine1}
        placeholder="Street name and number"
        autoCapitalize="words"
      />

      <FormInput
        label="City"
        value={city}
        onChangeText={setCity}
        placeholder="e.g. San Francisco"
        autoCapitalize="words"
      />

      <View style={styles.selectContainer}>
        <Text style={[styles.label, { color: colors.text }]}>Country</Text>
        <TouchableOpacity
          style={[
            styles.selectButton,
            { backgroundColor: colors.inputBackground, borderColor: colors.border },
          ]}
          onPress={() => setShowCountryPicker(!showCountryPicker)}
        >
          <Text
            style={[
              styles.selectText,
              { color: country ? colors.text : colors.textSecondary },
            ]}
          >
            {selectedCountry?.label || 'Select your country'}
          </Text>
          <Ionicons
            name={showCountryPicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {showCountryPicker && (
          <View style={[styles.picker, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {COUNTRIES.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.pickerItem,
                  country === item.value && { backgroundColor: `${colors.primary}10` },
                ]}
                onPress={() => {
                  setCountry(item.value);
                  setShowCountryPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    { color: country === item.value ? colors.primary : colors.text },
                  ]}
                >
                  {item.label}
                </Text>
                {country === item.value && (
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
