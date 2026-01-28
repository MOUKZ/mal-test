// Design system based on HTML mockups
export const colors = {
  light: {
    // Backgrounds
    background: '#f6f7f8',
    surface: '#ffffff',
    surfaceSecondary: '#f6f7f8',

    // Text
    text: '#111418',
    textSecondary: '#617589',
    textTertiary: '#9ca3af',

    // Brand
    primary: '#137fec',
    primaryHover: '#1171d4',

    // Borders
    border: '#dbe0e6',
    borderLight: '#f0f0f0',

    // Status
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#ef4444',

    // Others
    inputBackground: '#ffffff',
  },
  dark: {
    // Backgrounds
    background: '#101922',
    surface: '#1a2632',
    surfaceSecondary: '#1f2d3d',

    // Text
    text: '#ffffff',
    textSecondary: '#9ca3af',
    textTertiary: '#6b7280',

    // Brand
    primary: '#137fec',
    primaryHover: '#4facfe',

    // Borders
    border: '#374151',
    borderLight: '#1f2937',

    // Status
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#f87171',

    // Others
    inputBackground: '#1f2937',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
} as const;
