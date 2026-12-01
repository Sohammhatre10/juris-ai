import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { ListRow } from '../../components/ListRow';
import { useAppStore } from '../../store/useAppStore';

export function ProfileScreen() {
  const session = useAppStore((state) => state.session);
  const online = useAppStore((state) => state.lawyerOnline);
  const logout = useAppStore((state) => state.logout);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.content}>
        <AppText role="title">Profile</AppText>
        <AppText role="section">{session?.name || 'Lawyer'}</AppText>
        <AppText role="caption" color={colors.secondary}>
          {session?.email} · {online ? 'Online' : 'Offline'}
        </AppText>
        <ListRow icon="log-out-outline" title="Log out" onPress={() => logout()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: 8 },
});
