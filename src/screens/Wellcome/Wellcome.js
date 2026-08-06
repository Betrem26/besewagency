/**
 * Welcome Screen — Besew Platform
 * First screen users see — professional, attractive design
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  Dimensions, StatusBar,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {useLocalization} from '../../Hooks/useContext/Preference';

const {width, height} = Dimensions.get('window');

export default function Wellcome({navigation}) {
  const {setLanguage, language, translate} = useLocalization();
  const t = (k) => {
    const val = translate(`auth.${k}`);
    if (typeof val === 'string') return val;
    // fallback map for missing keys
    const fallbacks = {
      'auth.feature_verified':  'Verified Workers',
      'auth.feature_fees':      'Lower Fees',
      'auth.feature_placement': 'Fast Placement',
      'auth.feature_contracts': 'Digital Contracts',
      'auth.welcome_title':     'Find Trusted Workers',
      'auth.welcome_sub':       'Connect with verified domestic workers through licensed brokers',
      'auth.stat_households':   'Households',
      'auth.stat_workers':      'Workers',
      'auth.stat_market':       'Market Size',
    };
    return fallbacks[`auth.${k}`] || k;
  };
  const [langOpen, setLangOpen] = useState(false);

  const langs = [
    {name:'English',    code:'en'},
    {name:'አማርኛ',      code:'am'},
    {name:'Afaan Oromoo', code:'om'},
    {name:'ትግርኛ',      code:'ti'},
    {name:'العربية',    code:'ar'},
    {name:'Soomaali',   code:'so'},
  ];
  const currentLang = JSON.parse(language || '{"name":"English","code":"en"}');

  const FEATURES = [
    {icon:'shield-check-outline',      color:'#4CAF50', text: t('feature_verified')},
    {icon:'trending-down',              color:'#FF9800', text: t('feature_fees')},
    {icon:'clock-fast',                 color:'#3680E1', text: t('feature_placement')},
    {icon:'file-document-edit-outline', color:'#9C27B0', text: t('feature_contracts')},
  ];

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content"/>

      {/* ── Background header ── */}
      <View style={styles.headerBg}>
        {/* Language switcher */}
        <View style={styles.langWrap}>
          <TouchableOpacity style={styles.langBtn} onPress={()=>setLangOpen(p=>!p)}>
            <MaterialCommunityIcons name="translate" size={16} color={color.white}/>
            <Text style={styles.langText}>{currentLang.name}</Text>
            <AntDesign name={langOpen?'up':'down'} size={12} color={color.white}/>
          </TouchableOpacity>{langOpen && (
            <View style={styles.langDropdown}>
              {langs.map((l,i)=>(
                <TouchableOpacity key={i} style={styles.langOption}
                  onPress={()=>{setLanguage(l.code); setLangOpen(false);}}>
                  <Text style={[styles.langOptionText,
                    currentLang.code===l.code && {color:color.primary, fontFamily:'Nunito-Bold'}]}>
                    {l.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Logo + brand */}
        <View style={styles.brandWrap}>
          <Image
            source={require('../../assets/images/besewLogo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.brandName}>Besew</Text>
          <Text style={styles.brandTagline}>Ethiopian Household Worker Platform</Text>
        </View>
      </View>

      {/* ── Bottom sheet ── */}
      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>{t('welcome_title')}</Text>
        <Text style={styles.sheetSub}>{t('welcome_sub')}</Text>

        {/* Feature chips */}
        <View style={styles.featuresGrid}>
          {FEATURES.map((f,i)=>(
            <View key={i} style={styles.featureChip}>
              <MaterialCommunityIcons name={f.icon} size={16} color={f.color}/>
              <Text style={[styles.featureText, {color:f.color}]}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* CTA buttons */}
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={()=>navigation.navigate('login')}
          activeOpacity={0.88}>
          <Text style={styles.primaryBtnText}>{String(translate('sign_in') || 'Sign In')}</Text>
          <AntDesign name="arrowright" size={18} color={color.white}/>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={()=>navigation.navigate('terms')}
          activeOpacity={0.88}>
          <Text style={styles.secondaryBtnText}>{String(translate('create_an_account') || 'Create Account')}</Text>
        </TouchableOpacity>

        {/* Market stats */}
        <View style={styles.statsRow}>
          {[
            {val:'500K+', label: t('stat_households')},
            {val:'1M+',   label: t('stat_workers')},
            {val:'36B ETB', label: t('stat_market')},
          ].map((s,i)=>(
            <View key={i} style={styles.statItem}>
              <Text style={styles.statVal}>{s.val}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex:1, backgroundColor:color.primary},
  // Header background
  headerBg: {
    flex:1, backgroundColor:color.primary,
    alignItems:'center', justifyContent:'center',
    paddingHorizontal:20,
  },
  langWrap:     {position:'absolute', top:50, right:20, zIndex:200},
  langBtn: {
    flexDirection:'row', alignItems:'center', gap:4,
    backgroundColor:'rgba(255,255,255,0.2)',
    borderRadius:20, paddingHorizontal:12, paddingVertical:6,
  },
  langText:     {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.white},
  langDropdown: {
    position:'absolute', top:36, right:0,
    backgroundColor:color.white, borderRadius:10, elevation:20, zIndex:200,
    minWidth:160, overflow:'visible',
    shadowColor:'#000', shadowOpacity:0.15, shadowOffset:{width:0,height:4}, shadowRadius:8,
  },
  langOption:     {paddingHorizontal:16, paddingVertical:10, borderBottomWidth:1, borderColor:'#F4F6FB'},
  langOptionText: {fontFamily:'Kanit-Regular', fontSize:scale(13), color:color.textBlack},
  brandWrap:      {alignItems:'center'},
  logo:           {width:scale(90), height:scale(90), marginBottom:8},
  brandName:      {fontFamily:'Nunito-Bold', fontSize:scale(36), color:color.white},
  brandTagline:   {fontFamily:'Kanit-Regular', fontSize:scale(13), color:'rgba(255,255,255,0.85)', textAlign:'center'},
  // Bottom sheet
  sheet: {
    backgroundColor:color.white,
    borderTopLeftRadius:30, borderTopRightRadius:30,
    padding:28, paddingBottom:40,
  },
  sheetTitle: {fontFamily:'Nunito-Bold', fontSize:scale(22), color:color.textBlack, marginBottom:8},
  sheetSub:   {fontFamily:'Kanit-Regular', fontSize:scale(13), color:color.textGray, lineHeight:20, marginBottom:20},
  // Features
  featuresGrid: {flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:24},
  featureChip:  {
    flexDirection:'row', alignItems:'center', gap:5,
    backgroundColor:'#F4F6FB', borderRadius:20,
    paddingHorizontal:10, paddingVertical:5,
  },
  featureText:  {fontFamily:'Kanit-Regular', fontSize:scale(10)},
  // Buttons
  primaryBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
    backgroundColor:color.primary, borderRadius:14,
    paddingVertical:16, marginBottom:12,
    shadowColor:color.primary, shadowOffset:{width:0,height:4},
    shadowOpacity:0.3, shadowRadius:8, elevation:6,
  },
  primaryBtnText:   {fontFamily:'Nunito-Bold', fontSize:scale(16), color:color.white},
  secondaryBtn: {
    borderWidth:2, borderColor:color.primary, borderRadius:14,
    paddingVertical:14, alignItems:'center', marginBottom:24,
  },
  secondaryBtnText: {fontFamily:'Nunito-Bold', fontSize:scale(16), color:color.primary},
  // Stats
  statsRow: {
    flexDirection:'row', justifyContent:'space-around',
    backgroundColor:'#F4F6FB', borderRadius:14, padding:16,
  },
  statItem:  {alignItems:'center'},
  statVal:   {fontFamily:'Nunito-Bold', fontSize:scale(18), color:color.primary},
  statLabel: {fontFamily:'Kanit-Regular', fontSize:scale(10), color:color.textGray, marginTop:2},
});
