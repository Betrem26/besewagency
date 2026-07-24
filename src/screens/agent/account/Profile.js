/**
 * Agent / Agency Profile — modern redesign with live API
 * Photo → Party Service multipart `photo`
 * Name/phone/email → Account + Party APIs
 */
import React, {useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  Image, TextInput, ActivityIndicator, StatusBar, Linking,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {launchImageLibrary} from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../../Hooks/useContext/PartyContext';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import PhoneOtpVerify from '../../../components/auth/PhoneOtpVerify';

const LOCAL_PHOTO_KEY = 'agent_local_photo';

export default function AgentProfile({navigation}) {
  const {
    userInfo, logout, updateAccountProfile, syncLocalAvatar,
    userToken, setUserInfo,
  } = useContext(AuthContext);
  const {
    partyProfile, companyProfile, getMyPartyProfile, getMyCompany,
    updatePartyProfile, simpleRegister, isLoading: partyLoading,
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
    const fromParty = resolvePartyPhotoUrl(partyProfile);
    if (fromParty) return fromParty;
    const fromCompany = resolvePartyPhotoUrl(companyProfile);
    if (fromCompany) return fromCompany;
    return userInfo?.profilePicture || userInfo?.avatar || null;
  }, [photoUri, partyProfile, companyProfile, userInfo]);

  const hydrate = useCallback(async () => {
    setLoading(true);
    const localPhoto = await AsyncStorage.getItem(LOCAL_PHOTO_KEY).catch(() => null);
    if (localPhoto) setPhotoUri(localPhoto);
    let party = partyProfile, company = companyProfile;
    if (userToken) {
      const [pRes, cRes] = await Promise.all([
        getMyPartyProfile().catch(() => ({})),
        getMyCompany().catch(() => ({})),
      ]);
      if (pRes.success) party   = pRes.data;
      if (cRes.success) company = cRes.data;
    }
    setForm({
      name:    company?.name || party?.name     || userInfo?.profile_name || userInfo?.agency_name || 'Agency',
      phone:   party?.phone_number              || userInfo?.phone_number || userInfo?.phonenumber || '',
      email:   party?.email || company?.email   || userInfo?.email || '',
      region:  company?.region || party?.region || 'Addis Ababa',
      city:    company?.city   || party?.city   || '',
      country: party?.country  || 'Ethiopia',
    });
    setLoading(false);
  }, [getMyPartyProfile, getMyCompany, partyProfile, companyProfile, userInfo, userToken]);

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
    if (!form.name.trim()) { Alert.alert('Required', 'Please enter agency name.'); return; }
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
      const accountId = userInfo?.account_id || userInfo?.id || userInfo?._id || userInfo?.party_id;
      await updateAccountProfile({
        account_id: accountId,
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
      message: partyOk || !userToken ? 'Agency profile updated successfully.' : partyMsg || 'Party service update failed.',
    });
  };

  const handleLogout = () => Alert.alert('Log Out', 'Are you sure you want to log out?', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Log Out', style: 'destructive', onPress: () => logout()},
  ]);

  const agencyName = form.name || userInfo?.agency_name || 'Agency';

  const MENU = [
    {icon:'account-group-outline', label:'Manage Employees',  color:'#9C27B0', route:'manage-employees', params:{AccountInfo:{agency_name: agencyName}}},
    {icon:'briefcase-plus-outline',label:'Post a Job',         color:'#3680E1', route:'postjob'},
    {icon:'compare-horizontal',    label:'Match Workers',      color:'#FF9800', route:'match-screen'},
    {icon:'cash-multiple',         label:'Commissions',        color:'#4CAF50', route:'commission-screen'},
    {icon:'chart-bar',             label:'Reports',            color:'#E91E63', route:'reports'},
    {icon:'cog-outline',           label:'Settings',           color:'#607D8B', route:'settings'},
  ];

  const SOCIAL = [
    {name:'facebook', icon:'facebook', url:'https://www.facebook.com/', color:'#1877F2'},
    {name:'linkedin', icon:'linkedin',  url:'https://www.linkedin.com/', color:'#0A66C2'},
    {name:'telegram', icon:'telegram',  url:'https://web.telegram.org/', color:'#2CA5E0'},
  ];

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
          <Text style={s.hTitle}>Agency Profile</Text>
          <Text style={s.hSub}>Account · Party profile · Company</Text>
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

          {/* Avatar + info card */}
          <View style={s.avatarCard}>
            <TouchableOpacity
              style={s.avatarWrap}
              onPress={editMode ? pickPhoto : undefined}
              activeOpacity={editMode ? 0.8 : 1}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={s.avatarImg} />
              ) : (
                <View style={s.avatarFallback}>
                  <MaterialCommunityIcons name="office-building-outline" size={52} color={color.primary} />
                </View>
              )}
              {editMode && (
                <View style={s.camBadge}>
                  <MaterialCommunityIcons name="camera" size={16} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            <Text style={s.avatarName}>{agencyName}</Text>
            <Text style={s.avatarSub}>{form.email || userInfo?.email || 'agency@besewonline.com'}</Text>
            <Text style={s.avatarLocation}>
              <MaterialCommunityIcons name="map-marker-outline" size={13} color={color.textGray} />
              {' '}{form.region || 'Addis Ababa'}{form.city ? `, ${form.city}` : ''}
            </Text>

            <View style={s.statusRow}>
              <View style={[s.badge, {backgroundColor:color.light_green}]}>
                <MaterialCommunityIcons name="check-decagram" size={13} color={color.green} />
                <Text style={[s.badgeText, {color:color.green}]}>Verified Agency</Text>
              </View>
              <View style={[s.badge, {backgroundColor:color.white_primary}]}>
                <MaterialCommunityIcons name="star" size={13} color="#FFC107" />
                <Text style={[s.badgeText, {color:color.primary}]}>80 / 100</Text>
              </View>
            </View>

            {/* Social links */}
            <View style={s.socialRow}>
              {SOCIAL.map((sc, i) => (
                <TouchableOpacity
                  key={i}
                  style={[s.socialBtn, {backgroundColor: sc.color + '18'}]}
                  onPress={() => Linking.openURL(sc.url)}>
                  <MaterialCommunityIcons name={sc.icon} size={20} color={sc.color} />
                </TouchableOpacity>
              ))}
            </View>

            {editMode && (
              <TouchableOpacity style={s.changePhotoBtn} onPress={pickPhoto}>
                <MaterialCommunityIcons name="image-edit-outline" size={16} color={color.primary} />
                <Text style={s.changePhotoText}>
                  {displayPhoto ? 'Change logo / photo' : 'Upload logo / photo'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Edit form */}
          {editMode && (
            <View style={s.card}>
              <Text style={s.section}>Edit agency info</Text>
              {[
                {key:'name',   label:'Agency / company name', keyboard:'default'},
                {key:'phone',  label:'Phone (+251…)',         keyboard:'phone-pad'},
                {key:'email',  label:'Email',                 keyboard:'email-address'},
                {key:'region', label:'Region',                keyboard:'default'},
                {key:'city',   label:'City',                  keyboard:'default'},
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
                  : <Text style={s.saveBtnText}>Save changes</Text>}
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

          {/* Agency stats */}
          {!editMode && (
            <View style={s.statsRow}>
              {[
                {label:'Employees', val:'50+', icon:'account-group-outline', color:'#3680E1'},
                {label:'Placements', val:'120', icon:'briefcase-check', color:'#4CAF50'},
                {label:'Rating', val:'80%', icon:'star-circle-outline', color:'#FFC107'},
              ].map((stat, i) => (
                <View key={i} style={[s.statBox, {borderTopColor: stat.color}]}>
                  <MaterialCommunityIcons name={stat.icon} size={20} color={stat.color} />
                  <Text style={[s.statVal, {color: stat.color}]}>{stat.val}</Text>
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Agency description */}
          {!editMode && (
            <View style={s.card}>
              <Text style={s.section}>About</Text>
              <Text style={s.body}>
                {companyProfile?.description ||
                 partyProfile?.description ||
                 'Specialized placement agency providing verified domestic workers and staffing solutions across Ethiopia.'}
              </Text>
            </View>
          )}

          {/* Quick access */}
          <View style={s.card}>
            <Text style={s.section}>Quick access</Text>
            {MENU.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[s.menuRow, i < MENU.length - 1 && s.menuBorder]}
                onPress={() => item.route ? navigation.navigate(item.route, item.params) : null}>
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
  avatarName:     {fontFamily:'Nunito-Bold', fontSize:scale(18), color:'#111827', marginBottom:2},
  avatarSub:      {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.textGray},
  avatarLocation: {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.textGray, marginTop:3},
  statusRow:      {flexDirection:'row', gap:8, marginTop:10, flexWrap:'wrap', justifyContent:'center'},
  badge: {
    flexDirection:'row', alignItems:'center', gap:4,
    borderRadius:12, paddingHorizontal:10, paddingVertical:4,
  },
  badgeText: {fontSize:scale(11), fontFamily:'Kanit-Regular'},
  socialRow: {flexDirection:'row', gap:12, marginTop:12},
  socialBtn: {
    width:40, height:40, borderRadius:20,
    alignItems:'center', justifyContent:'center',
  },
  changePhotoBtn: {
    flexDirection:'row', alignItems:'center', gap:6, marginTop:12,
    paddingHorizontal:14, paddingVertical:8, borderRadius:20,
    borderWidth:1.5, borderColor:color.light_primary,
  },
  changePhotoText: {fontFamily:'Nunito-Bold', fontSize:scale(12), color:color.primary},

  statsRow: {flexDirection:'row', gap:10, marginBottom:14},
  statBox: {
    flex:1, backgroundColor:'#fff', borderRadius:12, padding:10,
    alignItems:'center', elevation:2, borderTopWidth:3,
  },
  statVal:   {fontFamily:'Nunito-Bold', fontSize:scale(16), marginTop:4},
  statLabel: {fontFamily:'Kanit-Regular', fontSize:scale(9), color:color.textGray, textAlign:'center'},

  card:    {backgroundColor:'#fff', borderRadius:14, padding:14, marginBottom:14, elevation:2},
  section: {fontFamily:'Nunito-Bold', fontSize:scale(14), color:'#111827', marginBottom:12},
  body:    {fontFamily:'Kanit-Regular', fontSize:scale(13), color:'#374151', lineHeight:20},
  field:   {marginBottom:10},
  label:   {fontFamily:'Kanit-Regular', fontSize:scale(12), color:color.textGray, marginBottom:4},
  inputBox: {
    borderWidth:1.5, borderColor:color.outline,
    borderRadius:10, paddingHorizontal:12, paddingVertical:8,
  },
  input: {fontFamily:'Kanit-Regular', fontSize:scale(13), color:'#111827', padding:0},
  saveBtn: {
    marginTop:8, backgroundColor:color.primary, borderRadius:12,
    paddingVertical:14, alignItems:'center',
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
