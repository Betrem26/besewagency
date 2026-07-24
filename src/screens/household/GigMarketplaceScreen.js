/**
 * Bonus Feature: Gig Worker Marketplace
 * On-demand services: Cleaning, Childcare, Elderly Care, Cooking, Event Staff
 */
import React, {useState, useContext} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const GIG_CATEGORIES = [
  {id:1, name:'House Cleaning',   icon:'broom',                  color:'#3680E1', bg:'#E3EFFB', rate:350,  unit:'per visit'},
  {id:2, name:'Childcare',        icon:'account-child-outline',  color:'#DB2777', bg:'#FCE7F3', rate:500,  unit:'per day'},
  {id:3, name:'Elderly Care',     icon:'human-wheelchair',       color:'#5B6CFF', bg:'#EEF0FF', rate:600,  unit:'per day'},
  {id:4, name:'Cooking',          icon:'pot-steam-outline',      color:'#D97706', bg:'#FFF7E6', rate:400,  unit:'per session'},
  {id:5, name:'Event Staff',      icon:'account-group-outline',  color:'#00A36C', bg:'#E6F7F0', rate:700,  unit:'per event'},
  {id:6, name:'Laundry',          icon:'tshirt-crew-outline',    color:'#0891B2', bg:'#E0F7FA', rate:250,  unit:'per load'},
  {id:7, name:'Garden Care',      icon:'flower-outline',         color:'#65A30D', bg:'#F0FDF4', rate:450,  unit:'per session'},
  {id:8, name:'General Help',     icon:'account-wrench-outline', color:'#475569', bg:'#F1F5F9', rate:300,  unit:'per hour'},
];

const DEMO_GIGERS = [
  {id:'g1', name:'Tigist B.',   score:88, tier:'Gold',   cat:'House Cleaning', avail:'Today',    rate:350, jobs:47},
  {id:'g2', name:'Almaz H.',    score:74, tier:'Silver', cat:'Childcare',      avail:'Tomorrow', rate:500, jobs:23},
  {id:'g3', name:'Birke T.',    score:91, tier:'Gold',   cat:'Elderly Care',   avail:'Today',    rate:600, jobs:68},
  {id:'g4', name:'Hana G.',     score:60, tier:'Bronze', cat:'Cooking',        avail:'Weekend',  rate:400, jobs:12},
  {id:'g5', name:'Meron A.',    score:78, tier:'Silver', cat:'Event Staff',    avail:'Today',    rate:700, jobs:34},
  {id:'g6', name:'Sara T.',     score:82, tier:'Silver', cat:'Laundry',        avail:'Today',    rate:250, jobs:19},
];

const TIER_COLORS = {Gold:'#FFD700', Silver:'#A8A9AD', Bronze:'#CD7F32'};

