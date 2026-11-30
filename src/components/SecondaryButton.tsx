import { Pressable, StyleSheet } from 'react-native';
import { colors, layout, radius } from '../theme/tokens';
import { AppText } from './Text';

export function SecondaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, (disabled || pressed) && styles.dim]}>
      <AppText role="section" style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: layout.buttonHeight,
    borderRadius: radius.pill,
    backgroundColor: colors.mutedFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  dim: { opacity: 0.45 },
  label: { fontSize: 16, lineHeight: 22 },
});
