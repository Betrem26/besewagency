import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import ContractDetailScreen from '../../../../screens/agent/contracts/ContractDetailScreen';
import CreateContractScreen from '../../../../screens/agent/contracts/CreateContractScreen';
import DisputeScreen        from '../../../../screens/agent/disputes/DisputeScreen';

// Placeholder contracts list — shows contract detail when available
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import {useContext} from 'react';
import {ContractContext} from '../../../../Hooks/useContext/ContractContext';
import {AuthContext} from '../../../../Hooks/useContext/AuthContext';

function ContractsList({navigation}) {
  const {contracts}  = useContext(ContractContext);
  const {userInfo}   = useContext(AuthContext);
  const hhId         = userInfo?._id || 'demo_hh';
  const myContracts  = Object.values(contracts).filter(c => c.household_id === hhId);

  return (
    <View style={{flex:1, backgroundColor:color.white}}>
      <TransparentNav back={false} title="my_contracts"
        rightBtns={
          <TouchableOpacity onPress={() => navigation.navigate('create-contract')}>
            <MaterialCommunityIcons name="plus" size={26} color={color.primary} />
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={{padding:16, backgroundColor:'#F4F6FB', paddingBottom:40}}>
        {myContracts.length === 0 ? (
          <View style={s.empty}>
            <MaterialCommunityIcons name="file-document-outline" size={52} color={color.outline} />
            <Text style={[textStyles.text_Bold, {fontSize:scale(16), marginTop:12}]}>
              No contracts yet
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(13), textAlign:'center', marginTop:6}]}>
              Contracts appear here after an agency places a worker for you.
            </Text>
          </View>
        ) : (
          myContracts.map((c,i) => (
            <TouchableOpacity
              key={i}
              style={s.contractCard}
              onPress={() => navigation.navigate('contract-detail', {contractId:c.id})}>
              <View style={[s.icon, {backgroundColor:color.white_primary}]}>
                <MaterialCommunityIcons name="file-document-outline" size={22} color={color.primary} />
              </View>
              <View style={{flex:1, marginLeft:12}}>
                <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>
                  {c.contract_type_name || 'Employment Contract'}
                </Text>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                  {c.worker_name} · {c.start_date} – {c.end_date}
                </Text>
                <Text style={[textStyles.text_regular, {fontSize:scale(12), color:color.green}]}>
                  {c.gross_salary ? `${Number(c.gross_salary).toLocaleString()} ETB/month` : ''}
                </Text>
              </View>
              <View style={[s.statusChip, {
                backgroundColor: c.status === 'active' ? color.light_green :
                  c.status === 'pending_signature' ? color.light_yellow : '#F5F5F5',
              }]}>
                <Text style={[{fontSize:scale(9), fontFamily:'Kanit-Regular',
                  color: c.status === 'active' ? color.green :
                    c.status === 'pending_signature' ? '#FF9800' : color.textGray,
                  textTransform:'capitalize'}]}>
                  {c.status?.replace(/_/g,' ')}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  empty: {backgroundColor:color.white, borderRadius:14, padding:40, alignItems:'center', elevation:2},
  contractCard: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:10, elevation:2,
  },
  icon: {width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center'},
  statusChip: {paddingHorizontal:8, paddingVertical:3, borderRadius:8},
});

const Stack = createNativeStackNavigator();
export default function ContractsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="contracts-home"  component={ContractsList} />
      <Stack.Screen name="contract-detail" component={ContractDetailScreen} />
      <Stack.Screen name="create-contract" component={CreateContractScreen} />
      <Stack.Screen name="dispute"         component={DisputeScreen} />
    </Stack.Navigator>
  );
}
