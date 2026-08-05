/**
 * FloatingLanguageButton — floating button to switch app language
 */
import React, {useContext} from 'react';
import {TouchableOpacity, Text, StyleSheet} from 'react-native';
import {PreferenceContext} from '../Hooks/useContext/Preference';
import {color} from '../styles/Styles';
import {scale} from 'react-native-size-matters';

export default function FloatingLanguageButton({style}) {
  const {language, setLanguage} = useContext(PreferenceContext);

  const isAmharic = (() => {
    try { return JSON.parse(language)?.code === 'am'; } catch { return false; }
  })();

  const toggle = () => {
    const next = isAmharic
      ? JSON.stringify({name: 'English', code: 'en'})
      : JSON.stringify({name: 'አማርኛ',   code: 'am'});
    setLanguage(next);
  };

  return (
    <TouchableOpacity style={[s.btn, style]} onPress={toggle} activeOpacity={0.85}>
      <Text style={s.label}>{isAmharic ? 'EN' : 'አማ'}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: {
    position: 'absolute',
    bottom: 80,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    zIndex: 99,
  },
  label: {
    color: '#fff',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
  },
});
