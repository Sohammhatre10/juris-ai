import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { StatusTimeline } from '../../components/StatusTimeline';
import { Chip } from '../../components/Chip';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Tracker'>;

export function TrackerScreen({ navigation, route }: Props) {
  const record = useAppStore((state) => state.clientCases.find((item) => item.id === route.params.caseId));
  const sendMessage = useAppStore((state) => state.sendClientMessage);
  const refreshCases = useAppStore((state) => state.refreshCases);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(!record);
  const [error, setError] = useState('');

  useEffect(() => {
    refreshCases()
      .then(() => setError(''))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not load this case.'))
      .finally(() => setLoading(false));
  }, [refreshCases, route.params.caseId]);

  if (!record) {
    return (
      <SafeAreaView style={styles.safe}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.popToTop()} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        {loading ? <ActivityIndicator color={colors.text} /> : <AppText role="body">{error || 'Case not found.'}</AppText>}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.popToTop()} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <AppText role="caption" color={colors.secondary}>
          Step 6 of 6
        </AppText>
        <AppText role="title">{record.report.category}</AppText>
        {record.offlineSaved ? <Chip label="Saved offline" /> : null}
        <StatusTimeline status={record.status} />
        <View style={styles.card}>
          <AppText role="section">Case summary</AppText>
          {record.report.summary.map((line) => (
            <AppText key={line} role="body" color={colors.secondary}>
              {line}
            </AppText>
          ))}
          <AppText role="caption" color={colors.secondary}>
            {record.report.amounts.map((amount) => amount.value).join(', ') || 'No amount stated'}
          </AppText>
        </View>
        <Pressable style={styles.message} onPress={() => setOpen(true)}>
          <Ionicons name="chatbubble-outline" size={22} color={colors.text} />
          <View style={{ flex: 1 }}>
            <AppText role="body">Message lawyer</AppText>
            <AppText role="caption" color={colors.secondary}>
              {record.message || 'Send a short note'}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>
        {open ? (
          <View style={styles.composer}>
            <TextInput value={note} onChangeText={setNote} placeholder="Write a note" placeholderTextColor={colors.secondary} style={styles.input} />
            <PrimaryButton
              label="Send"
              disabled={note.trim().length < 2}
              onPress={() => {
                setError('');
                void sendMessage(record.id, note.trim())
                  .then(() => {
                    setOpen(false);
                    setNote('');
                  })
                  .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not send this message.'));
              }}
            />
          </View>
        ) : null}
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.lg, gap: space.md, paddingBottom: 40 },
  back: { width: 44, height: 44, justifyContent: 'center' },
  card: { borderWidth: 1, borderColor: colors.divider, borderRadius: radius.card, padding: space.md, gap: 8 },
  message: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  composer: { gap: 10 },
  input: { minHeight: 56, borderBottomWidth: 1, borderColor: colors.text, fontSize: 16, color: colors.text },
});
