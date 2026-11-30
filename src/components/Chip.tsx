import { Pressable, StyleSheet } from 'react-native';
import { colors, radius } from '../theme/tokens';
import { AppText } from './Text';

export function Chip({ label, tone = 'neutral', onPress }: { label: string; tone?: 'neutral' | 'urgent' | 'done'; onPress?: () => void }) {
  const background = tone === 'urgent' ? '#FFF6E4' : tone === 'done' ? '#E8F6EE' : colors.mutedFill;
  const color = tone === 'urgent' ? '#8A5A00' : tone === 'done' ? colors.done : colors.text;
  return (
    <Pressable accessibilityRole={onPress ? 'button' : 'text'} onPress={onPress} style={[styles.chip, { backgroundColor: background }]}>
      <AppText role="caption" color={color} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 32,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 13, lineHeight: 18 },
});
