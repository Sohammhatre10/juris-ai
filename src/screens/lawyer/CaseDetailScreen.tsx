import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LawyerStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<LawyerStackParamList, 'Detail'>;

export function CaseDetailScreen({ navigation, route }: Props) {
  const record = useAppStore((state) => state.lawyerCases.find((item) => item.id === route.params.caseId));
  const update = useAppStore((state) => state.updateLawyerCase);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [ask, setAsk] = useState(false);
  const [note, setNote] = useState('');

  const words = (record?.report.originalTranscript || '').split(/\s+/).filter(Boolean);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      setIndex((value) => {
        if (value >= words.length - 1) {
          setPlaying(false);
          return value;
        }
        return value + 1;
      });
    }, 280);
    return () => clearInterval(timer);
  }, [playing, words.length]);

  if (!record) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppText role="body">Case not found.</AppText>
      </SafeAreaView>
    );
  }

  const report = record.report;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <AppText role="title">{record.clientName}</AppText>
        <AppText role="caption" color={colors.secondary}>
          {report.category} · {report.urgency} · {report.emotionalTone}
        </AppText>
        <Section title="Summary">
          {report.summary.map((line) => (
            <AppText key={line} role="body">
              {line}
            </AppText>
          ))}
        </Section>
        <Section title="Timeline">
          {report.timeline.map((item) => (
            <AppText key={`${item.when}-${item.event}`} role="body">
              {item.when}: {item.event} ({item.certainty})
            </AppText>
          ))}
        </Section>
        <Section title="Parties">
          {report.parties.map((party) => (
            <AppText key={`${party.role}-${party.name}`} role="body">
              {party.role}: {party.name}
            </AppText>
          ))}
        </Section>
        <Section title="Amounts">
          {report.amounts.length === 0 ? <AppText role="body">unclear</AppText> : report.amounts.map((amount) => <AppText key={amount.value} role="body">{amount.value}</AppText>)}
        </Section>
        <Section title="Documents">
          {report.documents.length === 0 ? <AppText role="body">unclear</AppText> : report.documents.map((doc) => <AppText key={doc.name} role="body">{doc.name}</AppText>)}
        </Section>
        <Section title="Missing info">
          {report.missingInfo.length === 0 ? <AppText role="body">Nothing further was stated.</AppText> : report.missingInfo.map((item) => <AppText key={item} role="body">{item}</AppText>)}
        </Section>
        <Section title="Recording">
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} onPress={() => setPlaying((value) => !value)} style={styles.play}>
            <Ionicons name={playing ? 'pause' : 'play'} size={18} color={colors.text} />
            <AppText role="body">{playing ? 'Pause' : 'Play'}</AppText>
          </Pressable>
          <AppText role="body">
            {words.map((word, wordIndex) => (
              <AppText key={`${word}-${wordIndex}`} role="body" style={wordIndex === index && playing ? styles.spoken : undefined}>
                {word}{' '}
              </AppText>
            ))}
          </AppText>
        </Section>
        <View style={styles.columns}>
          <View style={styles.column}>
            <AppText role="section">Original</AppText>
            <AppText role="body">{report.originalTranscript}</AppText>
          </View>
          <View style={styles.column}>
            <AppText role="section">English</AppText>
            <AppText role="body">{report.englishTranscript}</AppText>
          </View>
        </View>
        {ask ? (
          <TextInput value={note} onChangeText={setNote} placeholder="Ask for one missing detail" placeholderTextColor={colors.secondary} style={styles.input} />
        ) : null}
        {record.status === 'sent' || record.status === 'reviewing' ? (
          <PrimaryButton label="Accept" onPress={() => update(record.id, 'accepted')} />
        ) : null}
        <SecondaryButton
          label="Request more info"
          onPress={() => {
            if (!ask) {
              setAsk(true);
              return;
            }
            if (note.trim().length > 2) update(record.id, 'reviewing', note.trim());
            setAsk(false);
          }}
        />
        {record.status !== 'resolved' ? <SecondaryButton label="Mark resolved" onPress={() => update(record.id, 'resolved')} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText role="section">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.lg, gap: 14, paddingBottom: 48 },
  back: { width: 44, height: 44, justifyContent: 'center' },
  section: { gap: 6, borderTopWidth: 1, borderColor: colors.divider, paddingTop: 12 },
  play: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spoken: { backgroundColor: colors.text, color: colors.white },
  columns: { flexDirection: 'row', gap: 12 },
  column: { flex: 1, gap: 6 },
  input: { minHeight: 56, borderBottomWidth: 1, borderColor: colors.text, fontSize: 16, color: colors.text },
});
