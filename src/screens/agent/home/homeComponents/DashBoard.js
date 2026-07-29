import React, {useContext, useState} from 'react';
import {
  View,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import TopNavigationBar from '../../../../components/TopNavigation/TopNavigationBar';
import {color, textStyles} from '../../../../styles/Styles';
import PercentData from '../../../../components/PercentBar/PercentData';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';

const screenWidth = Dimensions.get('window').width;

const FEATURE_TILES = [
  // ── Agency-level operations ──────────────────────────────────────────
  // These routes exist in Jobs/Candidates/Match/Commissions stacks
  // Navigation from Dashboard (inside HomeStack) uses parent tab navigator
  {label:'Post Job',     icon:'briefcase-plus-outline',  color:'#3680E1', bg:'#E3F2FD', route:'postjob',           tab:'Jobs'},
  {label:'Candidates',   icon:'account-group-outline',   color:'#9C27B0', bg:'#F3E5F5', route:'candidates-screen', tab:'Candidates'},
  {label:'Match',        icon:'compare-horizontal',      color:'#FF9800', bg:'#FFF3E0', route:'match-screen',      tab:'Match'},
  {label:'Commissions',  icon:'cash-multiple',           color:'#4CAF50', bg:'#E8F5E9', route:'commission-screen', tab:'Commisions'},
  {label:'Reports',      icon:'chart-bar',               color:'#E91E63', bg:'#FCE4EC', route:'reports',           tab:null},
  {label:'Jobs',         icon:'briefcase-outline',       color:'#607D8B', bg:'#ECEFF1', route:'job-screen',        tab:'Jobs'},
];

function Dashboard({navigation, AccountInfo}) {
  const width = Dimensions.get('window').width;
  const {translate} = useContext(PreferenceContext);

  return (
    <View>
      <ScrollView contentContainerStyle={{}}>

        {/* ── New Feature Tiles ── */}
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="lightning-bolt" size={18} color={color.primary} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 6, color: color.primary}]}>
            Platform Features
          </Text>
        </View>
        <View style={styles.tilesGrid}>
          {FEATURE_TILES.map((tile, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.tile, {backgroundColor: tile.bg}]}
              onPress={() => navigation.navigate(tile.route, tile.params)}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name={tile.icon} size={26} color={tile.color} />
              <Text style={[{fontSize: scale(10), color: tile.color,
                fontFamily: 'Kanit-Regular', marginTop: 5, textAlign: 'center'}]}>
                {tile.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Existing stats ── */}
        <View style={[{width:'100%', flexDirection:'row', gap:10, paddingVertical:5}]}>
          <TouchableOpacity
            onPress={() => navigation.navigate('manage-employees', {AccountInfo})}
            style={[styles.percentData, {width: width / 4, justifyContent: 'flex-end'}]}>
            <Text style={[textStyles.text_regular, {fontSize: scale(25)}]}>50</Text>
            <Text style={[textStyles.text_regular, {textTransform:'capitalize', fontSize:scale(12)}]}>
              {translate('employees')}
            </Text>
          </TouchableOpacity>
          <View style={[styles.percentData, {width: width / 1.5 - 20}]}>
            <PercentData
              title={'scheduled'} filter={true}
              data={[
                {title:'today',      amount:12, color:'#00A36C'},
                {title:'this_week',  amount:19, color:'#FFC300'},
                {title:'this_month', amount:22, color:'#ECA4F8'},
              ]}
            />
          </View>
        </View>
        <View style={[styles.percentData]}>
          <PercentData
            title={'jobs'}
            data={[
              {title:'verified',          amount:19, color:'#FFC300'},
              {title:'scheduled',         amount:12, color:'#00A36C'},
              {title:'unverified',        amount:22, color:'#ECA4F8'},
              {title:'transfer_requests', amount:16, color:'#36A7F8'},
              {title:'new_added_jobs',    amount:22, color:'#014E85'},
            ]}
          />
        </View>
        <View style={[styles.percentData]}>
          <PercentData
            title={'candidates'}
            data={[
              {title:'applied',     amount:12, color:'#00A36C'},
              {title:'selected',    amount:19, color:'#FFC300'},
              {title:'matched',     amount:22, color:'#ECA4F8'},
              {title:'interviewed', amount:16, color:'#36A7F8'},
              {title:'employed',    amount:22, color:'#014E85'},
            ]}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 10, marginBottom: 8,
  },
  tilesGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14,
  },
  tile: {
    width: (screenWidth - 60) / 4,
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)',
  },
  percentData: {
    backgroundColor: color.light_primary,
    padding: 10, borderRadius: scale(10), marginVertical: 5,
  },
});

export default Dashboard;