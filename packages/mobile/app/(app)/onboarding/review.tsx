import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useOnboardingStore } from '../../../store/onboarding.store';
import { apiClient } from '../../../lib/api/client';
import { getDeviceId } from '../../../lib/device-id';

export default function ReviewScreen() {
  const { draft, submissionStatus, setSubmitting, setSubmissionSuccess, setSubmissionError } = useOnboardingStore();

  const handleSubmit = async () => {
    setSubmitting();
    try {
      const deviceId = await getDeviceId();
      await apiClient.post('/v1/onboarding/submit', {
        deviceId,
        draft,
      });
      setSubmissionSuccess();
      Alert.alert('Success', 'Onboarding submitted successfully!', [
        { text: 'OK', onPress: () => router.replace('/(app)/(tabs)') },
      ]);
    } catch (error: any) {
      const message = error.response?.data?.error?.message || 'Submission failed';
      setSubmissionError(message);
      Alert.alert('Error', message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Review Your Information</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>
        <Text>Name: {draft.profile.fullName}</Text>
        <Text>DOB: {draft.profile.dateOfBirth}</Text>
        <Text>Nationality: {draft.profile.nationality}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Document</Text>
        <Text>Type: {draft.document.documentType}</Text>
        <Text>Number: {draft.document.documentNumber}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Address</Text>
        <Text>{draft.address.addressLine1}</Text>
        <Text>{draft.address.city}, {draft.address.country}</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handleSubmit}
        disabled={submissionStatus === 'submitting'}
      >
        {submissionStatus === 'submitting' ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Submit</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  section: { marginBottom: 20, padding: 12, backgroundColor: '#f5f5f5', borderRadius: 8 },
  sectionTitle: { fontWeight: 'bold', marginBottom: 8 },
  button: { backgroundColor: '#10B981', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontWeight: 'bold' },
});
