import { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  AppState,
  AppStateStatus,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../../store/auth.store';
import { useVerificationStore } from '../../../store/verification.store';
import { apiClient } from '../../../lib/api/client';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

type VerificationStatusType = 'NOT_STARTED' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'MANUAL_REVIEW';

const statusConfig: Record<VerificationStatusType, {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  description: string;
}> = {
  NOT_STARTED: {
    icon: 'document-text-outline',
    label: 'Not Started',
    color: '#6b7280',
    description: 'Complete your KYC verification to unlock all features.',
  },
  IN_PROGRESS: {
    icon: 'time-outline',
    label: 'Verification Pending',
    color: '#f59e0b',
    description: 'Your identity documents are currently under review. This process typically takes 24-48 hours.',
  },
  APPROVED: {
    icon: 'checkmark-circle',
    label: 'Verified',
    color: '#22c55e',
    description: 'Your account is fully verified. You have access to all features.',
  },
  REJECTED: {
    icon: 'close-circle',
    label: 'Verification Failed',
    color: '#ef4444',
    description: 'Your verification was not successful. Please review and resubmit.',
  },
  MANUAL_REVIEW: {
    icon: 'eye-outline',
    label: 'Under Manual Review',
    color: '#8b5cf6',
    description: 'Your application requires additional review by our team.',
  },
};

// Polling interval in ms (5 seconds for demo, use 30s in production)
const POLLING_INTERVAL_MS = 5000;

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { status, setLoading, setStatus, setError } = useVerificationStore();
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { colors } = useTheme();

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const currentStatus = (status?.status || 'NOT_STARTED') as VerificationStatusType;

  // Check if we should be polling (only for pending statuses)
  const shouldPoll = currentStatus === 'IN_PROGRESS' || currentStatus === 'MANUAL_REVIEW';

  const fetchStatus = useCallback(async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoadingData(true);
      }
      setLoading();

      const statusRes = await apiClient.get('/v1/verification/status');
      setStatus(statusRes.data);
    } catch (error: any) {
      setError(error.response?.data?.error?.message || 'Failed to fetch data');
    } finally {
      setLoadingData(false);
      setRefreshing(false);
    }
  }, [setLoading, setStatus, setError]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  // Start polling
  const startPolling = useCallback(() => {
    stopPolling();
    if (shouldPoll) {
      pollingRef.current = setInterval(() => {
        if (appStateRef.current === 'active') {
          fetchStatus(false);
        }
      }, POLLING_INTERVAL_MS);
    }
  }, [shouldPoll, fetchStatus, stopPolling]);

  // Initial fetch
  useEffect(() => {
    fetchStatus(true);
  }, [fetchStatus]);

  // Start/stop polling based on status
  useEffect(() => {
    if (shouldPoll) {
      startPolling();
    } else {
      stopPolling();
    }
    return () => stopPolling();
  }, [shouldPoll, startPolling, stopPolling]);

  // Handle app state changes (pause polling when backgrounded)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App came to foreground - fetch immediately and restart polling
        fetchStatus(false);
        if (shouldPoll) {
          startPolling();
        }
      } else if (nextAppState.match(/inactive|background/)) {
        // App going to background - stop polling
        stopPolling();
      }
      appStateRef.current = nextAppState;
    });

    return () => subscription.remove();
  }, [fetchStatus, shouldPoll, startPolling, stopPolling]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStatus(false);
  };

  const handleStartOnboarding = () => {
    router.push('/(app)/onboarding/profile');
  };

  const handleSettings = () => {
    router.push('/(app)/(tabs)/settings');
  };

  const config = statusConfig[currentStatus];
  const showOnboardingButton = currentStatus === 'NOT_STARTED' || currentStatus === 'REJECTED';

  if (loadingData) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <TouchableOpacity onPress={handleSettings} style={styles.settingsButton}>
            <Ionicons name="settings-outline" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={[styles.greeting, { color: colors.text }]}>
            Hello, {user?.fullName || 'User'}
          </Text>
          <Text style={[styles.welcomeSubtitle, { color: colors.textSecondary }]}>
            Welcome back. Let's get your account verified to unlock all features.
          </Text>
        </View>

        {/* Status Card */}
        <View style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
          <LinearGradient
            colors={['#137fec', '#4facfe']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statusGradient}
          >
            <Ionicons name={config.icon} size={48} color="#fff" />
          </LinearGradient>

          <View style={styles.statusContent}>
            <View style={styles.statusHeader}>
              <View style={[styles.statusDot, { backgroundColor: config.color }]} />
              <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>
                CURRENT STATUS
              </Text>
            </View>
            <Text style={[styles.statusTitle, { color: colors.text }]}>
              {config.label}
            </Text>
            <Text style={[styles.statusDescription, { color: colors.textSecondary }]}>
              {config.description}
            </Text>
          </View>
        </View>

        {/* Action Button */}
        {showOnboardingButton && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={handleStartOnboarding}
            activeOpacity={0.9}
          >
            <Ionicons name="speedometer-outline" size={22} color="#fff" style={styles.buttonIcon} />
            <Text style={styles.actionButtonText}>
              {currentStatus === 'REJECTED' ? 'Retry Verification' : 'Start Onboarding'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Branding Footer */}
        <View style={styles.brandingFooter}>
          <View style={styles.brandingRow}>
            <Ionicons name="shield-checkmark" size={20} color={colors.textTertiary} />
            <Text style={[styles.brandingName, { color: colors.textTertiary }]}>SafeCheck</Text>
          </View>
          <Text style={[styles.brandingTagline, { color: colors.textTertiary }]}>
            SECURE IDENTITY ONBOARDING
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  headerSpacer: {
    width: 48,
  },
  settingsButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  greeting: {
    fontSize: fontSize['4xl'],
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    fontSize: fontSize.base,
    marginTop: spacing.xs,
    lineHeight: 22,
  },
  statusCard: {
    margin: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusGradient: {
    aspectRatio: 21 / 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusContent: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  statusTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginTop: spacing.xs,
  },
  statusDescription: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    height: 56,
    borderRadius: borderRadius.xl,
    shadowColor: '#137fec',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonIcon: {
    marginRight: spacing.sm,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  brandingFooter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingVertical: 48,
    opacity: 0.4,
  },
  brandingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  brandingName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  brandingTagline: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
