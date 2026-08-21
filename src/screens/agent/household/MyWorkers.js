import React, {useContext, useCallback, useState, useMemo, useEffect} from 'react';
import {
  View, Text, TouchableOpacity, Image,
  StyleSheet, ActivityIndicator, RefreshControl, TextInput, FlatList, StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {getBrokerWorkers, resolveWorkerName} from '../../../services/BrokerApiService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from '@react-navigation/native';
import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';


const getDisplayName = resolveWorkerName;

// Helper function to get display label for worker status
const getStatusDisplayLabel = (status) => {
  const statusMap = {
    // Unavailable statuses
    'unavailable': 'Unavailable',
    
    // Assigned/Active statuses  
    'assigned': 'Placed',
    'active': 'Placed',
    'placed': 'Placed',
    
    // Pending statuses - more descriptive labels
    'proposal_sent': 'Proposal Sent',
    'pending_proposal': 'Proposal Pending', 
    'contract_pending': 'Contract Pending',
    'contract_sent': 'Contract Sent',
    'match_accepted': 'Match Accepted',
    'interview_scheduled': 'Interview Scheduled',
    'accepted': 'Accepted',
    'pending': 'Pending',
    
    // Fallback for other statuses
    'on_hold': 'On Hold'
  };
  
  return statusMap[status] || 'On Hold';
};

const TABS = [
  {key: 'available', label: 'Available', icon: 'account-check-outline'},
  {key: 'pending',   label: 'Pending',   icon: 'clock-outline'},
  {key: 'assigned',  label: 'Assigned',  icon: 'briefcase-account-outline'},
];

export default function MyWorkers({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {getScoreData, loadScoreData} = useContext(TrustScoreContext);
  const [tab,        setTab]        = useState('available');
  const [available,  setAvailable]  = useState([]);
  const [assigned,   setAssigned]   = useState([]);
  const [pending,    setPending]    = useState([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search,     setSearch]     = useState('');
  const [scoresReady, setScoresReady] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [offlineMessage, setOfflineMessage] = useState('');

  const loadWorkers = useCallback(async () => {
    setIsLoading(true);
    setOfflineMode(false);
    setOfflineMessage('');
    try {
      const data = await getBrokerWorkers();
      const all  = Array.isArray(data) ? data : data?.employees || data?.data || [];

      // Check if data is from offline cache
      if (all.length > 0 && all[0]?._isOffline) {
        setOfflineMode(true);
        setOfflineMessage(all[0]._offlineMessage || 'Showing cached data - server unavailable');
      }

      // getBrokerWorkers() now returns workers with `_liveStatus` computed by cross-referencing
      // live contracts and requests. Use `_liveStatus` as the source of truth for tab placement.
      const PENDING_STATUSES = [
        'pending_proposal', 'on_hold', 'unavailable', 'contract_pending', 'contract_sent', 
        'match_accepted', 'interview_scheduled', 'proposal_sent', 'accepted', 'pending',
      ];
      const statusOf = (w) => w._liveStatus || w.availability_status || 'available';

      setAvailable(all.filter(w => statusOf(w) === 'available'));
      setAssigned(all.filter(w => ['assigned', 'active', 'placed'].includes(statusOf(w))));
      setPending(all.filter(w => PENDING_STATUSES.includes(statusOf(w))));

      // Load trust scores in background
      Promise.all(
        all.map(w => { const id = w.party_id || w._id; return id ? loadScoreData(id) : null; })
      ).then(() => setScoresReady(true)).catch(() => setScoresReady(true));
    } catch (error) {
      // Show clear error message to user
      setOfflineMode(true);
      setOfflineMessage(error.message || 'Cannot load workers. Please check your connection.');
      setAvailable([]); setAssigned([]); setPending([]);
    } finally {
      setIsLoading(false);
    }
  }, [userInfo]);

  useFocusEffect(
    useCallback(() => {
      loadWorkers();
    }, [loadWorkers])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkers();
    setRefreshing(false);
  };

  const currentList = useMemo(() => {
    const source = tab === 'available' ? available : tab === 'pending' ? pending : assigned;
    return source.filter(w => {
      const q = search.toLowerCase().trim();
      if (!q) return true;
      return (
        getDisplayName(w).toLowerCase().includes(q) ||
        (w.offered_services || []).join(' ').toLowerCase().includes(q) ||
        (w.preferred_location || '').toLowerCase().includes(q) ||
        (w.employment_type || '').toLowerCase().includes(q)
      );
    });
  }, [tab, available, assigned, pending, search]);

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={color.primary}/>
      {/* Gradient header */}
      <LinearGradient colors={[color.primary, color.primary_mid, color.primary_light]} start={{x:0,y:0}} end={{x:1,y:1}} style={s.gradHeader}>
        <Text style={s.gradTitle}>Worker Roster</Text>
      </LinearGradient>

      {/* Tab toggle */}
      <View style={s.tabRow}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tabBtn, tab === t.key && s.tabBtnActive]}
            onPress={() => setTab(t.key)}>
            <MaterialCommunityIcons
              name={t.icon} size={16}
              color={tab === t.key ? '#fff' : color.textGray}
            />
            <Text style={[s.tabText, tab === t.key && s.tabTextActive]}>
              {t.label} ({t.key === 'available' ? available.length : t.key === 'pending' ? pending.length : assigned.length})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search */}
      <View style={s.searchRow}>
        <MaterialCommunityIcons name="magnify" size={16} color={color.textGray} />
        <TextInput
          style={s.searchInput}
          placeholder="Search by name, service, location..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <AntDesign name="close" size={14} color={color.textGray} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Offline Warning Banner */}
      {offlineMode && (
        <View style={s.offlineBanner}>
          <MaterialCommunityIcons name="wifi-off" size={16} color="#D97706" />
          <Text style={s.offlineText}>{offlineMessage}</Text>
          <TouchableOpacity onPress={onRefresh} style={s.retryBtn}>
            <MaterialCommunityIcons name="refresh" size={14} color={color.primary} />
            <Text style={s.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoading ? (
        <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
      ) : currentList.length === 0 ? (
        <View style={s.empty}>
          <MaterialCommunityIcons
            name={tab === 'available' ? 'account-off-outline' : 'briefcase-off-outline'}
            size={56} color={color.outline}
          />
          <Text style={s.emptyTitle}>
            {search
              ? 'No workers match your search'
              : tab === 'available' ? 'No available workers'
              : tab === 'pending'   ? 'No pending proposals'
              : 'No workers on assignment'}
          </Text>
          <Text style={s.emptySub}>
            {search
              ? 'Try a different name or service'
              : tab === 'available'
                ? 'All your workers are either pending or placed on assignment'
                : tab === 'pending'
                  ? 'Workers appear here when you send a proposal to a household'
                  : 'Workers appear here when a contract is activated'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={currentList}
          keyExtractor={(item, index) => item._id || item.party_id || String(index)}
          contentContainerStyle={{padding: 14, paddingBottom: 100}}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
          }
          renderItem={({item}) => {
            const name = getDisplayName(item);
            const savedScoreData = getScoreData(item.party_id || item._id || '');
            return (
              <WorkerCard
                worker={item}
                savedScoreData={savedScoreData}
                scoresReady={scoresReady}
                onPress={()   => navigation.navigate('worker-profile', {worker: item})}
                onRefs={()    => navigation.navigate('references',     {candidateId: item.party_id || item._id, candidateName: name})}
                onAssign={()  => navigation.navigate('assign-worker-from-roster', {worker: item})}
                onEdit={()    => navigation.navigate('edit-worker',    {worker: item})}
              />
            );
          }}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={s.fab}
        onPress={() => navigation.navigate('register-domestic-worker')}>
        <MaterialCommunityIcons name="plus" size={22} color="#fff" />
        <Text style={s.fabText}>Register Worker</Text>
      </TouchableOpacity>
    </View>
  );
}

function WorkerCard({worker: w, savedScoreData = {}, scoresReady = false, onPress, onRefs, onAssign, onEdit}) {
  const score = scoresReady ? getUnifiedTrustScore(w, savedScoreData) : null;
  const tier  = score != null ? getUnifiedTrustTier(score) : {label: 'Unrated', color: '#64748B', bg: '#F1F5F9', border: '#CBD5E1'};
  const name  = resolveWorkerName(w);

  const idDone     = !!(w.id_verified || w.national_id_verified);
  const healthDone = !!(w.health_verified || w.medical_cert_valid);
  const bgDone     = !!(w.background_checked || w.criminal_record_clean);
  const isVerified = idDone || healthDone || bgDone;

  const empType    = (w.employment_type || w.offered_services?.[0] || 'Domestic Worker').replace(/-/g, ' ');
  const status       = w._liveStatus || w.availability_status || 'available';
  const isAvailable   = status === 'available';
  const isAssigned    = ['assigned', 'active', 'placed'].includes(status);
  const isUnavailable = status === 'unavailable';
  const isOnHold      = status === 'on_hold';

  // Photo — accept both remote http:// and local file:// URIs; also check AsyncStorage cache
  const workerId = w.party_id || w._id;
  const [cachedPhoto, setCachedPhoto] = useState(null);
  useEffect(() => {
    if (workerId) {
      AsyncStorage.getItem(`worker_photo_${workerId}`).then(uri => {
        if (uri) setCachedPhoto(uri);
      }).catch(() => {});
    }
  }, [workerId]);

  const rawPhoto = cachedPhoto ||
    w.photo_url || w.profile_photo_url ||
    w.photo || w.profile_picture || w.avatar || w.image || w.picture;
  const photoUri = typeof rawPhoto === 'string' && (rawPhoto.startsWith('http') || rawPhoto.startsWith('file://') || rawPhoto.startsWith('/')) ? rawPhoto : null;
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  // Salary
  const salaryStr = w.salary_expectation || w.expected_salary || w.monthly_salary || w.salary_budget || w.salary;

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={s.card}>

      {/* ── Top Header ─────────────────────────────────────────── */}
      <View style={s.cardTop}>
        {/* Avatar with tier ring */}
        <View style={[s.avatarWrap, {borderColor: tier.border}]}>
          {photoUri ? (
            <Image source={{uri: photoUri}} style={s.avatarImg} />
          ) : (
            <View style={[s.avatarFallback, {backgroundColor: tier.bg}]}>
              <Text style={[s.avatarInitials, {color: tier.color}]}>{initials || 'DW'}</Text>
            </View>
          )}
          {isAvailable && <View style={s.onlineDot} />}
        </View>

        {/* Worker Info */}
        <View style={s.cardMeta}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
            <Text style={s.workerName} numberOfLines={1}>{name}</Text>
            {isVerified && (
              <MaterialCommunityIcons name="check-decagram" size={16} color="#2563EB" />
            )}
          </View>

          <Text style={s.workerIdLoc} numberOfLines={1}>
            {w.preferred_location || w.region || w.subcity || 'Addis Ababa'}
          </Text>

          {/* Key Metrics Pills */}
          <View style={s.metaRow}>
            <View style={[s.pill, {backgroundColor: '#EEF2FF', borderColor: '#E0E7FF'}]}>
              <Text style={[s.pillText, {color: '#3730A3'}]}>{empType}</Text>
            </View>
            {w.experience_years > 0 ? (
              <View style={[s.pill, {backgroundColor: '#F0FDF4', borderColor: '#DCFCE7'}]}>
                <Text style={[s.pillText, {color: '#15803D'}]}>{w.experience_years} yrs exp</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Right Badge Column */}
        <View style={s.rightBadgeCol}>
          <View style={[s.scoreBadge, {backgroundColor: tier.bg, borderColor: tier.border}]}>
            <MaterialCommunityIcons name="shield-check" size={13} color={tier.color} />
            <Text style={[s.scoreNum, {color: tier.color}]}>{score != null ? score : '—'}</Text>
            <Text style={[s.scoreTier, {color: tier.color}]}>{tier.label}</Text>
          </View>

          {/* Only render status badge if NOT available (removes redundancy in Available tab) */}
          {!isAvailable && (
            <View style={[
              s.statusPill,
              isUnavailable
                ? {backgroundColor: '#F1F5F9', borderColor: '#CBD5E1'}
                : (isAssigned ? s.statusAssigned : {backgroundColor: '#FEF3C7', borderColor: '#FDE68A'})
            ]}>
              <Text style={[
                s.statusLabel,
                isUnavailable
                  ? {color: '#475569'}
                  : (isAssigned ? s.statusAssignedText : {color: '#D97706'})
              ]}>
                {getStatusDisplayLabel(status)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* ── Footer Row ─────────────────────────────────────────── */}
      <View style={s.cardFooter}>
        <View style={s.actionRow}>
          <TouchableOpacity style={s.iconBtn} onPress={onEdit} activeOpacity={0.8}>
            <MaterialCommunityIcons name="pencil-outline" size={16} color="#475569" />
          </TouchableOpacity>

          <TouchableOpacity style={s.profileBtn} onPress={onPress} activeOpacity={0.8}>
            <Text style={s.profileBtnText}>Profile</Text>
            <MaterialCommunityIcons name="chevron-right" size={14} color="#475569" />
          </TouchableOpacity>

          {isAvailable && (
            <TouchableOpacity style={s.assignBtnPrimary} onPress={onAssign} activeOpacity={0.85}>
              <MaterialCommunityIcons name="account-arrow-right-outline" size={15} color="#fff" />
              <Text style={s.assignBtnText}>Assign</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: color.background},

  // Gradient header
  gradHeader:    {paddingTop:16, paddingBottom:20, paddingHorizontal:20},
  gradTitle:     {fontFamily:'Nunito-Bold', fontSize:scale(22), color:'#fff', marginBottom:14},
  gradStats:     {flexDirection:'row', backgroundColor:'rgba(255,255,255,0.12)', borderRadius:14, paddingVertical:12},
  gradStat:      {flex:1, alignItems:'center'},
  gradStatNum:   {fontFamily:'Nunito-Bold', fontSize:scale(20), color:'#fff'},
  gradStatLabel: {fontFamily:'Kanit-Regular', fontSize:scale(10), color:'rgba(255,255,255,0.75)', marginTop:2},
  gradStatDiv:   {width:1, backgroundColor:'rgba(255,255,255,0.2)'},

  tabRow: {
    flexDirection: 'row', gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: '#E2E8F0',
  },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 9, borderRadius: 12, gap: 6,
    backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0',
  },
  tabBtnActive: {backgroundColor: color.primary, borderColor: color.primary},
  tabText:      {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray},
  tabTextActive:{fontFamily: 'Nunito-Bold',   fontSize: scale(11), color: '#fff'},

  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', margin: 14, marginBottom: 4,
    borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0',
    paddingHorizontal: 12, paddingVertical: 10,
  },

  // Offline Banner
  offlineBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FEF3C7', marginHorizontal: 14, marginBottom: 8,
    borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#FCD34D',
  },
  offlineText: {
    flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11),
    color: '#92400E',
  },
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: color.primary,
  },
  retryText: {
    fontFamily: 'Nunito-Bold', fontSize: scale(10), color: color.primary,
  },

  searchRow_OLD: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', margin: 14, marginBottom: 4,
    borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0',
    paddingHorizontal: 14, paddingVertical: 10,
    shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  searchInput: {
    flex: 1, fontFamily: 'Kanit-Regular',
    fontSize: scale(13), color: '#0F172A', paddingVertical: 0,
  },

  empty: {flex: 1, alignItems: 'center', justifyContent: 'flex-start', padding: 32, paddingTop: 40},
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#0F172A', marginTop: 12},
  emptySub:   {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, textAlign: 'center', marginTop: 6, lineHeight: 18},
  registerBtn:{
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 12, marginBottom: 24,
  },
  registerBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},

  fab: {
    position: 'absolute', bottom: 18, right: 16,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: color.primary, borderRadius: 28,
    paddingHorizontal: 20, paddingVertical: 14, elevation: 6,
    shadowColor: color.primary, shadowOpacity: 0.35,
    shadowOffset: {width: 0, height: 4}, shadowRadius: 8,
  },
  fabText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(13)},

  // ── Card ──────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 16, marginBottom: 14, elevation: 3,
    borderWidth: 1, borderColor: '#E2E8F0',
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: {width: 0, height: 4},
  },
  cardTop:  {flexDirection: 'row', alignItems: 'center', marginBottom: 12},
  avatarWrap: {
    width: 48, height: 48, borderRadius: 24,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.background, marginRight: 12, position: 'relative',
  },
  avatarImg: {width: 44, height: 44, borderRadius: 22},
  avatarFallback: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitials: {fontFamily: 'Nunito-Bold', fontSize: scale(14)},
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: '#10B981', borderWidth: 2, borderColor: '#fff',
  },
  cardMeta: {flex: 1, justifyContent: 'center'},
  workerName: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#0F172A'},
  workerIdLoc: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#64748B', marginTop: 1, marginBottom: 4},
  metaRow:    {flexDirection: 'row', flexWrap: 'wrap', gap: 6},
  pill: {borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1},
  pillText: {fontFamily: 'Kanit-Regular', fontSize: scale(9)},

  rightBadgeCol: {alignItems: 'flex-end', justifyContent: 'center', gap: 6, marginLeft: 8},
  scoreBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3,
  },
  scoreNum:  {fontFamily: 'Nunito-Bold', fontSize: scale(12)},
  scoreTier: {fontFamily: 'Kanit-Regular', fontSize: scale(9), textTransform: 'capitalize'},

  statusPill: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0'},
  statusLabel: {fontFamily: 'Nunito-Bold', fontSize: scale(9), textTransform: 'uppercase'},
  statusAvailable: {backgroundColor: '#DCFCE7', borderColor: '#86EFAC'},
  statusAvailableText: {color: '#15803D'},
  statusPending: {backgroundColor: '#FEF3C7', borderColor: '#FDE68A'},
  statusPendingText: {color: '#B45309'},
  statusAssigned: {backgroundColor: '#EEF2FF', borderColor: '#C7D2FE'},
  statusAssignedText: {color: '#4338CA'},

  servicesRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12},
  serviceChip: {
    backgroundColor: '#EEF2FF', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: '#E0E7FF',
  },
  serviceChipText: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.primary, textTransform: 'capitalize'},

  verifRow: {
    flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8,
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9', marginBottom: 6,
  },
  verifItem: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, borderWidth: 1,
  },
  verifDone: {backgroundColor: '#ECFDF5', borderColor: '#A7F3D0'},
  verifPending: {backgroundColor: color.background, borderColor: '#E2E8F0'},
  verifText: {fontFamily: 'Kanit-Regular', fontSize: scale(9)},
  cardFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderColor: '#F1F5F9',
  },
  salaryLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: '#64748B'},
  salaryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#16A34A'},

  actionRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flex: 1, gap: 6},
  iconBtn: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0',
  },
  profileBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 8,
    borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0',
  },
  profileBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#475569'},
  assignBtnPrimary: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: color.primary, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10, shadowColor: color.primary, shadowOpacity: 0.25,
    shadowRadius: 6, shadowOffset: {width: 0, height: 2}, elevation: 2,
  },
  assignBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#fff'},
});
