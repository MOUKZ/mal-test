import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../../../store/auth.store';
import { useVerificationStore } from '../../../store/verification.store';
import { apiClient } from '../../../lib/api/client';

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { status, isLoading, setLoading, setStatus, setError } = useVerificationStore();
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoadingUser(true);
      setLoading();

      // Fetch verification status
      const statusRes = await apiClient.get('/v1/verification/status');
      setStatus(statusRes.data);
    } catch (error: any) {
      setError(error.response?.data?.error?.message || 'Failed to fetch data');
    } finally {
      setLoadingUser(false);
    }
  };

  const handleStartOnboarding = () => {
    router.push('/(app)/onboarding/profile');
  };

  if (loadingUser) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome, {user?.fullName}</Text>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Verification Status</Text>
        <Text style={styles.statusValue}>{status?.status || 'NOT_STARTED'}</Text>
      </View>

      {status?.status === 'NOT_STARTED' && (
        <TouchableOpacity style={styles.button} onPress={handleStartOnboarding}>
          <Text style={styles.buttonText}>Start Onboarding</Text>
        </TouchableOpacity>
      )}

      {status?.status === 'IN_PROGRESS' && (
        <Text style={styles.infoText}>Your application is being reviewed.</Text>
      )}

      {status?.status === 'APPROVED' && (
        <Text style={styles.successText}>Your account is verified!</Text>
      )}

      {status?.status === 'REJECTED' && (
        <Text style={styles.errorText}>
          Verification rejected. {status.details?.reasons?.join(', ')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    marginTop: 60,
  },
  statusCard: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  statusLabel: {
    fontSize: 14,
    color: '#666',
  },
  statusValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  infoText: {
    color: '#666',
    textAlign: 'center',
  },
  successText: {
    color: '#10B981',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  errorText: {
    color: '#EF4444',
    textAlign: 'center',
  },
});
