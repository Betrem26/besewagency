/**
 * Broker Dashboard — same header + quick-action language as Household home
 */
import React, {useContext, useEffect, useMemo, useState, useCallback} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Image,
  Dimensions,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from '@react-navigation/native';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../Hooks/useContext/PartyContext';
import {navigateBroker} from '../../navigation/brokerNavigate';
import {hh, hhShadow} from '../../styles/householdTheme';

const LOCAL_PHOTO_KEY = 'broker_local_photo';
const {width: W} = Dimensions.get('window');
const AVATAR = 64;

const initials = name => {
  const p = String(name || 'B')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return ((p[0]?.[0] || 'B') + (p[1]?.[0] || '')).toUpperCase();
};

export default function BrokerDashboard({navigation}) {
  const {userInfo, syncLocalAvatar} = useContext(AuthContext);
  const {availableRequests, claimedRequests, loadBrokerRequests} =
    useContext(JobRequestContext);
  const {getMyPartyProfile, getMyCompany, getMyCandidates, partyProfile} =
    useContext(PartyContext);
  const [refreshing, setRefreshing] = useState(false);
  const [candidateCount, setCandidateCount] = useState(0);
  const [localPhoto, setLocalPhoto] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  const brokerName =
    partyProfile?.name ||
    partyProfile?.agencyName ||
    userInfo?.profile_name ||
    userInfo?.agency_name ||
    'Broker';

  const avatarUri = useMemo(() => {
    const candidates = [
      localPhoto,
      partyProfile?._localPhoto,
      partyProfile?.photo_url,
      resolvePartyPhotoUrl(partyProfile),
      userInfo?.profilePicture,
      userInfo?.avatar,
    ].filter(Boolean);
    return candidates[0] || null;
  }, [localPhoto, partyProfile, userInfo]);

  const openReqs = availableRequests.filter(
    r => String(r.status || 'pending').toLowerCase() === REQUEST_STATUS.PENDING,
  ).length;
  const pendingProposals = claimedRequests.filter(
    r => r.status === REQUEST_STATUS.PROPOSAL_SENT,
  ).length;
  const activePlacements = claimedRequests.filter(r =>
    [
      REQUEST_STATUS.ACTIVE,
      REQUEST_STATUS.CONTRACT_PENDING,
      REQUEST_STATUS.MATCH_ACCEPTED,
      REQUEST_STATUS.INTERVIEW_SCHEDULED,
    ].includes(r.status),
  ).length;

  const loadPhoto = useCallback(async () => {
    try {
      const uri = await AsyncStorage.getItem(LOCAL_PHOTO_KEY);
      setLocalPhoto(uri || null);
      setImgFailed(false);
    } catch {
      setLocalPhoto(null);
    }
  }, []);

  const load = useCallback(async () => {
    await loadBrokerRequests();
    await loadPhoto();
    try {
      const res = await getMyPartyProfile();
      if (res?.success) {
        const url =
          res.data?.photo_url ||
          resolvePartyPhotoUrl(res.data) ||
          res.data?._localPhoto;
        if (url) syncLocalAvatar?.(url);
      }
    } catch (_) {}
    try {
      await getMyCompany();
    } catch (_) {}
    try {
      const res = await getMyCandidates();
      if (res?.success) {
        setCandidateCount(Array.isArray(res.data) ? res.data.length : 0);
      }
    } catch (_) {}
  }, [
    getMyCandidates,
    getMyCompany,
    getMyPartyProfile,
    loadBrokerRequests,
    loadPhoto,
    syncLocalAvatar,
  ]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    let mounted = true;
    if (mounted) loadData();
    return () => { mounted = false; };
  }, [brokerId]);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUri]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const go = route => navigateBroker(navigation, route);
  const showPhoto = !!avatarUri && !imgFailed;
  const openProfile = () => navigation.navigate('broker-profile');

  const STATS = [
    {
      label: 'Requests',
      val: openReqs,
      icon: 'inbox-outline',
      tint: hh.primary,
      soft: hh.primarySoft,
    },
    {
      label: 'Candidates',
      val: candidateCount,
      icon: 'account-group-outline',
      tint: hh.success,
      soft: hh.successSoft,
    },
    {
      label: 'Active',
      val: activePlacements,
      icon: 'check-circle-outline',
      tint: hh.accent,
      soft: hh.accentSoft,
    },
  ];

  const QUICK = [
    {label: 'Requests',  icon: 'inbox-outline',               route: 'broker-requests',     tint: hh.primary,  soft: hh.primarySoft},
    {label: 'Candidates',icon: 'account-group-outline',        route: 'broker-candidates',   tint: hh.success,  soft: hh.successSoft},
    {label: 'Add worker',icon: 'account-plus-outline',         route: 'broker-add-candidate',tint: hh.warning,  soft: hh.warningSoft},
    {label: 'Commission',icon: 'cash-check',                   route: 'broker-commissions',  tint: hh.accent,   soft: hh.accentSoft},
    {label: 'Trust',     icon: 'shield-star-outline',          route: 'trust-score',          tint: hh.primary,  soft: hh.primarySoft},
    {label: 'Verify ID', icon: 'card-account-details-outline', route: 'worker-verification',  tint: '#0E9F6E',   soft: '#E6F7F0'},
    {label: 'Health',    icon: 'heart-pulse',                  route: 'health-verification',  tint: '#C62828',   soft: '#FDECEC'},
    {label: 'Contracts', icon: 'file-document-outline',        route: 'create-contract',      tint: '#5B6CFF',   soft: '#EEF0FF'},
    {label: 'Salary',    icon: 'cash-multiple',                route: 'salary-tracker',       tint: '#00897B',   soft: '#E0F2F1'},
    {label: 'References',icon: 'account-multiple-check',       route: 'references',           tint: '#FF9800',   soft: '#FFF3E0'},
    {label: 'Dispute',   icon: 'alert-circle-outline',         route: 'dispute',              tint: '#F44336',   soft: '#FFEBEE'},
    {label: 'Training',  icon: 'school-outline',               route: 'training',             tint: '#FF7043',   soft: '#FBE9E7'},
  ];

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={hh.primaryDeep} barStyle="light-content" />

      <LinearGradient
        colors={hh.headerGradient}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={s.header}>
        <View style={s.orbA} />

        <View style={s.headerTop}>
          <TouchableOpacity
            style={s.avatarWrap}
            onPress={openProfile}
            activeOpacity={0.88}
            accessibilityLabel="Open profile">
            <View style={s.avatarOuter}>
              <View style={s.avatarRing}>
                {showPhoto ? (
                  <Image
                    source={{uri: avatarUri}}
                    style={s.avatarImg}
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <View style={s.avatarFallback}>
                    <Text style={s.avatarInitials}>{initials(brokerName)}</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={s.camBadge}>
              <MaterialCommunityIcons name="camera" size={12} color="#fff" />
            </View>
          </TouchableOpacity>

          <View style={s.headerText}>
            <Text style={s.brand}>Besew</Text>
            <Text style={s.name} numberOfLines={1}>
              {brokerName}
            </Text>
          </View>

          <TouchableOpacity
            style={s.bell}
            onPress={() => go('broker-requests')}
            activeOpacity={0.85}>
            <MaterialCommunityIcons name="bell-outline" size={20} color="#fff" />
            {openReqs > 0 ? (
              <View style={s.dot}>
                <Text style={s.dotText}>{openReqs > 9 ? '9+' : openReqs}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[hh.primary]}
            tintColor={hh.primary}
          />
        }>
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => go('broker-requests')}
          style={s.ctaWrap}>
          <LinearGradient
            colors={hh.ctaGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={s.cta}>
            <View style={s.ctaIcon}>
              <MaterialCommunityIcons
                name="inbox-arrow-down"
                size={26}
                color={hh.primary}
              />
            </View>
            <View style={{flex: 1}}>
              <Text style={s.ctaTitle}>Claim household requests</Text>
              <Text style={s.ctaSub}>
                Match verified workers — keep contacts private
              </Text>
            </View>
            <View style={s.ctaArrow}>
              <AntDesign name="arrowright" size={18} color="#fff" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {openReqs > 0 ? (
          <TouchableOpacity
            style={s.alert}
            onPress={() => go('broker-requests')}
            activeOpacity={0.9}>
            <View style={s.alertIcon}>
              <MaterialCommunityIcons
                name="bell-ring-outline"
                size={20}
                color={hh.primary}
              />
            </View>
            <View style={{flex: 1}}>
              <Text style={s.alertTitle}>
                {openReqs} open request{openReqs > 1 ? 's' : ''}
              </Text>
              <Text style={s.alertSub}>Ready to claim and match</Text>
            </View>
            <AntDesign name="arrowright" size={16} color={hh.primary} />
          </TouchableOpacity>
        ) : null}

        <View style={s.statsCard}>
          {STATS.map((item, i) => (
            <View
              key={item.label}
              style={[s.statCell, i < STATS.length - 1 && s.statBorder]}>
              <View style={[s.statIcon, {backgroundColor: item.soft}]}>
                <MaterialCommunityIcons
                  name={item.icon}
                  size={18}
                  color={item.tint}
                />
              </View>
              <Text style={[s.statVal, {color: item.tint}]}>{item.val}</Text>
              <Text style={s.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {pendingProposals > 0 ? (
          <Text style={s.softNote}>
            {pendingProposals} proposal{pendingProposals > 1 ? 's' : ''} awaiting
            household review
          </Text>
        ) : null}

        <Text style={s.section}>Quick actions</Text>
        <View style={s.quickGrid}>
          {QUICK.map(q => (
            <TouchableOpacity
              key={q.label}
              style={s.quick}
              activeOpacity={0.85}
              onPress={() => go(q.route)}>
              <View style={[s.quickIcon, {backgroundColor: q.soft}]}>
                <MaterialCommunityIcons name={q.icon} size={20} color={q.tint} />
              </View>
              <Text style={s.quickLabel} numberOfLines={2}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: hh.bg},

  header: {
    paddingTop: 46,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    overflow: 'hidden',
  },
  orbA: {
    position: 'absolute',
    width: W * 0.4,
    height: W * 0.4,
    borderRadius: W,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -W * 0.15,
    right: -W * 0.1,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brand: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  avatarWrap: {
    width: AVATAR + 6,
    height: AVATAR + 6,
    marginRight: 12,
  },
  avatarOuter: {
    width: AVATAR + 6,
    height: AVATAR + 6,
    borderRadius: (AVATAR + 6) / 2,
    padding: 3,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  avatarRing: {
    flex: 1,
    borderRadius: AVATAR / 2,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  avatarImg: {width: '100%', height: '100%'},
  avatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(27,79,156,0.45)',
  },
  avatarInitials: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(18),
    color: '#fff',
    letterSpacing: 0.6,
  },
  camBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: hh.primaryDeep,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {flex: 1, minWidth: 0},
  name: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(17),
    color: '#fff',
    marginTop: 2,
    letterSpacing: 0.15,
  },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  dot: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  dotText: {color: '#fff', fontSize: scale(8), fontFamily: 'Nunito-Bold'},

  scroll: {paddingHorizontal: 18, paddingTop: 14, paddingBottom: 48},

  ctaWrap: {marginBottom: 14, ...hhShadow.glow},
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 22,
    padding: 16,
  },
  ctaIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: '#fff',
    letterSpacing: 0.2,
  },
  ctaSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: 'rgba(255,255,255,0.88)',
    marginTop: 3,
    lineHeight: 17,
  },
  ctaArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EEF4FF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#D6E4FF',
  },
  alertIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: hh.ink,
  },
  alertSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 2,
  },

  statsCard: {
    flexDirection: 'row',
    backgroundColor: hh.card,
    borderRadius: 22,
    paddingVertical: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  statBorder: {
    borderRightWidth: 1,
    borderRightColor: hh.lineSoft,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statVal: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(18),
  },
  statLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 2,
  },
  softNote: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginBottom: 6,
  },

  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: hh.ink,
    marginTop: 12,
    marginBottom: 12,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quick: {
    width: '22.5%',          // 4-column grid
    backgroundColor: hh.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  quickLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(9),
    color: hh.ink,
    textAlign: 'center',
    lineHeight: scale(12),
  },
});
