/**
 * BrokerProfile — full profile with photo upload, party + account update
 * Photo → Party Service multipart `photo`
 * Name/phone/email → Account + Party APIs
 */
import React, {useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  Image, TextInput, ActivityIndicator, StatusBar,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {launchImageLibrary} from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../Hooks/useContext/PartyContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import PhoneOtpVerify from '../../components/auth/PhoneOtpVerify';
import {navigateBroker} from '../../navigation/brokerNavigate';

const LOCAL_PHOTO_KEY = 'broker_local_photo';

export default function BrokerProfile({navigation}) {
  const {
    userInfo, logout, updateAccountProfile, syncLocalAvatar,
    userToken, setUserInfo,
  } = useContext(AuthContext);
  const {
    partyProfile, getMyPartyProfile, updatePartyProfile,
    simpleRegister, isLoading: partyLoading,
  } = useContext(PartyContext);

  const [form, setForm] = useState({
    name: '', phone: '', email: '', region: '', city: '', country: 'Ethiopia',
  });
  const [photoUri, setPhotoUri] = useState(null);
  const [saving, setSaving]     = useState(false);
  const [loading, setLoading]   = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [modal, setModal]       = useState({visible:false, fail:false, title:'', message:''});

  const displayPhoto = useMemo(() => {
    if (photoUri) return photoUri;
    if (partyProfile?._localPhoto) return partyProfile._localPhoto;
    if (partyProfile?.photo_url)   return partyProfile.photo_url;
    const fromParty = resolvePartyPhotoUrl(partyProfile);
    if (fromParty) return fromParty;
    return userInfo?.profilePicture || userInfo?.avatar || null;
  }, [photoUri, partyProfile, userInfo]);

  const hydrate = useCallback(async () => {
    setLoading(true);
    const localPhoto = await AsyncStorage.getItem(LOCAL_PHOTO_KEY).catch(() => null);
    if (localPhoto) setPhotoUri(localPhoto);
    let party = partyProfile;
    if (userToken) {
      const res = await getMyPartyProfile();
      if (res.success) party = res.data;
    }
    setForm({
      name:    party?.name     || userInfo?.profile_name || userInfo?.agency_name || 'Broker',
      phone:   party?.phone_number || userInfo?.phone_number || userInfo?.phonenumber || '',
      email:   party?.email    || userInfo?.email || '',
      region:  party?.region   || 'Addis Ababa',
      city:    party?.city     || '',
      country: party?.country  || 'Ethiopia',
    });
    setLoading(false);
  }, [getMyPartyProfile, partyProfile, userInfo, userToken]);

  useEffect(() => { hydrate(); }, []);

  const pickPhoto = async () => {
    try {
      const result = await launchImageLibrary({mediaType:'photo', selectionLimit:1, quality:0.85});
      if (result.didCancel || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
        Alert.alert('File too large', 'Choose an image under 10 MB.'); return;
      }
      setPhotoUri(asset.uri);
      await AsyncStorage.setItem(LOCAL_PHOTO_KEY, asset.uri).catch(() => {});
      await syncLocalAvatar(asset.uri);
      setUserInfo?.(prev => ({...(prev || userInfo || {}), profilePicture: asset.uri, avatar: asset.uri}));
    } catch {
      Alert.alert('Photo', 'Could not open gallery.');
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { Alert.alert('Required', 'Please enter your name.'); return; }
    setSaving(true);
    let partyOk = true, partyMsg = '';
    if (userToken) {
      if (!partyProfile?.party_id && !userInfo?.party_id) {
        const created = await simpleRegister({
          name: form.name.trim(),
          email: form.email.trim() || undefined,
          phone_number: form.phone.trim() || undefined,
          party_type: {id:2, name:'Agency'},
          country: 'Ethiopia',
          created_by: '_self',
        });
        if (!created.success) { partyOk = false; partyMsg = created.message; }
      }
      if (partyOk) {
        const files = photoUri ? {photo: photoUri} : {};
        const upd = await updatePartyProfile(
          {
            name: form.name.trim(),
            phone_number: form.phone.trim() || undefined,
            country: form.country || 'Ethiopia',
            city: form.city.trim() || undefined,
            region: form.region.trim() || undefined,
            party_id: partyProfile?.party_id || userInfo?.party_id,
          },
          files,
        );
        if (!upd.success) { partyOk = false; partyMsg = upd.message; }
        else {
          const url = upd.data?.photo_url || resolvePartyPhotoUrl(upd.data) || photoUri;
          if (url) await syncLocalAvatar(url);
        }
      }
      await updateAccountProfile({
        account_id: userInfo?.account_id,
        profile_name: form.name.trim(),
        phonenumber: form.phone.trim(),
        email: form.email.trim(),
      });
    } else {
      if (photoUri) await syncLocalAvatar(photoUri);
      const next = {
        ...(userInfo || {}),
        profile_name: form.name.trim(), agency_name: form.name.trim(),
        phone_number: form.phone.trim(), email: form.email.trim(),
        region: form.region, city: form.city,
        profilePicture: photoUri || userInfo?.profilePicture,
        avatar: photoUri || userInfo?.avatar,
      };
      setUserInfo?.(next);
      await AsyncStorage.setItem('userInfo', JSON.stringify(next)).catch(() => {});
    }
    setSaving(false);
    setEditMode(false);
    setModal({
      visible: true,
      fail: userToken && !partyOk,
      title: partyOk || !userToken ? 'Profile saved' : 'Partially saved',
      message: partyOk || !userToken ? 'Broker profile updated.' : partyMsg || 'Party update failed.',
    });
  };

  const handleLogout = () => Alert.alert('Log Out', 'Are you sure?', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Log Out', style: 'destructive', onPress: () => logout()},
  ]);

  const MENU = [
    {icon:'inbox-outline',           label:'Job Requests',    color:'#3680E1', route:'broker-requests'},
    {icon:'account-group-outline',   label:'My Candidates',   color:'#9C27B0', route:'broker-candidates'},
    {icon:'cash-check',              label:'Commissions',     color:'#4CAF50', route:'broker-commissions'},
    {icon:'file-document-outline',   label:'Contracts',       color:'#FF9800', route:'broker-contracts'},
    {icon:'shield-star-outline',     label:'Trust Score',     color:'#3680E1', route:'trust-score'},
    {icon:'bell-outline',            label:'Notifications',   color:'#00BCD4', route:'broker-requests'},
    {icon:'shield-lock-outline',     label:'Broker License',  color:'#607D8B', route:null},
    {icon:'help-circle-outline',     label:'Help & Support',  color:'#9E9E9E', route:null},
  ];

  const brokerName = form.name || partyProfile?.name || userInfo?.agency_name || 'Broker';

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity style={s.hBack} onPress={() => navigation.goBack()}>
            <AntDesign name="arrowleft" size={20} color="#fff" />
          </TouchableOpacity>
        ) : <View style={[s.hBack, {backgroundColor:'transparent'}]} />}
        <View style={{flex:1}}>
          <Text style={s.hTitle}>Broker Profile</Text>
          <Text style={s.hSub}>Licensed Domestic Worker Broker</Text>
        </View>
        <TouchableOpacity
          style={[s.editBtn, editMode && {backgroundColor:'rgba(255,255,255,0.3)'}]}
          onPress={() => setEditMode(e => !e)}>
          <MaterialCommunityIcons name={editMode ? 'close' : 'pencil-outline'} size={18} color="#fff" />
          <Text style={s.editBtnText}>{editMode ? 'Cancel' : 'Edit'}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color={color.primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

          {/* Avatar card */}
          <View style={s.avatarCard}>
            <TouchableOpacity style={s.avatarWrap} onPress={editMode ? pickPhoto : undefined} activeOpacity={editMode ? 0.8 : 1}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={s.avatarImg} />
              ) : (
                <View style={s.avatarFallback}>
                  <MaterialCommunityIcons name="briefcase-account" size={52} color={color.primary} />
                </View>
              )}
              {editMode && (
                <View style={s.camBadge}>
                  <MaterialCommunityIcons name="camera" size={16} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            <Text style={s.avatarName}>{brokerName}</Text>
            <Text style={s.avatarEmail}>{form.email || userInfo?.email || 'broker@besewonline.com'}</Text>
            <View style={s.badge}>
              <MaterialCommunityIcons name="shield-check-outline" size={13} color={color.green} />
              <Text style={s.badgeText}>Licensed Domestic Worker Broker</Text>
            </View>

            {editMode && (
              <TouchableOpacity style={s.changePhotoBtn} onPress={pickPhoto}>
                <MaterialCommunityIcons name="image-edit-outline" size={16} color={color.primary} />
                <Text style={s.changePhotoText}>
                  {displayPhoto ? 'Change photo' : 'Upload photo'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Edit form */}
          {editMode && (
            <View style={s.card}>
              <Text style={s.section}>Edit profile</Text>
              {[
                {key:'name',   label:'Full name / business name', keyboard:'default'},
                {key:'phone',  label:'Phone (+251…)',            keyboard:'phone-pad'},
                {key:'email',  label:'Email',                    keyboard:'email-address'},
                {key:'region', label:'Region',                   keyboard:'default'},
                {key:'city',   label:'City',                     keyboard:'default'},
              ].map(field => (
                <View key={field.key} style={s.field}>
                  <Text style={s.label}>{field.label}</Text>
                  <View style={s.inputBox}>
                    <TextInput
                      style={s.input}
                      value={form[field.key]}
                      onChangeText={v => setForm(p => ({...p, [field.key]: v}))}
                      keyboardType={field.keyboard}
                      autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
                      placeholderTextColor={color.outline}
                      placeholder={`Enter ${field.label}`}
                    />
                  </View>
                </View>
              ))}
              <TouchableOpacity
                style={[s.saveBtn, (saving || partyLoading) && {opacity:0.7}]}
                onPress={handleSave}
                disabled={saving || partyLoading}>
                {saving || partyLoading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.saveBtnText}>Save profile</Text>}
              </TouchableOpacity>
            </View>
          )}

          <PhoneOtpVerify
            phone={form.phone}
            title="Verify phone (OTP)"
            onVerified={() =>
              setModal({
                visible: true,
                fail: false,
                title: 'Verified',
                message: 'Phone number verified successfully.',
              })
            }
          />

          {/* Broker License info */}
          {!editMode && (
            <View style={[s.card, {borderLeftWidth:4, borderLeftColor:color.primary}]}>
              <Text style={s.section}>Broker License</Text>
              {[
                ['License Type',     'Licensed Employment Broker'],
                ['Platform Fee',     '10% commission (first month per placement)'],
                ['Placement Target', '250,000+ households by Year 5'],
                ['Placement Speed',  '3–7 days (vs 15–30 days manual)'],
              ].map(([l,v],i) => (
                <View key={i} style={s.row}>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{l}</Text>
                  <Text style={[textStyles.text_regular,      {fontSize:scale(12), flex:1, textAlign:'right'}]}>{v}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Quick access menu */}
          <View style={s.card}>
            <Text style={s.section}>Quick access</Text>
            {MENU.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[s.menuRow, i < MENU.length-1 && s.menuBorder]}
                onPress={() => item.route ? navigateBroker(navigation, item.route) : null}>
                <View style={[s.menuIcon, {backgroundColor: item.color + '18'}]}>
                  <MaterialCommunityIcons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={s.menuLabel}>{item.label}</Text>
                {item.route && <AntDesign name="right" size={13} color={color.textGray} />}
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
            <MaterialCommunityIcons name="logout" size={20} color={color.red} />
            <Text style={s.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <View style={{height:28}} />
        </ScrollView>
      )}

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex:1, backgroundColor:'#F4F6FB'},
  center: {flex:1, alignItems:'center', justifyContent:'center'},
  header: {
    backgroundColor: color.primary, paddingTop:48, paddingBottom:16,
    paddingHorizontal:16, flexDirection:'row', alignItems:'center', gap:10,
  },
  hBack: {
    width:36, height:36, borderRadius:18,
    backgroundColor:'rgba(255,255,255,0.2)', alignItems:'center', justifyContent:'center',
  },
  hTitle: {fontFamily:'Nunito-Bold', fontSize:scale(17), color:'#fff'},
  hSub:   {fontFamily:'Kanit-Regular', fontSize:scale(11), color:'rgba(255,255,255,0.8)'},
  editBtn: {
    flexDirection:'row', alignItems:'center', gap:5,
    backgroundColor:'rgba(255,255,255,0.18)', borderRadius:10,
    paddingHorizontal:10, paddingVertical:6,
  },
  editBtnText: {fontFamily:'Nunito-Bold', fontSize:scale(12), color:'#fff'},
  scroll: {padding:16, paddingBottom:40},
  avatarCard: {
    backgroundColor:'#fff', borderRadius:16, padding:20,
    alignItems:'center', marginBottom:14, elevation:2,
  },
  avatarWrap: {position:'relative', marginBottom:10},
  avatarImg:  {width:104, height:104, borderRadius:52, borderWidth:3, borderColor:color.light_primary},
  avatarFallback: {
    width:104, height:104, borderRadius:52,
    backgroundColor:color.white_primary, alignItems:'center', justifyContent:'center',
    borderWidth:3, borderColor:color.light_primary,
  },
  camBadge: {
    position:'absolute', right:2, bottom:2,
    width:32, height:32, borderRadius:16,
    backgroundColor:color.primary, alignItems:'center', justifyContent:'center',
    borderWidth:2, borderColor:'#fff',
  },
  avatarName:  {fontFamily:'Nunito-Bold', fontSize:scale(18), color:'#111827'},
  avatarEmail: {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.textGray, marginTop:2},
  badge: {
    flexDirection:'row', alignItems:'center', marginTop:10,
    backgroundColor:color.light_green, borderRadius:12,
    paddingHorizontal:10, paddingVertical:4, gap:5,
  },
  badgeText:   {color:color.green, fontSize:scale(11), fontFamily:'Kanit-Regular'},
  changePhotoBtn: {
    flexDirection:'row', alignItems:'center', gap:6, marginTop:12,
    paddingHorizontal:14, paddingVertical:8, borderRadius:20,
    borderWidth:1.5, borderColor:color.light_primary,
  },
  changePhotoText: {fontFamily:'Nunito-Bold', fontSize:scale(12), color:color.primary},
  card: {
    backgroundColor:'#fff', borderRadius:14, padding:14,
    marginBottom:14, elevation:2,
  },
  section: {fontFamily:'Nunito-Bold', fontSize:scale(14), color:'#111827', marginBottom:12},
  row:    {flexDirection:'row', paddingVertical:5, borderBottomWidth:1, borderColor:'#F4F6FB'},
  field:  {marginBottom:10},
  label:  {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.textGray, marginBottom:4},
  inputBox: {
    borderWidth:1.5, borderColor:color.outline,
    borderRadius:10, paddingHorizontal:12, paddingVertical:8,
  },
  input:   {fontFamily:'Kanit-Regular', fontSize:scale(13), color:'#111827', padding:0},
  saveBtn: {
    marginTop:8, backgroundColor:color.primary, borderRadius:12,
    paddingVertical:14, alignItems:'center', justifyContent:'center',
  },
  saveBtnText: {fontFamily:'Nunito-Bold', fontSize:scale(15), color:'#fff'},
  menuRow:    {flexDirection:'row', alignItems:'center', paddingVertical:12},
  menuBorder: {borderBottomWidth:1, borderColor:'#F4F6FB'},
  menuIcon:   {width:38, height:38, borderRadius:19, alignItems:'center', justifyContent:'center'},
  menuLabel:  {flex:1, marginLeft:12, fontFamily:'Kanit-Regular', fontSize:scale(14), color:'#111827'},
  logoutBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center',
    backgroundColor:'#fff', borderRadius:14, padding:16,
    elevation:2, borderWidth:1.5, borderColor:color.red, gap:8,
  },
  logoutText: {fontFamily:'Nunito-Bold', fontSize:scale(14), color:color.red},
});
