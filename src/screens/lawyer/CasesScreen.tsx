import { ScrollView, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LawyerStackParamList } from '../../navigation/types';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { ListRow } from '../../components/ListRow';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<LawyerStackParamList, 'Cases'>;

export function CasesScreen({ navigation }: Props) {
  const cases = useAppStore((state) => state.lawyerCases);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText role="title">Cases</AppText>
        {cases.map((item) => (
          <ListRow
            key={item.id}
            icon="folder-outline"
            title={item.clientName}
            subtitle={`${item.report.category} · ${item.status.replace('_', ' ')}`}
            onPress={() => navigation.navigate('Detail', { caseId: item.id })}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg },
});
