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
import {getBrokerWorkers} from '../../services/BrokerApiService';
import {ContractContext} from '../../Hooks/useContext/ContractContext';

// ── Broker Trust Score Calculator ─────────────────────────────────────────────
// Score = quality ratios (0-100), not raw counts
// Each factor is a percentage-based rate so large rosters don't inflate score
const calcBrokerTrustScore = (workers, contracts, userInfo, partyProfile) => {
  const scores = {};

  // 1. Phone verified (10pts)
  const isVerified = userInfo?.status === 'active' || partyProfile?.status === 'Active';
  scores.phone_verified = isVerified ? 10 : 0;

  // 2. Profile complete (10pts) — name + region + license
  const hasName    = !!(userInfo?.profile_name || partyProfile?.name);
  const hasRegion  = !!(userInfo?.region || partyProfile?.region);
  const hasLicense = !!(userInfo?.license_number || userInfo?.liscence_number || partyProfile?.license_number);
  scores.profile_complete = (hasName ? 4 : 0) + (hasRegion ? 3 : 0) + (hasLicense ? 3 : 0);

  // 3. ID verification rate (20pts) — verified workers / total workers
  const total = workers.length;
  if (total > 0) {
    const idVerified = workers.filter(w => w.id_verified).length;
    scores.id_rate = Math.round((idVerified / total) * 20);
  } else {
    scores.id_rate = 0;
  }

  // 4. Health cert rate (20pts) — health verified workers / total workers
  if (total > 0) {
    const healthVerified = workers.filter(w => w.health_verified).length;
    scores.health_rate = Math.round((healthVerified / total) * 20);
  } else {
    scores.health_rate = 0;
  }

  // 5. Placement success rate (25pts) — active+completed / total workers registered
  const contractList = Object.values(contracts || {});
  const activePlacements = contractList.filter(c =>
    c.status === 'active' || c.status === 'completed'
  ).length;
  if (total > 0) {
    const rate = Math.min(1, activePlacements / total);
    scores.placement_rate = Math.round(rate * 25);
  } else {
    scores.placement_rate = activePlacements > 0 ? 10 : 0; // reward placements even without workers in cache
  }

  // 6. Average household rating (15pts)
  const ratedContracts = contractList.filter(c => c.household_rating > 0);
  if (ratedContracts.length > 0) {
    const avgRating = ratedContracts.reduce((sum, c) => sum + c.household_rating, 0) / ratedContracts.length;
    scores.rating = Math.round((avgRating / 5) * 15);
  } else {
    scores.rating = 0;
  }

  const total_score = Math.min(100,
    scores.phone_verified +
    scores.profile_complete +
    scores.id_rate +
    scores.health_rate +
    scores.placement_rate +
    scores.rating
  );

  let level = 'New Broker';
  let levelColor = '#9CA3AF';
  if (total_score >= 80) { level = 'Top Broker';    levelColor = '#F59E0B'; }
  else if (total_score >= 60) { level = 'Trusted';  levelColor = '#10B981'; }
  else if (total_score >= 40) { level = 'Growing';  levelColor = '#3B82F6'; }

  return {total_score, level, levelColor, breakdown: scores};
};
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
  const {contracts, loadContracts} = useContext(ContractContext);

  const [isLoading,    setIsLoading]    = useState(false);
  const [refreshing,   setRefreshing]   = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const [imgFailed,    setImgFailed]    = useState(false);
  const [workers,      setWorkers]      = useState([]);
  const [trustData,    setTrustData]    = useState({total_score: 0, level: 'New Broker', levelColor: '#9CA3AF', breakdown: {}});
  const [showTrustDetails, setShowTrustDetails] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    const [,,, workerResult] = await Promise.allSettled([
      getMyPartyProfile(),
      getMyCompany(),
      getAccountStatus()
        .then(r => { if (r?.success) setAccountStatus(r.data); })
        .catch(() => {}),
      getBrokerWorkers(),
      loadContracts().catch(() => {}),
    ]);
    if (workerResult?.status === 'fulfilled') {
      const wList = Array.isArray(workerResult.value) ? workerResult.value : [];
      setWorkers(wList);
    }
    setIsLoading(false);
  }, [getMyPartyProfile, getMyCompany, getAccountStatus, loadContracts]);

  useEffect(() => { loadCachedPartyProfile?.(); load(); }, []);

  // Recalculate trust score whenever workers, contracts or profile changes
  useEffect(() => {
    const data = calcBrokerTrustScore(workers, contracts, userInfo, partyProfile);
    setTrustData(data);
  }, [workers, contracts, userInfo, partyProfile]);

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
  const licenseNumber  = companyProfile?.license_number || companyProfile?.liscence_number || partyProfile?.license_number || '';
  const commissionRate = partyProfile?.commission_rate || companyProfile?.commission_rate || userInfo?.commission_rate || 10;
  const placements     = partyProfile?.number_of_completed_projects || companyProfile?.total_placements || 0;
  const rating         = partyProfile?.average_rating || 0;
  const status         = accountStatus?.status || userInfo?.status || 'active';
  const photoUri       = !imgFailed ? resolvePartyPhotoUrl(partyProfile?.photo || companyProfile?.photo) : null;
  const isPending      = status === 'pending_otp';
  const initials       = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#1A1F5E" translucent/>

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

          {/* Top bar */}
          <View style={s.heroBar}>
            <Text style={s.heroTitle}>Account</Text>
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

        {/* ── Stats row with trust column on right ───────────────────────────── */}
        <View style={s.statsWrap}>
          <View style={s.statsRowLeft}>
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

          <View style={s.trustColumn}>
            <TouchableOpacity style={s.trustMini} activeOpacity={0.85} onPress={() => setShowTrustDetails(s => !s)}>
              <MaterialCommunityIcons name="shield-check-outline" size={18} color={trustData.levelColor} />
              <View style={{marginLeft:8}}>
                <Text style={{fontFamily:'Nunito-Bold', fontSize:16, color:'#111827'}}>{trustData.total_score}</Text>
                <Text style={{fontFamily:'Kanit-Regular', fontSize:11, color:'#6B7280'}}>{trustData.level}</Text>
              </View>
            </TouchableOpacity>

            {showTrustDetails && (
              <View style={s.trustDetailsInline}>
                <View style={s.trustBarBgSmall}>
                  <View style={[s.trustBarFill, {width: `${trustData.total_score}%`, backgroundColor: trustData.levelColor}]}/>
                </View>
                {[
                  {label: 'ID rate', pts: trustData.breakdown.id_rate},
                  {label: 'Health', pts: trustData.breakdown.health_rate},
                  {label: 'Placements', pts: trustData.breakdown.placement_rate},
                ].map((it, i) => (
                  <View key={i} style={{flexDirection:'row', justifyContent:'space-between', marginTop:6}}>
                    <Text style={{fontSize:12, color:'#6B7280'}}>{it.label}</Text>
                    <Text style={{fontSize:12, color:'#111827', fontFamily:'Nunito-Bold'}}>{it.pts || 0}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* ── Trust Score Card (collapsible) ────────────────────────────────── */}
        <View style={s.trustCard}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => setShowTrustDetails(s => !s)} style={s.trustHeader}>
            <MaterialCommunityIcons name="shield-star-outline" size={20} color={trustData.levelColor}/>
            <Text style={[s.trustTitle, {color: trustData.levelColor}]}>{trustData.level}</Text>
            <View style={{flex:1}}/>
            <Text style={s.trustScore}>{trustData.total_score}<Text style={s.trustScoreMax}>/100</Text></Text>
            <MaterialCommunityIcons name={showTrustDetails ? 'chevron-up' : 'chevron-down'} size={18} color={trustData.levelColor} style={{marginLeft:8}}/>
          </TouchableOpacity>

          {showTrustDetails && (
            <>
              {/* Progress bar */}
              <View style={s.trustBarBg}>
                <View style={[s.trustBarFill, {width: `${trustData.total_score}%`, backgroundColor: trustData.levelColor}]}/>
              </View>
              {/* Breakdown */}
              <View style={s.trustBreakdown}>
                {[
                  {label: 'Phone verified',     pts: trustData.breakdown.phone_verified,   max: 10},
                  {label: 'Profile complete',   pts: trustData.breakdown.profile_complete, max: 10},
                  {label: 'ID verification rate',    pts: trustData.breakdown.id_rate,     max: 20},
                  {label: 'Health cert rate',   pts: trustData.breakdown.health_rate,      max: 20},
                  {label: 'Placement rate',     pts: trustData.breakdown.placement_rate,   max: 25},
                  {label: 'Household rating',   pts: trustData.breakdown.rating,           max: 15},
                ].map((item, i) => (
                  <View key={i} style={s.trustRow}>
                    <Text style={s.trustRowLabel}>{item.label}</Text>
                    <View style={s.trustRowBarBg}>
                      <View style={[s.trustRowBarFill, {
                        width: item.max > 0 ? `${Math.round(((item.pts||0)/item.max)*100)}%` : '0%',
                        backgroundColor: (item.pts||0) >= item.max ? '#10B981' : trustData.levelColor,
                      }]}/>
                    </View>
                    <Text style={s.trustRowPts}>{item.pts||0}/{item.max}</Text>
                  </View>
                ))}
              </View>
              <Text style={s.trustHint}>
                Improve your score by verifying more workers, completing placements and getting household ratings.
              </Text>
            </>
          )}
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
    paddingTop: 54,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  heroBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  heroTitle: {
    fontSize: scale(20),
    fontFamily: 'Nunito-Bold',
    color: '#fff',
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
  statsWrap: {flexDirection: 'row', marginHorizontal: 16, marginTop: -1, alignItems: 'flex-start'},
  statsRowLeft: {
    flexDirection: 'row',
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.08,
    shadowOffset: {width: 0, height: 3}, shadowRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
  },
  trustColumn: {width: 120, marginLeft: 12, alignItems: 'flex-end'},
  trustMini: {backgroundColor:'#fff', borderRadius:12, padding:10, alignItems:'center', flexDirection:'row', elevation:2, shadowColor:'#000', shadowOpacity:0.06, shadowOffset:{width:0,height:2}, shadowRadius:6},
  trustDetailsInline: {backgroundColor:'#fff', borderRadius:12, padding:10, marginTop:8, width:120, elevation:2, shadowColor:'#000', shadowOpacity:0.06, shadowOffset:{width:0,height:2}, shadowRadius:6},
  trustBarBgSmall: {height:6, backgroundColor:'#F3F4F6', borderRadius:4, marginTop:6, overflow:'hidden'},

  // ── Trust Score Card ──────────────────────────────────────────────────────
  trustCard:   {backgroundColor:'#fff', borderRadius:16, marginHorizontal:16, marginTop:16, padding:16, elevation:3,
    shadowColor:'#000', shadowOpacity:0.08, shadowRadius:8, shadowOffset:{width:0,height:2}},
  trustHeader: {flexDirection:'row', alignItems:'center', gap:8, marginBottom:10},
  trustTitle:  {fontSize:scale(15), fontFamily:'Nunito-Bold'},
  trustScore:  {fontSize:scale(26), fontFamily:'Nunito-Bold', color:'#111827'},
  trustScoreMax:{fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#9CA3AF'},
  trustBarBg:  {height:8, backgroundColor:'#F3F4F6', borderRadius:4, marginBottom:14, overflow:'hidden'},
  trustBarFill:{height:8, borderRadius:4},
  trustBreakdown:{gap:8},
  trustRow:    {flexDirection:'row', alignItems:'center', gap:8},
  trustRowLabel:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280', width:130},
  trustRowBarBg:{flex:1, height:6, backgroundColor:'#F3F4F6', borderRadius:3, overflow:'hidden'},
  trustRowBarFill:{height:6, borderRadius:3},
  trustRowPts: {fontSize:scale(11), fontFamily:'Nunito-Bold', color:'#374151', width:36, textAlign:'right'},
  trustHint:   {fontSize:scale(10), fontFamily:'Kanit-Regular', color:'#9CA3AF', marginTop:12, lineHeight:15},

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