export default function GigMarketplaceScreen({navigation, route}) {
  const {householdId, householdName} = route?.params || {};
  const [selectedCat, setSelectedCat] = useState(null);
  const [search, setSearch]           = useState('');
  const [bookModal, setBookModal]     = useState(null);  // giger being booked
  const [modal, setModal]             = useState({visible:false, fail:false, title:'', message:''});

  const filtered = DEMO_GIGERS.filter(g => {
    const matchCat  = !selectedCat || g.cat === selectedCat.name;
    const matchSrch = !search || g.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSrch;
  });

  const handleBook = (giger) => {
    setBookModal(null);
    setModal({
      visible: true, fail: false,
      title: 'Booking Confirmed!',
      message: `${giger.name} booked for ${selectedCat?.name || giger.cat}. They will contact you within 30 minutes. Rate: ${giger.rate.toLocaleString()} ETB ${selectedCat?.unit || 'per session'}.`,
    });
  };

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="gig_marketplace" />

      {/* Search */}
      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={20} color={color.textGray} />
        <TextInput
          style={[textStyles.text_regular, {flex:1, marginLeft:8, fontSize:scale(13)}]}
          placeholder="Search gig workers..."
          placeholderTextColor={color.outline}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>

        {/* ── Category grid ── */}
        <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
          Services
        </Text>
        <View style={styles.catGrid}>
          {GIG_CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catTile, {backgroundColor: cat.bg},
                selectedCat?.id === cat.id && {borderColor: cat.color, borderWidth: 2}]}
              onPress={() => setSelectedCat(selectedCat?.id === cat.id ? null : cat)}>
              <MaterialCommunityIcons name={cat.icon} size={26} color={cat.color} />
              <Text style={[{fontSize:scale(10), color:cat.color,
                fontFamily:'Kanit-Regular', marginTop:4, textAlign:'center'}]}>
                {cat.name}
              </Text>
              <Text style={[{fontSize:scale(9), color:cat.color,
                fontFamily:'Kanit-Regular'}]}>
                {cat.rate.toLocaleString()} ETB {cat.unit}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Available gigers ── */}
        <View style={styles.sectionHeader}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>
            {selectedCat ? selectedCat.name : 'All Available Workers'}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
            {filtered.length} available
          </Text>
        </View>

        {filtered.map(g => {
          const tc = TIER_COLORS[g.tier] || color.outline;
          return (
            <View key={g.id} style={styles.gigerCard}>
              <View style={[styles.tierBadge, {backgroundColor: tc + '20', borderColor: tc}]}>
                <Text style={[{fontSize:scale(9), color:tc, fontFamily:'Nunito-Bold'}]}>{g.tier}</Text>
              </View>
              <View style={styles.gigerTop}>
                <View style={[styles.avatar, {backgroundColor: color.light_primary}]}>
                  <MaterialCommunityIcons name="account" size={26} color={color.primary} />
                </View>
                <View style={{flex:1, marginLeft:10}}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>{g.name}</Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>{g.cat}</Text>
                  <View style={styles.tagsRow}>
                    <GigTag icon="clock-fast" text={g.avail}
                      color={g.avail==='Today' ? color.green : color.yellow} />
                    <GigTag icon="briefcase-check" text={`${g.jobs} jobs`} color={color.primary} />
                  </View>
                </View>
                <TrustScoreBadge score={g.score} size="sm" />
              </View>

              <View style={styles.rateRow}>
                <View style={styles.rateBox}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(16), color:color.primary}]}>
                    {g.rate.toLocaleString()} ETB
                  </Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
                    {selectedCat?.unit || 'per session'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.bookBtn}
                  onPress={() => setBookModal(g)}>
                  <MaterialCommunityIcons name="calendar-check" size={16} color={color.white} />
                  <Text style={[{color:color.white, fontSize:scale(12),
                    fontFamily:'Nunito-Bold', marginLeft:5}]}>
                    Book Now
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* How it works */}
        <View style={styles.howCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
            How Gig Services Work
          </Text>
          {[
            {step:'1', icon:'magnify',           text:'Browse verified gig workers by service type'},
            {step:'2', icon:'calendar-check',    text:'Book instantly — worker contacts you within 30 mins'},
            {step:'3', icon:'cash-check',        text:'Pay after service completion via TeleBirr or cash'},
            {step:'4', icon:'star-circle-outline',text:'Rate the worker to build their Trust Score'},
          ].map((item, i) => (
            <View key={i} style={styles.howRow}>
              <View style={styles.howDot}>
                <Text style={[{color:color.primary, fontFamily:'Nunito-Bold', fontSize:scale(12)}]}>
                  {item.step}
                </Text>
              </View>
              <MaterialCommunityIcons name={item.icon} size={18} color={color.primary} style={{marginLeft:10}} />
              <Text style={[textStyles.text_regular, {fontSize:scale(12), flex:1, marginLeft:8}]}>
                {item.text}
              </Text>
            </View>
          ))}
        </View>

        <View style={{height:30}} />
      </ScrollView>

      {/* Booking confirmation modal */}
      {bookModal && (
        <View style={styles.bookOverlay}>
          <View style={styles.bookSheet}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(16), marginBottom:4}]}>
              Confirm Booking
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(13), marginBottom:16}]}>
              Book {bookModal.name} for {selectedCat?.name || bookModal.cat}?
            </Text>
            <View style={styles.bookDetails}>
              {[
                ['Worker',       bookModal.name],
                ['Service',      selectedCat?.name || bookModal.cat],
                ['Rate',         `${bookModal.rate.toLocaleString()} ETB ${selectedCat?.unit||'per session'}`],
                ['Availability', bookModal.avail],
                ['Trust Score',  `${bookModal.score}/100 (${bookModal.tier})`],
              ].map(([label, val], i) => (
                <View key={i} style={styles.bookDetailRow}>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(12)}]}>{val}</Text>
                </View>
              ))}
            </View>
            <View style={styles.bookBtns}>
              <View style={{flex:1}}>
                <Button theme="secondary" label="cancel" onPress={() => setBookModal(null)} />
              </View>
              <View style={{flex:1}}>
                <Button theme="primary" label="confirm_booking" onPress={() => handleBook(bookModal)} />
              </View>
            </View>
          </View>
        </View>
      )}

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />
    </View>
  );
}

const GigTag = ({icon, text, color:c}) => (
  <View style={[styles.tag, {backgroundColor: c + '18'}]}>
    <MaterialCommunityIcons name={icon} size={11} color={c} />
    <Text style={[{fontSize:scale(10), color:c, fontFamily:'Kanit-Regular', marginLeft:3}]}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F0F4FA'},
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#1E3A5F',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  scroll: {padding: 16, paddingBottom: 40},
  catGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18},
  catTile: {
    width: '22%',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  gigerCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#1E3A5F',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    position: 'relative',
  },
  tierBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  gigerTop: {flexDirection: 'row', alignItems: 'center', marginBottom: 12},
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsRow: {flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap'},
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rateBox: {},
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: color.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  howCard: {
    backgroundColor: '#E3EFFB',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#CDDFF7',
  },
  howRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  howDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  bookSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
  },
  bookDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bookBtns: {flexDirection: 'row', gap: 10, marginTop: 16},
});
