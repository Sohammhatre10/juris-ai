import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';

export function LoginScreen() {
  const login = useAppStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AppText role="title">Saarthi</AppText>
        <AppText role="body" color={colors.secondary}>
          Sign in to tell your story, or to open the lawyer desk.
        </AppText>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="Email"
          placeholderTextColor={colors.secondary}
          value={email}
          onChangeText={setEmail}
          style={styles.input}
        />
        <TextInput
          secureTextEntry
          placeholder="Password"
          placeholderTextColor={colors.secondary}
          value={password}
          onChangeText={setPassword}
          style={styles.input}
        />
        {error ? (
          <AppText role="caption" color="#8A1C1C">
            {error}
          </AppText>
        ) : null}
        <PrimaryButton label={busy ? 'Signing in' : 'Sign in'} onPress={submit} disabled={busy || !email.trim() || !password} />
        <View style={styles.samples}>
          <AppText role="caption" color={colors.secondary}>
            Client: client@saarthi.app / Client@123
          </AppText>
          <AppText role="caption" color={colors.secondary}>
            Lawyer: lawyer@saarthi.app / Lawyer@123
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: space.lg, gap: space.md, justifyContent: 'center' },
  input: {
    minHeight: 56,
    borderRadius: radius.card,
    backgroundColor: colors.mutedFill,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.text,
  },
  samples: { gap: 4, marginTop: space.sm },
});
