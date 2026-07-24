/**
 * Household: Find Workers — Search & browse verified workers
 */
import React, {useContext, useState, useEffect} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import TrustScoreBar from '../../components/TrustScore/TrustScoreBar';
import {TrustScoreContext} from '../../Hooks/useContext/TrustScoreContext';

const ROLES = ['All','Housekeeper','Nanny','Elderly Care','Cook','Driver','Cleaner'];
const TIERS = ['All','Gold','Silver','Bronze'];

// Demo worker pool
const DEMO_POOL = [
  {id:'wp1', first_name:'Tigist',  last_name:'Bekele',  role:'Housekeeper',  city:'Addis Ababa', exp:'3 years',  salary_min:3000, languages:['Amharic','English'], tier:'Gold',   score:88},
  {id:'wp2', first_name:'Almaz',   last_name:'Hailu',   role:'Nanny',        city:'Addis Ababa', exp:'2 years',  salary_min:3500, languages:['Amharic'],          tier:'Silver', score:74},
  {id:'wp3', first_name:'Birke',   last_name:'Tadesse', role:'Elderly Care', city:'Addis Ababa', exp:'5 years',  salary_min:4500, languages:['Amharic','Oromiffa'],tier:'Gold',   score:91},
  {id:'wp4', first_name:'Hana',    last_name:'Girma',   role:'Cook',         city:'Dire Dawa',   exp:'1 year',   salary_min:2800, languages:['Amharic'],          tier:'Bronze', score:60},
  {id:'wp5', first_name:'Selamawit',last_name:'Tesfaye',role:'Cleaner',      city:'Addis Ababa', exp:'4 years',  salary_min:3200, languages:['Amharic','English'], tier:'Silver', score:78},
  {id:'wp6', first_name:'Meron',   last_name:'Alemu',   role:'Housekeeper',  city:'Hawassa',     exp:'2 years',  salary_min:2900, languages:['Amharic','Oromiffa'],tier:'Bronze', score:58},
];

const TIER_COLORS = {
  Gold: '#C9A227',
  Silver: '#64748B',
  Bronze: '#B45309',
  Probation: color.red,
};

