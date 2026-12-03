import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Matching'>;

export function MatchingScreen({ navigation }: Props) {
  const draft = useAppStore((state) => state.draft);
  const createReport = useAppStore((state) => state.createReport);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (draft.reportId) {
      navigation.replace('Matched');
      return () => {
        active = false;
      };
    }

    const followUps = draft.answers
      .filter((answer) => answer.text.trim())
      .map((answer) => `Follow-up (${answer.prompt}): ${answer.text.trim()}`);
    const transcript = [draft.transcript.trim(), ...followUps].filter(Boolean).join('\n');

    createReport(transcript)
      .then(() => {
        if (active) navigation.replace('Matched');
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not create the lawyer report.');
      });

    return () => {
      active = false;
    };
  }, [attempt, createReport, draft.answers, draft.reportId, draft.transcript, navigation]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        {!error ? <ActivityIndicator size="large" color={colors.text} /> : null}
        <AppText role="section" style={styles.label}>
          {error ? 'Report could not be created' : 'Preparing your lawyer report'}
        </AppText>
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
        {error ? <PrimaryButton label="Try again" onPress={() => { setError(''); setAttempt((value) => value + 1); }} /> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, padding: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  label: { textAlign: 'center' },
});
