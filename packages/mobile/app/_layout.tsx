import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useThemeStore } from '../store/theme.store';

export default function RootLayout() {
  const systemColorScheme = useColorScheme();
  const { mode, setResolvedTheme, resolvedTheme } = useThemeStore();

  useEffect(() => {
    if (mode === 'system' && systemColorScheme) {
      setResolvedTheme(systemColorScheme);
    }
  }, [mode, systemColorScheme, setResolvedTheme]);

  const isDark = resolvedTheme === 'dark';

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}
