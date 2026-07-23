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

const {width, height} = Dimensions.get('window');

const FEATURES = [
  {icon:'shield-check-outline',          color:'#4CAF50', text:'100% Verified Workers'},
  {icon:'trending-down',                  color:'#FF9800', text:'70% Lower Broker Fees'},
  {icon:'clock-fast',                     color:'#3680E1', text:'3–7 Day Placement'},
  {icon:'file-document-edit-outline',     color:'#9C27B0', text:'Ethiopian Labor Law Contracts'},
];

export default function Wellcome({navigation}) {
  const {SetLanguage, language, translate} = useContext(PreferenceContext);
  const [langOpen, setLangOpen] = useState(false);

  const langs = [{name:'English', code:'en'}, {name:'አማርኛ', code:'am'}];
  const currentLang = JSON.parse(language || '{"name":"English","code":"en"}');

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
          </TouchableOpacity>
          {langOpen && (
            <View style={styles.langDropdown}>
              {langs.map((l,i)=>(
                <TouchableOpacity key={i} style={styles.langOption}
                  onPress={()=>{SetLanguage(JSON.stringify(l)); setLangOpen(false);}}>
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
        <Text style={styles.sheetTitle}>Find Trusted Domestic Workers</Text>
        <Text style={styles.sheetSub}>
          Connect verified households, licensed brokers, and skilled domestic workers through one secure platform.
        </Text>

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
          <Text style={styles.primaryBtnText}>Sign In</Text>
          <AntDesign name="arrowright" size={18} color={color.white}/>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={()=>navigation.navigate('terms')}
          activeOpacity={0.88}>
          <Text style={styles.secondaryBtnText}>Create Account</Text>
        </TouchableOpacity>

        {/* Market stats */}
        <View style={styles.statsRow}>
          {[
            {val:'500K+', label:'Households'},
            {val:'1M+',   label:'Workers'},
            {val:'36B ETB', label:'Market Size'},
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
  langWrap:     {position:'absolute', top:50, right:20, zIndex:100},
  langBtn: {
    flexDirection:'row', alignItems:'center', gap:4,
    backgroundColor:'rgba(255,255,255,0.2)',
    borderRadius:20, paddingHorizontal:12, paddingVertical:6,
  },
  langText:     {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.white},
  langDropdown: {
    position:'absolute', top:36, right:0,
    backgroundColor:color.white, borderRadius:10, elevation:10,
    minWidth:120, overflow:'hidden',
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
