import { useThemeStore } from '../store/theme.store';
import { colors } from '../constants/theme';

export function useTheme() {
  const { resolvedTheme } = useThemeStore();
  const isDark = resolvedTheme === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  return {
    isDark,
    colors: themeColors,
  };
}
