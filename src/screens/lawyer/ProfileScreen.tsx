import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { ListRow } from '../../components/ListRow';
import { useAppStore } from '../../store/useAppStore';

export function ProfileScreen() {
  const user = useAppStore((state) => state.authUser);
  const logout = useAppStore((state) => state.logout);
  const online = useAppStore((state) => state.lawyerOnline);
  const [error, setError] = useState('');
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.content}>
        <AppText role="title">Profile</AppText>
        <AppText role="section">{user?.name}</AppText>
        <AppText role="caption" color={colors.secondary}>
          {online ? 'Online' : 'Offline'} · {user?.areas.join(', ') || 'Lawyer'}
        </AppText>
        <AppText role="caption" color={colors.secondary}>{user?.email}</AppText>
        {error ? <AppText role="body" color={colors.urgent}>{error}</AppText> : null}
        <ListRow
          icon="log-out-outline"
          title="Sign out"
          subtitle="End this session"
          onPress={() => void logout().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not sign out.'))}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: 8 },
});
