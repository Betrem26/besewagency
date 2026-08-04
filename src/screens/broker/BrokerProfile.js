/**
 * BrokerProfile — Professional redesign
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, RefreshControl, Image,
  StatusBar, Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';

const {width} = Dimensions.get('window');

// ── Stat pill ────────────────────────────────────────────────────────────────
function StatPill({icon, value, label}) {
  return (
    <View style={s.statPill}>
      <MaterialCommunityIcons name={icon} size={18} color={color.primary} style={{marginBottom:4}}/>
      <Text style={s.statVal}>{value}</Text>
      <Text style={s.statLbl}>{label}</Text>
    </View>
  );
}

// ── Info row ─────────────────────────────────────────────────────────────────
function InfoRow({icon, label, value}) {
  return (
    <View style={s.infoRow}>
      <View style={s.infoIconWrap}>
        <MaterialCommunityIcons name={icon} size={16} color={color.primary}/>
      </View>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue} numberOfLines={1}>{value || '—'}</Text>
    </View>
  );
}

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

  useEffect(() => { loadCachedPartyProfile?.(); load(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleLogout = () => Alert.alert('Log Out', 'Are you sure you want to sign out?', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Sign Out', style: 'destructive', onPress: () => logout()},
  ]);

  const name          = partyProfile?.name || companyProfile?.name || userInfo?.profile_name || 'Broker';
  const email         = partyProfile?.email || companyProfile?.email || userInfo?.email || '';
  const phone         = partyProfile?.phone_number || userInfo?.phonenumber || userInfo?.phone_number || '—';
  const city          = partyProfile?.city || companyProfile?.city || userInfo?.city || '—';
  const region        = partyProfile?.region || companyProfile?.region || userInfo?.region || '—';
  const companyName   = companyProfile?.company_name || companyProfile?.name || partyProfile?.name || '—';
  const licenseNumber = companyProfile?.license_number || companyProfile?.liscence_number || partyProfile?.license_number || '—';
  const commissionRate= partyProfile?.commission_rate || companyProfile?.commission_rate || userInfo?.commission_rate || 10;
  const placements    = partyProfile?.number_of_completed_projects || companyProfile?.total_placements || 0;
  const rating        = partyProfile?.average_rating || 0;
  const status        = accountStatus?.status || userInfo?.status || 'active';
  const photoUri      = !imgFailed ? resolvePartyPhotoUrl(partyProfile?.photo || companyProfile?.photo) : null;
  const isPending     = status === 'pending_otp';
  const isActive      = status === 'active';

  const initials = name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

  return (
    <View style={{flex:1, backgroundColor:'#F0F2F8'}}>
      <StatusBar barStyle="light-content" backgroundColor={color.primary}/>

      <ScrollView
        contentContainerStyle={{paddingBottom: 40}}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>}
        showsVerticalScrollIndicator={false}>

        {/* ── Hero gradient header ── */}
        <LinearGradient
          colors={[color.primary, '#3D5AF1', '#5B74F5']}
          start={{x:0, y:0}} end={{x:1, y:1}}
          style={s.hero}>

          {/* Top row */}
          <View style={s.heroTop}>
            <Text style={s.heroScreenTitle}>My Profile</Text>
            <TouchableOpacity onPress={handleLogout} style={s.logoutIcon}>
              <MaterialCommunityIcons name="logout-variant" size={20} color="rgba(255,255,255,0.85)"/>
            </TouchableOpacity>
          </View>

          {/* Avatar */}
          <View style={s.avatarWrap}>
            <TouchableOpacity onPress={() => navigation.navigate('edit-profile')} activeOpacity={0.85}>
              <View style={s.avatarRing}>
                {isLoading && !partyProfile ? (
                  <ActivityIndicator color={color.primary} size="large"/>
                ) : photoUri ? (
                  <Image source={{uri: photoUri}} style={s.avatarImg} onError={() => setImgFailed(true)}/>
                ) : (
                  <View style={s.avatarInitials}>
                    <Text style={s.initialsText}>{initials}</Text>
                  </View>
                )}
              </View>
              <View style={s.camBadge}>
                <MaterialCommunityIcons name="camera" size={12} color="#fff"/>
              </View>
            </TouchableOpacity>
          </View>

          {/* Name + email */}
          <Text style={s.heroName}>{name}</Text>
          {email ? <Text style={s.heroEmail}>{email}</Text> : null}

          {/* Status badge */}
          <View style={[s.heroBadge,
            isPending  ? {backgroundColor:'rgba(255,160,0,0.2)', borderColor:'rgba(255,160,0,0.5)'}
                       : {backgroundColor:'rgba(76,175,80,0.2)', borderColor:'rgba(76,175,80,0.5)'}
          ]}>
            <MaterialCommunityIcons
              name={isPending ? 'clock-outline' : 'shield-check'}
              size={12}
              color={isPending ? '#FFD54F' : '#A5D6A7'}/>
            <Text style={[s.heroBadgeText, {color: isPending ? '#FFD54F' : '#A5D6A7'}]}>
              {isPending ? 'Pending Verification' : 'Licensed Broker'}
            </Text>
          </View>

          {/* Stats row */}
          <View style={s.statsRow}>
            <StatPill icon="briefcase-check-outline" value={placements || '0'} label="Placements"/>
            <View style={s.statDiv}/>
            <StatPill icon="star-outline" value={rating > 0 ? rating.toFixed(1) : '—'} label="Rating"/>
            <View style={s.statDiv}/>
            <StatPill icon="percent-outline" value={`${commissionRate}%`} label="Commission"/>
          </View>
        </LinearGradient>

        {/* ── Verify Phone Banner ── */}
        {isPending && (
          <TouchableOpacity
            style={s.verifyBanner}
            onPress={() => navigation.navigate('verify-phone')}
            activeOpacity={0.88}>
            <LinearGradient
              colors={['#FF6B35', '#F44336']}
              start={{x:0,y:0}} end={{x:1,y:0}}
              style={s.verifyGrad}>
              <View style={s.verifyIconBox}>
                <MaterialCommunityIcons name="cellphone-check" size={26} color="#fff"/>
              </View>
              <View style={{flex:1, marginLeft:12}}>
                <Text style={s.verifyTitle}>Verify Your Phone Number</Text>
                <Text style={s.verifySub}>Tap to receive OTP and activate your broker account</Text>
              </View>
              <View style={s.verifyArrow}>
                <AntDesign name="arrowright" size={16} color="#fff"/>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ── Profile Details card ── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <MaterialCommunityIcons name="account-details-outline" size={18} color={color.primary}/>
            <Text style={s.cardTitle}>Profile Details</Text>
          </View>

          <InfoRow icon="phone-outline"          label="Phone"      value={phone}/>
          <InfoRow icon="map-marker-outline"      label="City"       value={city}/>
          <InfoRow icon="map-outline"             label="Region"     value={region}/>
          <InfoRow icon="office-building-outline" label="Company"    value={companyName}/>
          <InfoRow icon="card-account-details-outline" label="License No." value={licenseNumber}/>
          <InfoRow icon="cash-multiple"           label="Commission" value={`${commissionRate}% first-month`}/>

          <TouchableOpacity
            style={s.editBtn}
            onPress={() => navigation.navigate('edit-profile')}
            activeOpacity={0.85}>
            <LinearGradient
              colors={[color.primary, '#3D5AF1']}
              start={{x:0,y:0}} end={{x:1,y:0}}
              style={s.editGrad}>
              <MaterialCommunityIcons name="pencil" size={15} color="#fff"/>
              <Text style={s.editText}>Edit Profile</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* ── Account card ── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <MaterialCommunityIcons name="cog-outline" size={18} color={color.primary}/>
            <Text style={s.cardTitle}>Account</Text>
          </View>

          <TouchableOpacity style={s.menuRow} activeOpacity={0.7}>
            <View style={[s.menuIconBox, {backgroundColor:'#EDE7F6'}]}>
              <MaterialCommunityIcons name="help-circle-outline" size={20} color="#7C3AED"/>
            </View>
            <Text style={s.menuLabel}>Help & Support</Text>
            <AntDesign name="right" size={12} color="#CBD5E0"/>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.menuRow, {borderTopWidth:1, borderColor:'#F0F2F8', marginTop:4}]}
            onPress={handleLogout}
            activeOpacity={0.7}>
            <View style={[s.menuIconBox, {backgroundColor:'#FEE2E2'}]}>
              <MaterialCommunityIcons name="logout-variant" size={20} color="#EF4444"/>
            </View>
            <Text style={[s.menuLabel, {color:'#EF4444'}]}>Sign Out</Text>
            <AntDesign name="right" size={12} color="#CBD5E0"/>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const AVATAR = 90;
