/**
 * MyWorkers — Broker's registered domestic workers
 * Professional roster with trust score, verification, services, and actions.
 */
import React, {useContext, useEffect, useState, useCallback, useMemo} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl, TextInput, FlatList,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {getBrokerWorkers} from '../../../services/BrokerApiService';
import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';

const getDisplayName = (w = {}) => {
  const firstLast = [w.first_name, w.last_name].filter(Boolean).join(' ').trim();
  return w.full_name || w.profile_name || w.name || firstLast || w.party_id || 'Worker';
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

  const loadWorkers = useCallback(async () => {
    if (!userInfo) { setIsLoading(false); return; }
    setIsLoading(true);
    try {
      const data = await getBrokerWorkers();
      const all  = Array.isArray(data) ? data : data?.employees || data?.data || [];
      setAvailable(all.filter(w => !w.availability_status || w.availability_status === 'available'));
      setAssigned(all.filter(w => ['assigned','active'].includes(w.availability_status)));
      setPending(all.filter(w => w.availability_status === 'pending_proposal'));
      // Load all score data in parallel — don't block render
      Promise.all(
        all.map(w => { const id = w.party_id || w._id; return id ? loadScoreData(id) : null; })
      ).then(() => setScoresReady(true)).catch(() => setScoresReady(true));
    } catch (_) {
      setAvailable([]); setAssigned([]); setPending([]);
    } finally {
      setIsLoading(false);
    }
  }, [userInfo, loadScoreData]);

  useEffect(() => { loadWorkers(); }, [loadWorkers]);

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
      <TransparentNav back={false} title="My Workers" />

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

      {isLoading ? (
        <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
      ) : currentList.length === 0 ? (
        <View style={s.empty}>
          {tab === 'available' && !search && (
            <TouchableOpacity
              style={s.registerBtn}
              onPress={() => navigation.navigate('register-domestic-worker')}>
              <AntDesign name="pluscircleo" size={16} color={color.primary} />
              <Text style={s.registerBtnText}>Register First Worker</Text>
            </TouchableOpacity>
          )}
          <MaterialCommunityIcons
            name={tab === 'available' ? 'account-off-outline' : 'briefcase-off-outline'}
            size={56} color={color.outline}
          />
          <Text style={s.emptyTitle}>
            {search ? 'No workers match your search'
              : tab === 'available' ? 'No available workers'
              : tab === 'pending'   ? 'No pending proposals'
              : 'No workers on assignment'}
          </Text>
          <Text style={s.emptySub}>
            {search ? 'Try a different name or service'
              : tab === 'available'
                ? 'Register domestic workers to build your roster'
                : tab === 'pending'
                  ? 'Workers appear here when you send a proposal to a household'
                  : 'Workers appear here when a household accepts your proposal'}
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
                onTrust={()   => navigation.navigate('trust-score',    {candidateId: item.party_id || item._id, candidateName: name})}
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
        <Text style={s.fabText}>Add Worker</Text>
      </TouchableOpacity>
    </View>
  );
}

function WorkerCard({worker: w, savedScoreData = {}, scoresReady = false, onPress, onTrust, onRefs, onAssign, onEdit}) {
  const score = scoresReady ? getUnifiedTrustScore(w, savedScoreData) : null;
  const tier  = score != null ? getUnifiedTrustTier(score) : {label: '—', color: '#9CA3AF', bg: '#F3F4F6', border: '#E5E7EB'};
  const name  = getDisplayName(w);

  const idDone     = !!(w.id_verified || w.national_id_verified);
  const healthDone = !!(w.health_verified || w.medical_cert_valid);
  const bgDone     = !!(w.background_checked || w.criminal_record_clean);
  const verCount   = [idDone, healthDone, bgDone].filter(Boolean).length;
  const empType    = (w.employment_type || '').replace(/-/g, ' ');
  const isPending  = w.availability_status === 'pending_proposal';
  const isAssigned = ['assigned','active'].includes(w.availability_status);

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={s.card}>

      {/* ── Top: avatar + name + score badge ── */}
      <View style={s.cardTop}>
        {/* Avatar with tier ring */}
        <View style={[s.avatarWrap, {borderColor: tier.border}]}>
          <MaterialCommunityIcons name="account" size={32} color={tier.color} />
        </View>

        {/* Name + meta */}
        <View style={s.cardMeta}>
          <Text style={s.workerName} numberOfLines={1}>{name}</Text>
          <View style={s.metaRow}>
            {empType ? (
              <View style={[s.pill, {backgroundColor: '#EEF2FF'}]}>
                <Text style={[s.pillText, {color: '#3730A3'}]}>{empType}</Text>
              </View>
            ) : null}
            {w.experience_years > 0 && (
              <View style={[s.pill, {backgroundColor: '#F0FDF4'}]}>
                <Text style={[s.pillText, {color: '#15803D'}]}>{w.experience_years} yr{w.experience_years > 1 ? 's' : ''} exp</Text>
              </View>
            )}
            {isPending && (
              <View style={[s.pill, {backgroundColor: '#FFF3E0'}]}>
                <Text style={[s.pillText, {color: '#E65100'}]}>⏳ Proposal Pending</Text>
              </View>
            )}
            {isAssigned && (
              <View style={[s.pill, {backgroundColor: '#E8F5E9'}]}>
                <Text style={[s.pillText, {color: '#2E7D32'}]}>✓ Assigned</Text>
              </View>
            )}
          </View>
          <Text style={s.locationText} numberOfLines={1}>
            <MaterialCommunityIcons name="map-marker-outline" size={11} color={color.textGray} />
            {' '}{w.preferred_location || w.region || 'Location not set'}
          </Text>
        </View>

        {/* Trust score badge */}
        <View style={[s.scoreBadge, {backgroundColor: tier.bg, borderColor: tier.border}]}>
          <Text style={[s.scoreNum, {color: tier.color}]}>{score != null ? score : '—'}</Text>
          <Text style={[s.scoreTier, {color: tier.color}]}>{tier.label}</Text>
        </View>
      </View>

      {/* ── Services chips ── */}
      {(w.offered_services || []).length > 0 && (
        <View style={s.servicesRow}>
          {(w.offered_services || []).slice(0, 5).map((sv, j) => (
            <View key={j} style={s.serviceChip}>
              <Text style={s.serviceChipText}>{sv}</Text>
            </View>
          ))}
          {(w.offered_services || []).length > 5 && (
            <View style={[s.serviceChip, {backgroundColor: '#F3F4F6'}]}>
              <Text style={[s.serviceChipText, {color: color.textGray}]}>
                +{(w.offered_services || []).length - 5}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* ── Verification progress bar ── */}
      <View style={s.verSection}>
        <View style={s.verHeader}>
          <Text style={s.verTitle}>Verification</Text>
          <Text style={[s.verCount, {color: verCount === 3 ? color.green : color.textGray}]}>
            {verCount}/3
          </Text>
        </View>
        <View style={s.verBar}>
          <View style={[s.verBarFill, {
            width: `${(verCount / 3) * 100}%`,
            backgroundColor: verCount === 3 ? color.green : verCount >= 2 ? '#FF9800' : '#EF4444',
          }]} />
        </View>
        <View style={s.verBadges}>
          {[
            {icon: 'card-account-details-outline', label: 'ID',         done: idDone},
            {icon: 'heart-pulse',                  label: 'Health',     done: healthDone},
            {icon: 'shield-check-outline',         label: 'Background', done: bgDone},
          ].map((b, j) => (
            <View key={j} style={[s.verBadge, {backgroundColor: b.done ? '#E8F5E9' : '#F3F4F6'}]}>
              <MaterialCommunityIcons name={b.icon} size={12} color={b.done ? '#2E7D32' : '#9CA3AF'} />
              <Text style={[s.verBadgeText, {color: b.done ? '#2E7D32' : '#9CA3AF'}]}>
                {b.label}
              </Text>
              <MaterialCommunityIcons
                name={b.done ? 'check' : 'close'}
                size={10}
                color={b.done ? '#2E7D32' : '#9CA3AF'}
              />
            </View>
          ))}
        </View>
      </View>

      {/* ── Rating row ── */}
      {w.completed_assignments > 0 && (
        <View style={s.ratingRow}>
          <MaterialCommunityIcons name="star" size={13} color="#FFC107" />
          <Text style={s.ratingText}>
            {w.average_rating?.toFixed(1) || '0.0'} · {w.completed_assignments} placement{w.completed_assignments > 1 ? 's' : ''} completed
          </Text>
        </View>
      )}

      {/* ── Actions ── */}
      <View style={s.actionRow}>
        <TouchableOpacity style={s.actionBtn} onPress={onTrust}>
          <MaterialCommunityIcons name="shield-star-outline" size={14} color="#FF9800" />
          <Text style={[s.actionText, {color: '#FF9800'}]}>Trust</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.actionBtn} onPress={onRefs}>
          <MaterialCommunityIcons name="account-multiple-check" size={14} color="#9C27B0" />
          <Text style={[s.actionText, {color: '#9C27B0'}]}>Refs</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.actionBtn} onPress={onEdit}>
          <MaterialCommunityIcons name="pencil-outline" size={14} color={color.textGray} />
          <Text style={[s.actionText, {color: color.textGray}]}>Edit</Text>
        </TouchableOpacity>
        {/* Only show Assign if worker is free — not pending a proposal or already assigned */}
        {!isPending && !isAssigned ? (
          <TouchableOpacity style={[s.actionBtn, s.actionBtnPrimary]} onPress={onAssign}>
            <MaterialCommunityIcons name="home-arrow-right-outline" size={14} color="#fff" />
            <Text style={[s.actionText, {color: '#fff'}]}>Assign</Text>
          </TouchableOpacity>
        ) : (
          <View style={[s.actionBtn, {backgroundColor: isPending ? '#FFF3E0' : '#E8F5E9', borderColor: isPending ? '#FFB74D' : '#81C784'}]}>
            <MaterialCommunityIcons name={isPending ? 'clock-outline' : 'check-circle-outline'} size={14} color={isPending ? '#E65100' : '#2E7D32'} />
            <Text style={[s.actionText, {color: isPending ? '#E65100' : '#2E7D32'}]}>{isPending ? 'Pending' : 'Assigned'}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F4F6FB'},

  summaryStrip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.primary,
    paddingVertical: 10, paddingHorizontal: 20,
  },
  summaryItem:    {flex: 1, alignItems: 'center'},
  summaryNum:     {fontFamily: 'Nunito-Bold', fontSize: scale(20), color: '#fff'},
  summaryLabel:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: 'rgba(255,255,255,0.8)', marginTop: 1},
  summaryDivider: {width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.3)'},

  tabRow: {
    flexDirection: 'row', gap: 10,
    backgroundColor: '#fff',
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: color.light_primary,
  },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 9, borderRadius: 10, gap: 6,
    backgroundColor: '#F3F4F6',
  },
  tabBtnActive: {backgroundColor: color.primary},
  tabText:      {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray},
  tabTextActive:{fontFamily: 'Nunito-Bold',   fontSize: scale(12), color: '#fff'},

  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', margin: 12, marginBottom: 4,
    borderRadius: 12, borderWidth: 1, borderColor: color.light_primary,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  searchInput: {
    flex: 1, fontFamily: 'Kanit-Regular',
    fontSize: scale(13), color: '#111827', paddingVertical: 0,
  },

  empty: {flex: 1, alignItems: 'center', justifyContent: 'flex-start', padding: 32, paddingTop: 40},
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#111827', marginTop: 12},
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
    paddingHorizontal: 18, paddingVertical: 13, elevation: 6,
  },
  fabText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(13)},

  // ── Card ──────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 14, marginBottom: 12, elevation: 2,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  cardTop:  {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10},
  avatarWrap: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 2.5, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F9FAFB', marginRight: 12,
  },
  cardMeta: {flex: 1},
  workerName: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#111827', marginBottom: 4},
  metaRow:    {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4},
  pill: {borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2},
  pillText: {fontFamily: 'Kanit-Regular', fontSize: scale(10)},
  locationText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray},

  scoreBadge: {
    alignItems: 'center', borderRadius: 10, borderWidth: 1.5,
    paddingHorizontal: 10, paddingVertical: 6, minWidth: 58,
  },
  scoreNum:  {fontFamily: 'Nunito-Bold', fontSize: scale(20)},
  scoreTier: {fontFamily: 'Kanit-Regular', fontSize: scale(9), textTransform: 'capitalize', marginTop: 1},

  servicesRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10},
  serviceChip: {
    backgroundColor: color.light_primary, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  serviceChipText: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.primary, textTransform: 'capitalize'},

  verSection: {marginBottom: 10},
  verHeader:  {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4},
  verTitle:   {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#374151'},
  verCount:   {fontFamily: 'Nunito-Bold', fontSize: scale(11)},
  verBar:     {height: 4, backgroundColor: '#F3F4F6', borderRadius: 2, marginBottom: 8, overflow: 'hidden'},
  verBarFill: {height: '100%', borderRadius: 2},
  verBadges:  {flexDirection: 'row', gap: 6},
  verBadge:   {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, flex: 1, justifyContent: 'center',
  },
  verBadgeText: {fontFamily: 'Kanit-Regular', fontSize: scale(9)},

  ratingRow: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  ratingText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray},

  actionRow: {
    flexDirection: 'row', gap: 6,
    borderTopWidth: 1, borderColor: '#F3F4F6', paddingTop: 10,
  },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', gap: 4,
  },
  actionBtnPrimary: {backgroundColor: color.primary, borderColor: color.primary},
  actionText: {fontFamily: 'Nunito-Bold', fontSize: scale(10)},
});
