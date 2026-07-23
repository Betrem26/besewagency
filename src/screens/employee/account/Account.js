import React, {useContext} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TopNavigationBar from '../../../components/TopNavigation/TopNavigationBar';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

const MENU_ITEMS = [
  {icon:'account-edit-outline',    label:'Edit Profile',        color:'#3680E1'},
  {icon:'bell-outline',            label:'Notifications',       color:'#FF9800'},
  {icon:'translate',               label:'Language',            color:'#9C27B0'},
  {icon:'shield-lock-outline',     label:'Privacy & Security',  color:'#4CAF50'},
  {icon:'help-circle-outline',     label:'Help & Support',      color:'#00BCD4'},
  {icon:'file-document-outline',   label:'Terms & Conditions',  color:'#607D8B'},
];

function Account() {
  const {logout, userInfo} = useContext(AuthContext);

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Log Out', style: 'destructive', onPress: () => logout()},
      ],
    );
  };

  return (
    <View style={styles.container}>
      <TopNavigationBar employee />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <MaterialCommunityIcons name="account" size={44} color={color.primary} />
          </View>
          <Text style={[textStyles.text_Bold, {fontSize: scale(18), marginTop: 8}]}>
            {userInfo?.agency_name || userInfo?.name || 'Employee'}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            {userInfo?.email || ''}
          </Text>
          <View style={styles.typeBadge}>
            <Text style={[{color: color.primary, fontSize: scale(11), fontFamily: 'Kanit-Regular'}]}>
              Job Seeker
            </Text>
          </View>
        </View>

        {/* Menu items */}
        <View style={styles.menuCard}>
          {MENU_ITEMS.map((item, i) => (
            <TouchableOpacity key={i} style={[styles.menuRow,
              i < MENU_ITEMS.length - 1 && {borderBottomWidth: 1, borderColor: '#F4F6FB'}]}>
              <View style={[styles.menuIcon, {backgroundColor: item.color + '18'}]}>
                <MaterialCommunityIcons name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={[textStyles.text_regular, {flex: 1, fontSize: scale(14), marginLeft: 12}]}>
                {item.label}
              </Text>
              <AntDesign name="right" size={14} color={color.textGray} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={color.red} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), color: color.red, marginLeft: 10}]}>
            Log Out
          </Text>
        </TouchableOpacity>

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F4F6FB'},
  scroll:    {padding: 16, paddingBottom: 40},
  profileCard: {
    backgroundColor: color.white, borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 14, elevation: 2,
  },
  avatarCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: color.white_primary,
    alignItems: 'center', justifyContent: 'center',
  },
  typeBadge: {
    marginTop: 6, paddingHorizontal: 12, paddingVertical: 4,
    backgroundColor: color.white_primary, borderRadius: 12,
  },
  menuCard: {
    backgroundColor: color.white, borderRadius: 14, marginBottom: 14, elevation: 2,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
  },
  menuIcon: {
    width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center',
  },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.white, borderRadius: 14, padding: 16,
    elevation: 2, borderWidth: 1.5, borderColor: color.red,
  },
});

export default Account;
