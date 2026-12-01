import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { Pressable } from 'react-native';
import { ClientStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { Chip } from '../../components/Chip';
import { LlmService } from '../../services/llm';
import { Report } from '../../services/types';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Confirm'>;

export function ConfirmScreen({ navigation }: Props) {
  const draft = useAppStore((state) => state.draft);
  const token = useAppStore((state) => state.session?.token);
  const setDraft = useAppStore((state) => state.setDraft);
  const language = useAppStore((state) => state.language);
  const [report, setReport] = useState<Report | null>(null);
  const [notice, setNotice] = useState('');
  const dates = report?.timeline.map((item) => item.when).filter((when) => when !== 'unclear') ?? [];

  useEffect(() => {
    let cancel = false;
    LlmService.build(token, draft.transcript, draft.flags, draft.answers).then((built) => {
      if (cancel) return;
      setReport(built.report);
      setNotice(built.notice || '');
      setDraft({ report: built.report });
    });
    return () => {
      cancel = true;
    };
    // Rebuild only when the words being confirmed change. Saving the report must not call the model again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.transcript, token]);

  function speak() {
    if (!report) return;
    const code = language === 'Hindi' ? 'hi-IN' : 'en-IN';
    Speech.stop();
    Speech.speak(report.summary.join(' '), { language: code, rate: 0.95 });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <AppText role="caption" color={colors.secondary}>
          Step 2 of 6
        </AppText>
        <AppText role="title">Here's what we understood</AppText>
        {notice ? (
          <AppText role="caption" color={colors.secondary}>
            {notice}
          </AppText>
        ) : null}
        {!report ? (
          <AppText role="body">Reading what you said…</AppText>
        ) : (
          <>
            <View style={styles.card}>
              {report.summary.map((line) => (
                <AppText key={line} role="body">
                  {line}
                </AppText>
              ))}
              <Pressable accessibilityRole="button" accessibilityLabel="Play summary" onPress={speak} style={styles.play}>
                <Ionicons name="play" size={18} color={colors.text} />
                <AppText role="body">Play</AppText>
              </Pressable>
            </View>
            <View style={styles.chips}>
              <Chip label={report.category} />
              <Chip label={report.urgency === 'high' ? 'Urgent' : report.urgency} tone={report.urgency === 'high' ? 'urgent' : 'neutral'} />
              {report.amounts.map((amount) => (
                <Chip key={amount.value} label={amount.value} />
              ))}
              {dates.map((date) => (
                <Chip key={date} label={date} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Yes, that's right"
          disabled={!report}
          onPress={() => {
            const pending = report?.suggestedQuestions.filter(Boolean) ?? [];
            navigation.navigate(pending.length > 0 ? 'Missing' : 'Matching');
          }}
        />
        <SecondaryButton label="Add more" onPress={() => navigation.navigate('Record')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.lg, gap: space.md },
  card: { borderWidth: 1, borderColor: colors.divider, borderRadius: radius.card, padding: space.md, gap: 10 },
  play: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { padding: space.lg, gap: 10 },
});
