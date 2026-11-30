import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { CaseCard } from '../../components/CaseCard';
import { BottomSheet } from '../../components/BottomSheet';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { useAppStore } from '../../store/useAppStore';
import { CaseRecord } from '../../services/types';

const WINDOW = 15;

export function RequestsScreen() {
  const online = useAppStore((state) => state.lawyerOnline);
  const setOnline = useAppStore((state) => state.setLawyerOnline);
  const cases = useAppStore((state) => state.lawyerCases);
  const update = useAppStore((state) => state.updateLawyerCase);
  const decline = useAppStore((state) => state.declineCase);
  const [active, setActive] = useState<CaseRecord | null>(null);
  const [left, setLeft] = useState(WINDOW);

  const counts = {
    new: cases.filter((item) => item.status === 'sent' || item.status === 'reviewing').length,
    progress: cases.filter((item) => item.status === 'accepted' || item.status === 'in_progress').length,
    resolved: cases.filter((item) => item.status === 'resolved').length,
  };
  const incoming = cases.filter((item) => item.status === 'sent');

  useEffect(() => {
    if (!active) return undefined;
    setLeft(WINDOW);
    const timer = setInterval(() => {
      setLeft((value) => {
        if (value <= 1) {
          decline(active.id);
          setActive(null);
          return WINDOW;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [active, decline]);

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * (1 - left / WINDOW);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <AppText role="title">Requests</AppText>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: online }} onPress={() => setOnline(!online)} style={[styles.toggle, online && styles.toggleOn]}>
            <AppText role="caption" color={online ? colors.white : colors.text}>
              {online ? 'Online' : 'Offline'}
            </AppText>
          </Pressable>
        </View>
        <View style={styles.counters}>
          <Counter label="New" value={counts.new} />
          <Counter label="In progress" value={counts.progress} />
          <Counter label="Resolved" value={counts.resolved} />
        </View>
        {!online ? (
          <AppText role="body" color={colors.secondary}>
            You are offline. New requests are hidden.
          </AppText>
        ) : (
          incoming.map((item) => <CaseCard key={item.id} item={item} onPress={() => setActive(item)} />)
        )}
      </ScrollView>
      <BottomSheet visible={!!active} onClose={() => setActive(null)}>
        {active ? (
          <View style={styles.sheet}>
            <View style={styles.ringRow}>
              <Svg width={64} height={64}>
                <Circle cx={32} cy={32} r={radius} stroke={colors.divider} strokeWidth={4} fill="none" />
                <Circle
                  cx={32}
                  cy={32}
                  r={radius}
                  stroke={colors.text}
                  strokeWidth={4}
                  fill="none"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={dash}
                  strokeLinecap="round"
                  transform="rotate(-90 32 32)"
                />
              </Svg>
              <View style={styles.ringText}>
                <AppText role="section">{left}s</AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText role="section">{active.clientName}</AppText>
                <AppText role="caption" color={colors.secondary}>
                  {active.report.category} · {active.report.urgency} · {active.report.emotionalTone}
                </AppText>
              </View>
            </View>
            <AppText role="body">{active.report.summary[0]}</AppText>
            <PrimaryButton
              label="Accept"
              onPress={() => {
                update(active.id, 'accepted');
                setActive(null);
              }}
            />
            <SecondaryButton
              label="Decline"
              onPress={() => {
                decline(active.id);
                setActive(null);
              }}
            />
          </View>
        ) : null}
      </BottomSheet>
    </SafeAreaView>
  );
}

function Counter({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.counter}>
      <AppText role="section">{value}</AppText>
      <AppText role="caption" color={colors.secondary}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: 12, paddingBottom: 32 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggle: { minHeight: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: colors.mutedFill, justifyContent: 'center' },
  toggleOn: { backgroundColor: colors.text },
  counters: { flexDirection: 'row', gap: 8 },
  counter: { flex: 1, borderWidth: 1, borderColor: colors.divider, borderRadius: 12, padding: 12, gap: 2 },
  sheet: { gap: 12 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ringText: { position: 'absolute', left: 0, width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
});
