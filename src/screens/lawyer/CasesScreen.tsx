import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LawyerStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { ListRow } from '../../components/ListRow';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<LawyerStackParamList, 'Cases'>;

export function CasesScreen({ navigation }: Props) {
  const cases = useAppStore((state) => state.lawyerCases);
  const refreshCases = useAppStore((state) => state.refreshCases);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      refreshCases(query)
        .then(() => { if (active) setError(''); })
        .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load client cases.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, refreshCases]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText role="title">Cases</AppText>
        <TextInput
          accessibilityLabel="Search clients"
          value={query}
          onChangeText={setQuery}
          placeholder="Search clients, reports, or transcripts"
          placeholderTextColor={colors.secondary}
          style={styles.search}
        />
        {loading ? <ActivityIndicator color={colors.text} /> : null}
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
        {!loading && !error && cases.length === 0 ? <AppText role="body">No client cases found.</AppText> : null}
        {cases.map((item) => (
          <ListRow
            key={item.id}
            icon="folder-outline"
            title={item.clientName}
            subtitle={`${item.report.category} · ${item.status.replace('_', ' ')}`}
            onPress={() => navigation.navigate('Detail', { caseId: item.id })}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: 12 },
  search: { minHeight: 52, borderRadius: radius.card, backgroundColor: colors.mutedFill, paddingHorizontal: space.md, fontSize: 16, color: colors.text },
});
