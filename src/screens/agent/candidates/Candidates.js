/**
 * Candidates screen — Broker & Agent
 * Live API: GET /employer/candidates  (Party Service)
 * Shows broker's registered candidate roster with trust scores.
 */
import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, RefreshControl, StatusBar, Image,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color, textStyles} from '../../../styles/Styles';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {normalizeBrokerCandidates} from '../../../utils/householdRequestHelpers';

// ── Tier colours ──────────────────────────────────────────────────────────────
const TIER_COLORS = {
  Gold:   {text: '#B45309', bg: '#FEF3C7', border: '#FCD34D'},
  Silver: {text: '#6B7280', bg: '#F3F4F6', border: '#D1D5DB'},
  Bronze: {text: '#92400E', bg: '#FEF3C7', border: '#D97706'},
};

const tierOf = t => TIER_COLORS[t] || TIER_COLORS.Bronze;

// ── Verification dot row ───────────────────────────────────────────────────────
function VerBadges({candidate}) {
  const checks = [
    {ok: candidate.id_verified,     label: 'ID',     icon: 'card-account-details-outline'},
    {ok: candidate.health_verified, label: 'Health', icon: 'hospital-box-outline'},
    {ok: candidate.tb_tested,       label: 'TB',     icon: 'shield-check-outline'},
  ];
  return (
    <View style={s.verRow}>
      {checks.map((c, i) => (
        <View key={i} style={[s.verChip, {backgroundColor: c.ok ? '#E6F7F0' : '#F3F4F6'}]}>
          <MaterialCommunityIcons
            name={c.ok ? c.icon : 'circle-outline'}
            size={11}
            color={c.ok ? '#0E9F6E' : '#9CA3AF'}
          />
          <Text style={[s.verText, {color: c.ok ? '#0E9F6E' : '#9CA3AF'}]}>{c.label}</Text>
        </View>
      ))}
    </View>
  );
}

