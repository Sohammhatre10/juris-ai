import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme/tokens';
import { LawyerProfile } from '../services/types';
import { AppText } from './Text';
import { Chip } from './Chip';

export function LawyerCard({ lawyer }: { lawyer: LawyerProfile }) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.photo}>
          <AppText role="section" color={colors.white}>
            {lawyer.initials}
          </AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText role="section">{lawyer.name}</AppText>
          <AppText role="caption" color={colors.secondary}>
            {lawyer.rating === undefined ? `${lawyer.years} years of practice` : `${lawyer.rating.toFixed(1)} rating · ${lawyer.years} years`}
          </AppText>
          <AppText role="caption" color={colors.secondary}>
            {lawyer.languages.join(', ')}
          </AppText>
        </View>
      </View>
      <View style={styles.chips}>
        {lawyer.areas.map((area) => (
          <Chip key={area} label={area} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.divider, borderRadius: radius.card, padding: space.md, gap: space.md },
  top: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  photo: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
