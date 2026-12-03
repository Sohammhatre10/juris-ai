import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { ClientStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Confirm'>;

export function ConfirmScreen({ navigation }: Props) {
  const draft = useAppStore((state) => state.draft);
  const language = useAppStore((state) => state.language);

  function speak() {
    const code = language === 'Hindi' ? 'hi-IN' : 'en-IN';
    Speech.stop();
    Speech.speak(draft.transcript, { language: code, rate: 0.95 });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <AppText role="caption" color={colors.secondary}>Step 2 of 6</AppText>
        <AppText role="title">Check what we heard</AppText>
        <View style={styles.card}>
          <AppText role="body">{draft.transcript}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="Play transcript" onPress={speak} style={styles.play}>
            <Ionicons name="play" size={18} color={colors.text} />
            <AppText role="body">Listen</AppText>
          </Pressable>
        </View>
        <AppText role="caption" color={colors.secondary}>
          Your lawyer report will be created from this voice transcript and any follow-up answers.
        </AppText>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Continue" onPress={() => navigation.navigate('Missing')} />
        <SecondaryButton label="Record more" onPress={() => navigation.navigate('Record')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: space.lg, gap: space.md },
  card: { borderWidth: 1, borderColor: colors.divider, borderRadius: radius.card, padding: space.md, gap: 10 },
  play: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  footer: { padding: space.lg, gap: 10 },
});
