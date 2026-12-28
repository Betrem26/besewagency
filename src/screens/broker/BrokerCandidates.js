/**
 * Broker Candidates — GET /employer/candidates + local trust scores
 */
import React, {useCallback, useContext, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {getBrokerWorkers} from '../../services/BrokerApiService';
import {hh, hhShadow} from '../../styles/householdTheme';
import {
  loadCandidateTrustMap,
  trustOf,
} from '../../utils/brokerCandidateTrust';

const t = {
  bg: hh.bg,
  surface: hh.card,
  border: hh.line,
  borderSoft: hh.lineSoft,
  text: hh.ink,
  textMuted: hh.muted,
  textSoft: hh.faint,
  primary: hh.primary,
  primarySoft: hh.primarySoft,
  success: hh.success,
  successSoft: hh.successSoft,
  warning: hh.warning,
  warningSoft: hh.warningSoft,
  danger: hh.danger,
  dangerSoft: hh.dangerSoft,
  radius: hh.rLg,
  radiusSm: hh.rSm,
  shadow: hhShadow.card,
};

const tierColor = tier => {
  const x = String(tier || '').toLowerCase();
  if (x === 'gold') return '#CA8A04';
  if (x === 'silver') return '#64748B';
  if (x === 'bronze') return '#B45309';
  return t.primary;
};

const statusMeta = status => {
  const s = String(status || 'available').toLowerCase();
  if (s === 'pending') return {label: 'Pending', bg: t.warningSoft, fg: t.warning};
  if (s === 'unavailable' || s === 'on_hold' || s === 'inactive' || s === 'removed')
    return {label: s === 'on_hold' ? 'On Hold' : 'Unavailable', bg: t.dangerSoft, fg: t.danger};
  return {label: 'Available', bg: t.successSoft, fg: t.success};
};

const initials = name => {
  const parts = String(name || 'C')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'C';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
};

function TrustBadge({score, tier}) {
  const color = tierColor(tier);
  return (
    <View style={[styles.trustWrap, {borderColor: color}]}>
      <Text style={[styles.trustNum, {color}]}>{score || 0}</Text>
      <Text style={[styles.trustTier, {color}]}>{tier || '—'}</Text>
    </View>
  );
}

function CandidateRow({item, trust, onPress}) {
  const name = item.full_name || item.display_name || item.name || 'Candidate';
  const role = Array.isArray(item.offered_services) && item.offered_services.length
    ? item.offered_services.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')
    : item.position || item.job_type || 'Domestic Worker';
  const place = item.preferred_location || item.location || item.city || item.region || '';
  const phone = item.phone_number || item.phone || item.loginPhone || '';
  const meta = statusMeta(item.availability_status || item.roster_status || item.status);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(name)}</Text>
      </View>

      <View style={{flex: 1}}>
        <View style={styles.cardTop}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={[styles.badge, {backgroundColor: meta.bg}]}>
            <Text style={[styles.badgeText, {color: meta.fg}]}>{meta.label}</Text>
          </View>
        </View>
        <Text style={styles.role} numberOfLines={1}>
          {role}
        </Text>
        <View style={styles.metaRow}>
          {!!phone && (
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="phone-outline" size={13} color={t.textMuted} />
              <Text style={styles.metaText}>{phone}</Text>
            </View>
          )}
          {!!place && (
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="map-marker-outline" size={13} color={t.textMuted} />
              <Text style={styles.metaText}>{place}</Text>
            </View>
          )}
        </View>
        <View style={styles.verifyRow}>
          <MaterialCommunityIcons
            name="card-account-details"
            size={13}
            color={trust.id_verified ? t.success : t.textSoft}
          />
          <MaterialCommunityIcons
            name="heart-pulse"
            size={13}
            color={trust.health_verified ? t.success : t.textSoft}
          />
          <MaterialCommunityIcons
            name="lungs"
            size={13}
            color={trust.tb_tested ? t.success : t.textSoft}
          />
          <Text style={styles.verifyHint}>
            {trust.id_verified || trust.health_verified
              ? 'Verified checks'
              : 'Verification pending'}
          </Text>
        </View>
      </View>

      <TrustBadge score={trust.score} tier={trust.tier} />
    </TouchableOpacity>
  );
}

