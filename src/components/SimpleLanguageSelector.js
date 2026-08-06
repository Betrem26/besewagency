/**
 * SimpleLanguageSelector — modal language picker
 */
import React, {useContext} from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
} from 'react-native';
import {PreferenceContext} from '../Hooks/useContext/Preference';
import {color} from '../styles/Styles';
import {scale} from 'react-native-size-matters';

const LANGS = [
  {name: 'English',      code: 'en', flag: '🇬🇧'},
  {name: 'አማርኛ',        code: 'am', flag: '🇪🇹'},
  {name: 'Afaan Oromoo', code: 'om', flag: '🇪🇹'},
  {name: 'ትግርኛ',        code: 'ti', flag: '🇪🇹'},
  {name: 'العربية',      code: 'ar', flag: '🇸🇦'},
  {name: 'Soomaali',     code: 'so', flag: '🇸🇴'},
];

export default function SimpleLanguageSelector({visible, onClose}) {
  const {SetLanguage, language} = useContext(PreferenceContext);

  const currentCode = (() => {
    try { return JSON.parse(language)?.code || 'en'; } catch { return 'en'; }
  })();

  const select = (lang) => {
    SetLanguage(JSON.stringify({name: lang.name, code: lang.code}));
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onClose}>
        <View style={s.sheet}>
          <Text style={s.title}>Select Language</Text>
          {LANGS.map((l, i) => (
            <TouchableOpacity
              key={i}
              style={[s.option, currentCode === l.code && s.optionActive]}
              onPress={() => select(l)}>
              <Text style={s.flag}>{l.flag}</Text>
              <Text style={[s.optionText, currentCode === l.code && {color: color.primary, fontFamily: 'Nunito-Bold'}]}>
                {l.name}
              </Text>
              {currentCode === l.code && (
                <Text style={{color: color.primary, fontSize: scale(12)}}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'center', alignItems:'center'},
  sheet:   {backgroundColor:'#fff', borderRadius:16, padding:16, width:'80%', elevation:10},
  title:   {fontFamily:'Nunito-Bold', fontSize:scale(16), color:'#111827', marginBottom:12, textAlign:'center'},
  option:  {flexDirection:'row', alignItems:'center', gap:12, paddingVertical:12, paddingHorizontal:8, borderRadius:10},
  optionActive: {backgroundColor: color.light_primary},
  flag:    {fontSize:scale(20)},
  optionText: {fontFamily:'Kanit-Regular', fontSize:scale(14), color:'#374151', flex:1},
});
