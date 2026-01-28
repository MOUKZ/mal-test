import { Stack, Redirect } from 'expo-router';
import { useAuthStore } from '../../store/auth.store';

export default function AppLayout() {
  const { status } = useAuthStore();

  // Auth guard - redirect to login if not authenticated
  if (status !== 'authenticated') {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="onboarding"
        options={{ presentation: 'modal' }}
      />
    </Stack>
  );
}
