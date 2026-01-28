import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack>
      <Stack.Screen name="profile" options={{ title: 'Profile' }} />
      <Stack.Screen name="document" options={{ title: 'Document' }} />
      <Stack.Screen name="address" options={{ title: 'Address' }} />
      <Stack.Screen name="consents" options={{ title: 'Consents' }} />
      <Stack.Screen name="review" options={{ title: 'Review' }} />
    </Stack>
  );
}
