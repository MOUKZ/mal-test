import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { borderRadius, fontSize, spacing } from '../constants/theme';

interface FormInputProps extends TextInputProps {
  label: string;
  hint?: string;
}

export function FormInput({ label, hint, style, ...props }: FormInputProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBackground,
            borderColor: colors.border,
            color: colors.text,
          },
          style,
        ]}
        placeholderTextColor={colors.textSecondary}
        {...props}
      />
      {hint && (
        <Text style={[styles.hint, { color: colors.textTertiary }]}>{hint}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.base,
  },
  hint: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
