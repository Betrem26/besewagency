/**
 * BrokerProfile — Modern redesign 2026
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, RefreshControl, Image,
  StatusBar, Dimensions, Modal, KeyboardAvoidingView, Platform, TextInput, Switch, FlatList, Linking,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {navigateBroker} from '../../navigation/brokerNavigate';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';
import {getBrokerTrustStats} from '../../services/BrokerApiService';
import {useLocalization} from '../../Hooks/useContext/Preference';
import SimpleLanguageSelector from '../../components/SimpleLanguageSelector';
import {ACCOUNT_URL} from '../../config/api';

const {width} = Dimensions.get('window');
const AVATAR = 88;

// ── API Helper ───────────────────────────────────────────────────────────────
const getToken = () => AsyncStorage.getItem('userToken');
const acct = async (path, opts = {}) => {
  const token = await getToken();
  const res = await fetch(`${ACCOUNT_URL}${path}`, {
    ...opts,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data;
};

// ── Trust Score Helpers ──────────────────────────────────────────────────────
const getTrustTierColor = (tier) => {
  const t = (tier || '').toLowerCase();
  if (t === 'gold') return '#F59E0B';
  if (t === 'silver') return '#94A3B8';
  if (t === 'bronze') return '#D97706';
  if (t === 'at_risk') return '#EF4444';
  if (t === 'suspended') return '#DC2626';
  return '#9CA3AF';
};

const getTrustTierBg = (tier) => {
  const t = (tier || '').toLowerCase();
  if (t === 'gold') return '#FFFBEB';
  if (t === 'silver') return '#F8FAFC';
  if (t === 'bronze') return '#FEF3C7';
  if (t === 'at_risk') return '#FEF2F2';
  if (t === 'suspended') return '#FEE2E2';
  return '#F9FAFB';
};

const getTrustTierIcon = (tier) => {
  const t = (tier || '').toLowerCase();
  if (t === 'gold') return '⭐';
  if (t === 'silver') return '🥈';
  if (t === 'bronze') return '🥉';
  if (t === 'at_risk') return '⚠️';
  if (t === 'suspended') return '🚫';
  return '—';
};

const getTrustTierLabel = (tier) => {
  const t = (tier || '').toLowerCase();
  if (t === 'gold') return 'GOLD TRUST';
  if (t === 'silver') return 'SILVER TRUST';
  if (t === 'bronze') return 'BRONZE';
  if (t === 'at_risk') return 'AT RISK';
  if (t === 'suspended') return 'SUSPENDED';
  return 'UNRANKED';
};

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

// ── Change Password Modal ─────────────────────────────────────────────────────
const ChangePasswordModal = ({visible, onClose, translate}) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!current || !next || !confirm) {
      setError('All fields required');
      return;
    }
    if (next !== confirm) {
      setError('Passwords do not match');
      return;
    }
    if (next.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await acct('/accounts/secure/password-update', {
        method: 'PUT',
        body: JSON.stringify({current_password: current, new_password: next}),
      });
      if (data?.new_token) await AsyncStorage.setItem('userToken', data.new_token);
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setCurrent('');
        setNext('');
        setConfirm('');
        setSuccess(false);
      }, 1500);
    } catch (err) {
      setError(err.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalSheet visible={visible} onClose={onClose} title={translate('settings_page.change_password')}>
      {success ? (
        <View style={{alignItems: 'center', paddingVertical: 30}}>
          <View style={{width: 60, height: 60, borderRadius: 30, backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center', marginBottom: 12}}>
            <MaterialCommunityIcons name="check-circle" size={32} color="#22C55E" />
          </View>
          <Text style={{fontSize: 16, fontWeight: 'bold', color: '#1E293B'}}>{translate('settings_page.password_updated')}</Text>
          <Text style={{fontSize: 12, color: '#64748B', marginTop: 4}}>Your password has been changed</Text>
        </View>
      ) : (
        <>
          {error && <View style={{backgroundColor: '#FEF2F2', padding: 12, borderRadius: 8, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#EF4444'}}>
            <Text style={{color: '#EF4444', fontSize: 12}}>{error}</Text>
          </View>}
          <TextInput
            placeholder={translate('settings_page.current_password') || 'Current password'}
            secureTextEntry
            value={current}
            onChangeText={setCurrent}
            style={{borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, color: '#1E293B'}}
            placeholderTextColor="#CBD5E1"
          />
          <TextInput
            placeholder={translate('settings_page.new_password') || 'New password'}
            secureTextEntry
            value={next}
            onChangeText={setNext}
            style={{borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, color: '#1E293B'}}
            placeholderTextColor="#CBD5E1"
          />
          <TextInput
            placeholder={translate('settings_page.confirm_password') || 'Confirm password'}
            secureTextEntry
            value={confirm}
            onChangeText={setConfirm}
            style={{borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16, color: '#1E293B'}}
            placeholderTextColor="#CBD5E1"
          />
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.75}
            style={{backgroundColor: color.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center', opacity: loading ? 0.6 : 1}}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center'}}>
                <MaterialCommunityIcons name="lock-reset" size={18} color="#fff" style={{marginRight: 6}} />
                <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 14}}>{translate('settings_page.update_password') || 'Update Password'}</Text>
              </View>
            )}
          </TouchableOpacity>
        </>
      )}
    </ModalSheet>
  );
};

// ── Modal Sheet ──────────────────────────────────────────────────────────────
const ModalSheet = ({visible, onClose, title, children, maxHeight = '85%'}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)'}}>
      <View style={[s.sheet, {maxHeight}]}>
        <View style={s.sheetHandle} />
        <View style={s.sheetHeader}>
          <Text style={s.sheetTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={s.sheetClose}>
            <MaterialCommunityIcons name="close" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 30, paddingTop: 10}}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>
);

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
  const {currentLanguage, getAvailableLanguages, translate} = useLocalization();

  const [isLoading,    setIsLoading]    = useState(false);
  const [refreshing,   setRefreshing]   = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const [trustStats,   setTrustStats]   = useState(null);
  const [imgFailed,    setImgFailed]    = useState(false);
  const [showDetails,  setShowDetails]  = useState(false);

  // Modal state
  const [activeModal, setActiveModal] = useState(null);
  const [langVisible, setLangVisible] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({
    push: true,
    sms: true,
    email: false,
    jobAlerts: true,
    payments: true,
    placements: true,
    contractAlerts: true,
    schedule: false,
  });

  // Guard against multiple concurrent loads
  const loadingRef = React.useRef(false);

  // Load notification preferences from AsyncStorage
  useEffect(() => {
    const loadNotifs = async () => {
      try {
        const prefs = await Promise.all([
          AsyncStorage.getItem('notif_push'),
          AsyncStorage.getItem('notif_sms'),
          AsyncStorage.getItem('notif_email'),
          AsyncStorage.getItem('notif_jobAlerts'),
          AsyncStorage.getItem('notif_payments'),
          AsyncStorage.getItem('notif_placements'),
          AsyncStorage.getItem('notif_contractAlerts'),
          AsyncStorage.getItem('notif_schedule'),
        ]);
        const loaded = {
          push: prefs[0] !== '0',
          sms: prefs[1] !== '0',
          email: prefs[2] !== '0',
          jobAlerts: prefs[3] !== '0',
          payments: prefs[4] !== '0',
          placements: prefs[5] !== '0',
          contractAlerts: prefs[6] !== '0',
          schedule: prefs[7] !== '0',
        };
        setNotifPrefs(loaded);
      } catch (_) {}
    };
    loadNotifs();
  }, []);

  const brokerId = userInfo?.party_id || userInfo?.sub || userInfo?.uid || userInfo?._id || userInfo?.agency_id;

  const load = useCallback(async () => {
    if (loadingRef.current) return; // prevent concurrent loads
    loadingRef.current = true;
    setIsLoading(true);
    console.log('[BrokerProfile] Loading data for broker:', brokerId);
    await Promise.allSettled([
      getMyPartyProfile(),
      getMyCompany(),
      getAccountStatus()
        .then(r => { if (r?.success) setAccountStatus(r.data); })
        .catch(() => {}),
      getBrokerTrustStats(brokerId)
        .then(trust => {
          if (trust && typeof trust === 'object') {
            console.log('[BrokerProfile] Trust stats received:', JSON.stringify(trust).slice(0, 200));
            setTrustStats(trust);
          } else {
            setTrustStats({
              trust_score: 80, trust_tier: 'bronze',
              successful_placements: 0, total_reports: 0,
              average_rating: 0, is_suspended: false,
            });
          }
        })
        .catch(err => {
          console.log('[BrokerProfile] Trust stats error:', err?.message || err);
          setTrustStats({
            trust_score: 80, trust_tier: 'bronze',
            successful_placements: 0, total_reports: 0,
            average_rating: 0, is_suspended: false,
          });
        }),
    ]);
    setIsLoading(false);
    loadingRef.current = false;
  }, [brokerId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadCachedPartyProfile?.(); load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Handler functions for Settings
  const handleNotificationsPress = () => setActiveModal('notifications');
  const handleSecurityPress = () => setActiveModal('security');
  const handlePasswordPress = () => setActiveModal('password');
  const handleLanguagePress = () => setLangVisible(true);
  const handleSupportPress = () => setActiveModal('support');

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

        {/* ── Quick Actions ─────────────────────────────────────────────── */}
        <View style={s.actionsRow}>
          {[
            {
              icon: 'file-document-edit-outline',
              label: translate('home_page.my_contracts'),
              sub: translate('home_page.view_sign'),
              accent: '#6366F1',
              bg: '#EEF2FF',
              route: 'broker-contracts',
            },
            {
              icon: 'wallet-outline',
              label: 'Wallet',
              sub: 'Balance & Payouts',
              accent: '#8B5CF6',
              bg: '#F3E8FF',
              route: 'broker-wallet',
            },
            {
              icon: 'home-search-outline',
              label: translate('home_page.requests'),
              sub: translate('home_page.browse_open'),
              accent: '#0EA5E9',
              bg: '#E0F2FE',
              route: 'broker-requests',
            },
            {
              icon: 'account-group-outline',
              label: translate('home_page.my_workers'),
              sub: translate('home_page.my_roster'),
              accent: '#10B981',
              bg: '#D1FAE5',
              route: 'broker-cand-home',
            },
          ].map(item => (
            <TouchableOpacity
              key={item.label}
              style={s.actionTile}
              onPress={() => navigateBroker(navigation, item.route)}
              activeOpacity={0.8}>
              <View style={[s.actionIconBox, {backgroundColor: item.bg}]}>
                <MaterialCommunityIcons name={item.icon} size={22} color={item.accent} />
              </View>
              <Text style={s.actionLabel}>{item.label}</Text>
              <Text style={s.actionSub}>{item.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Trust Score Horizontal Card ───────────────────────────────────── */}
        {trustStats && (
          <TouchableOpacity
            style={s.trustHorizontalCard}
            onPress={() => navigation.navigate('broker-reports')}
            activeOpacity={0.88}>
            <LinearGradient
              colors={[getTrustTierBg(trustStats.trust_tier), '#FFFFFF']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={s.trustHorizontalGrad}>
              
              {/* Left: Score Circle */}
              <View style={[s.trustCircle, {
                backgroundColor: getTrustTierColor(trustStats.trust_tier) + '15',
                borderColor: getTrustTierColor(trustStats.trust_tier) + '40',
              }]}>
                <Text style={[s.trustCircleScore, {
                  color: getTrustTierColor(trustStats.trust_tier),
                }]}>
                  {trustStats.trust_score}
                </Text>
                <Text style={s.trustCircleLabel}>TRUST</Text>
              </View>

              {/* Center: Info */}
              <View style={s.trustInfo}>
                <View style={s.trustInfoHeader}>
                  <MaterialCommunityIcons 
                    name="shield-star" 
                    size={16} 
                    color={getTrustTierColor(trustStats.trust_tier)} 
                  />
                  <Text style={[s.trustInfoTier, {
                    color: getTrustTierColor(trustStats.trust_tier),
                  }]}>
                    {getTrustTierIcon(trustStats.trust_tier)} {getTrustTierLabel(trustStats.trust_tier)}
                  </Text>
                </View>
                <View style={s.trustInfoStats}>
                  <Text style={s.trustInfoStat}>
                    {trustStats.successful_placements || 0} placements
                  </Text>
                  <Text style={s.trustInfoDot}>•</Text>
                  <Text style={s.trustInfoStat}>
                    {trustStats.total_reports || 0} reports
                  </Text>
                  {trustStats.average_rating > 0 && (
                    <>
                      <Text style={s.trustInfoDot}>•</Text>
                      <Text style={s.trustInfoStat}>
                        ⭐ {trustStats.average_rating.toFixed(1)}
                      </Text>
                    </>
                  )}
                </View>
              </View>

              {/* Right: Arrow */}
              <MaterialCommunityIcons name="chevron-right" size={24} color="#9CA3AF" />

            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ── At Risk / Suspended Warning ───────────────────────────────────── */}
        {trustStats && (trustStats.trust_tier === 'at_risk' || trustStats.trust_tier === 'suspended' || trustStats.is_suspended) && (
          <TouchableOpacity
            style={[s.warningBanner, {
              backgroundColor: (trustStats.trust_tier === 'suspended' || trustStats.is_suspended) ? '#FEE2E2' : '#FEF3C7',
            }]}
            onPress={() => navigation.navigate('broker-reports')}
            activeOpacity={0.85}>
            <View style={[s.warningIcon, {
              backgroundColor: (trustStats.trust_tier === 'suspended' || trustStats.is_suspended) ? '#EF4444' : '#F59E0B',
            }]}>
              <MaterialCommunityIcons 
                name={(trustStats.trust_tier === 'suspended' || trustStats.is_suspended) ? 'alert-octagon' : 'alert'} 
                size={20} 
                color="#fff" 
              />
            </View>
            <View style={s.warningContent}>
              <Text style={[s.warningTitle, {
                color: (trustStats.trust_tier === 'suspended' || trustStats.is_suspended) ? '#991B1B' : '#92400E',
              }]}>
                {(trustStats.trust_tier === 'suspended' || trustStats.is_suspended) ? 'Account Suspended' : 'Trust Score At Risk'}
              </Text>
              <Text style={[s.warningSub, {
                color: (trustStats.trust_tier === 'suspended' || trustStats.is_suspended) ? '#DC2626' : '#D97706',
              }]}>
                {(trustStats.trust_tier === 'suspended' || trustStats.is_suspended)
                  ? 'Contact admin to review your account'
                  : 'Improve performance to avoid suspension'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}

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
                <Text style={s.verifyTitle}>{translate('home_page.verify_phone')}</Text>
                <Text style={s.verifySub}>{translate('home_page.tap_otp')}</Text>
              </View>
              <View style={s.verifyArrow}>
                <AntDesign name="arrowright" size={15} color="#fff"/>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ── Profile Details (collapsible) ─────────────────────────────── */}
        <View style={s.card}>
          <TouchableOpacity
            style={s.cardHeaderToggle}
            onPress={() => setShowDetails(v => !v)}
            activeOpacity={0.75}>
            <View style={s.cardHeaderLeft}>
              <View style={s.cardIconBox}>
                <MaterialCommunityIcons name="account-box-outline" size={17} color={color.primary}/>
              </View>
              <Text style={s.cardTitle}>{translate('home_page.profile_details')}</Text>
            </View>
            <View style={s.cardHeaderRight}>
              <Text style={s.viewDetailsText}>
                {showDetails ? 'Hide Details' : 'View Details'}
              </Text>
              <MaterialCommunityIcons
                name={showDetails ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={color.primary}/>
            </View>
          </TouchableOpacity>

          {showDetails && (
            <>
              {[
                {icon:'phone-outline',               label:translate('home_page.phone'),       val: phone || '—'},
                {icon:'map-marker-outline',          label:translate('home_page.city'),        val: city || '—'},
                {icon:'map-outline',                 label:translate('home_page.region'),      val: region || '—'},
                {icon:'office-building-outline',     label:translate('home_page.company'),     val: companyName || '—'},
                {icon:'card-account-details-outline',label:translate('home_page.license_no'),  val: licenseNumber || '—'},
                {icon:'percent-outline',             label:translate('home_page.commission'),  val: `${commissionRate}% ${translate('home_page.first_month')}`},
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
            </>
          )}
        </View>

        {/* ── Settings ─────────────────────────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <MaterialCommunityIcons name="cog-outline" size={17} color={color.primary}/>
            <Text style={s.cardTitle}>{translate('settings_page.settings')}</Text>
          </View>

          <MenuRow
            icon="lock-reset"
            iconBg="#F3E8FF"
            iconColor="#9333EA"
            label={translate('settings_page.change_password')}
            subtitle={translate('settings_page.update_your_password')}
            onPress={handlePasswordPress}/>

          <MenuRow
            icon="bell-outline"
            iconBg="#EFF6FF"
            iconColor="#3B82F6"
            label={translate('settings_page.notification_preferences')}
            subtitle={translate('settings_page.manage_alerts')}
            onPress={handleNotificationsPress}/>

          <MenuRow
            icon="shield-lock-outline"
            iconBg="#F0FDF4"
            iconColor="#22C55E"
            label={translate('settings_page.security')}
            subtitle={translate('settings_page.password_auth')}
            onPress={handleSecurityPress}/>

          <MenuRow
            icon="translate"
            iconBg="#FDF4FF"
            iconColor="#A855F7"
            label={translate('settings_page.language')}
            subtitle={translate('settings_page.change_language')}
            onPress={handleLanguagePress}/>

          <MenuRow
            icon="help-circle-outline"
            iconBg="#FFFBEB"
            iconColor="#F59E0B"
            label={translate('settings_page.help_support')}
            subtitle={translate('settings_page.faqs_contact')}
            onPress={handleSupportPress}/>

          <View style={s.divider}/>

          <MenuRow
            icon="logout-variant"
            iconBg="#FEF2F2"
            iconColor="#EF4444"
            label={translate('settings_page.sign_out')}
            danger
            onPress={handleLogout}/>
        </View>

        {/* ── App version ──────────────────────────────────────────────────── */}
        <Text style={s.versionText}>Besew Agency v1.0.0</Text>

      </ScrollView>

      {/* Modals */}
      {/* Modals */}
      <ChangePasswordModal visible={activeModal === 'password'} onClose={() => setActiveModal(null)} translate={translate} />
      <ModalSheet visible={activeModal === 'notifications'} onClose={() => setActiveModal(null)} title={translate('settings_page.notification_preferences')}>
        <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginBottom: 12}}>{translate('settings_page.delivery_channels')}</Text>
        {[
          {key: 'push', icon: 'bell-ring-outline', label: translate('settings_page.push_notifications'), desc: translate('settings_page.in_app_alerts'), color: '#F59E0B'},
          {key: 'sms', icon: 'message-text-outline', label: translate('settings_page.sms_alerts'), desc: translate('settings_page.text_messages'), color: '#10B981'},
          {key: 'email', icon: 'email-outline', label: translate('settings_page.email'), desc: translate('settings_page.email_digests'), color: '#6366F1'},
        ].map(ch => (
          <View key={ch.key} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9'}}>
            <View style={{width: 36, height: 36, borderRadius: 10, backgroundColor: ch.color + '18', alignItems: 'center', justifyContent: 'center'}}>
              <MaterialCommunityIcons name={ch.icon} size={18} color={ch.color} />
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={{fontWeight: '500', color: '#1E293B'}}>{ch.label}</Text>
              <Text style={{fontSize: 11, color: '#94A3B8'}}>{ch.desc}</Text>
            </View>
            <Switch value={notifPrefs[ch.key]} onValueChange={() => {
              const updated = {...notifPrefs, [ch.key]: !notifPrefs[ch.key]};
              setNotifPrefs(updated);
              AsyncStorage.setItem(`notif_${ch.key}`, updated[ch.key] ? '1' : '0');
            }} trackColor={{true: color.primary}} thumbColor="#fff" />
          </View>
        ))}
        <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginTop: 16, marginBottom: 12}}>{translate('settings_page.topics')}</Text>
        {[
          {key: 'jobAlerts', icon: 'briefcase-outline', label: translate('settings_page.job_alerts'), color: '#3B82F6'},
          {key: 'payments', icon: 'cash', label: translate('settings_page.payments'), color: '#22C55E'},
          {key: 'placements', icon: 'account-check-outline', label: translate('settings_page.placements'), color: '#8B5CF6'},
          {key: 'contractAlerts', icon: 'file-document-outline', label: translate('settings_page.contracts'), color: '#F97316'},
        ].map(tp => (
          <View key={tp.key} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9'}}>
            <View style={{width: 36, height: 36, borderRadius: 10, backgroundColor: tp.color + '18', alignItems: 'center', justifyContent: 'center'}}>
              <MaterialCommunityIcons name={tp.icon} size={18} color={tp.color} />
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={{fontWeight: '500', color: '#1E293B'}}>{tp.label}</Text>
            </View>
            <Switch value={notifPrefs[tp.key]} onValueChange={() => {
              const updated = {...notifPrefs, [tp.key]: !notifPrefs[tp.key]};
              setNotifPrefs(updated);
              AsyncStorage.setItem(`notif_${tp.key}`, updated[tp.key] ? '1' : '0');
            }} trackColor={{true: color.primary}} thumbColor="#fff" />
          </View>
        ))}
      </ModalSheet>

      <ModalSheet visible={activeModal === 'security'} onClose={() => setActiveModal(null)} title={translate('settings_page.security')}>
        <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginBottom: 12}}>{translate('settings_page.account_status')}</Text>
        {[
          {icon: 'shield-check-outline', label: translate('settings_page.verification'), value: accountStatus?.verification?.is_otp_verified ? translate('settings_page.verified') : translate('settings_page.pending'), color: '#10B981'},
          {icon: 'account-circle-outline', label: translate('settings_page.role'), value: (userInfo?.app_role || 'broker').toUpperCase(), color: '#3B82F6'},
          {icon: 'lock-check-outline', label: translate('settings_page.status'), value: status === 'active' ? translate('settings_page.active') : translate('settings_page.inactive'), color: '#22C55E'},
        ].map((item, idx) => (
          <View key={idx} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9'}}>
            <View style={{width: 36, height: 36, borderRadius: 10, backgroundColor: item.color + '18', alignItems: 'center', justifyContent: 'center'}}>
              <MaterialCommunityIcons name={item.icon} size={18} color={item.color} />
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={{fontSize: 12, color: '#64748B'}}>{item.label}</Text>
            </View>
            <Text style={{fontWeight: '500', color: '#1E293B'}}>{item.value}</Text>
          </View>
        ))}
      </ModalSheet>

      <ModalSheet visible={activeModal === 'support'} onClose={() => setActiveModal(null)} title={translate('settings_page.contact_support')}>
        <Text style={{fontSize: 14, fontWeight: 'bold', color: '#1E293B', marginBottom: 16}}>{translate('settings_page.get_in_touch')}</Text>
        
        <TouchableOpacity 
          style={{paddingVertical: 14, paddingHorizontal: 14, backgroundColor: '#E0F2FE', borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center'}} 
          onPress={() => Linking.openURL('mailto:hayefxtax@gmail.com')}>
          <MaterialCommunityIcons name="email-outline" size={20} color="#0EA5E9" style={{marginRight: 12}} />
          <View style={{flex: 1}}>
            <Text style={{color: '#0EA5E9', fontWeight: '600', fontSize: 13}}>{translate('settings_page.email')}</Text>
            <Text style={{color: '#0284C7', fontSize: 12, marginTop: 2}}>hayefxtax@gmail.com</Text>
          </View>
          <MaterialCommunityIcons name="open-in-new" size={16} color="#0EA5E9" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={{paddingVertical: 14, paddingHorizontal: 14, backgroundColor: '#DCF8C6', borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center'}} 
          onPress={() => Linking.openURL('https://t.me/besewplatform')}>
          <MaterialCommunityIcons name="send" size={20} color="#25D366" style={{marginRight: 12}} />
          <View style={{flex: 1}}>
            <Text style={{color: '#25D366', fontWeight: '600', fontSize: 13}}>{translate('settings_page.telegram')}</Text>
            <Text style={{color: '#16A34A', fontSize: 12, marginTop: 2}}>@besewplatform</Text>
          </View>
          <MaterialCommunityIcons name="open-in-new" size={16} color="#25D366" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={{paddingVertical: 14, paddingHorizontal: 14, backgroundColor: '#FEF3C7', borderRadius: 12, flexDirection: 'row', alignItems: 'center'}} 
          onPress={() => Linking.openURL('tel:0910296505')}>
          <MaterialCommunityIcons name="phone-outline" size={20} color="#F59E0B" style={{marginRight: 12}} />
          <View style={{flex: 1}}>
            <Text style={{color: '#F59E0B', fontWeight: '600', fontSize: 13}}>{translate('settings_page.phone_number')}</Text>
            <Text style={{color: '#D97706', fontSize: 12, marginTop: 2}}>0910296505</Text>
          </View>
          <MaterialCommunityIcons name="open-in-new" size={16} color="#F59E0B" />
        </TouchableOpacity>
      </ModalSheet>

      <SimpleLanguageSelector visible={langVisible} onClose={() => setLangVisible(false)} />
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

  // ── Quick Actions ─────────────────────────────────────────────────────────
  actionsRow: {
    flexDirection: 'row',
    marginHorizontal: 16, marginTop: -1,
    gap: 10,
  },
  actionTile: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.07,
    shadowOffset: {width: 0, height: 3}, shadowRadius: 8,
  },
  actionIconBox: {
    width: 46, height: 46, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: scale(11), fontFamily: 'Nunito-Bold', color: '#111827',
    textAlign: 'center',
  },
  actionSub: {
    fontSize: scale(9), fontFamily: 'Kanit-Regular', color: '#9CA3AF',
    textAlign: 'center', marginTop: 2,
  },

  // ── Trust Score Horizontal Card ──────────────────────────────────────────
  trustHorizontalCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 8,
  },
  trustHorizontalGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  trustCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustCircleScore: {
    fontSize: scale(24),
    fontFamily: 'Nunito-Black',
    lineHeight: scale(26),
  },
  trustCircleLabel: {
    fontSize: scale(8),
    fontFamily: 'Nunito-Bold',
    color: '#6B7280',
    marginTop: -2,
    letterSpacing: 0.5,
  },
  trustInfo: {
    flex: 1,
  },
  trustInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  trustInfoTier: {
    fontSize: scale(13),
    fontFamily: 'Nunito-Black',
    letterSpacing: 0.5,
  },
  trustInfoStats: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  trustInfoStat: {
    fontSize: scale(11),
    fontFamily: 'Kanit-Regular',
    color: '#6B7280',
  },
  trustInfoDot: {
    fontSize: scale(11),
    color: '#D1D5DB',
  },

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
  cardHeaderToggle: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingVertical: 2,
  },
  cardHeaderLeft: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  cardHeaderRight: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  cardIconBox: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: color.light_primary,
    alignItems: 'center', justifyContent: 'center',
  },
  viewDetailsText: {
    fontSize: scale(12), fontFamily: 'Nunito-Bold',
    color: color.primary,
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

  // Modal Sheet styles
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginTop: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#1E293B',
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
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

  // ── Warning Banner ────────────────────────────────────────────────────────
  warningBanner: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 8,
  },
  warningIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: scale(13),
    fontFamily: 'Nunito-Bold',
    marginBottom: 3,
  },
  warningSub: {
    fontSize: scale(11),
    fontFamily: 'Kanit-Regular',
    lineHeight: scale(15),
  },

  versionText: {
    textAlign: 'center', marginTop: 20,
    fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#9CA3AF',
  },
});
