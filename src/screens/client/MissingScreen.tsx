import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LlmService } from '../../services/llm';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Missing'>;

export function MissingScreen({ navigation }: Props) {
  const questions = LlmService.questions();
  const answerQuestion = useAppStore((state) => state.answerQuestion);
  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const question = questions[index];

  function goNext(skip: boolean) {
    if (!skip && text.trim()) {
      answerQuestion({ id: question.id, prompt: question.prompt, text: text.trim() });
    } else {
      answerQuestion({ id: question.id, prompt: question.prompt, text: '' });
    }
    setText('');
    setListening(false);
    if (index + 1 >= questions.length) {
      navigation.replace('Matching');
      return;
    }
    setIndex(index + 1);
  }

  function mic() {
    setListening(true);
    setTimeout(() => setListening(false), 1500);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <AppText role="caption" color={colors.secondary}>
          Step 3 of 6 · {index + 1} of {questions.length}
        </AppText>
        <AppText role="title">{question.prompt}</AppText>
        <View style={styles.field}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={listening ? 'Listening' : 'Type your answer'}
            placeholderTextColor={colors.secondary}
            style={styles.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Answer by microphone" onPress={mic} style={styles.mic}>
            <Ionicons name="mic" size={20} color={colors.text} />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => goNext(true)}>
          <AppText role="body" color={colors.secondary}>
            Skip
          </AppText>
        </Pressable>
      </View>
      <View style={styles.footer}>
        <PrimaryButton label={index + 1 === questions.length ? 'Continue' : 'Next'} onPress={() => goNext(false)} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: space.lg, gap: space.md },
  field: {
    minHeight: 64,
    borderRadius: radius.card,
    backgroundColor: colors.mutedFill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  input: { flex: 1, fontSize: 16, color: colors.text, minHeight: 56 },
  mic: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: space.lg },
});
