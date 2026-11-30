import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { useAppStore } from '../../store/useAppStore';
import { wordIsFlagged } from '../../services/transcription';

type Props = NativeStackScreenProps<ClientStackParamList, 'Review'>;

export function ReviewScreen({ navigation }: Props) {
  const draft = useAppStore((state) => state.draft);
  const setDraft = useAppStore((state) => state.setDraft);
  const resetDraft = useAppStore((state) => state.resetDraft);
  const [editing, setEditing] = useState<number | null>(null);
  const [value, setValue] = useState('');
  const words = draft.transcript.split(/(\s+)/);

  function saveWord(index: number) {
    let seen = 0;
    const next = words
      .map((token) => {
        if (/^\s+$/.test(token)) return token;
        const current = seen;
        seen += 1;
        return current === index ? value.trim() || token : token;
      })
      .join('');
    setDraft({ transcript: next.replace(/\s+/g, ' ').trim() });
    setEditing(null);
  }

  let wordIndex = -1;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <AppText role="caption" color={colors.secondary}>
          Step 1 of 6
        </AppText>
        <AppText role="title">Review transcript</AppText>
        <AppText role="body" style={styles.script}>
          {words.map((token, index) => {
            if (/^\s+$/.test(token)) return token;
            wordIndex += 1;
            const mine = wordIndex;
            const flagged = wordIsFlagged(token, draft.flags);
            return (
              <AppText
                key={`${token}-${index}`}
                role="body"
                onPress={() => {
                  setEditing(mine);
                  setValue(token);
                }}
                style={flagged ? styles.flag : undefined}
              >
                {token}
              </AppText>
            );
          })}
        </AppText>
        {editing !== null ? (
          <View style={styles.editRow}>
            <TextInput value={value} onChangeText={setValue} autoFocus style={styles.input} />
            <Pressable onPress={() => saveWord(editing)} style={styles.save}>
              <AppText role="body" color={colors.white}>
                Save
              </AppText>
            </Pressable>
          </View>
        ) : (
          <AppText role="caption" color={colors.secondary}>
            Amber words were hard to hear. Tap one to correct it.
          </AppText>
        )}
      </View>
      <View style={styles.footer}>
        <PrimaryButton label="Looks good" onPress={() => navigation.navigate('Confirm')} disabled={draft.transcript.trim().length < 8} />
        <SecondaryButton
          label="Record again"
          onPress={() => {
            resetDraft();
            navigation.replace('Record');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: space.lg, gap: space.md },
  script: { marginTop: space.sm },
  flag: { textDecorationLine: 'underline', textDecorationColor: colors.urgent, color: '#8A5A00' },
  editRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minHeight: 48, borderBottomWidth: 1, borderColor: colors.text, fontSize: 16, color: colors.text },
  save: { backgroundColor: colors.text, borderRadius: 20, paddingHorizontal: 16, minHeight: 40, justifyContent: 'center' },
  footer: { padding: space.lg, gap: 10 },
});
