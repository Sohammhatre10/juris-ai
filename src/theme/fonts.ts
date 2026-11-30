import { TextStyle } from 'react-native';
import { type as size } from './tokens';

export function textStyle(role: 'title' | 'section' | 'body' | 'caption', loaded: boolean): TextStyle {
  const family = loaded
    ? role === 'title'
      ? 'Inter_700Bold'
      : role === 'section'
        ? 'Inter_600SemiBold'
        : 'Inter_400Regular'
    : undefined;
  const fontSize = role === 'title' ? size.title : role === 'section' ? size.section : role === 'body' ? size.body : size.caption;
  const fontWeight = role === 'title' ? '700' : role === 'section' ? '600' : '400';
  return {
    fontFamily: family,
    fontSize,
    fontWeight,
    lineHeight: Math.round(fontSize * 1.35),
  };
}