// ── Candidate card ─────────────────────────────────────────────────────────────
function CandCard({candidate, onEdit, onViewProfile}) {
  const tc = tierOf(candidate.trust_tier);
  const photoUri = candidate._localPhoto || candidate.photo_url || null;

  return (
    <TouchableOpacity
      style={s.card}
      onPress={onViewProfile}
      activeOpacity={0.88}>

      <View style={s.cardTop}>
        {/* Avatar */}
        <View style={[s.avatar, {borderColor: tc.border}]}>
          {photoUri ? (
            <Image source={{uri: photoUri}} style={s.avatarImg} />
          ) : (
            <View style={[s.avatarFallback, {backgroundColor: tc.bg}]}>
              <MaterialCommunityIcons name="account-outline" size={24} color={tc.text} />
            </View>
          )}
        </View>

        {/* Info */}
        <View style={{flex: 1, marginLeft: 12}}>
          <Text style={s.refCode}>{candidate.reference_code}</Text>
          <Text style={s.role} numberOfLines={1}>
            {candidate.job_types?.join(' · ') || 'Domestic worker'}
          </Text>
          <Text style={s.experience} numberOfLines={1}>
            {candidate.experience_summary || 'Verified candidate'}
          </Text>
          {candidate.region && (
            <View style={s.locRow}>
              <MaterialCommunityIcons name="map-marker-outline" size={11} color={color.textGray} />
              <Text style={s.loc}>{candidate.region}</Text>
            </View>
          )}
        </View>

        <View style={{alignItems: 'flex-end', gap: 4}}>
          <TrustScoreBadge score={candidate.trust_score} size="sm" />
          <View style={[s.tierPill, {backgroundColor: tc.bg, borderColor: tc.border}]}>
            <Text style={[s.tierText, {color: tc.text}]}>{candidate.trust_tier}</Text>
          </View>
        </View>
      </View>

      <VerBadges candidate={candidate} />

      {/* Languages */}
      {candidate.languages?.length > 0 && (
        <View style={s.langRow}>
          {candidate.languages.slice(0, 3).map((l, i) => (
            <View key={i} style={s.langChip}>
              <Text style={s.langText}>{l}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Actions */}
      <View style={s.actRow}>
        <TouchableOpacity style={s.actBtn} onPress={onEdit} activeOpacity={0.85}>
          <MaterialCommunityIcons name="pencil-outline" size={14} color={color.primary} />
          <Text style={s.actText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.actBtn, {borderColor: '#0E9F6E'}]}
          onPress={onViewProfile}
          activeOpacity={0.85}>
          <MaterialCommunityIcons name="eye-outline" size={14} color="#0E9F6E" />
          <Text style={[s.actText, {color: '#0E9F6E'}]}>Profile</Text>
        </TouchableOpacity>
        {candidate.min_salary ? (
          <View style={s.salaryTag}>
            <Text style={s.salaryText}>
              {Number(candidate.min_salary).toLocaleString()} ETB
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

// ── Filter pill ────────────────────────────────────────────────────────────────
const FILTERS = ['All', 'Gold', 'Silver', 'Bronze', 'ID ✓', 'Health ✓'];

// ── Main screen ────────────────────────────────────────────────────────────────
export default function Candidates({navigation}) {
  const {getMyCandidates}  = useContext(PartyContext);
  const {userToken, accountType} = useContext(AuthContext);

  const [raw,        setRaw]        = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search,     setSearch]     = useState('');
  const [filter,     setFilter]     = useState('All');
  const [error,      setError]      = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await getMyCandidates();
      if (res?.success) {
        setRaw(normalizeBrokerCandidates(res.data));
      } else {
        setError(res?.message || 'Could not load candidates.');
        setRaw([]);
      }
    } catch (e) {
      setError(e?.message || 'Network error.');
      setRaw([]);
    }
  }, [getMyCandidates]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // ── Filter + search ──────────────────────────────────────────────────────────
  const filtered = raw.filter(c => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      c.reference_code?.toLowerCase().includes(q) ||
      c.experience_summary?.toLowerCase().includes(q) ||
      c.job_types?.some(j => j.toLowerCase().includes(q)) ||
      c.region?.toLowerCase().includes(q);

    const matchFilter =
      filter === 'All'     ? true :
      filter === 'Gold'    ? c.trust_tier === 'Gold' :
      filter === 'Silver'  ? c.trust_tier === 'Silver' :
      filter === 'Bronze'  ? c.trust_tier === 'Bronze' :
      filter === 'ID ✓'   ? !!c.id_verified :
      filter === 'Health ✓'? !!c.health_verified :
      true;

    return matchSearch && matchFilter;
  });

  // ── Stats ─────────────────────────────────────────────────────────────────────
  const totalScore = raw.length
    ? Math.round(raw.reduce((a, c) => a + c.trust_score, 0) / raw.length)
    : 0;
  const verified = raw.filter(c => c.id_verified && c.health_verified).length;

  const addRoute = accountType === 'broker' ? 'broker-add-candidate' : 'add-candidate';

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <TransparentNav
        back
        backLabel="home"
        title="candidates"
        rightBtns={
          <TouchableOpacity
            style={s.addBtn}
            onPress={() => navigation.navigate(addRoute)}
            activeOpacity={0.85}>
            <AntDesign name="pluscircle" size={20} color={color.primary} />
            <Text style={s.addBtnText}>Add</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
        }
        keyboardShouldPersistTaps="handled">

        {/* ── Stats bar ── */}
        {raw.length > 0 && (
          <View style={s.statsCard}>
            {[
              {label: 'Total',          val: raw.length,  icon: 'account-group-outline',      color: color.primary},
              {label: 'Avg Trust',      val: `${totalScore}`,icon:'shield-star-outline',      color: '#9C27B0'},
              {label: 'Fully Verified', val: verified,    icon: 'check-decagram',             color: '#0E9F6E'},
              {label: 'Gold Tier',      val: raw.filter(c => c.trust_tier === 'Gold').length,
               icon: 'star-circle-outline', color: '#D97706'},
            ].map((st, i) => (
              <View
                key={i}
                style={[s.statCell, i < 3 && {borderRightWidth: 1, borderRightColor: '#F0F4FA'}]}>
                <MaterialCommunityIcons name={st.icon} size={16} color={st.color} />
                <Text style={[s.statVal, {color: st.color}]}>{st.val}</Text>
                <Text style={s.statLabel}>{st.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Search bar ── */}
        <View style={s.searchBar}>
          <MaterialCommunityIcons name="magnify" size={18} color="#9CA3AF" />
          <TextInput
            style={s.searchInput}
            placeholder="Search by reference, role, region…"
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={10}>
              <AntDesign name="close" size={14} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Filter pills ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f}
              style={[s.filterPill, filter === f && s.filterPillActive]}
              onPress={() => setFilter(f)}>
              <Text style={[s.filterText, filter === f && s.filterTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── List ── */}
        {loading ? (
          <View style={s.centerPad}>
            <ActivityIndicator color={color.primary} size="large" />
            <Text style={s.loadingText}>Loading from Party Service…</Text>
          </View>
        ) : error ? (
          <View style={s.emptyBox}>
            <MaterialCommunityIcons name="wifi-off" size={44} color={color.outline} />
            <Text style={s.emptyTitle}>Could not load candidates</Text>
            <Text style={s.emptySub}>{error}</Text>
            <TouchableOpacity style={s.retryBtn} onPress={onRefresh}>
              <AntDesign name="reload1" size={16} color="#fff" />
              <Text style={s.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filtered.length === 0 ? (
          <View style={s.emptyBox}>
            <MaterialCommunityIcons name="account-search-outline" size={48} color={color.outline} />
            <Text style={s.emptyTitle}>
              {raw.length === 0 ? 'No candidates yet' : 'No matches'}
            </Text>
            <Text style={s.emptySub}>
              {raw.length === 0
                ? 'Register domestic workers to build your verified roster.'
                : 'Try a different search or filter.'}
            </Text>
            {raw.length === 0 && (
              <TouchableOpacity
                style={s.retryBtn}
                onPress={() => navigation.navigate(addRoute)}>
                <AntDesign name="pluscircle" size={16} color="#fff" />
                <Text style={s.retryText}>Add first candidate</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            <Text style={s.countLabel}>
              {filtered.length} candidate{filtered.length !== 1 ? 's' : ''}
              {filter !== 'All' ? ` · ${filter}` : ''}
              {search ? ` · "${search}"` : ''}
            </Text>
            {filtered.map(c => (
              <CandCard
                key={c.id}
                candidate={c}
                onEdit={() => navigation.navigate('edit-candidate', {candidate: c})}
                onViewProfile={() =>
                  navigation.navigate('edit-candidate', {candidate: c, viewOnly: true})
                }
              />
            ))}
          </>
        )}

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},

  addBtn:     {flexDirection: 'row', alignItems: 'center', gap: 4},
  addBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: color.primary},

  statsCard: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 18,
    paddingVertical: 12, marginBottom: 12, elevation: 2,
    shadowColor: '#0B1F3A', shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05, shadowRadius: 6,
  },
  statCell:  {flex: 1, alignItems: 'center'},
  statVal:   {fontFamily: 'Nunito-Bold',   fontSize: scale(16), marginTop: 4},
  statLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: color.textGray, marginTop: 2},

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14,
    paddingVertical: 10, marginBottom: 10, elevation: 1,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(13),
    color: '#111827', padding: 0,
  },

  filterScroll:    {marginBottom: 10},
  filterPill:      {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#fff', marginRight: 8, borderWidth: 1.5, borderColor: '#E5E7EB',
  },
  filterPillActive:{backgroundColor: color.primary, borderColor: color.primary},
  filterText:      {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: color.textGray},
  filterTextActive:{color: '#fff'},

  countLabel: {
    fontFamily: 'Kanit-Regular', fontSize: scale(12),
    color: color.textGray, marginBottom: 8,
  },

  card: {
    backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 12,
    elevation: 2, shadowColor: '#0B1F3A', shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.06, shadowRadius: 8,
  },
  cardTop: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10},
  avatar:  {
    width: 56, height: 56, borderRadius: 28, overflow: 'hidden',
    borderWidth: 2,
  },
  avatarImg:     {width: '100%', height: '100%'},
  avatarFallback:{flex: 1, alignItems: 'center', justifyContent: 'center'},
  refCode:   {fontFamily: 'Nunito-Bold',   fontSize: scale(14), color: '#111827'},
  role:      {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, marginTop: 1},
  experience:{fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 1},
  locRow:    {flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 2},
  loc:       {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray},
  tierPill:  {paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, borderWidth: 1},
  tierText:  {fontFamily: 'Nunito-Bold', fontSize: scale(9)},

  verRow:   {flexDirection: 'row', gap: 6, marginBottom: 8},
  verChip:  {flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10},
  verText:  {fontFamily: 'Kanit-Regular', fontSize: scale(9)},

  langRow:  {flexDirection: 'row', gap: 6, marginBottom: 8, flexWrap: 'wrap'},
  langChip: {backgroundColor: '#EEF4FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10},
  langText: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.primary},

  actRow:   {flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4},
  actBtn:   {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    borderWidth: 1.5, borderColor: color.light_primary,
  },
  actText:  {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: color.primary},
  salaryTag:{
    marginLeft: 'auto', backgroundColor: '#E8F5E9',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  salaryText:{fontFamily: 'Nunito-Bold', fontSize: scale(10), color: '#0E9F6E'},

  centerPad:   {paddingVertical: 60, alignItems: 'center'},
  loadingText: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, marginTop: 10},

  emptyBox: {
    backgroundColor: '#fff', borderRadius: 16, padding: 36,
    alignItems: 'center', marginVertical: 10,
  },
  emptyTitle: {fontFamily: 'Nunito-Bold',   fontSize: scale(15), marginTop: 12, color: '#111827'},
  emptySub:   {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, textAlign: 'center', marginTop: 6, lineHeight: scale(18)},
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 10, marginTop: 16,
  },
  retryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},
});