export default function BrokerCandidates({navigation}) {
  const {} = useContext(PartyContext); // keep context mounted for other uses
  const [list, setList] = useState([]);
  const [trustMap, setTrustMap] = useState({});
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [workers, map] = await Promise.all([
      getBrokerWorkers().catch(() => []),
      loadCandidateTrustMap(),
    ]);
    setTrustMap(map || {});
    if (Array.isArray(workers) && workers.length > 0) {
      setList(workers);
    } else {
      setList([]);
      if (!Array.isArray(workers)) setError('Could not load workers from Party Service.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        await load();
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered = list.filter(c => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = [c.full_name, c.phone, c.email, c.position, c.location, c.department]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const goAdd = () => navigation.navigate('broker-add-candidate');

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={t.bg} />
      <View style={styles.header}>
        <View style={{flex: 1}}>
          <Text style={styles.title}>Candidates</Text>
          <Text style={styles.subtitle}>
            {list.length} on roster · trust score shown on the right
          </Text>        </View>
        <TouchableOpacity style={styles.addBtn} onPress={goAdd} activeOpacity={0.9}>
          <MaterialCommunityIcons name="plus" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color={t.textSoft} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search name, phone, role…"
          placeholderTextColor={t.textSoft}
          value={query}
          onChangeText={setQuery}
        />
        {!!query && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={t.textSoft} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={t.primary} style={{marginTop: 40}} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, i) =>
            String(item.id || item.party_id || item.employee_id || i)
          }
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.primary} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <MaterialCommunityIcons name="account-group-outline" size={36} color={t.primary} />
              </View>
              <Text style={styles.emptyTitle}>
                {error ? 'Could not load roster' : 'No candidates yet'}
              </Text>
              <Text style={styles.emptyText}>
                {error ||
                  'Register a worker with National ID + health checks. Trust score appears on each card.'}
              </Text>
              <TouchableOpacity style={styles.emptyCta} onPress={goAdd}>
                <Text style={styles.emptyCtaText}>Register candidate</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({item}) => (
            <CandidateRow
              item={item}
              trust={trustOf(item, trustMap)}
              onPress={() =>
                navigation.navigate('broker-add-candidate', {preview: item, mode: 'view'})
              }
            />
          )}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={goAdd} activeOpacity={0.9}>
        <MaterialCommunityIcons name="account-plus" size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: t.bg},
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontFamily: 'JosefinSans-Bold',
    fontSize: scale(22),
    color: t.text,
  },
  subtitle: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: t.textMuted,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: t.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  addBtnText: {
    color: '#fff',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
  },
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: t.surface,
    borderRadius: t.radiusSm,
    borderWidth: 1,
    borderColor: t.border,
    paddingHorizontal: 12,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: t.text,
    paddingVertical: 0,
  },
  list: {paddingHorizontal: 16, paddingBottom: 100, paddingTop: 6},
  card: {
    backgroundColor: t.surface,
    borderRadius: t.radius,
    borderWidth: 1,
    borderColor: t.borderSoft,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...t.shadow,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: t.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: t.primary,
  },
  cardTop: {flexDirection: 'row', alignItems: 'center', gap: 8},
  name: {
    flex: 1,
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: t.text,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {fontFamily: 'Kanit-Regular', fontSize: scale(9)},
  role: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: t.textMuted,
    marginTop: 2,
  },
  metaRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6},
  metaItem: {flexDirection: 'row', alignItems: 'center', gap: 3},
  metaText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: t.textMuted,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  verifyHint: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: t.textSoft,
    marginLeft: 2,
  },
  trustWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  trustNum: {
    fontFamily: 'JosefinSans-Bold',
    fontSize: scale(14),
    lineHeight: scale(16),
  },
  trustTier: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(8),
    marginTop: -1,
  },
  empty: {alignItems: 'center', paddingHorizontal: 28, paddingTop: 48},
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: t.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: t.text,
    marginBottom: 6,
  },
  emptyText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: t.textMuted,
    textAlign: 'center',
    lineHeight: scale(18),
  },
  emptyCta: {
    marginTop: 18,
    backgroundColor: t.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyCtaText: {
    color: '#fff',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 22,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: t.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...t.shadow,
  },
});
