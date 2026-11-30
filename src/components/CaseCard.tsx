import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme/tokens';
import { CaseRecord } from '../services/types';
import { AppText } from './Text';
import { Chip } from './Chip';

function ago(iso: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export function CaseCard({ item, onPress }: { item: CaseRecord; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      <View style={styles.top}>
        <AppText role="section" style={{ flex: 1 }}>
          {item.clientName}
        </AppText>
        <AppText role="caption" color={colors.secondary}>
          {ago(item.createdAt)}
        </AppText>
      </View>
      <View style={styles.chips}>
        <Chip label={item.report.category} />
        <Chip label={item.report.urgency === 'high' ? 'Urgent' : item.report.urgency} tone={item.report.urgency === 'high' ? 'urgent' : 'neutral'} />
      </View>
      <AppText role="body" color={colors.secondary} numberOfLines={2}>
        {item.report.summary.slice(0, 2).join(' ')}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radius.card,
    padding: space.md,
    gap: 10,
    backgroundColor: colors.bg,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', gap: 8 },
});
