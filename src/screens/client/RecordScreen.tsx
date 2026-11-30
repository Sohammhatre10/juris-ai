import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Network from 'expo-network';
import { ClientStackParamList } from '../../navigation/types';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { WaveformView } from '../../components/WaveformView';
import { Chip } from '../../components/Chip';
import { TranscriptionService } from '../../services/transcription';
import { NoiseService } from '../../services/noise';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Record'>;

function clock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function RecordScreen({ navigation }: Props) {
  const draft = useAppStore((state) => state.draft);
  const setDraft = useAppStore((state) => state.setDraft);
  const setOnline = useAppStore((state) => state.setOnline);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [words, setWords] = useState<string[]>(draft.transcript ? draft.transcript.split(/\s+/) : []);
  const [silence, setSilence] = useState(false);
  const [loud, setLoud] = useState(false);
  const [offline, setOffline] = useState(false);
  const cursor = useRef(words.length);
  const paused = useRef(false);
  const silenced = useRef(false);

  useEffect(() => {
    NoiseService.check().then((level) => setLoud(level === 'high'));
    Network.getNetworkStateAsync()
      .then((state) => {
        const connected = !!state.isConnected && state.isInternetReachable !== false;
        setOnline(connected);
        setOffline(!connected);
        if (!connected) setDraft({ offlineSaved: true });
      })
      .catch(() => setOnline(true));
  }, [setDraft, setOnline]);

  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    const stream = setInterval(() => {
      if (paused.current) return;
      const script = TranscriptionService.script();
      if (cursor.current >= script.length) return;
      if (!silenced.current && cursor.current === TranscriptionService.silenceAfterWord()) {
        silenced.current = true;
        paused.current = true;
        setSilence(true);
        setTimeout(() => {
          paused.current = false;
          setSilence(false);
        }, 3200);
        return;
      }
      cursor.current += 1;
      setWords(script.slice(0, cursor.current));
    }, 280);
    return () => {
      clearInterval(timer);
      clearInterval(stream);
    };
  }, [recording]);

  function done() {
    const transcript = words.join(' ').trim();
    setDraft({ transcript, flags: TranscriptionService.flags() });
    navigation.replace('Review');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        {loud ? (
          <View style={styles.banner}>
            <AppText role="body">Try a quieter spot</AppText>
          </View>
        ) : null}
        {offline ? <Chip label="Saved offline" /> : null}
        <AppText role="caption" color={colors.secondary}>
          {clock(seconds)} / 5:00
        </AppText>
        <WaveformView active={recording} />
        <Pressable accessibilityRole="button" accessibilityLabel={recording ? 'Pause microphone' : 'Start microphone'} onPress={() => setRecording((value) => !value)} style={styles.mic}>
          <AppText role="section" color={colors.white}>
            {recording ? 'Listening' : 'Mic'}
          </AppText>
        </Pressable>
        {silence ? (
          <AppText role="body" color={colors.secondary} style={styles.prompt}>
            Take your time. Tell me what happened first.
          </AppText>
        ) : null}
        <AppText role="body" style={styles.transcript}>
          {words.join(' ') || 'Your words will show here.'}
        </AppText>
      </View>
      <View style={styles.footer}>
        <PrimaryButton label="Done" onPress={done} disabled={words.length < 4} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: space.lg, alignItems: 'center', gap: space.md },
  banner: { alignSelf: 'stretch', backgroundColor: colors.mutedFill, borderRadius: 12, padding: 14 },
  mic: { width: 148, height: 148, borderRadius: 74, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginTop: space.lg },
  prompt: { textAlign: 'center' },
  transcript: { alignSelf: 'stretch', marginTop: space.md },
  footer: { padding: space.lg },
});
