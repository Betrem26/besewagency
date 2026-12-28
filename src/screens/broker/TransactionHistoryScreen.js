/**
 * TransactionHistoryScreen — full transaction list for broker wallet
 * Shows all credits and debits with pagination.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  RefreshControl, TouchableOpacity, StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {scale} from 'react-native-size-matters';
import {color} from '../../styles/Styles';
import WalletService from '../../services/BrokerWalletService';

const C = {
  success: '#10B981', danger: '#EF4444',
  bg: '#F1F5FB', card: '#FFFFFF',
  text: '#0F172A', muted: '#64748B', border: '#E2E8F0',
};

function TransactionItem({item}) {
  const isCredit = item.type === 'credit' || item.transactionType === 'EARNED';
  const iconColor = isCredit ? C.success : C.danger;
  const sign = isCredit ? '+' : '-';
  const date = new Date(item.date || item.createdAt);
  const dateStr = date.toLocaleDateString('en-ET', {day:'2-digit', month:'short', year:'numeric'});
  const timeStr = date.toLocaleTimeString('en-ET', {hour:'2-digit', minute:'2-digit'});
  return (
    <View style={s.item}>
      <View style={[s.itemIcon, {backgroundColor: iconColor + '15'}]}>
        <MaterialCommunityIcons
          name={isCredit ? 'arrow-top-left' : 'arrow-bottom-right'}
          size={18} color={iconColor}/>
      </View>
      <View style={s.itemMid}>
        <Text style={s.itemTitle}>{item.description || (isCredit ? 'Earnings' : 'Withdrawal')}</Text>
        <Text style={s.itemRef}>{item.reference || `${dateStr} · ${timeStr}`}</Text>
        {item.placement_id ? (
          <Text style={s.itemPlacement}>Placement: {item.placement_id}</Text>
        ) : null}
      </View>
      <View style={s.itemRight}>
        <Text style={[s.itemAmount, {color: iconColor}]}>
          {sign}{(item.amount || 0).toLocaleString('en-US', {maximumFractionDigits:0})} ETB
        </Text>
        <Text style={s.itemStatus}>{item.status || 'Completed'}</Text>
      </View>
    </View>
  );
}

export default function TransactionHistoryScreen({navigation}) {
  const [transactions, setTransactions] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [page,         setPage]         = useState(0);
  const [hasMore,      setHasMore]      = useState(true);
  const PAGE_SIZE = 20;

  const load = useCallback(async (reset = false) => {
    const nextPage = reset ? 0 : page;
    if (!reset && !hasMore) return;
    try {
      const data = await WalletService.getBrokerTransactions(PAGE_SIZE, nextPage * PAGE_SIZE);
      const list = data?.transactions || (Array.isArray(data) ? data : []);
      setTransactions(prev => reset ? list : [...prev, ...list]);
      setHasMore(list.length === PAGE_SIZE);
      setPage(nextPage + 1);
    } catch (_) {}
  }, [page, hasMore]);

  useEffect(() => { load(true).finally(() => setLoading(false)); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setHasMore(true);
    await load(true);
    setRefreshing(false);
  }, []);

  const loadMore = useCallback(() => { if (hasMore && !loading) load(false); }, [hasMore, loading]);

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#3730A3"/>
      <LinearGradient colors={['#3730A3','#4F46E5','#6D5FFA']} start={{x:0,y:0}} end={{x:1,y:1}} style={s.header}>
        <TouchableOpacity style={s.back} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff"/>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Transaction History</Text>
        <View style={{width:40}}/>
      </LinearGradient>

      {loading ? (
        <ActivityIndicator color={color.primary} style={{marginTop:40}}/>
      ) : transactions.length === 0 ? (
        <View style={s.empty}>
          <MaterialCommunityIcons name="history" size={56} color={color.outline}/>
          <Text style={s.emptyTitle}>No transactions yet</Text>
          <Text style={s.emptyText}>Your earnings and withdrawals will appear here.</Text>
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item, i) => item.id || item.transactionId || String(i)}
          renderItem={({item}) => <TransactionItem item={item}/>}
          contentContainerStyle={s.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]}/>}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={hasMore ? <ActivityIndicator color={color.primary} style={{margin:16}}/> : null}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex:1, backgroundColor:C.bg},
  header: {flexDirection:'row', alignItems:'center', paddingTop:48, paddingBottom:14, paddingHorizontal:16},
  back:   {width:40, height:40, borderRadius:20, backgroundColor:'rgba(255,255,255,0.2)', alignItems:'center', justifyContent:'center'},
  headerTitle: {flex:1, textAlign:'center', fontFamily:'Nunito-Bold', fontSize:scale(18), color:'#fff'},
  list:   {padding:14, paddingBottom:40},
  item:   {flexDirection:'row', alignItems:'flex-start', backgroundColor:C.card, borderRadius:14, padding:14, marginBottom:10, elevation:2},
  itemIcon: {width:40, height:40, borderRadius:20, alignItems:'center', justifyContent:'center', marginRight:12, flexShrink:0},
  itemMid:  {flex:1},
  itemTitle:{fontFamily:'Nunito-Bold', fontSize:scale(13), color:C.text},
  itemRef:  {fontFamily:'Kanit-Regular', fontSize:scale(10), color:C.muted, marginTop:2},
  itemPlacement: {fontFamily:'Kanit-Regular', fontSize:scale(10), color:'#6366F1', marginTop:1},
  itemRight:{alignItems:'flex-end', marginLeft:10},
  itemAmount:{fontFamily:'Nunito-Bold', fontSize:scale(14)},
  itemStatus:{fontFamily:'Kanit-Regular', fontSize:scale(9), color:C.muted, marginTop:2},
  empty:  {flex:1, alignItems:'center', justifyContent:'center', padding:40},
  emptyTitle: {fontFamily:'Nunito-Bold', fontSize:scale(16), color:C.text, marginTop:14},
  emptyText:  {fontFamily:'Kanit-Regular', fontSize:scale(13), color:C.muted, textAlign:'center', marginTop:6},
});
