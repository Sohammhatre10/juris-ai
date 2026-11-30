import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { colors } from '../theme/tokens';
import { textStyle } from '../theme/fonts';
import { useFontsReady } from '../theme/FontGate';

type Props = Omit<TextProps, 'style' | 'role'> & {
  role?: 'title' | 'section' | 'body' | 'caption';
  color?: string;
  style?: TextStyle | TextStyle[];
};

export function AppText({ role = 'body', color = colors.text, style, ...props }: Props) {
  const loaded = useFontsReady();
  return <RNText {...props} style={[textStyle(role, loaded), { color }, style]} />;
}
