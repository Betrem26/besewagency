import React, {useContext} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

export default function BrokerProfile({navigation}) {
  const {userInfo, logout} = useContext(AuthContext);
  const name = userInfo?.agency_name || 'Demo Broker';

  const handleLogout = () => Alert.alert('Log Out','Are you sure?',[
    {text:'Cancel',style:'cancel'},
    {text:'Log Out',style:'destructive',onPress:()=>logout()},
  ]);

  const MENU = [
    {icon:'clipboard-list-outline',  label:'My Job Requests',    color:'#3680E1', route:'broker-requests'},
    {icon:'account-group-outline',   label:'My Candidates',      color:'#9C27B0', route:'broker-candidates'},
    {icon:'cash-check',              label:'Commissions',        color:'#4CAF50', route:'broker-commissions'},
    {icon:'file-document-outline',   label:'Contracts',          color:'#FF9800', route:'broker-contracts'},
    {icon:'bell-outline',            label:'Notifications',      color:'#00BCD4', route:null},
    {icon:'shield-lock-outline',     label:'Broker License Info',color:'#607D8B', route:null},
    {icon:'help-circle-outline',     label:'Help & Support',     color:'#9E9E9E', route:null},
  ];

  return (
    <View style={{flex:1,backgroundColor:color.white}}>
      <TransparentNav back={false} title="my_profile"/>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.avatarCard}>
          <View style={s.avatar}>
            <MaterialCommunityIcons name="briefcase-account" size={52} color={color.primary}/>
          </View>
          <Text style={[textStyles.text_Bold,{fontSize:scale(20),marginTop:10}]}>{name}</Text>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(12)}]}>
            {userInfo?.email||'broker@besewonline.com'}
          </Text>
          <View style={s.badge}>
            <MaterialCommunityIcons name="shield-check-outline" size={13} color={color.green}/>
            <Text style={[{color:color.green,fontSize:scale(11),fontFamily:'Kanit-Regular',marginLeft:4}]}>
              Licensed Domestic Worker Broker
            </Text>
          </View>
        </View>

        {/* License info */}
        <View style={[s.card,{borderLeftWidth:4,borderLeftColor:color.primary}]}>
          <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:8}]}>Broker License</Text>
          {[['License Type','Licensed Employment Broker'],
            ['Platform Fee','10% commission (first month per placement)'],
            ['Households Served','250,000+ by Year 5 (platform target)'],
            ['Placement Time','3–7 days (vs 15–30 days manual)'],
          ].map(([l,v],i)=>(
            <View key={i} style={s.row}>
              <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),flex:1}]}>{l}</Text>
              <Text style={[textStyles.text_regular,{fontSize:scale(12),flex:1,textAlign:'right'}]}>{v}</Text>
            </View>
          ))}
        </View>

        <View style={s.card}>
          {MENU.map((item,i)=>(
            <TouchableOpacity key={i}
              style={[s.menuRow, i<MENU.length-1&&{borderBottomWidth:1,borderColor:'#F4F6FB'}]}
              onPress={()=>item.route?navigation.navigate(item.route):null}>
              <View style={[s.menuIcon,{backgroundColor:item.color+'18'}]}>
                <MaterialCommunityIcons name={item.icon} size={20} color={item.color}/>
              </View>
              <Text style={[textStyles.text_regular,{flex:1,fontSize:scale(14),marginLeft:12}]}>{item.label}</Text>
              {item.route && <AntDesign name="right" size={13} color={color.textGray}/>}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={color.red}/>
          <Text style={[textStyles.text_Bold,{fontSize:scale(14),color:color.red,marginLeft:10}]}>Log Out</Text>
        </TouchableOpacity>
        <View style={{height:30}}/>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  scroll:    {padding:16,paddingBottom:40,backgroundColor:'#F4F6FB'},
  avatarCard:{backgroundColor:color.white,borderRadius:16,padding:20,alignItems:'center',marginBottom:14,elevation:2},
  avatar:    {width:90,height:90,borderRadius:45,backgroundColor:color.white_primary,
    alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:color.light_primary},
  badge:     {flexDirection:'row',alignItems:'center',marginTop:8,backgroundColor:color.light_green,
    borderRadius:12,paddingHorizontal:10,paddingVertical:4},
  card:      {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:14,elevation:2},
  row:       {flexDirection:'row',paddingVertical:5,borderBottomWidth:1,borderColor:'#F4F6FB'},
  menuRow:   {flexDirection:'row',alignItems:'center',paddingVertical:12},
  menuIcon:  {width:38,height:38,borderRadius:19,alignItems:'center',justifyContent:'center'},
  logoutBtn: {flexDirection:'row',alignItems:'center',justifyContent:'center',backgroundColor:color.white,
    borderRadius:14,padding:16,elevation:2,borderWidth:1.5,borderColor:color.red},
});
