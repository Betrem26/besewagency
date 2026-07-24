/**
 * Household Home Dashboard
 * Broker-mediated recruitment — no direct candidate browsing.
 */
import React, {useContext, useEffect, useState, useCallback, useMemo} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, StatusBar, Image,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from '@react-navigation/native';
import {color} from '../../styles/Styles';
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

function initialsFromName(name) {
  const parts = String(name || 'H').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'H';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export default function HouseholdDashboard({navigation}) {
  const {userInfo, syncLocalAvatar} = useContext(AuthContext);
  const {
    fetchHouseholdRequests,
    getHouseholdRequests,
  } = useContext(JobRequestContext);
  const {contracts, loadContracts} = useContext(ContractContext);
  const {partyProfile, getMyPartyProfile, loadCachedPartyProfile} =
    useContext(PartyContext);

  const hhId = userInfo?.party_id || userInfo?.account_id || userInfo?._id || 'demo_hh';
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
  const activeRequests = requests.filter(r =>
    ![REQUEST_STATUS.COMPLETED, REQUEST_STATUS.CANCELLED].includes(r.status),
  ).length;
  const proposals = requests.filter(r => r.status === REQUEST_STATUS.PROPOSAL_SENT).length;
  const myContracts = Object.values(contracts || {}).filter(c => c.household_id === hhId);
  const activeContracts = myContracts.filter(c => c.status === 'active').length;
  const recent = requests.slice(0, 4);
  const initials = initialsFromName(hhName);

  const openProfile = () => navigation.navigate('profile');

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />

      {/* Profile header — photo left, greeting center, alerts right */}
      <View style={s.header}>
        <View style={s.headerTop}>
          <TouchableOpacity
            style={s.avatarWrap}
            onPress={openProfile}
            activeOpacity={0.88}
            accessibilityLabel="Open profile">
            <View style={s.avatarOuter}>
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
            <View style={s.camBadge}>
              <MaterialCommunityIcons name="camera" size={12} color="#fff" />
            </View>
          </TouchableOpacity>

          <View style={s.headerText}>
            <Text style={s.hello}>Welcome back</Text>
            <Text style={s.name} numberOfLines={1}>{hhName}</Text>
            <View style={s.badgeRow}>
              <MaterialCommunityIcons name="shield-check" size={13} color="#C8E6C9" />
              <Text style={s.badgeText}>Broker-mediated · Privacy protected</Text>
            </View>
            {!showPhoto && (
              <TouchableOpacity onPress={openProfile} hitSlop={8}>
                <Text style={s.addPhotoHint}>Add profile photo</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={s.bell}
            onPress={() => navigation.navigate('request-tracker')}>
            <MaterialCommunityIcons name="bell-outline" size={22} color="#fff" />
            {proposals > 0 && (
              <View style={s.dot}>
                <Text style={s.dotText}>{proposals > 9 ? '9+' : proposals}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[color.primary]} />
        }>

        <TouchableOpacity
          style={s.cta}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('post-request')}>
          <View style={s.ctaIcon}>
            <MaterialCommunityIcons name="account-plus-outline" size={28} color={color.primary} />
          </View>
          <View style={{flex: 1}}>
            <Text style={s.ctaTitle}>Request a Worker</Text>
            <Text style={s.ctaSub}>
              Licensed brokers match verified domestic workers for you
            </Text>
          </View>
          <AntDesign name="arrowright" size={20} color={color.primary} />
        </TouchableOpacity>

        {proposals > 0 && (
          <TouchableOpacity
            style={s.alert}
            onPress={() => navigation.navigate('request-tracker')}>
            <MaterialCommunityIcons name="account-check-outline" size={22} color="#fff" />
            <Text style={s.alertText}>
              {proposals} anonymized proposal{proposals > 1 ? 's' : ''} ready for review
            </Text>
            <AntDesign name="arrowright" size={16} color="#fff" />
          </TouchableOpacity>
        )}

        <View style={s.stats}>
          {[
            {label: 'Active Requests', val: activeRequests, icon: 'clipboard-text-outline', tint: color.primary},
            {label: 'Active Contracts', val: activeContracts, icon: 'file-check-outline', tint: color.green},
            {label: 'Proposals', val: proposals, icon: 'bell-ring-outline', tint: '#9C27B0'},
          ].map((item, i) => (
            <View key={i} style={[s.stat, {borderTopColor: item.tint}]}>
              <MaterialCommunityIcons name={item.icon} size={20} color={item.tint} />
              <Text style={[s.statVal, {color: item.tint}]}>{item.val}</Text>
              <Text style={s.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        <Text style={s.section}>How Besew works</Text>
        <View style={s.steps}>
          {[
            {n: '1', t: 'Post a request', d: 'Role, schedule, salary & location'},
            {n: '2', t: 'Broker matches', d: 'Licensed agency finds verified workers'},
            {n: '3', t: 'Review proposal', d: 'Trust score & badges — no private contacts'},
            {n: '4', t: 'Interview & contract', d: 'Broker coordinates meeting & e-sign'},
          ].map((step, i) => (
            <View key={i} style={s.stepRow}>
              <View style={s.stepNum}><Text style={s.stepN}>{step.n}</Text></View>
              <View style={{flex: 1}}>
                <Text style={s.stepT}>{step.t}</Text>
                <Text style={s.stepD}>{step.d}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={s.sectionRow}>
          <Text style={s.section}>Recent requests</Text>
          <TouchableOpacity onPress={() => navigation.navigate('request-tracker')}>
            <Text style={s.link}>See all</Text>
          </TouchableOpacity>
        </View>

        {recent.length === 0 ? (
          <View style={s.empty}>
            <MaterialCommunityIcons name="clipboard-outline" size={40} color={color.outline} />
            <Text style={s.emptyTitle}>No requests yet</Text>
            <Text style={s.emptySub}>Tap “Request a Worker” to get started</Text>
          </View>
        ) : (
          recent.map(req => {
            const meta = STATUS_META[req.status] || STATUS_META[REQUEST_STATUS.PENDING];
            return (
              <TouchableOpacity
                key={req.id}
                style={s.reqCard}
                onPress={() =>
                  navigation.navigate('request-details', {requestId: req.id, householdId: hhId})
                }>
                <View style={[s.reqIcon, {backgroundColor: meta.bg}]}>
                  <MaterialCommunityIcons name={meta.icon} size={20} color={meta.color} />
                </View>
                <View style={{flex: 1, marginLeft: 12}}>
                  <Text style={s.reqTitle}>{req.job_type || 'Worker request'}</Text>
                  <Text style={s.reqMeta}>
                    {req.arrangement || '—'} · {req.offered_salary
                      ? `${Number(req.offered_salary).toLocaleString()} ETB`
                      : 'Salary TBD'}
                  </Text>
                  {req._local ? (
                    <Text style={[s.reqMeta, {color: '#C62828', marginTop: 2}]}>
                      Not on server — brokers cannot see this. Submit again.
                    </Text>
                  ) : null}
                </View>
                <View style={[s.chip, {backgroundColor: meta.bg}]}>
                  <Text style={[s.chipText, {color: meta.color}]}>{meta.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <Text style={s.section}>Quick actions</Text>
        <View style={s.quickGrid}>
          {[
            {label: 'My Requests', icon: 'clipboard-list-outline', route: 'request-tracker', tint: color.primary},
            {label: 'Contracts', icon: 'file-document-outline', route: 'hh-contracts', tint: '#00897B', tab: true},
            {label: 'Payments', icon: 'cash-multiple', route: 'hh-payments', tint: '#FF9800', tab: true},
            {label: 'Rate Worker', icon: 'star-outline', route: 'household-rating', tint: '#9C27B0'},
          ].map((q, i) => (
            <TouchableOpacity
              key={i}
              style={s.quick}
              onPress={() => {
                if (q.tab) navigation.getParent()?.navigate?.(q.route);
                else navigation.navigate(q.route);
              }}>
              <View style={[s.quickIcon, {backgroundColor: q.tint + '18'}]}>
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

const AVATAR = 58;

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F4F6FB'},
  header: {
    backgroundColor: color.primary,
    paddingTop: 48,
    paddingBottom: 18,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    width: AVATAR,
    height: AVATAR,
    marginRight: 12,
  },
  avatarOuter: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#fff',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  avatarInitials: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(18),
    color: '#fff',
    letterSpacing: 0.5,
  },
  camBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0D47A1',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {flex: 1, minWidth: 0},
  hello: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: 'rgba(255,255,255,0.85)',
  },
  name: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(20),
    color: '#fff',
    marginTop: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    gap: 4,
  },
  badgeText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: '#C8E6C9',
    flexShrink: 1,
  },
  addPhotoHint: {
    marginTop: 4,
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
    color: '#FFE082',
  },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  dot: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: color.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  dotText: {color: '#fff', fontSize: scale(9), fontFamily: 'Nunito-Bold'},
  scroll: {padding: 16, paddingBottom: 40},
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    elevation: 4,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: color.light_primary,
  },
  ctaIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: color.white_primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: '#111827'},
  ctaSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: color.textGray,
    marginTop: 2,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#9C27B0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  alertText: {flex: 1, color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(13)},
  stats: {flexDirection: 'row', gap: 10, marginBottom: 18},
  stat: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 3,
    elevation: 2,
  },
  statVal: {fontFamily: 'Nunito-Bold', fontSize: scale(20), marginTop: 4},
  statLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: color.textGray,
    textAlign: 'center',
  },
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#111827',
    marginBottom: 10,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  link: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: color.primary},
  steps: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
    elevation: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepN: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(12)},
  stepT: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  stepD: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray},
  empty: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    marginBottom: 18,
    elevation: 1,
  },
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(14), marginTop: 8},
  emptySub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: color.textGray,
    marginTop: 4,
  },
  reqCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    elevation: 2,
  },
  reqIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  reqMeta: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: color.textGray,
    marginTop: 2,
  },
  chip: {paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8},
  chipText: {fontFamily: 'Kanit-Regular', fontSize: scale(9)},
  quickGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  quick: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    elevation: 2,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickLabel: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#374151'},
});
