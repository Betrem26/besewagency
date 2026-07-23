/**
 * Broker Commissions — 10% first-month placement fee tracking
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {BrokerContext} from '../../Hooks/useContext/BrokerContext';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';

const STATUS_STYLE = {
  paid:    {label:'Paid',    color:color.green, bg:color.light_green},
  pending: {label:'Pending', color:'#FF9800',   bg:'#FFF3E0'},
};

export default function BrokerCommissions({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {loadCommissions, getCommissionsForBroker, recordCommission, COMMISSION_RATE} = useContext(BrokerContext);
  const {getBrokerRequests} = useContext(JobRequestContext);
  const brokerId = userInfo?._id || 'broker_demo';

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    syncCommissions();
  }, [brokerId]);

  const syncCommissions = async () => {
    await loadCommissions(brokerId);
    const mine = getBrokerRequests(brokerId);
    for (const req of mine) {
      if ([REQUEST_STATUS.MATCH_ACCEPTED, REQUEST_STATUS.CONTRACT_PENDING, REQUEST_STATUS.ACTIVE].includes(req.status) && req.proposal) {
        await recordCommission(brokerId, req);
      }
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await syncCommissions();
    setRefreshing(false);
  };

  const entries = getCommissionsForBroker(brokerId);
  const totalEarned = entries.filter(e => e.status === 'paid').reduce((s, e) => s + e.amount, 0);
  const totalPending = entries.filter(e => e.status === 'pending').reduce((s, e) => s + e.amount, 0);

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="home" title="commissions"/>
      <ScrollView contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}>

        <View style={styles.heroCard}>
          <MaterialCommunityIcons name="cash-check" size={32} color={color.green}/>
          <Text style={[textStyles.text_Bold,{fontSize:scale(22),color:color.green,marginTop:8}]}>
            {totalEarned.toLocaleString()} ETB
          </Text>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(12)}]}>
            Total earned · {Math.round(COMMISSION_RATE * 100)}% of first-month salary per placement
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statBox,{borderTopColor:color.green}]}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:color.green}]}>{totalEarned.toLocaleString()}</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>Paid</Text>
          </View>
          <View style={[styles.statBox,{borderTopColor:'#FF9800'}]}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:'#FF9800'}]}>{totalPending.toLocaleString()}</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>Pending</Text>
          </View>
          <View style={[styles.statBox,{borderTopColor:color.primary}]}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:color.primary}]}>{entries.length}</Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>Placements</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <MaterialCommunityIcons name="information-outline" size={18} color={color.primary}/>
          <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:8,color:color.textGray}]}>
            Broker commission is 10% of the worker's first-month salary, paid once per successful placement.
            Platform fee (5%) is charged separately to the household.
          </Text>
        </View>

        <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>Commission History</Text>
        {entries.length === 0 ? (
          <View style={[styles.card,{alignItems:'center',padding:30}]}>
            <MaterialCommunityIcons name="cash-remove" size={40} color={color.outline}/>
            <Text style={[textStyles.text_regular_gray,{marginTop:10,textAlign:'center'}]}>
              No commissions yet. Complete a placement to earn 10% of first-month salary.
            </Text>
          </View>
        ) : (
          entries.map((e, i) => {
            const st = STATUS_STYLE[e.status] || STATUS_STYLE.pending;
            return (
              <View key={i} style={styles.card}>
                <View style={styles.row}>
                  <View style={{flex:1}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>{e.reference_code}</Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                      {e.job_type} · {e.household_name}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(10)}]}>
                      Salary: {e.salary?.toLocaleString()} ETB · {new Date(e.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={{alignItems:'flex-end'}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(16),color:color.green}]}>
                      +{e.amount?.toLocaleString()} ETB
                    </Text>
                    <View style={[styles.chip,{backgroundColor:st.bg}]}>
                      <Text style={[{fontSize:scale(9),color:st.color,fontFamily:'Kanit-Regular'}]}>{st.label}</Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
        <View style={{height:30}}/>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex:1,backgroundColor:color.white},
  scroll:    {padding:16,paddingBottom:40,backgroundColor:'#F4F6FB'},
  heroCard:  {backgroundColor:color.white,borderRadius:16,padding:20,alignItems:'center',
    marginBottom:14,elevation:2,borderLeftWidth:4,borderLeftColor:color.green},
  statsRow:  {flexDirection:'row',gap:8,marginBottom:14},
  statBox:   {flex:1,backgroundColor:color.white,borderRadius:12,padding:12,alignItems:'center',
    elevation:2,borderTopWidth:3},
  infoCard:  {flexDirection:'row',alignItems:'flex-start',backgroundColor:color.white_primary,
    borderRadius:12,padding:12,marginBottom:14},
  card:      {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:10,elevation:2},
  row:       {flexDirection:'row',alignItems:'flex-start'},
  chip:      {paddingHorizontal:8,paddingVertical:3,borderRadius:8,marginTop:4},
});
