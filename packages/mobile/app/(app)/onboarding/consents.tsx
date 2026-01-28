import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import { router } from 'expo-router';
import { useOnboardingStore } from '../../../store/onboarding.store';

export default function ConsentsScreen() {
  const { draft, updateConsents } = useOnboardingStore();
  const [termsAccepted, setTermsAccepted] = useState(draft.consents.termsAccepted);

  const handleNext = () => {
    updateConsents({ termsAccepted });
    router.push('/(app)/onboarding/review');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Terms & Conditions</Text>

      <View style={styles.row}>
        <Text style={styles.text}>I accept the terms and conditions</Text>
        <Switch value={termsAccepted} onValueChange={setTermsAccepted} />
      </View>

      <TouchableOpacity
        style={[styles.button, !termsAccepted && styles.buttonDisabled]}
        onPress={handleNext}
        disabled={!termsAccepted}
      >
        <Text style={styles.buttonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  text: { flex: 1, marginRight: 12 },
  button: { backgroundColor: '#007AFF', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  buttonDisabled: { backgroundColor: '#ccc' },
  buttonText: { color: '#fff', fontWeight: 'bold' },
});
