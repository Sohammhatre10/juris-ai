import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClientStackParamList } from '../../navigation/types';
import { colors } from '../../theme/tokens';
import { AppText } from '../../components/Text';

type Props = NativeStackScreenProps<ClientStackParamList, 'Matching'>;

export function MatchingScreen({ navigation }: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.08, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    const timer = setTimeout(() => navigation.replace('Matched'), 3000);
    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, [navigation, scale]);

  return (
    <SafeAreaView style={styles.safe}>
      <AppText role="caption" color={colors.secondary}>
        Step 4 of 6
      </AppText>
      <View style={styles.center}>
        <Animated.View style={[styles.ring, { transform: [{ scale }] }]} />
        <AppText role="section" style={styles.label}>
          Matching you with a lawyer
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, padding: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  ring: { width: 160, height: 160, borderRadius: 80, borderWidth: 10, borderColor: colors.text },
  label: { textAlign: 'center' },
});
