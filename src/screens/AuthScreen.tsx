import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { AppText } from '../components/Text';
import { useAppStore } from '../store/useAppStore';
import { colors, radius, space } from '../theme/tokens';
import type { UserRole } from '../services/types';

export function AuthScreen() {
  const login = useAppStore((state) => state.login);
  const register = useAppStore((state) => state.register);
  const authError = useAppStore((state) => state.authError);
  const [registering, setRegistering] = useState(false);
  const [role, setRole] = useState<UserRole>('client');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [areas, setAreas] = useState('Tenancy');
  const [languages, setLanguages] = useState('Hindi, English');
  const [years, setYears] = useState('0');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError('');
    setBusy(true);
    try {
      if (registering) {
        await register({
          name,
          email,
          password,
          role,
          areas: areas.split(',').map((item) => item.trim()).filter(Boolean),
          languages: languages.split(',').map((item) => item.trim()).filter(Boolean),
          years: Number(years) || 0,
        });
      } else {
        await login(email, password);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText role="title">Saarthi</AppText>
        <AppText role="body" color={colors.secondary}>
          {registering ? 'Create your client or lawyer account.' : 'Sign in to continue.'}
        </AppText>
        {registering ? (
          <>
            <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" />
            <View style={styles.roles}>
              {(['client', 'lawyer'] as const).map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: role === item }}
                  key={item}
                  onPress={() => setRole(item)}
                  style={[styles.role, role === item && styles.selectedRole]}
                >
                  <AppText role="body" color={role === item ? colors.white : colors.text}>
                    {item === 'client' ? 'Client' : 'Lawyer'}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Password (8+ characters)" value={password} onChangeText={setPassword} secureTextEntry />
        {registering && role === 'lawyer' ? (
          <>
            <Field label="Practice areas (comma-separated)" value={areas} onChangeText={setAreas} />
            <Field label="Languages (comma-separated)" value={languages} onChangeText={setLanguages} />
            <Field label="Years of experience" value={years} onChangeText={setYears} keyboardType="number-pad" />
          </>
        ) : null}
        {authError ? <AppText role="body" color={colors.urgent}>{authError}</AppText> : null}
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
        <PrimaryButton label={busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'} onPress={() => void submit()} disabled={busy} />
        {busy ? <ActivityIndicator color={colors.text} /> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setRegistering(!registering);
            setError('');
          }}
          style={styles.toggle}
        >
          <AppText role="body" color={colors.secondary}>
            {registering ? 'Already registered? Sign in' : 'New here? Create an account'}
          </AppText>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  ...props
}: {
  label: string;
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <AppText role="caption" color={colors.secondary}>{label}</AppText>
      <TextInput
        {...props}
        placeholder={label}
        placeholderTextColor={colors.secondary}
        style={styles.input}
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, padding: space.lg, paddingTop: space.xl, gap: space.md, justifyContent: 'center' },
  field: { minHeight: 64, borderRadius: radius.card, backgroundColor: colors.mutedFill, paddingHorizontal: space.md, paddingVertical: 8, justifyContent: 'center' },
  input: { minHeight: 40, fontSize: 16, color: colors.text },
  roles: { flexDirection: 'row', gap: 10 },
  role: { flex: 1, minHeight: 48, borderRadius: radius.card, borderWidth: 1, borderColor: colors.divider, alignItems: 'center', justifyContent: 'center' },
  selectedRole: { backgroundColor: colors.text, borderColor: colors.text },
  toggle: { alignItems: 'center', padding: space.sm },
});
