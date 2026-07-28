/**
 * FindBrokerScreen — Household searches for a licensed broker by location
 *
 * Flow:
 *  1. Household picks their city/sub-city
 *  2. App calls GET /company-data?company_type=Broker&city=... (account-service)
 *  3. Household sees broker cards: name, license, city, rating, workers placed
 *  4. Taps "Request This Broker" → goes to PostJobRequest with broker pre-selected
 *
 * Proposal alignment:
 *  - "Households should be matched to brokers by location"
 *  - Worker contact details hidden — broker does matching
 */
import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, RefreshControl, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import {hh, hhShadow} from '../../styles/householdTheme';
import {color} from '../../styles/Styles';
import {searchBrokers} from '../../services/BrokerApiService';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

const CITIES = [
  // All Ethiopian regions
  'Addis Ababa', 'Amhara', 'Oromia', 'Tigray', 'SNNPR',
  'Somali', 'Afar', 'Benishangul-Gumuz', 'Gambela', 'Harari',
  'Dire Dawa', 'Sidama', 'South West Ethiopia',
  // Major cities
  'Bahir Dar', 'Gondar', 'Dessie', 'Debre Markos', 'Woldia',
  'Hawassa', 'Arba Minch', 'Sodo', 'Hosaena', 'Dilla',
  'Adama', 'Jimma', 'Nekemte', 'Shashemene', 'Bishoftu',
  'Mekelle', 'Axum', 'Shire',
  'Jijiga', 'Harar', 'Asosa', 'Semera',
  'Debre Berhan', 'Bule Hora', 'Wolkite',
];

const TIER_COLORS = {
  Gold:      {text: '#C9A227', bg: '#FFFBEB'},
  Silver:    {text: '#64748B', bg: '#F8FAFC'},
  Bronze:    {text: '#B45309', bg: '#FEF3C7'},
  Verified:  {text: color.green, bg: color.light_green},
};

