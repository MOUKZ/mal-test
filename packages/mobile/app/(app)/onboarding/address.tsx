import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useOnboardingStore } from '../../../store/onboarding.store';

export default function AddressScreen() {
  const { draft, updateAddress } = useOnboardingStore();
  const [addressLine1, setAddressLine1] = useState(draft.address.addressLine1);
  const [city, setCity] = useState(draft.address.city);
  const [country, setCountry] = useState(draft.address.country);

  const handleNext = () => {
    updateAddress({ addressLine1, city, country });
    router.push('/(app)/onboarding/consents');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Address Line 1</Text>
      <TextInput
        style={styles.input}
        value={addressLine1}
        onChangeText={setAddressLine1}
        placeholder="123 Main Street"
      />

      <Text style={styles.label}>City</Text>
      <TextInput
        style={styles.input}
        value={city}
        onChangeText={setCity}
        placeholder="New York"
      />

      <Text style={styles.label}>Country</Text>
      <TextInput
        style={styles.input}
        value={country}
        onChangeText={setCountry}
        placeholder="US"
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
  button: { backgroundColor: '#007AFF', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontWeight: 'bold' },
});