const s = StyleSheet.create({
  // Hero
  hero: {
    paddingTop: 52, paddingBottom: 28, paddingHorizontal: 20,
    alignItems: 'center',
  },
  heroTop: {
    width: '100%', flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20,
  },
  heroScreenTitle: {
    fontSize: scale(18), fontFamily: 'Nunito-Bold', color: '#fff',
  },
  logoutIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarWrap: {alignItems: 'center', marginBottom: 12},
  avatarRing: {
    width: AVATAR + 6, height: AVATAR + 6, borderRadius: (AVATAR + 6) / 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarImg: {
    width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2,
  },
  avatarInitials: {
    width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  initialsText: {
    fontSize: scale(28), fontFamily: 'Nunito-Bold', color: '#fff',
  },
  camBadge: {
    position: 'absolute', right: 2, bottom: 2,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#FF6B35',
    borderWidth: 2, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  heroName:  {fontSize: scale(22), fontFamily: 'Nunito-Bold', color: '#fff', marginBottom: 3},
  heroEmail: {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: 'rgba(255,255,255,0.7)', marginBottom: 10},
  heroBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, marginBottom: 20,
  },
  heroBadgeText: {fontSize: scale(11), fontFamily: 'Nunito-Bold'},

  // Stats
  statsRow: {
    flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16, paddingVertical: 14, paddingHorizontal: 10,
    width: width - 40,
  },
  statPill: {flex: 1, alignItems: 'center'},
  statVal:  {fontSize: scale(16), fontFamily: 'Nunito-Bold', color: '#fff', marginBottom: 1},
  statLbl:  {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: 'rgba(255,255,255,0.65)'},
  statDiv:  {width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 4},

  // Verify banner
  verifyBanner: {
    marginHorizontal: 16, marginTop: 16, borderRadius: 16,
    elevation: 6, shadowColor: '#F44336', shadowOpacity: 0.3,
    shadowOffset: {width:0, height:4}, shadowRadius: 8,
    overflow: 'hidden',
  },
  verifyGrad: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16,
  },
  verifyIconBox: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  verifyTitle: {color:'#fff', fontFamily:'Nunito-Bold', fontSize:scale(14)},
  verifySub:   {color:'rgba(255,255,255,0.8)', fontFamily:'Kanit-Regular', fontSize:scale(11), marginTop:2},
  verifyArrow: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginLeft: 8,
  },

  // Cards
  card: {
    backgroundColor: '#fff', borderRadius: 16,
    marginHorizontal: 16, marginTop: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.06,
    shadowOffset: {width:0, height:2}, shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12,
  },
  cardTitle: {fontSize: scale(14), fontFamily: 'Nunito-Bold', color: '#111827'},

  // Info rows
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 9, borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  infoIconWrap: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: '#EEF2FF',
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  infoLabel: {flex: 1, fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#6B7280'},
  infoValue: {flex: 1.4, fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#111827', textAlign: 'right'},

  // Edit button
  editBtn:  {marginTop: 14, borderRadius: 12, overflow: 'hidden'},
  editGrad: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, gap: 6,
  },
  editText: {color: '#fff', fontSize: scale(14), fontFamily: 'Nunito-Bold'},

  // Menu
  menuRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 10},
  menuIconBox: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  menuLabel: {flex: 1, fontSize: scale(14), fontFamily: 'Kanit-Regular', color: '#111827'},
});