export default function FindBrokerScreen({navigation, route}) {
  const {userInfo} = useContext(AuthContext);
  const defaultCity = userInfo?.city || userInfo?.region || userInfo?.location || 'Addis Ababa';

  const [city, setCity]           = useState(defaultCity);
  const [search, setSearch]       = useState('');
  const [brokers, setBrokers]     = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]         = useState('');
  const [showCityPicker, setShowCityPicker] = useState(false);

  const load = useCallback(async (selectedCity = city) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await searchBrokers(selectedCity);
      const list = Array.isArray(data) ? data : data?.data || data?.companies || [];
      setBrokers(list);
      if (list.length === 0) setError('No licensed brokers found. Try a different city or check back later.');
    } catch (e) {
      // If auth error — try without city filter
      try {
        const data = await searchBrokers('');
        const list = Array.isArray(data) ? data : [];
        setBrokers(list);
        if (list.length === 0) setError('No brokers registered yet.');
      } catch {
        setError('Could not load brokers. Check your connection.');
        setBrokers([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [city]);

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const selectCity = (c) => {
    setCity(c);
    setShowCityPicker(false);
    load(c);
  };

  const filtered = brokers.filter(b => {
    if (!search) return true;
    const name = (b.agency_name || b.profile_name || b.name || '').toLowerCase();
    const cityName = (b.city || b.region || b.location || '').toLowerCase();
    const term = search.trim().toLowerCase();
    return name.includes(term) || cityName.includes(term);
  });

  const handleSelect = (broker) => {
    const brokerName = broker.agency_name || broker.agencyName || broker.name ||
                       broker.profile_name || 'Broker';
    const brokerId   = broker.party_id || broker._id || broker.id || '';
    const brokerCity = broker.city || broker.region || city;
    const license    = broker.liscence_number || broker.license_number || '';

    navigation.navigate('post-request', {
      preSelectedBroker: {
        id:      brokerId,
        name:    brokerName,
        city:    brokerCity,
        license: license,
      },
    });
  };

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={hh.primaryDeep} barStyle="light-content" />

      {/* Header */}
      <LinearGradient
        colors={hh.headerGradient}
        start={{x: 0, y: 0}} end={{x: 1, y: 1}}
        style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={s.hTitle}>Find a Licensed Broker</Text>
          <Text style={s.hSub}>Search by city — broker matches workers for you</Text>
        </View>
      </LinearGradient>

      {/* City selector */}
      <View style={s.cityRow}>
        <TouchableOpacity style={s.cityBtn} onPress={() => setShowCityPicker(p => !p)}>
          <MaterialCommunityIcons name="map-marker-outline" size={18} color={hh.primary} />
          <Text style={s.cityText}>{city}</Text>
          <AntDesign name={showCityPicker ? 'up' : 'down'} size={13} color={hh.primary} />
        </TouchableOpacity>

        {/* Search */}
        <View style={s.searchBox}>
          <MaterialCommunityIcons name="magnify" size={18} color={color.textGray} />
          <TextInput
            style={s.searchInput}
            placeholder="Search broker or city..."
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
      </View>

      {/* City picker dropdown */}
      {showCityPicker && (
        <View style={s.cityDropdown}>
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {CITIES.map(c => (
              <TouchableOpacity
                key={c}
                style={[s.cityOption, c === city && {backgroundColor: hh.primarySoft}]}
                onPress={() => selectCity(c)}>
                <Text style={[s.cityOptionText, c === city && {color: hh.primary, fontFamily: 'Nunito-Bold'}]}>
                  {c}
                </Text>
                {c === city && <AntDesign name="check" size={14} color={hh.primary} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Info banner */}
      <View style={s.infoBanner}>
        <MaterialCommunityIcons name="shield-check-outline" size={16} color={hh.primary} />
        <Text style={s.infoText}>
          All brokers are licensed. You post one request — your broker matches verified workers. You never contact workers directly.
        </Text>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={s.center}>
          <ActivityIndicator color={hh.primary} size="large" />
          <Text style={s.loadingText}>Finding brokers in {city}...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[hh.primary]} />}
          showsVerticalScrollIndicator={false}>

          {error ? (
            <View style={s.errorBox}>
              <MaterialCommunityIcons name="map-marker-off-outline" size={40} color={color.outline} />
              <Text style={s.errorText}>{error}</Text>
              <Text style={[s.errorText, {fontSize: scale(11), marginTop: 6}]}>
                Make sure brokers have registered their party profile with type "broker".
              </Text>
              <TouchableOpacity style={s.retryBtn} onPress={() => load()}>
                <Text style={s.retryText}>Try again</Text>
              </TouchableOpacity>
            </View>
          ) : filtered.length === 0 ? (
            <View style={s.errorBox}>
              <MaterialCommunityIcons name="account-search-outline" size={40} color={color.outline} />
              <Text style={s.errorText}>No brokers match your search.</Text>
            </View>
          ) : (
            <>
              <Text style={s.countText}>
                {filtered.length} licensed broker{filtered.length !== 1 ? 's' : ''} found
                {search ? ` matching "${search}"` : ` · showing all available`}
              </Text>
              {filtered.map((broker, i) => (
                <BrokerCard
                  key={broker._id || broker.id || i}
                  broker={broker}
                  onSelect={() => handleSelect(broker)}
                />
              ))}
            </>
          )}

          <View style={{height: 30}} />
        </ScrollView>
      )}
    </View>
  );
}

// ── Broker Card ────────────────────────────────────────────────────────────────
function BrokerCard({broker, onSelect}) {
  // Normalize party-profile fields
  const name     = broker.agency_name || broker.agencyName || broker.name ||
                   broker.profile_name || broker.profileName || 'Broker Agency';
  const city     = broker.city || broker.region || broker.location || '—';
  const license  = broker.liscence_number || broker.license_number ||
                   broker.licenseNumber  || broker.tin_number || '';
  const rating   = broker.rating || broker.average_rating || broker.trust_score || 0;
  const placements = broker.placements || broker.completed_placements ||
                     broker.completed_projects || broker.jobs_offered || 0;
  const workers  = broker.active_workers || broker.employees_count || 0;
  const isVerified = broker.is_verified || broker.verified || !!license;

  return (
    <View style={s.card}>
      {/* Top row */}
      <View style={s.cardTop}>
        <View style={s.avatar}>
          <MaterialCommunityIcons name="briefcase-account" size={26} color={hh.primary} />
        </View>
        <View style={{flex: 1, marginLeft: 12}}>
          <Text style={s.brokerName} numberOfLines={1}>{name}</Text>
          <View style={s.locationRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={13} color={color.textGray} />
            <Text style={s.locationText}>{city}</Text>
          </View>
        </View>
        {isVerified && (
          <View style={[s.badge, {backgroundColor: TIER_COLORS.Verified.bg}]}>
            <MaterialCommunityIcons name="check-decagram" size={13} color={color.green} />
            <Text style={[s.badgeText, {color: color.green}]}>Licensed</Text>
          </View>
        )}
      </View>

      {/* License */}
      {license ? (
        <View style={s.licenseRow}>
          <MaterialCommunityIcons name="card-account-details-outline" size={14} color={hh.primary} />
          <Text style={s.licenseText}>License: {license}</Text>
        </View>
      ) : null}

      {/* Stats row */}
      <View style={s.statsRow}>
        {[
          {icon: 'star',             val: rating > 0 ? rating.toFixed(1) : '—',  label: 'Rating',    color: '#F59E0B'},
          {icon: 'account-check',    val: placements || '—',                      label: 'Placements', color: hh.primary},
          {icon: 'account-multiple', val: workers || '—',                         label: 'Workers',   color: color.green},
        ].map((s_, i) => (
          <View key={i} style={s.statBox}>
            <MaterialCommunityIcons name={s_.icon} size={16} color={s_.color} />
            <Text style={[s.statVal, {color: s_.color}]}>{s_.val}</Text>
            <Text style={s.statLabel}>{s_.label}</Text>
          </View>
        ))}
      </View>

      {/* Services */}
      {broker.services?.length > 0 && (
        <View style={s.servicesRow}>
          {broker.services.slice(0, 4).map((sv, i) => (
            <View key={i} style={s.serviceTag}>
              <Text style={s.serviceText}>{sv}</Text>
            </View>
          ))}
        </View>
      )}

      {/* CTA */}
      <TouchableOpacity style={s.selectBtn} onPress={onSelect} activeOpacity={0.88}>
        <MaterialCommunityIcons name="send-outline" size={16} color="#fff" />
        <Text style={s.selectBtnText}>Request This Broker</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: hh.bg},
  header: {
    paddingTop: 52, paddingBottom: 18, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(17), color: '#fff'},
  hSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.82)', marginTop: 2},

  cityRow:   {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10},
  cityBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: hh.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: hh.primaryWash,
  },
  cityText:  {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: hh.primary},
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: hh.card, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8,
    borderWidth: 1, borderColor: hh.line,
  },
  searchInput: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(13), color: hh.ink, padding: 0},

  cityDropdown: {
    backgroundColor: hh.card, marginHorizontal: 14, borderRadius: 14,
    borderWidth: 1, borderColor: hh.line, maxHeight: 320,
    elevation: 6, zIndex: 99,
  },
  cityOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: hh.lineSoft,
  },
  cityOptionText: {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: hh.ink},

  infoBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: hh.primarySoft, marginHorizontal: 14, marginBottom: 4,
    borderRadius: 12, padding: 10,
    borderWidth: 1, borderColor: hh.primaryWash,
  },
  infoText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: hh.primaryDeep, lineHeight: 16},

  center:      {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30},
  loadingText: {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: hh.muted, marginTop: 12},

  scroll:    {padding: 14, paddingBottom: 30},
  countText: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: hh.muted, marginBottom: 10},

  errorBox:  {alignItems: 'center', padding: 30, backgroundColor: hh.card, borderRadius: 16, margin: 4},
  errorText: {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: hh.muted, marginTop: 8, textAlign: 'center'},
  retryBtn:  {marginTop: 14, backgroundColor: hh.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10},
  retryText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},

  card: {
    backgroundColor: hh.card, borderRadius: 18, padding: 14,
    marginBottom: 12, borderWidth: 1, borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  cardTop:    {flexDirection: 'row', alignItems: 'center'},
  avatar: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: hh.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  brokerName: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: hh.ink},
  locationRow:{flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2},
  locationText:{fontFamily: 'Kanit-Regular', fontSize: scale(11), color: hh.muted},

  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
  },
  badgeText: {fontFamily: 'Kanit-Regular', fontSize: scale(10)},

  licenseRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 8, paddingTop: 8,
    borderTopWidth: 1, borderColor: hh.lineSoft,
  },
  licenseText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: hh.muted},

  statsRow:  {flexDirection: 'row', gap: 8, marginTop: 10},
  statBox: {
    flex: 1, alignItems: 'center', backgroundColor: hh.cardMuted,
    borderRadius: 10, paddingVertical: 8,
    borderWidth: 1, borderColor: hh.lineSoft,
  },
  statVal:   {fontFamily: 'Nunito-Bold', fontSize: scale(14), marginTop: 2},
  statLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: hh.muted, marginTop: 1},

  servicesRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10},
  serviceTag:  {backgroundColor: hh.primarySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3},
  serviceText: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: hh.primary, textTransform: 'capitalize'},

  selectBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: hh.primary, borderRadius: 12,
    paddingVertical: 12, marginTop: 12,
  },
  selectBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
});
