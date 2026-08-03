/**
 * BrokerProfile — real profile data from PartyContext + AuthContext
 * Loads: party profile, company data, account status
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, RefreshControl, Image,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';

export default function BrokerProfile({navigation}) {
  const {userInfo, logout, getAccountStatus} = useContext(AuthContext);
  const {partyProfile, companyProfile, getMyPartyProfile, getMyCompany, loadCachedPartyProfile} = useContext(PartyContext);

  const [isLoading,  setIsLoading]  = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    await Promise.allSettled([
      getMyPartyProfile(),
      getMyCompany(),
      getAccountStatus().then(r => { if (r?.success) setAccountStatus(r.data); }).catch(()=>{}),
    ]);
    setIsLoading(false);
  }, [getMyPartyProfile, getMyCompany, getAccountStatus]);

  useEffect(() => {
    loadCachedPartyProfile?.();
    load();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleLogout = () => Alert.alert('Log Out', 'Are you sure?', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Log Out', style: 'destructive', onPress: () => logout()},
  ]);

  // Resolve display values from real data
  const name = partyProfile?.name || companyProfile?.name || userInfo?.agency_name || userInfo?.profile_name || 'Broker';
  const email = partyProfile?.email || companyProfile?.email || userInfo?.email || '—';
  const phone = partyProfile?.phone_number || userInfo?.phonenumber || userInfo?.phone_number || companyProfile?.phone_number || '—';
  const companyName = companyProfile?.company_name || companyProfile?.name || partyProfile?.name || userInfo?.agency_name || userInfo?.profile_name || '—';
  const licenseNumber =
    companyProfile?.license_number || companyProfile?.liscence_number ||
    partyProfile?.license_number || partyProfile?.liscence_number ||
    userInfo?.license_number || userInfo?.liscence_number ||
    '—';
  const commissionRate =
    partyProfile?.commission_rate || companyProfile?.commission_rate || userInfo?.commission_rate || 10;
  const city = partyProfile?.city || companyProfile?.city || userInfo?.city || '—';
  const region = partyProfile?.region || companyProfile?.region || userInfo?.region || '—';
  const status = accountStatus?.status || userInfo?.status || 'active';
  const photoUri = !imgFailed ? resolvePartyPhotoUrl(partyProfile?.photo || companyProfile?.photo) : null;

  const isActive = status === 'active';

  const MENU = [
    {icon: 'help-circle-outline', label: 'Help & Support', color: '#9E9E9E', route: null},
  ];

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <TransparentNav back={false} title="my_profile"/>
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>}>

        {/* ── Phone Verification Banner (pending_otp) ── */}
        {status === 'pending_otp' && (
          <TouchableOpacity
            style={s.verifyBanner}
            onPress={() => navigation.navigate('verify-phone')}
            activeOpacity={0.85}>
            <View style={{flexDirection:'row', alignItems:'center', flex:1}}>
              <MaterialCommunityIcons name="shield-alert" size={22} color="#fff" style={{marginRight:10}}/>
              <View style={{flex:1}}>
                <Text style={{color:'#fff', fontFamily:'Nunito-Bold', fontSize:scale(13)}}>
                  Phone not verified
                </Text>
                <Text style={{color:'rgba(255,255,255,0.85)', fontFamily:'Kanit-Regular', fontSize:scale(11), marginTop:1}}>
                  Tap to verify your phone and activate your broker account
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#fff"/>
          </TouchableOpacity>
        )}

        {/* Avatar + name card */}
        <View style={s.avatarCard}>
          {isLoading && !partyProfile ? (
            <ActivityIndicator color={color.primary} style={{marginBottom: 12}}/>
          ) : (
            <>
              <TouchableOpacity onPress={() => navigation.navigate('edit-profile')} activeOpacity={0.85}>
                <View style={s.avatarOuter}>
                  {photoUri ? (
                    <Image
                      source={{uri: photoUri}}
                      style={s.avatarImg}
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <View style={s.avatarFallback}>
                      <MaterialCommunityIcons name="briefcase-account" size={40} color={color.primary}/>
                    </View>
                  )}
                  <View style={s.camBadge}>
                    <MaterialCommunityIcons name="camera" size={11} color="#fff"/>
                  </View>
                </View>
              </TouchableOpacity>
              <Text style={[textStyles.text_Bold, {fontSize: scale(20), marginTop: 10}]}>{name}</Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>{email}</Text>
              <View style={[s.statusBadge, {backgroundColor: isActive ? '#E8F5E9' : '#FFEBEE'}]}>
                <MaterialCommunityIcons
                  name={isActive ? 'shield-check-outline' : 'shield-alert-outline'}
                  size={13}
                  color={isActive ? color.green : '#F44336'}/>
                <Text style={[{
                  color: isActive ? color.green : '#F44336',
                  fontSize: scale(11), fontFamily: 'Kanit-Regular', marginLeft: 4,
                }]}>
                  {isActive ? 'Licensed Domestic Worker Broker' : `Account ${status}`}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Profile details */}
        <View style={[s.card, {borderLeftWidth: 4, borderLeftColor: color.primary}]}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 10}]}>
            Profile Details
          </Text>
          {[
            ['Phone',          phone],
            ['City',           city],
            ['Region',         region],
            ['Company',        companyName],
            ['License No.',    licenseNumber],
            ['Commission',     `${commissionRate}% per first-month placement`],
          ].map(([l, v]) => (
            <View key={l} style={s.row}>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), flex: 1}]}>{l}</Text>
              <Text style={[textStyles.text_regular, {fontSize: scale(12), flex: 2, textAlign: 'right', color: '#111827'}]}>
                {v || '—'}
              </Text>
            </View>
          ))}
          <TouchableOpacity
            style={s.editBtn}
            onPress={() => navigation.navigate('edit-profile')}>
            <MaterialCommunityIcons name="pencil-outline" size={15} color={color.primary}/>
            <Text style={[{color: color.primary, fontSize: scale(13), fontFamily: 'Nunito-Bold', marginLeft: 6}]}>
              Edit Profile
            </Text>
          </TouchableOpacity>
        </View>

        {/* Menu items */}
        <View style={s.card}>
          {MENU.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[s.menuRow, i < MENU.length - 1 && {borderBottomWidth: 1, borderColor: '#F4F6FB'}]}
              onPress={() => item.route ? navigation.navigate(item.route) : null}
              activeOpacity={0.75}>
              <View style={[s.menuIcon, {backgroundColor: item.color + '18'}]}>
                <MaterialCommunityIcons name={item.icon} size={20} color={item.color}/>
              </View>
              <Text style={[textStyles.text_regular, {flex: 1, fontSize: scale(14), marginLeft: 12}]}>
                {item.label}
              </Text>
              {item.route && <AntDesign name="right" size={13} color={color.textGray}/>}
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={color.red}/>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), color: color.red, marginLeft: 10}]}>
            Log Out
          </Text>
        </TouchableOpacity>
        <View style={{height: 30}}/>
      </ScrollView>
    </View>
  );
}

