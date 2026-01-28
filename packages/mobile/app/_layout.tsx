import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useThemeStore } from '../store/theme.store';
import { useTheme } from '../hooks/useTheme';

export default function RootLayout() {
  const systemColorScheme = useColorScheme();
  const { mode, setResolvedTheme } = useThemeStore();
  const { colors } = useTheme();

  useEffect(() => {
    if (mode === 'system' && systemColorScheme) {
      setResolvedTheme(systemColorScheme);
    }
  }, [mode, systemColorScheme, setResolvedTheme]);

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
      <StatusBar hidden />
    </>
  );
}
