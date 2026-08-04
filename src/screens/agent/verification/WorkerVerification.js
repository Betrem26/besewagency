/**
 * Feature 2: Worker Verification — Main entry point
 * Shows two tabs: National ID Verification + Health Verification
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, ScrollView, StyleSheet, Text, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';

const TABS = ['id_verification', 'health_verification'];

export default function WorkerVerification({navigation, route}) {
  const {candidateId, candidateName, initialTab, hideTabs} = route?.params || {};
  const {getScore, loadScoreData} = useContext(TrustScoreContext);
  const [activeTab, setActiveTab] = useState(
    typeof initialTab === 'number'
      ? initialTab
      : initialTab === 'health'
      ? 1
      : 0
  );

  useEffect(() => {
    if (candidateId) loadScoreData(candidateId);
  }, [candidateId]);

  const {total} = getScore(candidateId || 'demo');
  const titleText = activeTab === 0 ? 'Identity Verification' : 'Health & Safety Verification';

  return (
    <View style={styles.container}>
      <TransparentNav
        back
        backLabel="back"
        title={titleText}
        rightBtns={
          <TrustScoreBadge score={total} size="sm" />
        }
      />

      {/* Content */}
      {activeTab === 0 ? (
        <IDVerificationTab
          candidateId={candidateId}
          candidateName={candidateName}
          navigation={navigation}
        />
      ) : (
        <HealthVerificationTab
          candidateId={candidateId}
          candidateName={candidateName}
          navigation={navigation}
        />
      )}
    </View>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/*  ID Verification Tab                                                        */
/* ─────────────────────────────────────────────────────────────────────────── */
import IDVerificationForm from './IDVerificationForm';
const IDVerificationTab = ({candidateId, candidateName, navigation}) => (
  <IDVerificationForm
    candidateId={candidateId}
    candidateName={candidateName}
    navigation={navigation}
  />
);

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Health Verification Tab                                                    */
/* ─────────────────────────────────────────────────────────────────────────── */
import HealthVerificationForm from './HealthVerificationForm';
const HealthVerificationTab = ({candidateId, candidateName, navigation}) => (
  <HealthVerificationForm
    candidateId={candidateId}
    candidateName={candidateName}
    navigation={navigation}
  />
);

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: color.light_primary,
    backgroundColor: color.white,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: color.primary,
  },
});
