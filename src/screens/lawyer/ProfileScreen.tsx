import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { ListRow } from '../../components/ListRow';
import { useAppStore } from '../../store/useAppStore';

export function ProfileScreen() {
  const setMode = useAppStore((state) => state.setMode);
  const online = useAppStore((state) => state.lawyerOnline);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.content}>
        <AppText role="title">Profile</AppText>
        <AppText role="section">Meera Kulkarni</AppText>
        <AppText role="caption" color={colors.secondary}>
          {online ? 'Online' : 'Offline'} · Tenancy
        </AppText>
        <ListRow icon="person-outline" title="Client home" subtitle="Back to Ramesh" onPress={() => setMode('client')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: 8 },
});
