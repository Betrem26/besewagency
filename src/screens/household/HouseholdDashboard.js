/**
 * Household Home Dashboard — professional broker-mediated home
 */
import React, {useContext, useEffect, useState, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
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
import {color} from '../../styles/Styles';
import {hh, hhShadow} from '../../styles/householdTheme';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  JobRequestContext,
  REQUEST_STATUS,
  STATUS_META,
} from '../../Hooks/useContext/JobRequestContext';
import {ContractContext} from '../../Hooks/useContext/ContractContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../Hooks/useContext/PartyContext';

const LOCAL_PHOTO_KEY = 'household_local_photo';
const {width: W} = Dimensions.get('window');

function initialsFromName(name) {
  const parts = String(name || 'H').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'H';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export default function HouseholdDashboard({navigation}) {
  const {userInfo, syncLocalAvatar} = useContext(AuthContext);
  const {fetchHouseholdRequests, getHouseholdRequests} =
    useContext(JobRequestContext);
  const {contracts, loadContracts} = useContext(ContractContext);
  const {partyProfile, getMyPartyProfile, loadCachedPartyProfile} =
    useContext(PartyContext);

  const hhId =
    userInfo?.party_id || userInfo?.account_id || userInfo?._id || 'demo_hh';
  const hhName =
    partyProfile?.name ||
    userInfo?.agency_name ||
    userInfo?.profile_name ||
    'Household';

  const [localPhoto, setLocalPhoto] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadLocalPhoto = useCallback(async () => {
    try {
      const uri = await AsyncStorage.getItem(LOCAL_PHOTO_KEY);
      setLocalPhoto(uri || null);
      setImgFailed(false);
    } catch {
      setLocalPhoto(null);
    }
  }, []);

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

  const showPhoto = !!avatarUri && !imgFailed;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadLocalPhoto();
    await Promise.all([
      fetchHouseholdRequests(hhId),
      loadContracts?.() || Promise.resolve(),
      getMyPartyProfile?.()
        .then(res => {
          if (res?.success) {
            const url =
              res.data?.photo_url ||
              resolvePartyPhotoUrl(res.data) ||
              res.data?._localPhoto;
            if (url) syncLocalAvatar?.(url);
          }
        })
        .catch(() => {}) || Promise.resolve(),
    ]);
    setRefreshing(false);
  }, [
    hhId,
    fetchHouseholdRequests,
    loadContracts,
    getMyPartyProfile,
    syncLocalAvatar,
    loadLocalPhoto,
  ]);

  useEffect(() => {
    loadCachedPartyProfile?.();
  }, [loadCachedPartyProfile]);

  useFocusEffect(
    useCallback(() => {
      loadLocalPhoto();
      getMyPartyProfile?.().catch(() => {});
    }, [loadLocalPhoto, getMyPartyProfile]),
  );

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUri]);

  const requests = getHouseholdRequests(hhId);
  const activeRequests = requests.filter(
    r =>
      ![REQUEST_STATUS.COMPLETED, REQUEST_STATUS.CANCELLED].includes(r.status),
  ).length;
  const proposals = requests.filter(
    r => r.status === REQUEST_STATUS.PROPOSAL_SENT,
  ).length;
  const myContracts = Object.values(contracts || {}).filter(
    c => c.household_id === hhId,
  );
  const activeContracts = myContracts.filter(c => c.status === 'active').length;
  const recent = requests.slice(0, 4);
  const initials = initialsFromName(hhName);

  const openProfile = () => navigation.navigate('profile');

  const STATS = [
    {
      label: 'Requests',
      val: activeRequests,
      icon: 'clipboard-text-outline',
      tint: hh.primary,
      soft: hh.primarySoft,
    },
    {
      label: 'Contracts',
      val: activeContracts,
      icon: 'file-check-outline',
      tint: hh.success,
      soft: hh.successSoft,
    },
    {
      label: 'Proposals',
      val: proposals,
      icon: 'bell-ring-outline',
      tint: hh.accent,
      soft: hh.accentSoft,
    },
  ];

  const STEPS = [
    {
      n: '01',
      t: 'Household sends a request',
      d: 'You request the role, schedule, salary, and location',
      icon: 'home-plus-outline',
    },
    {
      n: '02',
      t: 'Brokers match workers',
      d: 'Licensed brokers find verified domestic workers',
      icon: 'account-search-outline',
    },
    {
      n: '03',
      t: 'You review proposals',
      d: 'See trust scores only — no private contacts shared',
      icon: 'shield-check-outline',
    },
    {
      n: '04',
      t: 'Interview & contract',
      d: 'Meet the worker, e-sign, and start work',
      icon: 'file-sign',
    },
  ];

  const QUICK = [
    {
      label: 'My Requests',
      icon: 'clipboard-list-outline',
      route: 'request-tracker',
      tint: hh.primary,
      soft: hh.primarySoft,
    },
    {
      label: 'Contracts',
      icon: 'file-document-outline',
      route: 'hh-contracts',
      tint: hh.success,
      soft: hh.successSoft,
      tab: true,
    },
    {
      label: 'Payments',
      icon: 'cash-multiple',
      route: 'hh-payments',
      tint: hh.warning,
      soft: hh.warningSoft,
      tab: true,
    },
    {
      label: 'Rate Worker',
      icon: 'star-outline',
      route: 'household-rating',
      tint: hh.accent,
      soft: hh.accentSoft,
    },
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
                    <Text style={s.avatarInitials}>{initials}</Text>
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
              {hhName}
            </Text>
          </View>

          <TouchableOpacity
            style={s.bell}
            onPress={() => navigation.navigate('request-tracker')}
            activeOpacity={0.85}>
            <MaterialCommunityIcons name="bell-outline" size={20} color="#fff" />
            {proposals > 0 ? (
              <View style={s.dot}>
                <Text style={s.dotText}>{proposals > 9 ? '9+' : proposals}</Text>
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
            onRefresh={refresh}
            colors={[hh.primary]}
            tintColor={hh.primary}
          />
        }>
        {/* Primary CTA */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => navigation.navigate('post-request')}
          style={s.ctaWrap}>
          <LinearGradient
            colors={hh.ctaGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={s.cta}>
            <View style={s.ctaIcon}>
              <MaterialCommunityIcons
                name="account-plus"
                size={26}
                color={hh.primary}
              />
            </View>
            <View style={{flex: 1}}>
              <Text style={s.ctaTitle}>Request a worker</Text>
              <Text style={s.ctaSub}>
                Send one request — brokers handle matching
              </Text>
            </View>
            <View style={s.ctaArrow}>
              <AntDesign name="arrowright" size={18} color="#fff" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Find Broker CTA */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => navigation.navigate('find-broker')}
          style={s.findBrokerBtn}>
          <MaterialCommunityIcons name="briefcase-search-outline" size={20} color={hh.primary} />
          <View style={{flex: 1, marginLeft: 10}}>
            <Text style={s.findBrokerTitle}>Find a licensed broker near you</Text>
            <Text style={s.findBrokerSub}>Search by city · see ratings · send request directly</Text>
          </View>
          <AntDesign name="arrowright" size={16} color={hh.primary} />
        </TouchableOpacity>

        {proposals > 0 ? (
          <TouchableOpacity
            style={s.alert}
            onPress={() => navigation.navigate('request-tracker')}
            activeOpacity={0.9}>
            <View style={s.alertIcon}>
              <MaterialCommunityIcons
                name="account-check"
                size={20}
                color={hh.primary}
              />
            </View>
            <View style={{flex: 1}}>
              <Text style={s.alertTitle}>
                {proposals} proposal{proposals > 1 ? 's' : ''} ready
              </Text>
              <Text style={s.alertSub}>Anonymized matches waiting for review</Text>
            </View>
            <AntDesign name="arrowright" size={16} color={hh.primary} />
          </TouchableOpacity>
        ) : null}

        {/* Stats strip */}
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

        <Text style={s.section}>How it works for your household</Text>
        <View style={s.stepsCard}>
          {STEPS.map((step, i) => (
            <View key={step.n} style={s.stepRow}>
              <View style={s.stepLeft}>
                <View style={s.stepIcon}>
                  <MaterialCommunityIcons
                    name={step.icon}
                    size={18}
                    color={hh.primary}
                  />
                </View>
                {i < STEPS.length - 1 ? <View style={s.stepLine} /> : null}
              </View>
              <View style={s.stepBody}>
                <View style={s.stepTitleRow}>
                  <Text style={s.stepN}>{step.n}</Text>
                  <Text style={s.stepT}>{step.t}</Text>
                </View>
                <Text style={s.stepD}>{step.d}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={s.sectionRow}>
          <Text style={s.section}>Recent requests</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('request-tracker')}
            hitSlop={8}>
            <Text style={s.link}>See all</Text>
          </TouchableOpacity>
        </View>

        {recent.length === 0 ? (
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <MaterialCommunityIcons
                name="clipboard-text-outline"
                size={32}
                color={hh.primary}
              />
            </View>
            <Text style={s.emptyTitle}>No requests yet</Text>
            <Text style={s.emptySub}>
              Tap “Request a worker” — your household sends a request and brokers match workers.
            </Text>
          </View>
        ) : (
          recent.map(req => {
            const meta =
              STATUS_META[req.status] || STATUS_META[REQUEST_STATUS.PENDING];
            return (
              <TouchableOpacity
                key={req.id}
                style={s.reqCard}
                activeOpacity={0.88}
                onPress={() =>
                  navigation.navigate('request-details', {
                    requestId: req.id,
                    householdId: hhId,
                  })
                }>
                <View style={[s.reqIcon, {backgroundColor: meta.bg}]}>
                  <MaterialCommunityIcons
                    name={meta.icon}
                    size={20}
                    color={meta.color}
                  />
                </View>
                <View style={{flex: 1, marginLeft: 12}}>
                  <Text style={s.reqTitle}>
                    {req.job_type || 'Worker request'}
                  </Text>
                  <Text style={s.reqMeta}>
                    {req.arrangement || '—'} ·{' '}
                    {req.offered_salary
                      ? `${Number(req.offered_salary).toLocaleString()} ETB`
                      : 'Salary TBD'}
                  </Text>
                </View>
                <View style={[s.chip, {backgroundColor: meta.bg}]}>
                  <Text style={[s.chipText, {color: meta.color}]}>
                    {meta.label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <Text style={s.section}>Quick actions</Text>
        <View style={s.quickGrid}>
          {QUICK.map(q => (
            <TouchableOpacity
              key={q.label}
              style={s.quick}
              activeOpacity={0.88}
              onPress={() => {
                if (q.tab) {
                  navigation.getParent()?.navigate?.(q.route);
                  return;
                }
                if (q.route === 'household-rating') {
                  const list = Object.values(contracts || {});
                  const active =
                    list.find(
                      c =>
                        c.household_id === hhId &&
                        (c.status === 'active' || c.status === 'signed'),
                    ) || list.find(c => c.household_id === hhId);
                  navigation.navigate('household-rating', {
                    workerId: active?.worker_id || 'matched_worker',
                    workerName: active?.worker_name || 'Placed worker',
                    householdId: hhId,
                    householdName: hhName,
                    brokerId: active?.agency_id || active?.broker_id || null,
                    agencyId: active?.agency_id || active?.broker_id || null,
                    agencyName: active?.agency_name || active?.broker_name || null,
                    contractId: active?.id || null,
                    requestId: active?.request_id || null,
                  });
                  return;
                }
                navigation.navigate(q.route);
              }}>
              <View style={[s.quickIcon, {backgroundColor: q.soft}]}>
                <MaterialCommunityIcons name={q.icon} size={22} color={q.tint} />
              </View>
              <Text style={s.quickLabel}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const AVATAR = 64;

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
  findBrokerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: hh.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: hh.primaryWash,
  },
  findBrokerTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: hh.primaryDeep,
  },
  findBrokerSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 2,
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
    backgroundColor: '#fff',
    borderRadius: 22,
    paddingVertical: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  statCell: {flex: 1, alignItems: 'center'},
  statBorder: {borderRightWidth: 1, borderRightColor: hh.lineSoft},
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statVal: {fontFamily: 'Nunito-Bold', fontSize: scale(20)},
  statLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: hh.muted,
    marginTop: 2,
  },

  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: hh.ink,
    marginBottom: 12,
    letterSpacing: 0.2,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  link: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: hh.primary},

  stepsCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 18,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  stepRow: {flexDirection: 'row', minHeight: 64},
  stepLeft: {width: 42, alignItems: 'center'},
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: hh.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hh.primaryWash,
  },
  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: hh.primaryWash,
    marginVertical: 4,
  },
  stepBody: {flex: 1, paddingLeft: 10, paddingBottom: 16},
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  stepN: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(10),
    color: hh.primary,
    backgroundColor: hh.primarySoft,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  stepT: {flex: 1, fontFamily: 'Nunito-Bold', fontSize: scale(13), color: hh.ink},
  stepD: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 2,
    lineHeight: 16,
  },

  empty: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: hh.lineSoft,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: hh.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: hh.ink,
  },
  emptySub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: hh.muted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 8,
  },

  reqCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  reqIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: hh.ink},
  reqMeta: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 2,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  chipText: {fontFamily: 'Nunito-Bold', fontSize: scale(9)},

  quickGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  quick: {
    width: (W - 18 * 2 - 12) / 2,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  quickLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.inkSoft,
  },
});
