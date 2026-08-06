/**
 * FloatingLanguageButton — opens the full language selector modal
 */
import React, {useState} from 'react';
import {TouchableOpacity, Text, StyleSheet, View} from 'react-native';
import {useLocalization} from '../Hooks/useContext/Preference';
import {color} from '../styles/Styles';
import {scale} from 'react-native-size-matters';
import SimpleLanguageSelector from './SimpleLanguageSelector';

export default function FloatingLanguageButton({style, position, theme, size}) {
  const {currentLanguage} = useLocalization();
  const [selectorVisible, setSelectorVisible] = useState(false);

  // Show the 2-letter code or native abbreviation
  const label = currentLanguage?.code
    ? currentLanguage.code.toUpperCase().slice(0, 2)
    : 'EN';

  return (
    <>
      <TouchableOpacity
        style={[s.btn, style]}
        onPress={() => setSelectorVisible(true)}
        activeOpacity={0.85}>
        <Text style={s.flag}>🌐</Text>
        <Text style={s.label}>{label}</Text>
      </TouchableOpacity>

      <SimpleLanguageSelector
        visible={selectorVisible}
        onClose={() => setSelectorVisible(false)}
      />
    </>
  );
}

const s = StyleSheet.create({
  btn: {
    position: 'absolute',
    bottom: 80,
    right: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    zIndex: 99,
    shadowColor: color.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  flag: {
    fontSize: scale(14),
    lineHeight: 18,
  },
  label: {
    color: '#fff',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(9),
    lineHeight: 11,
  },
});
