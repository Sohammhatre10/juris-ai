import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, space } from '../theme/tokens';
import { AppText } from './Text';
import { CaseStatus } from '../services/types';

const STEPS: { id: CaseStatus; label: string }[] = [
  { id: 'sent', label: 'Sent' },
  { id: 'reviewing', label: 'Lawyer reviewing' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'resolved', label: 'Resolved' },
];

export function StatusTimeline({ status }: { status: CaseStatus }) {
  const current = STEPS.findIndex((step) => step.id === status);
  const finished = status === 'resolved';
  return (
    <View style={styles.wrap}>
      {STEPS.map((step, index) => {
        const done = index < current || (finished && index === current);
        const active = index === current && !finished;
        return (
          <View key={step.id} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, (done || active) && styles.dotOn]}>
                {done ? <Ionicons name="checkmark" size={12} color={colors.white} /> : null}
              </View>
              {index < STEPS.length - 1 ? <View style={[styles.line, index < current && styles.lineOn]} /> : null}
            </View>
            <AppText role="body" color={active || done ? colors.text : colors.secondary} style={active ? styles.bold : undefined}>
              {step.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  row: { flexDirection: 'row', gap: space.md, minHeight: 48 },
  rail: { width: 22, alignItems: 'center' },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  dotOn: { backgroundColor: colors.text, borderColor: colors.text },
  line: { width: 1, flex: 1, backgroundColor: colors.divider },
  lineOn: { backgroundColor: colors.text },
  bold: { fontWeight: '700' },
});
