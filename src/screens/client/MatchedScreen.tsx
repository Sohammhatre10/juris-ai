import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors, space } from '../../theme/tokens';
import { AppText } from '../../components/Text';
import { BottomSheet } from '../../components/BottomSheet';
import { LawyerCard } from '../../components/LawyerCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton } from '../../components/SecondaryButton';
import { LAWYERS } from '../../services/mockData';
import { useAppStore } from '../../store/useAppStore';

type Props = NativeStackScreenProps<ClientStackParamList, 'Matched'>;

export function MatchedScreen({ navigation }: Props) {
  const index = useAppStore((state) => state.draft.lawyerIndex);
  const nextLawyer = useAppStore((state) => state.nextLawyer);
  const publishCase = useAppStore((state) => state.publishCase);
  const lawyer = LAWYERS[index % LAWYERS.length];
  const [sending, setSending] = useState(false);

  async function confirm() {
    setSending(true);
    const caseId = await publishCase();
    navigation.replace('Tracker', { caseId });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <AppText role="caption" color={colors.secondary}>
          Step 5 of 6
        </AppText>
        <AppText role="title">Lawyer matched</AppText>
      </View>
      <BottomSheet visible>
        <View style={styles.sheet}>
          <LawyerCard lawyer={lawyer} />
          <PrimaryButton label={sending ? 'Sending' : 'Confirm lawyer'} disabled={sending} onPress={confirm} />
          <SecondaryButton label="See another" onPress={nextLawyer} />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { padding: space.lg, gap: 8 },
  sheet: { gap: 12 },
});