const AVATAR = 80;
const s = StyleSheet.create({
  scroll:    {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  verifyBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F44336', borderRadius: 14,
    padding: 14, marginBottom: 14, elevation: 4,
  },
  avatarCard:{
    backgroundColor: color.white, borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 14, elevation: 2,
  },
  avatarOuter: {
    width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2,
    overflow: 'hidden', borderWidth: 2.5, borderColor: color.primary,
    backgroundColor: color.white_primary, marginBottom: 0,
  },
  avatarImg: {width: '100%', height: '100%'},
  avatarFallback: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  camBadge: {
    position: 'absolute', right: -1, bottom: -1,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: color.primary, borderWidth: 2, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', marginTop: 8,
    borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4,
  },
  card: {
    backgroundColor: color.white, borderRadius: 14,
    padding: 14, marginBottom: 14, elevation: 2,
  },
  row: {
    flexDirection: 'row', paddingVertical: 7,
    borderBottomWidth: 1, borderColor: '#F4F6FB',
  },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginTop: 12, paddingVertical: 8, borderWidth: 1.5, borderColor: color.primary,
    borderRadius: 10,
  },
  menuRow:  {flexDirection: 'row', alignItems: 'center', paddingVertical: 12},
  menuIcon: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center'},
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.white, borderRadius: 14, padding: 16, elevation: 2,
    borderWidth: 1.5, borderColor: color.red,
  },
});
