import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '../../../store/onboarding.store';
import { OnboardingLayout } from '../../../components/OnboardingLayout';
import { FormInput } from '../../../components/FormInput';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

const DOCUMENT_TYPES = [
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'NATIONAL_ID', label: 'ID Card' },
  { value: 'DRIVERS_LICENSE', label: "Driver's License" },
] as const;

type DocumentType = typeof DOCUMENT_TYPES[number]['value'];

export default function DocumentScreen() {
  const { draft, updateDocument } = useOnboardingStore();
  const [documentType, setDocumentType] = useState<DocumentType | ''>(draft.document.documentType as DocumentType | '');
  const [documentNumber, setDocumentNumber] = useState(draft.document.documentNumber);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const { colors } = useTheme();

  const handleNext = () => {
    updateDocument({ documentType, documentNumber });
    router.push('/(app)/onboarding/address');
  };

  const selectedType = DOCUMENT_TYPES.find((t) => t.value === documentType);
  const isValid = documentType && documentNumber.trim();

  return (
    <OnboardingLayout
      step={2}
      totalSteps={5}
      title="Verify your identity"
      subtitle="Please provide the details of your government-issued identification document."
      onNext={handleNext}
      isNextDisabled={!isValid}
    >
      <View style={styles.selectContainer}>
        <Text style={[styles.label, { color: colors.text }]}>Document Type</Text>
        <TouchableOpacity
          style={[
            styles.selectButton,
            { backgroundColor: colors.inputBackground, borderColor: colors.border },
          ]}
          onPress={() => setShowTypePicker(!showTypePicker)}
        >
          <Text
            style={[
              styles.selectText,
              { color: documentType ? colors.text : colors.textSecondary },
            ]}
          >
            {selectedType?.label || 'Select Document Type'}
          </Text>
          <Ionicons
            name={showTypePicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {showTypePicker && (
          <View style={[styles.picker, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {DOCUMENT_TYPES.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.pickerItem,
                  documentType === item.value && { backgroundColor: `${colors.primary}10` },
                ]}
                onPress={() => {
                  setDocumentType(item.value);
                  setShowTypePicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    { color: documentType === item.value ? colors.primary : colors.text },
                  ]}
                >
                  {item.label}
                </Text>
                {documentType === item.value && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <FormInput
        label="Document Number"
        value={documentNumber}
        onChangeText={setDocumentNumber}
        placeholder="Enter your document number"
        autoCapitalize="characters"
        hint="Ensure the number matches exactly as shown on your document."
      />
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
