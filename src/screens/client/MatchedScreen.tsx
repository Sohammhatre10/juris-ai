import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { LawyerCard } from '../../components/LawyerCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';
import { ApiService } from '../../services/api';
import type { LawyerProfile } from '../../services/types';

type Props = NativeStackScreenProps<ClientStackParamList, 'Matched'>;

export function MatchedScreen({ navigation }: Props) {
  const [query, setQuery] = useState('');
  const [lawyers, setLawyers] = useState<LawyerProfile[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const publishCase = useAppStore((state) => state.publishCase);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      ApiService.lawyers(query)
        .then((result) => {
          if (!active) return;
          setLawyers(result.lawyers);
          setSelectedId((current) => result.lawyers.some((lawyer) => lawyer.id === current) ? current : result.lawyers[0]?.id ?? '');
          setError('');
        })
        .catch((reason: unknown) => {
          if (active) setError(reason instanceof Error ? reason.message : 'Could not load lawyers.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  async function sendReport() {
    if (!selectedId) return;
    setSending(true);
    setError('');
    try {
      const caseId = await publishCase(selectedId);
      navigation.replace('Tracker', { caseId });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send the report.');
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <AppText role="caption" color={colors.secondary}>Step 5 of 6</AppText>
        <AppText role="title">Choose a lawyer</AppText>
        <TextInput
          accessibilityLabel="Search lawyers"
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name or practice area"
          placeholderTextColor={colors.secondary}
          style={styles.search}
        />
      </View>
      {loading ? <ActivityIndicator color={colors.text} style={styles.loading} /> : null}
      <ScrollView contentContainerStyle={styles.list}>
        {!loading && lawyers.length === 0 ? <AppText role="body">No registered lawyers match that search.</AppText> : null}
        {lawyers.map((lawyer) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedId === lawyer.id }}
            key={lawyer.id}
            onPress={() => setSelectedId(lawyer.id)}
            style={[styles.lawyer, selectedId === lawyer.id && styles.selected]}
          >
            <LawyerCard lawyer={lawyer} />
          </Pressable>
        ))}
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label={sending ? 'Sending report…' : 'Send report'} onPress={() => void sendReport()} disabled={!selectedId || loading || sending} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { padding: space.lg, gap: 10 },
  search: { minHeight: 52, borderRadius: radius.card, backgroundColor: colors.mutedFill, paddingHorizontal: space.md, fontSize: 16, color: colors.text },
  loading: { marginVertical: space.md },
  list: { paddingHorizontal: space.lg, gap: 10, paddingBottom: 16 },
  lawyer: { borderWidth: 1, borderColor: colors.divider, borderRadius: radius.card, padding: 8 },
  selected: { borderColor: colors.text, borderWidth: 2 },
  footer: { padding: space.lg },
});