export default function FindWorkersScreen({navigation, route}) {
  const {householdId, householdName} = route?.params || {};
  const {getScore} = useContext(TrustScoreContext);
  const [search, setSearch]     = useState('');
  const [roleFilter, setRole]   = useState('All');
  const [tierFilter, setTier]   = useState('All');
  const [sortBy, setSortBy]     = useState('score');

  const filtered = DEMO_POOL
    .filter(w => {
      const name = `${w.first_name} ${w.last_name}`.toLowerCase();
      const matchSearch = !search || name.includes(search.toLowerCase()) || w.role.toLowerCase().includes(search.toLowerCase());
      const matchRole   = roleFilter === 'All' || w.role === roleFilter;
      const matchTier   = tierFilter === 'All' || w.tier === tierFilter;
      return matchSearch && matchRole && matchTier;
    })
    .sort((a, b) => sortBy === 'score' ? b.score - a.score : a.salary_min - b.salary_min);

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="find_workers" />
      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={20} color={color.textGray} />
        <TextInput
          style={[textStyles.text_regular, {flex: 1, marginLeft: 8, fontSize: scale(13)}]}
          placeholder="Search by name or role..."
          placeholderTextColor={color.outline}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <AntDesign name="closecircle" size={16} color={color.textGray} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Role filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
        {ROLES.map(r => (
          <TouchableOpacity
            key={r}
            style={[styles.filterChip, roleFilter === r && styles.filterChipOn]}
            onPress={() => setRole(r)}>
            <Text style={[styles.filterChipText, roleFilter === r && styles.filterChipTextOn]}>
              {r}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Tier filter + sort */}
      <View style={styles.filterRow}>
        <View style={styles.tierRow}>
          {TIERS.map(t => (
            <TouchableOpacity
              key={t}
              style={[
                styles.tierChip,
                tierFilter === t && (t === 'All'
                  ? styles.filterChipOn
                  : {backgroundColor: (TIER_COLORS[t] || color.primary) + '22', borderColor: TIER_COLORS[t]}),
              ]}
              onPress={() => setTier(t)}>
              <Text style={[
                styles.filterChipText,
                tierFilter === t && (t === 'All'
                  ? styles.filterChipTextOn
                  : {color: TIER_COLORS[t], fontFamily: 'Nunito-Bold'}),
              ]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={styles.sortBtn}
          onPress={() => setSortBy(p => p === 'score' ? 'salary' : 'score')}>
          <MaterialCommunityIcons name="sort" size={16} color={color.primary} />
          <Text style={[{fontSize: scale(10), color: color.primary, marginLeft: 3, fontFamily: 'Kanit-Regular'}]}>
            {sortBy === 'score' ? 'By Score' : 'By Salary'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), paddingHorizontal: 16, marginBottom: 6}]}>
        {filtered.length} worker{filtered.length !== 1 ? 's' : ''} found
      </Text>

      <ScrollView contentContainerStyle={styles.scroll}>
        {filtered.map(w => (
          <WorkerSearchCard
            key={w.id}
            worker={w}
            onPress={() => navigation.navigate('household-worker-detail', {
              worker: w, householdId, householdName,
            })}
            onHire={() => navigation.navigate('create-contract', {
              workerId: w.id,
              workerName: `${w.first_name} ${w.last_name}`,
              householdId,
              householdName,
            })}
          />
        ))}
        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

function WorkerSearchCard({worker, onPress, onHire}) {
  const tierColor = TIER_COLORS[worker.tier] || color.outline;
  return (
    <TouchableOpacity style={styles.workerCard} onPress={onPress} activeOpacity={0.88}>
      {/* Tier badge */}
      <View style={[styles.tierBadge, {backgroundColor: tierColor + '20', borderColor: tierColor}]}>
        <Text style={[{color: tierColor, fontSize: scale(9), fontFamily: 'Nunito-Bold'}]}>
          {worker.tier}
        </Text>
      </View>

      <View style={styles.cardTop}>
        <View style={[styles.avatar, {backgroundColor: '#E3EFFB'}]}>
          <MaterialCommunityIcons name="account" size={28} color={color.primary} />
        </View>
        <View style={{flex: 1, marginLeft: 10}}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
            {worker.first_name} {worker.last_name}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
            {worker.role} · {worker.city}
          </Text>
          <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.green}]}>
            From {worker.salary_min.toLocaleString()} ETB/month
          </Text>
        </View>
        <TrustScoreBadge score={worker.score} size="sm" />
      </View>

      {/* Score bar */}
      <View style={{marginVertical: 8}}>
        <TrustScoreBar label="" score={worker.score} maxScore={100} barColor={tierColor} />
      </View>

      {/* Tags */}
      <View style={styles.tagsRow}>
        <Tag icon="clock-outline"          text={worker.exp} />
        <Tag icon="translate"              text={worker.languages.join(', ')} />
        <Tag icon="check-decagram-outline" text="Verified" color={color.green} />
      </View>

      <TouchableOpacity style={styles.hireBtn} onPress={onHire}>
        <MaterialCommunityIcons name="handshake-outline" size={16} color={color.white} />
        <Text style={[{color: color.white, fontSize: scale(12),
          fontFamily: 'Nunito-Bold', marginLeft: 6}]}>
          Hire Now
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const Tag = ({icon, text, color: c}) => (
  <View style={styles.tag}>
    <MaterialCommunityIcons name={icon} size={12} color={c || color.textGray} />
    <Text style={[{fontSize: scale(10), fontFamily: 'Kanit-Regular',
      color: c || color.textGray, marginLeft: 3}]}>
      {text}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F0F4FA'},
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    margin: 12, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: '#fff', borderRadius: 14,
    borderWidth: 1.5, borderColor: '#E2E8F0',
  },
  filterBar: {paddingHorizontal: 12, marginBottom: 6},
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999,
    borderWidth: 1.5, borderColor: '#E2E8F0',
    marginRight: 6, backgroundColor: '#fff',
  },
  filterChipOn: {backgroundColor: '#E3EFFB', borderColor: color.primary},
  filterChipText: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#64748B'},
  filterChipTextOn: {color: color.primary, fontFamily: 'Nunito-Bold'},
  filterRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 8,
  },
  tierRow: {flexDirection: 'row', gap: 6},
  tierChip: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#fff',
  },
  sortBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: '#E3EFFB', borderRadius: 999,
  },
  scroll: {padding: 12, paddingBottom: 40},
  workerCard: {
    backgroundColor: '#fff', borderRadius: 18,
    padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#1E3A5F', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
    position: 'relative',
  },
  tierBadge: {
    position: 'absolute', top: 10, right: 10,
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: 999, borderWidth: 1,
  },
  cardTop: {flexDirection: 'row', alignItems: 'center'},
  avatar: {width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  tagsRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10},
  tag: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F8FAFC', borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  hireBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.primary, borderRadius: 14, paddingVertical: 12,
    shadowColor: color.primary, shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
});
