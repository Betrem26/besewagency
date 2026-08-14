/**
 * BrokerContractsList — lists all contracts managed by this broker
 * Broker taps a contract → navigates to ContractDetailScreen with contractId
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {scale} from 'react-native-size-matters';
import {color, textStyles} from '../../../styles/Styles';
import {ContractContext, CONTRACT_STATUS} from '../../../Hooks/useContext/ContractContext';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';

const STATUS_META = {
  [CONTRACT_STATUS.DRAFT]:      {label:'Draft',             color:'#9E9E9E', bg:'#F5F5F5',  icon:'file-document-outline'},
  [CONTRACT_STATUS.PENDING]:    {label:'Pending Signature', color:'#FF9800', bg:'#FFF3E0',  icon:'clock-outline'},
  [CONTRACT_STATUS.ACTIVE]:     {label:'Active',            color:'#22C55E', bg:'#F0FDF4',  icon:'check-circle-outline'},
  [CONTRACT_STATUS.EXPIRED]:    {label:'Expired',           color:'#9E9E9E', bg:'#F5F5F5',  icon:'calendar-remove'},
  [CONTRACT_STATUS.TERMINATED]: {label:'Terminated',        color:'#EF4444', bg:'#FEF2F2',  icon:'cancel'},
  [CONTRACT_STATUS.DISPUTED]:   {label:'Disputed',          color:'#E91E63', bg:'#FCE4EC',  icon:'alert-circle-outline'},
};

export default function BrokerContractsList({navigation}) {
  const {contracts, loadContracts, isLoading} = useContext(ContractContext);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadContracts(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadContracts();
    setRefreshing(false);
  }, [loadContracts]);

  const contractList = Object.values(contracts || {}).sort(
    (a, b) => new Date(b.created_at || b.createdAt || 0) - new Date(a.created_at || a.createdAt || 0),
  );

  // Stats
  const active    = contractList.filter(c => c.status === CONTRACT_STATUS.ACTIVE).length;
  const pending   = contractList.filter(c => c.status === CONTRACT_STATUS.PENDING).length;
  const disputed  = contractList.filter(c => c.status === CONTRACT_STATUS.DISPUTED).length;

  return (
    <View style={s.root}>
      <TransparentNav title="My Contracts" />

      {/* Stats strip */}
      <View style={s.statsRow}>
        {[
          {label:'Active',  val: active,   color:'#22C55E'},
          {label:'Pending', val: pending,  color:'#FF9800'},
          {label:'Total',   val: contractList.length, color: color.primary},
          {label:'Disputed',val: disputed, color:'#E91E63'},
        ].map((s2, i) => (
          <View key={i} style={s.statBox}>
            <Text style={[s.statVal, {color: s2.color}]}>{s2.val}</Text>
            <Text style={s.statLabel}>{s2.label}</Text>
          </View>
        ))}
      </View>

      {isLoading && contractList.length === 0 ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={color.primary}/>
          <Text style={s.loadingText}>Loading contracts...</Text>
        </View>
      ) : contractList.length === 0 ? (
        <View style={s.center}>
          <MaterialCommunityIcons name="file-document-outline" size={52} color={color.outline}/>
          <Text style={s.emptyTitle}>No contracts yet</Text>
          <Text style={s.emptySub}>
            After a household accepts your proposal,{'\n'}create a contract from the Requests tab.
          </Text>
          <TouchableOpacity
            style={s.addBtn}
            onPress={() => navigation.navigate('broker-req-home')}>
            <MaterialCommunityIcons name="home-search-outline" size={16} color="#fff"/>
            <Text style={s.addBtnText}>Browse Requests</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>
          }>
          {contractList.map((contract, i) => {
            const id     = contract.id || contract._id;
            const meta   = STATUS_META[contract.status] || STATUS_META[CONTRACT_STATUS.DRAFT];
            const salary = contract.gross_salary
              ? `${Number(contract.gross_salary).toLocaleString()} ETB/mo`
              : '—';
            const date   = contract.start_date || contract.created_at || '';
            const workerSigned = !!(
              contract.worker_signed ||
              contract.signatures?.worker?.signed ||
              contract.worker_consent_recorded_at
            );
            const houseSigned = !!(
              contract.household_signed ||
              contract.signatures?.household?.signed
            );

            return (
              <TouchableOpacity
                key={id || i}
                style={s.card}
                onPress={() => navigation.navigate('contract-detail', {contractId: id})}
                activeOpacity={0.85}>

                {/* Header row */}
                <View style={s.cardHeader}>
                  <View style={[s.badge, {backgroundColor: meta.bg}]}>
                    <MaterialCommunityIcons name={meta.icon} size={11} color={meta.color}/>
                    <Text style={[s.badgeText, {color: meta.color}]}>{meta.label}</Text>
                  </View>
                  <Text style={s.contractId} numberOfLines={1}>{id || '—'}</Text>
                </View>

                {/* Names */}
                <Text style={s.workerName} numberOfLines={1}>
                  {contract.worker_name || 'Worker'}
                </Text>
                <Text style={s.householdName} numberOfLines={1}>
                  🏠 {contract.household_name || 'Household'}
                </Text>

                {/* Details row */}
                <View style={s.detailRow}>
                  <View style={s.detailItem}>
                    <MaterialCommunityIcons name="cash-multiple" size={12} color="#6B7280"/>
                    <Text style={s.detailText}>{salary}</Text>
                  </View>
                  <View style={s.detailItem}>
                    <MaterialCommunityIcons name="briefcase-outline" size={12} color="#6B7280"/>
                    <Text style={s.detailText} numberOfLines={1}>
                      {contract.contract_type_name || '—'}
                    </Text>
                  </View>
                  {date ? (
                    <View style={s.detailItem}>
                      <MaterialCommunityIcons name="calendar-start" size={12} color="#6B7280"/>
                      <Text style={s.detailText}>{date.slice(0, 10)}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Signature indicators */}
                <View style={s.sigRow}>
                  <View style={[s.sigChip, workerSigned ? s.sigDone : s.sigPending]}>
                    <MaterialCommunityIcons
                      name={workerSigned ? 'check-circle' : 'clock-outline'}
                      size={10}
                      color={workerSigned ? '#22C55E' : '#FF9800'}/>
                    <Text style={[s.sigText, {color: workerSigned ? '#22C55E' : '#FF9800'}]}>
                      Worker {workerSigned ? 'signed' : 'pending'}
                    </Text>
                  </View>
                  <View style={[s.sigChip, houseSigned ? s.sigDone : s.sigPending]}>
                    <MaterialCommunityIcons
                      name={houseSigned ? 'check-circle' : 'clock-outline'}
                      size={10}
                      color={houseSigned ? '#22C55E' : '#FF9800'}/>
                    <Text style={[s.sigText, {color: houseSigned ? '#22C55E' : '#FF9800'}]}>
                      Household {houseSigned ? 'signed' : 'pending'}
                    </Text>
                  </View>
                </View>

                {/* Chevron */}
                <View style={s.chevron}>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={color.outline}/>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* FAB — create contract */}
      <TouchableOpacity
        style={s.fab}
        onPress={() => navigation.navigate('broker-req-home')}
        activeOpacity={0.85}>
        <MaterialCommunityIcons name="plus" size={24} color="#fff"/>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  root:        {flex:1, backgroundColor:'#F4F6FB'},
  statsRow:    {flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:1, borderColor:'#E5E7EB'},
  statBox:     {flex:1, alignItems:'center', paddingVertical:12},
  statVal:     {fontSize:scale(18), fontFamily:'Nunito-Bold'},
  statLabel:   {fontSize:scale(9), color:'#6B7280', fontFamily:'Kanit-Regular', marginTop:2},
  center:      {flex:1, alignItems:'center', justifyContent:'center', padding:30},
  loadingText: {marginTop:10, fontSize:scale(12), color:'#6B7280', fontFamily:'Kanit-Regular'},
  emptyTitle:  {fontSize:scale(15), fontFamily:'Nunito-Bold', color:'#111827', marginTop:14},
  emptySub:    {fontSize:scale(12), color:'#6B7280', fontFamily:'Kanit-Regular', textAlign:'center', marginTop:6, lineHeight:18},
  addBtn:      {flexDirection:'row', alignItems:'center', gap:6, marginTop:18,
    backgroundColor:color.primary, paddingHorizontal:20, paddingVertical:10, borderRadius:20},
  addBtnText:  {color:'#fff', fontSize:scale(12), fontFamily:'Nunito-Bold'},
  scroll:      {padding:14, paddingBottom:80},
  card:        {
    backgroundColor:'#fff', borderRadius:14, padding:14,
    marginBottom:10, borderWidth:1, borderColor:'#E5E7EB',
    elevation:1, shadowColor:'#000', shadowOpacity:0.04, shadowOffset:{width:0,height:2}, shadowRadius:4,
  },
  cardHeader:  {flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:8},
  badge:       {flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:8, paddingVertical:3, borderRadius:20},
  badgeText:   {fontSize:scale(9), fontFamily:'Nunito-Bold'},
  contractId:  {fontSize:scale(9), color:'#9CA3AF', fontFamily:'Kanit-Regular', maxWidth:160},
  workerName:  {fontSize:scale(14), fontFamily:'Nunito-Bold', color:'#111827', marginBottom:2},
  householdName:{fontSize:scale(11), color:'#6B7280', fontFamily:'Kanit-Regular', marginBottom:8},
  detailRow:   {flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:8},
  detailItem:  {flexDirection:'row', alignItems:'center', gap:3},
  detailText:  {fontSize:scale(11), color:'#374151', fontFamily:'Kanit-Regular'},
  sigRow:      {flexDirection:'row', gap:8},
  sigChip:     {flexDirection:'row', alignItems:'center', gap:3, paddingHorizontal:7, paddingVertical:3, borderRadius:12},
  sigDone:     {backgroundColor:'#F0FDF4'},
  sigPending:  {backgroundColor:'#FFF7ED'},
  sigText:     {fontSize:scale(9), fontFamily:'Nunito-Bold'},
  chevron:     {position:'absolute', right:12, top:'50%'},
  fab:         {
    position:'absolute', right:16, bottom:24,
    width:52, height:52, borderRadius:26,
    backgroundColor:color.primary,
    alignItems:'center', justifyContent:'center',
    elevation:5, shadowColor:color.primary,
    shadowOpacity:0.4, shadowOffset:{width:0,height:4}, shadowRadius:8,
  },
});
