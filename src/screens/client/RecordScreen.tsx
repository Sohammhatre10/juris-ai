import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { ClientStackParamList } from '../../navigation/types';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { WaveformView } from '../../components/WaveformView';
import { ApiService } from '../../services/api';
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
  const [seconds, setSeconds] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const words = draft.transcript ? draft.transcript.split(/\s+/) : [];
  const busy = useRef(false);

  const stopRecording = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setError('');
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) throw new Error('The recording could not be saved. Please try again.');
      setProcessing(true);
      const transcript = await ApiService.transcribe(uri);
      const updatedTranscript = [draft.transcript, transcript].filter(Boolean).join(' ').trim();
      setDraft({ transcript: updatedTranscript, flags: [] });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not transcribe the recording.');
    } finally {
      setProcessing(false);
      busy.current = false;
    }
  }, [draft.transcript, recorder, setDraft]);

  useEffect(() => {
    if (!recorderState.isRecording) return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [recorderState.isRecording]);

  useEffect(() => {
    if (seconds < 300 || !recorderState.isRecording) return undefined;
    const timer = setTimeout(() => void stopRecording(), 0);
    return () => clearTimeout(timer);
  }, [seconds, recorderState.isRecording, stopRecording]);

  async function toggleRecording() {
    setError('');
    if (recorderState.isRecording) {
      await stopRecording();
      return;
    }
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Microphone access needed', 'Allow microphone access in Settings to record your story.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setSeconds(0);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not start microphone recording.');
    }
  }

  function done() {
    navigation.replace('Review');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <AppText role="caption" color={colors.secondary}>
          {clock(seconds)} / 5:00
        </AppText>
        <WaveformView active={recorderState.isRecording} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recorderState.isRecording ? 'Stop microphone and transcribe' : 'Start microphone recording'}
          disabled={processing}
          onPress={() => void toggleRecording()}
          style={[styles.mic, processing && styles.dim]}
        >
          <AppText role="section" color={colors.white}>
            {processing ? 'Transcribing' : recorderState.isRecording ? 'Stop' : 'Mic'}
          </AppText>
        </Pressable>
        {processing ? <ActivityIndicator color={colors.text} /> : null}
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
        <AppText role="body" style={styles.transcript}>
          {draft.transcript || 'Your words will show here after you stop recording.'}
        </AppText>
      </View>
      <View style={styles.footer}>
        <PrimaryButton label="Done" onPress={done} disabled={words.length < 4 || recorderState.isRecording || processing} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: space.lg, alignItems: 'center', gap: space.md },
  mic: { width: 148, height: 148, borderRadius: 74, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginTop: space.lg },
  dim: { opacity: 0.45 },
  transcript: { alignSelf: 'stretch', marginTop: space.md },
  footer: { padding: space.lg },
});
