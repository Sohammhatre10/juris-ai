import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../theme/tokens';

export function WaveformView({ active }: { active: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      anim.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(Animated.timing(anim, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [active, anim]);

  return (
    <View style={styles.row}>
      {Array.from({ length: 24 }, (_, index) => {
        const peak = 10 + ((index * 13) % 36);
        const height = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [8, peak, 8] });
        return <Animated.View key={index} style={[styles.bar, { height: active ? height : 8 }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  bar: { width: 4, borderRadius: 2, backgroundColor: colors.text },
});
