import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useOnboardingStore } from '../../../store/onboarding.store';

const DOC_TYPES = ['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'] as const;

export default function DocumentScreen() {
  const { draft, updateDocument } = useOnboardingStore();
  const [documentType, setDocumentType] = useState(draft.document.documentType);
  const [documentNumber, setDocumentNumber] = useState(draft.document.documentNumber);

  const handleNext = () => {
    updateDocument({ documentType, documentNumber });
    router.push('/(app)/onboarding/address');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Document Type</Text>
      <View style={styles.typeRow}>
        {DOC_TYPES.map((type) => (
          <TouchableOpacity
            key={type}
            style={[styles.typeButton, documentType === type && styles.typeButtonActive]}
            onPress={() => setDocumentType(type)}
          >
            <Text style={[styles.typeText, documentType === type && styles.typeTextActive]}>
              {type.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Document Number</Text>
      <TextInput
        style={styles.input}
        value={documentNumber}
        onChangeText={setDocumentNumber}
        placeholder="P12345678"
      />

      <TouchableOpacity style={styles.button} onPress={handleNext}>
        <Text style={styles.buttonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: { fontSize: 14, color: '#666', marginBottom: 4, marginTop: 16 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  typeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  typeButton: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  typeButtonActive: { borderColor: '#007AFF', backgroundColor: '#EFF6FF' },
  typeText: { fontSize: 12 },
  typeTextActive: { color: '#007AFF' },
  button: { backgroundColor: '#007AFF', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontWeight: 'bold' },
});
