import { View, Text, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../../store/auth.store';
import { useThemeStore } from '../../../store/theme.store';
import { useVerificationStore } from '../../../store/verification.store';
import { useTheme } from '../../../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../../../constants/theme';

export default function SettingsScreen() {
  const { logout } = useAuthStore();
  const { toggle } = useThemeStore();
  const { status } = useVerificationStore();
  const { colors, isDark } = useTheme();

  const handleLogout = () => {
    logout();
    router.replace('/(auth)/login');
  };

  const handleBack = () => {
    router.back();
  };

  const getVerificationLabel = () => {
    switch (status?.status) {
      case 'APPROVED':
        return 'KYC Level 2 Verified';
      case 'IN_PROGRESS':
        return 'Verification Pending';
      case 'REJECTED':
        return 'Verification Failed';
      case 'MANUAL_REVIEW':
        return 'Under Review';
      default:
        return 'Not Verified';
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        {/* Verification Status Card */}
        <View style={[styles.verificationCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
          <View style={styles.verificationContent}>
            <View style={[styles.verificationIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons
                name={status?.status === 'APPROVED' ? 'checkmark-circle' : 'shield-checkmark'}
                size={32}
                color={colors.primary}
              />
            </View>
            <View>
              <Text style={[styles.verificationLabel, { color: colors.textSecondary }]}>
                VERIFICATION STATUS
              </Text>
              <Text style={[styles.verificationValue, { color: colors.text }]}>
                {getVerificationLabel()}
              </Text>
            </View>
          </View>
        </View>

        {/* Dark Mode Toggle */}
        <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="moon-outline" size={22} color={colors.textSecondary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggle}
              trackColor={{ false: '#e5e7eb', true: colors.primary }}
              thumbColor="#fff"
              ios_backgroundColor="#e5e7eb"
            />
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <Ionicons name="log-out-outline" size={22} color="#ef4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={[styles.versionText, { color: colors.textTertiary }]}>
          App Version 1.0.0
        </Text>
        <Text style={[styles.copyrightText, { color: colors.textTertiary }]}>
          2024 KYC Onboard Inc.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.lg,
  },
  verificationCard: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  verificationContent: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing.md,
  },
  verificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verificationLabel: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  verificationValue: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  settingsCard: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  settingLabel: {
    fontSize: fontSize.base,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  logoutText: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: '#ef4444',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  versionText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  copyrightText: {
    fontSize: 10,
    marginTop: spacing.xs,
  },
});
