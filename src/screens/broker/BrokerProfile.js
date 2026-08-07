/**
 * BrokerProfile — Modern redesign 2026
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
const AVATAR = 88;

// ── Stat tile ────────────────────────────────────────────────────────────────
function StatTile({icon, value, label, accent}) {
  return (
    <View style={[s.statTile, {borderTopColor: accent}]}>
      <View style={[s.statIconBox, {backgroundColor: accent + '18'}]}>
        <MaterialCommunityIcons name={icon} size={20} color={accent}/>
      </View>
      <Text style={s.statVal}>{value}</Text>
      <Text style={s.statLbl}>{label}</Text>
    </View>
  );
}

// ── Menu row ─────────────────────────────────────────────────────────────────
function MenuRow({icon, iconBg, iconColor, label, subtitle, onPress, danger, rightBadge}) {
  return (
    <TouchableOpacity style={s.menuRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[s.menuIconBox, {backgroundColor: iconBg}]}>
        <MaterialCommunityIcons name={icon} size={20} color={iconColor}/>
      </View>
      <View style={s.menuText}>
        <Text style={[s.menuLabel, danger && {color: '#EF4444'}]}>{label}</Text>
        {subtitle ? <Text style={s.menuSub}>{subtitle}</Text> : null}
      </View>
      {rightBadge
        ? <View style={s.badge}><Text style={s.badgeText}>{rightBadge}</Text></View>
        : <MaterialCommunityIcons name="chevron-right" size={18} color="#C9D0DC"/>}
    </TouchableOpacity>
  );
}

// ── Info chip ─────────────────────────────────────────────────────────────────
function InfoChip({icon, text}) {
  if (!text || text === '—') return null;
  return (
    <View style={s.chip}>
      <MaterialCommunityIcons name={icon} size={13} color={color.primary}/>
      <Text style={s.chipText} numberOfLines={1}>{text}</Text>
    </View>
  );
}

export default function BrokerProfile({navigation}) {
  const {userInfo, logout, getAccountStatus} = useContext(AuthContext);
  const {partyProfile, companyProfile, getMyPartyProfile, getMyCompany, loadCachedPartyProfile} = useContext(PartyContext);

  const [isLoading,    setIsLoading]    = useState(false);
  const [refreshing,   setRefreshing]   = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const [imgFailed,    setImgFailed]    = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    await Promise.allSettled([
      getMyPartyProfile(),
      getMyCompany(),
      getAccountStatus()
        .then(r => { if (r?.success) setAccountStatus(r.data); })
        .catch(() => {}),
    ]);
    setIsLoading(false);
  }, [getMyPartyProfile, getMyCompany, getAccountStatus]);

  useEffect(() => { loadCachedPartyProfile?.(); load(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleLogout = () =>
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Sign Out', style: 'destructive', onPress: () => logout()},
    ]);

  // ── Derived data ────────────────────────────────────────────────────────────
  const name           = partyProfile?.name || companyProfile?.name || userInfo?.profile_name || 'Broker';
  const email          = partyProfile?.email || companyProfile?.email || userInfo?.email || '';
  const phone          = partyProfile?.phone_number || userInfo?.phonenumber || userInfo?.phone_number || '';
  const city           = partyProfile?.city || companyProfile?.city || userInfo?.city || '';
  const region         = partyProfile?.region || companyProfile?.region || userInfo?.region || '';
  const companyName    = companyProfile?.company_name || companyProfile?.name || partyProfile?.name || '';
  const licenseNumber  = userInfo?.license_number || userInfo?.liscence_number || companyProfile?.license_number || companyProfile?.liscence_number || partyProfile?.license_number || partyProfile?.liscence_number || '';
  const commissionRate = partyProfile?.commission_rate || companyProfile?.commission_rate || userInfo?.commission_rate || 10;
  const placements     = partyProfile?.number_of_completed_projects || companyProfile?.total_placements || 0;
  const rating         = partyProfile?.average_rating || 0;
  const status         = accountStatus?.status || userInfo?.status || 'active';
  const photoUri       = !imgFailed ? resolvePartyPhotoUrl(partyProfile?.photo || companyProfile?.photo) : null;
  const isPending      = status === 'pending_otp';
  const initials       = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#1A1F5E" translucent={false}/>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>
        }
        showsVerticalScrollIndicator={false}>

        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <LinearGradient
          colors={['#1A1F5E', '#3D52D5', '#5B74F5']}
          start={{x: 0, y: 0}} end={{x: 1, y: 1}}
          style={s.hero}>

          {/* Avatar row — no top bar, avatar goes straight to top with logout floating right */}
          <View style={s.heroTopActions}>
            <View style={{width: 36}}/>
            <View style={{flex: 1}}/>
            <TouchableOpacity onPress={handleLogout} style={s.logoutBtn}>
              <MaterialCommunityIcons name="logout-variant" size={18} color="rgba(255,255,255,0.9)"/>
            </TouchableOpacity>
          </View>

          {/* Avatar row */}
          <View style={s.avatarRow}>
            <TouchableOpacity
              style={s.avatarOuter}
              onPress={() => navigation.navigate('edit-profile')}
              activeOpacity={0.85}>
              {isLoading && !partyProfile ? (
                <View style={s.avatarInner}>
                  <ActivityIndicator color={color.primary} size="large"/>
                </View>
              ) : photoUri ? (
                <Image
                  source={{uri: photoUri}}
                  style={s.avatarImg}
                  onError={() => setImgFailed(true)}/>
              ) : (
                <View style={s.avatarInner}>
                  <Text style={s.initialsText}>{initials}</Text>
                </View>
              )}
              {/* Camera badge */}
              <View style={s.camBadge}>
                <MaterialCommunityIcons name="camera" size={11} color="#fff"/>
              </View>
            </TouchableOpacity>

            {/* Name + chips */}
            <View style={s.heroInfo}>
              <Text style={s.heroName} numberOfLines={1}>{name}</Text>
              {email ? <Text style={s.heroEmail} numberOfLines={1}>{email}</Text> : null}

              {/* Status pill */}
              <View style={[s.statusPill,
                isPending
                  ? {backgroundColor: 'rgba(251,191,36,0.2)', borderColor: 'rgba(251,191,36,0.5)'}
                  : {backgroundColor: 'rgba(52,211,153,0.2)', borderColor: 'rgba(52,211,153,0.5)'}
              ]}>
                <View style={[s.statusDot,
                  {backgroundColor: isPending ? '#FBBF24' : '#34D399'}]}/>
                <Text style={[s.statusText,
                  {color: isPending ? '#FBBF24' : '#34D399'}]}>
                  {isPending ? 'Pending Verification' : 'Active Broker'}
                </Text>
              </View>
            </View>
          </View>

          {/* Info chips */}
          <View style={s.chipRow}>
            <InfoChip icon="map-marker-outline" text={city && region ? `${city}, ${region}` : city || region}/>
            <InfoChip icon="office-building-outline" text={companyName}/>
            <InfoChip icon="phone-outline" text={phone}/>
          </View>

        </LinearGradient>

        {/* ── Stats row ────────────────────────────────────────────────────── */}
        <View style={s.statsRow}>
          <StatTile icon="briefcase-check-outline" value={String(placements)} label="Placements" accent="#6366F1"/>
          <View style={s.statDivider}/>
          <StatTile
            icon="star-outline"
            value={rating > 0 ? Number(rating).toFixed(1) : '—'}
            label="Rating"
            accent="#F59E0B"/>
          <View style={s.statDivider}/>
          <StatTile icon="percent-outline" value={`${commissionRate}%`} label="Commission" accent="#10B981"/>
        </View>

        {/* ── Verify Phone banner ───────────────────────────────────────────── */}
        {isPending && (
          <TouchableOpacity
            style={s.verifyWrap}
            onPress={() => navigation.navigate('verify-phone')}
            activeOpacity={0.88}>
            <LinearGradient
              colors={['#F97316', '#EF4444']}
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={s.verifyGrad}>
              <View style={s.verifyIconBox}>
                <MaterialCommunityIcons name="cellphone-check" size={28} color="#fff"/>
              </View>
              <View style={s.verifyTextWrap}>
                <Text style={s.verifyTitle}>Verify Phone Number</Text>
                <Text style={s.verifySub}>Tap to receive OTP and activate your account</Text>
              </View>
              <View style={s.verifyArrow}>
                <AntDesign name="arrowright" size={15} color="#fff"/>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ── Profile Details ───────────────────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <MaterialCommunityIcons name="account-details-outline" size={17} color={color.primary}/>
            <Text style={s.cardTitle}>Profile Details</Text>
          </View>

          {[
            {icon:'phone-outline',               label:'Phone',       val: phone || '—'},
            {icon:'map-marker-outline',          label:'City',        val: city || '—'},
            {icon:'map-outline',                 label:'Region',      val: region || '—'},
            {icon:'office-building-outline',     label:'Company',     val: companyName || '—'},
            {icon:'card-account-details-outline',label:'License No.', val: licenseNumber || '—'},
            {icon:'percent-outline',             label:'Commission',  val: `${commissionRate}% first-month`},
          ].map((row, i, arr) => (
            <View key={i} style={[s.infoRow, i === arr.length - 1 && {borderBottomWidth: 0}]}>
              <View style={s.infoIconWrap}>
                <MaterialCommunityIcons name={row.icon} size={15} color={color.primary}/>
              </View>
              <Text style={s.infoLabel}>{row.label}</Text>
              <Text style={s.infoValue} numberOfLines={1}>{row.val}</Text>
            </View>
          ))}

          <TouchableOpacity
            style={s.editBtn}
            onPress={() => navigation.navigate('edit-profile')}
            activeOpacity={0.85}>
            <LinearGradient
              colors={[color.primary, '#3D5AF1']}
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={s.editGrad}>
              <MaterialCommunityIcons name="pencil-outline" size={15} color="#fff"/>
              <Text style={s.editText}>Edit Profile</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* ── Settings ─────────────────────────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <MaterialCommunityIcons name="cog-outline" size={17} color={color.primary}/>
            <Text style={s.cardTitle}>Settings</Text>
          </View>

          <MenuRow
            icon="bell-outline"
            iconBg="#EFF6FF"
            iconColor="#3B82F6"
            label="Notifications"
            subtitle="Manage alerts & preferences"
            onPress={() => {}}/>

          <MenuRow
            icon="shield-lock-outline"
            iconBg="#F0FDF4"
            iconColor="#22C55E"
            label="Security"
            subtitle="Password & 2-factor auth"
            onPress={() => {}}/>

          <MenuRow
            icon="translate"
            iconBg="#FDF4FF"
            iconColor="#A855F7"
            label="Language"
            subtitle="Change app language"
            onPress={() => {}}/>

          <MenuRow
            icon="help-circle-outline"
            iconBg="#FFFBEB"
            iconColor="#F59E0B"
            label="Help & Support"
            subtitle="FAQs and contact us"
            onPress={() => {}}/>

          <View style={s.divider}/>

          <MenuRow
            icon="logout-variant"
            iconBg="#FEF2F2"
            iconColor="#EF4444"
            label="Sign Out"
            danger
            onPress={handleLogout}/>
        </View>

        {/* ── App version ──────────────────────────────────────────────────── */}
        <Text style={s.versionText}>Besew Agency v1.0.0</Text>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: '#F1F5FB'},
  scroll: {paddingBottom: 48},

  // ── Hero ──────────────────────────────────────────────────────────────────
  hero: {
    paddingTop: 8,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  heroTopActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  logoutBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },

  // Avatar row
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarOuter: {
    width: AVATAR + 8, height: AVATAR + 8,
    borderRadius: (AVATAR + 8) / 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 16,
  },
  avatarInner: {
    width: AVATAR, height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarImg: {
    width: AVATAR, height: AVATAR,
    borderRadius: AVATAR / 2,
  },
  initialsText: {
    fontSize: scale(26),
    fontFamily: 'Nunito-Bold',
    color: '#fff',
  },
  camBadge: {
    position: 'absolute', right: 2, bottom: 2,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#F97316',
    borderWidth: 2, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  heroInfo: {flex: 1},
  heroName: {
    fontSize: scale(19),
    fontFamily: 'Nunito-Bold',
    color: '#fff',
    marginBottom: 3,
  },
  heroEmail: {
    fontSize: scale(12),
    fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, borderWidth: 1, gap: 5,
  },
  statusDot: {width: 7, height: 7, borderRadius: 4},
  statusText: {fontSize: scale(11), fontFamily: 'Nunito-Bold'},

  // Chips
  chipRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20,
  },
  chipText: {
    fontSize: scale(11),
    fontFamily: 'Kanit-Regular',
    color: 'rgba(255,255,255,0.9)',
    maxWidth: width * 0.3,
  },

  // ── Stats ─────────────────────────────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 16, marginTop: -1,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.08,
    shadowOffset: {width: 0, height: 3}, shadowRadius: 8,
    overflow: 'hidden',
  },
  statTile: {
    flex: 1, alignItems: 'center',
    paddingVertical: 16,
    borderTopWidth: 3,
  },
  statIconBox: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
  },
  statVal: {fontSize: scale(17), fontFamily: 'Nunito-Bold', color: '#111827', marginBottom: 2},
  statLbl: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: '#6B7280'},
  statDivider: {width: 1, backgroundColor: '#F3F4F6', marginVertical: 12},

  // ── Verify banner ─────────────────────────────────────────────────────────
  verifyWrap: {
    marginHorizontal: 16, marginTop: 16,
    borderRadius: 16, overflow: 'hidden',
    elevation: 5, shadowColor: '#EF4444',
    shadowOpacity: 0.3, shadowOffset: {width: 0, height: 4}, shadowRadius: 8,
  },
  verifyGrad: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
  },
  verifyIconBox: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  verifyTextWrap: {flex: 1, marginLeft: 12},
  verifyTitle: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(14)},
  verifySub:   {color: 'rgba(255,255,255,0.8)', fontFamily: 'Kanit-Regular', fontSize: scale(11), marginTop: 2},
  verifyArrow: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginLeft: 8,
  },

  // ── Cards ─────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: '#fff', borderRadius: 16,
    marginHorizontal: 16, marginTop: 16,
    paddingHorizontal: 16, paddingVertical: 16,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 2}, shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginBottom: 14,
  },
  cardTitle: {
    fontSize: scale(13), fontFamily: 'Nunito-Bold',
    color: '#1F2937',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },

  // Info rows
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  infoIconWrap: {
    width: 30, height: 30, borderRadius: 9,
    backgroundColor: '#EEF2FF',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 10,
  },
  infoLabel: {
    flex: 1.2, fontSize: scale(12),
    fontFamily: 'Kanit-Regular', color: '#6B7280',
  },
  infoValue: {
    flex: 1.5, fontSize: scale(12),
    fontFamily: 'Nunito-Bold', color: '#111827',
    textAlign: 'right',
  },

  // Edit button
  editBtn:  {marginTop: 14, borderRadius: 12, overflow: 'hidden'},
  editGrad: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', paddingVertical: 12, gap: 6,
  },
  editText: {color: '#fff', fontSize: scale(14), fontFamily: 'Nunito-Bold'},

  // Menu rows
  menuRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1, borderColor: '#F9FAFB',
  },
  menuIconBox: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
  menuText: {flex: 1},
  menuLabel: {
    fontSize: scale(13), fontFamily: 'Nunito-Bold', color: '#1F2937',
  },
  menuSub: {
    fontSize: scale(11), fontFamily: 'Kanit-Regular',
    color: '#9CA3AF', marginTop: 1,
  },
  badge: {
    backgroundColor: '#6366F1', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  badgeText: {
    color: '#fff', fontSize: scale(10), fontFamily: 'Nunito-Bold',
  },
  divider: {height: 1, backgroundColor: '#F3F4F6', marginVertical: 4},

  versionText: {
    textAlign: 'center', marginTop: 20,
    fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#9CA3AF',
  },
});
