/**
 * Household Profile Screen
 * Shows household account info, settings, edit options and logout
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

const ACCOUNT_TYPE_LABEL = {
  1: 'Agency',
  2: 'Broker',
  3: 'BPO',
  4: 'Household',
};

export default function HouseholdProfile({navigation}) {
  const {userInfo, logout, setUserInfo} = useContext(AuthContext);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    name:    userInfo?.agency_name || 'Demo Household',
    phone:   userInfo?.phone_number || '',
    region:  userInfo?.region || '',
    city:    userInfo?.city || '',
    email:   userInfo?.email || '',
  });
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      {text:'Cancel', style:'cancel'},
      {text:'Log Out', style:'destructive', onPress:() => logout()},
    ]);
  };

  const handleSave = () => {
    setIsEditing(false);
    setModal({visible:true, fail:false, title:'Profile Updated', message:'Your profile has been updated successfully.'});
  };

  const INFO_ROWS = [
    {icon:'account-outline',       label:'Name',          val: form.name},
    {icon:'email-outline',         label:'Email',         val: form.email || 'Not set'},
    {icon:'phone-outline',         label:'Phone',         val: form.phone || 'Not set'},
    {icon:'map-marker-outline',    label:'Region',        val: form.region || 'Not set'},
    {icon:'city-variant-outline',  label:'City',          val: form.city || 'Not set'},
    {icon:'account-circle-outline',  label:'Account Type',  val: ACCOUNT_TYPE_LABEL[userInfo?.account_type] || 'Household'},
  ];

  const MENU_ITEMS = [
    {icon:'clipboard-list-outline',   label:'My Job Requests',   color:'#9C27B0', route:'request-tracker'},
    {icon:'file-document-outline',    label:'My Contracts',      color:'#4CAF50', route:'household-contracts'},
    {icon:'cash-multiple',            label:'Payments',          color:'#FF9800', route:'household-payments'},
    {icon:'star-circle-outline',      label:'Rate a Worker',     color:'#E91E63', route:'household-rating'},
    {icon:'alert-circle-outline',     label:'Report a Dispute',  color:'#F44336', route:'dispute'},
    {icon:'shield-lock-outline',      label:'Privacy Policy',    color:'#607D8B', route:null},
    {icon:'help-circle-outline',      label:'Help & Support',    color:'#00BCD4', route:null},
  ];

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="my_profile" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* ── Avatar card ── */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarCircle}>
            <MaterialCommunityIcons name="home-heart" size={52} color={color.primary} />
          </View>
          <Text style={[textStyles.text_Bold, {fontSize:scale(20), marginTop:10}]}>
            {form.name}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(12)}]}>
            {form.email || 'Household Account'}
          </Text>
          <View style={styles.typeBadge}>
            <MaterialCommunityIcons name="home-account" size={13} color={color.primary} />
            <Text style={[{color:color.primary, fontSize:scale(11),
              fontFamily:'Kanit-Regular', marginLeft:4}]}>
              Household · Powered by Licensed Agencies
            </Text>
          </View>
        </View>

        {/* ── Account info / Edit ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>Account Information</Text>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setIsEditing(p => !p)}>
              <MaterialCommunityIcons
                name={isEditing ? 'close' : 'pencil-outline'}
                size={18} color={color.primary}
              />
              <Text style={[{color:color.primary, fontSize:scale(12),
                fontFamily:'Kanit-Regular', marginLeft:4}]}>
                {isEditing ? 'Cancel' : 'Edit'}
              </Text>
            </TouchableOpacity>
          </View>

          {isEditing ? (
            // Edit mode
            <View style={{gap:4}}>
              {[
                {key:'name',   label:'Household Name', keyboard:'default'},
                {key:'phone',  label:'Phone Number',   keyboard:'phone-pad'},
                {key:'region', label:'Region',         keyboard:'default'},
                {key:'city',   label:'City',           keyboard:'default'},
              ].map((field, i) => (
                <View key={i} style={{marginBottom:6}}>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginBottom:3, textTransform:'capitalize'}]}>
                    {field.label}
                  </Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      style={[textStyles.text_regular, {flex:1, fontSize:scale(13)}]}
                      value={form[field.key]}
                      onChangeText={v => setForm(p => ({...p, [field.key]: v}))}
                      keyboardType={field.keyboard}
                      placeholder={`Enter ${field.label}`}
                      placeholderTextColor={color.outline}
                    />
                  </View>
                </View>
              ))}
              <View style={{marginTop:8}}>
                <Button theme="primary" label="save_changes" onPress={handleSave} />
              </View>
            </View>
          ) : (
            // View mode
            INFO_ROWS.map((row, i) => (
              <View key={i} style={[styles.infoRow,
                i < INFO_ROWS.length-1 && {borderBottomWidth:1, borderColor:'#F4F6FB'}]}>
                <View style={[styles.infoIcon, {backgroundColor: color.white_primary}]}>
                  <MaterialCommunityIcons name={row.icon} size={18} color={color.primary} />
                </View>
                <View style={{flex:1, marginLeft:12}}>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>{row.label}</Text>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{row.val}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* ── Quick navigation menu ── */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
            Quick Access
          </Text>
          {MENU_ITEMS.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.menuRow,
                i < MENU_ITEMS.length-1 && {borderBottomWidth:1, borderColor:'#F4F6FB'}]}
              onPress={() => item.route ? navigation.navigate(item.route) : null}
              activeOpacity={item.route ? 0.7 : 1}>
              <View style={[styles.menuIcon, {backgroundColor: item.color + '18'}]}>
                <MaterialCommunityIcons name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={[textStyles.text_regular, {flex:1, fontSize:scale(14), marginLeft:12}]}>
                {item.label}
              </Text>
              {item.route && <AntDesign name="right" size={13} color={color.textGray} />}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Platform info ── */}
        <View style={styles.platformCard}>
          <MaterialCommunityIcons name="shield-check-outline" size={18} color={color.primary} />
          <View style={{flex:1, marginLeft:10}}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>Besew Platform</Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
              Ethiopian Household Worker Platform · Powered by Licensed Agencies
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(10), marginTop:3}]}>
              Version 1.0.0
            </Text>
          </View>
        </View>

        {/* ── Logout ── */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={color.red} />
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), color:color.red, marginLeft:10}]}>
            Log Out
          </Text>
        </TouchableOpacity>

        <View style={{height:30}} />
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  scroll:    {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  avatarCard: {
    backgroundColor:color.white, borderRadius:16, padding:20,
    alignItems:'center', marginBottom:14, elevation:2,
  },
  avatarCircle: {
    width:90, height:90, borderRadius:45,
    backgroundColor:color.white_primary,
    alignItems:'center', justifyContent:'center',
    borderWidth:2, borderColor:color.light_primary,
  },
  typeBadge: {
    flexDirection:'row', alignItems:'center',
    marginTop:8, backgroundColor:color.white_primary,
    borderRadius:12, paddingHorizontal:10, paddingVertical:4,
  },
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:14, elevation:2},
  cardHeader: {
    flexDirection:'row', justifyContent:'space-between',
    alignItems:'center', marginBottom:12,
  },
  editBtn: {flexDirection:'row', alignItems:'center'},
  infoRow: {flexDirection:'row', alignItems:'center', paddingVertical:10},
  infoIcon: {width:36, height:36, borderRadius:18, alignItems:'center', justifyContent:'center'},
  inputBox: {
    borderWidth:1.5, borderColor:color.outline,
    borderRadius:10, paddingHorizontal:12, paddingVertical:8,
  },
  menuRow: {flexDirection:'row', alignItems:'center', paddingVertical:12},
  menuIcon: {width:38, height:38, borderRadius:19, alignItems:'center', justifyContent:'center'},
  platformCard: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:14, elevation:2,
  },
  logoutBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center',
    backgroundColor:color.white, borderRadius:14, padding:16,
    elevation:2, borderWidth:1.5, borderColor:color.red,
  },
});
