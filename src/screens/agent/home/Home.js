import React, {useContext, useState, useEffect} from 'react';
import {View, StyleSheet} from 'react-native';
import TopNavigationBar from '../../../components/TopNavigation/TopNavigationBar';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import {PartyContext}      from '../../../Hooks/useContext/PartyContext';
import {AuthContext}       from '../../../Hooks/useContext/AuthContext';
import Dashboard  from './homeComponents/DashBoard';
import Employees  from './homeComponents/Employees';
import Companies  from './homeComponents/Companies';
import FloatingLanguageButton from '../../../components/FloatingLanguageButton';

function Home({navigation}) {
  const {translate}  = useContext(PreferenceContext);
  const {partyProfile, companyProfile, getMyPartyProfile, getMyCompany} = useContext(PartyContext);
  const {userInfo}   = useContext(AuthContext);
  const [filter, setFilter] = useState('overview');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (mounted) {
        try { await getMyPartyProfile(); } catch(_) {}
        try { await getMyCompany(); } catch(_) {}
      }
    };
    load();
    return () => { mounted = false; };
  }, []); // empty deps — run once on mount

  // Build AccountInfo from Party Service data, fallback to userInfo
  const AccountInfo = {
    account_type:   {id:1, name: partyProfile?.partyType || 'agency'},
    agency_name:    companyProfile?.name || partyProfile?.name || userInfo?.agency_name || 'Agency',
    phone_number:   partyProfile?.phoneNumber || userInfo?.phone_number || '',
    region:         companyProfile?.region    || partyProfile?.region   || 'Addis Ababa',
    city:           companyProfile?.city      || partyProfile?.city     || 'Addis Ababa',
    email:          userInfo?.email || '',
    logo:           companyProfile?.logo || partyProfile?.profilePicture || null,
    employees:      [],
  };
      
  return (
    <View style={[{flex: 1, backgroundColor: color.white}]}>
      <TopNavigationBar />
      <View style={[{backgroundColor: color.white, flex: 1}]}>

        <TopFilterMenu
          items={['overview', 'companies', 'employees']}
          onSelect={val => setFilter(val)}
          background={color.primary}
          theme={'primary'}
        />
        {/* <ScrollView contentContainerStyle={[{backgroundColor:'red'}]}> */}
        <View style={[{paddingHorizontal: filter === 'overview' ? 20 : 10, flex: 1}]}>
          {filter && filter == 'overview' ? (
            <Dashboard navigation={navigation} AccountInfo={AccountInfo}/>
          ) : null}
          {filter && filter == 'companies' ? <Companies navigation={navigation}/> : null}

          {filter && filter == 'employees' ? <Employees navigation={navigation}/> : null}
        </View>
        {/* </ScrollView> */}
      </View>
      <FloatingLanguageButton />
    </View>
  );
}

export default Home;
