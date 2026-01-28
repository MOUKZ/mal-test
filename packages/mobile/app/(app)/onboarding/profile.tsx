import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useOnboardingStore } from '../../../store/onboarding.store';

export default function ProfileScreen() {
  const { draft, updateProfile } = useOnboardingStore();
  const [fullName, setFullName] = useState(draft.profile.fullName);
  const [dateOfBirth, setDateOfBirth] = useState(draft.profile.dateOfBirth);
  const [nationality, setNationality] = useState(draft.profile.nationality);

  const handleNext = () => {
    updateProfile({ fullName, dateOfBirth, nationality });
    router.push('/(app)/onboarding/document');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Full Name</Text>
      <TextInput
        style={styles.input}
        value={fullName}
        onChangeText={setFullName}
        placeholder="John Doe"
      />

      <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
      <TextInput
        style={styles.input}
        value={dateOfBirth}
        onChangeText={setDateOfBirth}
        placeholder="1990-01-15"
      />

      <Text style={styles.label}>Nationality</Text>
      <TextInput
        style={styles.input}
        value={nationality}
        onChangeText={setNationality}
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
