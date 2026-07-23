/**
 * LogIn Screen — Besew Platform
 * Professional enterprise-grade design
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  Dimensions, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator, TextInput, StatusBar,
} from 'react-native';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const {width} = Dimensions.get('window');

export default function LogIn({navigation}) {
  const {login, loginWithAPI} = useContext(AuthContext);

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [modal, setModal]       = useState({visible:false,fail:false,title:'',message:''});

  const showError = (msg) =>
    setModal({visible:true, fail:true, title:'Sign In Failed', message:msg});

  const handleLogin = async () => {
    if (!email.trim())    { showError('Please enter your email address.'); return; }
    if (!password.trim()) { showError('Please enter your password.'); return; }
    setLoading(true);
    // 1. Real Account Service API
    const result = await loginWithAPI(email.trim(), password);
    if (result.success) { setLoading(false); return; }
    // 2. Fallback — legacy agency profiles
    try {
      const res  = await fetch('https://agency.besewonline.com/agency-profiles', {
        method:'GET', headers:{Accept:'application/json'},
      });
      if (res.ok) {
        const data = await res.json();
        const user = data.find(u => u.email === email.trim());
        if (!user)                          showError('No account found with this email.');
        else if (user.password !== password) showError('Incorrect password. Please try again.');
        else                                 login(user);
      } else {
        showError(result.message || 'Sign in failed. Please try again.');
      }
    } catch { showError('Network error. Please check your connection.'); }
    setLoading(false);
  };

  const DEMO_ROLES = [
    {label:'Agent',     sub:'Agency / BPO',    icon:'briefcase-account', color:'#3680E1', user:{account_type:1, agency_name:'Demo Agency',    email:'agent@demo.com'}},
    {label:'Broker',    sub:'Licensed Broker',  icon:'handshake-outline', color:'#9C27B0', user:{account_type:2, agency_name:'Demo Broker',    email:'broker@demo.com'}},
    {label:'Household', sub:'Home Employer',    icon:'home-heart',        color:'#E91E63', user:{account_type:4, agency_name:'Demo Household', email:'household@demo.com'}},
  ];

  return (
    <KeyboardAvoidingView style={{flex:1,backgroundColor:color.primary}}
      behavior={Platform.OS==='ios'?'padding':'height'}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content"/>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Top brand area */}
        <View style={s.brand}>
          <View style={s.logoWrap}>
            <Image source={require('../../assets/images/besewLogo.png')}
              style={s.logo} resizeMode="contain"/>
          </View>
          <Text style={s.brandName}>Besew</Text>
          <Text style={s.brandSub}>Ethiopian Household Worker Platform</Text>
        </View>

        {/* Form card */}
        <View style={s.card}>
          <Text style={s.title}>Welcome back</Text>
          <Text style={s.subtitle}>Sign in to continue</Text>

          {/* Email field */}
          <Text style={s.label}>Email Address</Text>
          <View style={s.field}>
            <MaterialCommunityIcons name="email-outline" size={20} color="#9CA3AF"/>
            <TextInput
              style={s.input}
              placeholder="your@email.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password field */}
          <Text style={s.label}>Password</Text>
          <View style={s.field}>
            <MaterialCommunityIcons name="lock-outline" size={20} color="#9CA3AF"/>
            <TextInput
              style={s.input}
              placeholder="Enter password"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
            />
            <TouchableOpacity onPress={()=>setShowPass(p=>!p)} hitSlop={{top:10,bottom:10,left:10,right:10}}>
              <MaterialCommunityIcons
                name={showPass ? 'eye-off' : 'eye'}
                size={20} color="#9CA3AF"/>
            </TouchableOpacity>
          </View>

          {/* Forgot password */}
          <TouchableOpacity style={s.forgotRow}
            onPress={()=>navigation.navigate('forgot-password')}>
            <Text style={s.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          {/* Sign In button */}
          <TouchableOpacity style={[s.signInBtn, isLoading&&{opacity:0.75}]}
            onPress={handleLogin} disabled={isLoading} activeOpacity={0.88}>
            {isLoading
              ? <ActivityIndicator color="#fff" size="small"/>
              : <>
                  <Text style={s.signInText}>Sign In</Text>
                  <AntDesign name="arrowright" size={18} color="#fff"/>
                </>}
          </TouchableOpacity>

          {/* Sign up */}
          <View style={s.signUpRow}>
            <Text style={s.signUpGray}>Don't have an account? </Text>
            <TouchableOpacity onPress={()=>navigation.navigate('terms')}>
              <Text style={s.signUpBlue}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Divider */}
        <View style={s.divRow}>
          <View style={s.div}/>
          <Text style={s.divText}>Quick Demo Access</Text>
          <View style={s.div}/>
        </View>

        {/* Role cards */}
        <View style={s.roleRow}>
          {DEMO_ROLES.map((r,i)=>(
            <TouchableOpacity key={i}
              style={[s.roleCard,{borderTopColor:r.color,borderTopWidth:3}]}
              onPress={()=>login(r.user)} activeOpacity={0.85}>
              <View style={[s.roleIcon,{backgroundColor:r.color+'18'}]}>
                <MaterialCommunityIcons name={r.icon} size={24} color={r.color}/>
              </View>
              <Text style={[s.roleLabel,{color:r.color}]}>{r.label}</Text>
              <Text style={s.roleSub}>{r.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.footer}>
          Besew Platform · Licensed Brokers · Verified Workers
        </Text>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v=>setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={()=>setModal(p=>({...p,visible:false}))}
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: {flexGrow:1, paddingBottom:30},
  // Brand
  brand:     {alignItems:'center', paddingTop:60, paddingBottom:36, backgroundColor:color.primary},
  logoWrap:  {width:72, height:72, borderRadius:36, backgroundColor:'rgba(255,255,255,0.2)',
    alignItems:'center', justifyContent:'center', marginBottom:12},
  logo:      {width:48, height:48},
  brandName: {fontSize:scale(30), fontFamily:'Nunito-Bold', color:'#fff', letterSpacing:1},
  brandSub:  {fontSize:scale(12), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.8)', marginTop:4},
  // Card
  card: {
    backgroundColor:'#fff', borderRadius:24, margin:16,
    padding:24, elevation:8,
    shadowColor:'#000', shadowOffset:{width:0,height:4},
    shadowOpacity:0.12, shadowRadius:12,
  },
  title:    {fontSize:scale(24), fontFamily:'Nunito-Bold', color:'#111827', marginBottom:4},
  subtitle: {fontSize:scale(14), fontFamily:'Kanit-Regular', color:'#6B7280', marginBottom:24},
  // Fields
  label: {fontSize:scale(13), fontFamily:'Nunito-Bold', color:'#374151', marginBottom:6},
  field: {
    flexDirection:'row', alignItems:'center', gap:10,
    backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#E5E7EB',
    borderRadius:12, paddingHorizontal:14, paddingVertical:4,
    marginBottom:16,
  },
  input: {
    flex:1, fontSize:scale(14), fontFamily:'Kanit-Regular',
    color:'#111827', paddingVertical:12,
  },
  // Forgot
  forgotRow: {alignSelf:'flex-end', marginBottom:22, marginTop:-8},
  forgotText:{fontSize:scale(13), fontFamily:'Nunito-Bold', color:color.primary},
  // Sign in btn
  signInBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
    backgroundColor:color.primary, borderRadius:14, paddingVertical:16,
    shadowColor:color.primary, shadowOffset:{width:0,height:6},
    shadowOpacity:0.35, shadowRadius:10, elevation:8,
  },
  signInText:{fontSize:scale(16), fontFamily:'Nunito-Bold', color:'#fff'},
  // Sign up
  signUpRow: {flexDirection:'row', justifyContent:'center', marginTop:20},
  signUpGray:{fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280'},
  signUpBlue:{fontSize:scale(13), fontFamily:'Nunito-Bold',   color:color.primary},
  // Divider
  divRow:   {flexDirection:'row', alignItems:'center', paddingHorizontal:16, marginVertical:16},
  div:      {flex:1, height:1, backgroundColor:'rgba(255,255,255,0.3)'},
  divText:  {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.7)', marginHorizontal:10},
  // Roles
  roleRow:  {flexDirection:'row', paddingHorizontal:16, gap:10},
  roleCard: {
    flex:1, backgroundColor:'#fff', borderRadius:14, padding:14,
    alignItems:'center', elevation:3,
  },
  roleIcon: {width:46,height:46, borderRadius:23, alignItems:'center', justifyContent:'center', marginBottom:8},
  roleLabel:{fontSize:scale(12), fontFamily:'Nunito-Bold', marginBottom:2},
  roleSub:  {fontSize:scale(9),  fontFamily:'Kanit-Regular', color:'#9CA3AF', textAlign:'center'},
  // Footer
  footer: {
    fontSize:scale(10), fontFamily:'Kanit-Regular',
    color:'rgba(255,255,255,0.6)', textAlign:'center',
    marginTop:16, paddingHorizontal:16,
  },
});
