import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { Chip } from '../../components/Chip';
import { ListRow } from '../../components/ListRow';
import { useAppStore } from '../../store/useAppStore';

const LANGUAGES = ['English', 'Hindi', 'Hinglish'] as const;

type Props = NativeStackScreenProps<ClientStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const user = useAppStore((state) => state.authUser);
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const cases = useAppStore((state) => state.clientCases);
  const resetDraft = useAppStore((state) => state.resetDraft);
  const logout = useAppStore((state) => state.logout);
  const refreshCases = useAppStore((state) => state.refreshCases);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    refreshCases()
      .then(() => setError(''))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not load your reports.'))
      .finally(() => setLoading(false));
  }, [refreshCases]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <AppText role="title">Hi {user?.name || 'there'}</AppText>
          <Chip
            label={language}
            onPress={() => {
              const index = LANGUAGES.indexOf(language);
              setLanguage(LANGUAGES[(index + 1) % LANGUAGES.length]);
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="What do you need help with?"
          style={styles.search}
          onPress={() => {
            resetDraft();
            navigation.navigate('Record');
          }}
        >
          <AppText role="body" color={colors.secondary} style={{ flex: 1 }}>
            What do you need help with?
          </AppText>
          <Ionicons name="mic" size={22} color={colors.text} />
        </Pressable>
        <AppText role="section" style={styles.section}>
          Recent
        </AppText>
        {loading ? <ActivityIndicator color={colors.text} /> : null}
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
        {!loading && !error && cases.length === 0 ? <AppText role="body" color={colors.secondary}>Your saved reports will appear here.</AppText> : null}
        {cases.map((item) => (
          <ListRow
            key={item.id}
            icon="document-text-outline"
            title={item.report.category}
            subtitle={`${item.report.summary[0]}`}
            onPress={() => navigation.navigate('Tracker', { caseId: item.id })}
          />
        ))}
        <ListRow
          icon="log-out-outline"
          title="Sign out"
          subtitle={user?.email}
          onPress={() => void logout().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not sign out.'))}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, paddingBottom: 40 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg },
  search: {
    minHeight: 64,
    borderRadius: radius.card,
    backgroundColor: colors.mutedFill,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  section: { marginTop: space.xl, marginBottom: space.sm },
});
