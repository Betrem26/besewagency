/**
 * Feature 3: Reference System — Main entry point
 * 4-layer reference collection per the proposal:
 *  Layer 1: Family References
 *  Layer 2: Employer References
 *  Layer 3: Community References
 *  Layer 4: Peer References
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import FamilyReferenceForm from './FamilyReferenceForm';
import EmployerReferenceForm from './EmployerReferenceForm';
import CommunityReferenceForm from './CommunityReferenceForm';
import PeerReferenceForm from './PeerReferenceForm';

const LAYERS = [
  {
    key: 'family',
    label: 'Family',
    icon: 'home-heart',
    color: '#E91E63',
    pts: 5,
    scoreKey: 'family_refs_verified',
    desc: 'Parent, sibling or spouse',
  },
  {
    key: 'employer',
    label: 'Employer',
    icon: 'briefcase-account',
    color: '#3680E1',
    pts: 10,
    scoreKey: 'employer_refs_positive',
    desc: 'Min. 2 previous employers',
  },
  {
    key: 'community',
    label: 'Community',
    icon: 'account-group',
    color: '#9C27B0',
    pts: 3,
    scoreKey: 'community_ref_verified',
    desc: 'Kebele leader / trainer',
  },
  {
    key: 'peer',
    label: 'Peer',
    icon: 'account-multiple',
    color: '#4CAF50',
    pts: 2,
    scoreKey: 'peer_refs_verified',
    desc: 'Colleagues / other workers',
  },
];

export default function ReferenceSystem({navigation, route}) {
  const {candidateId, candidateName} = route?.params || {};
  const {getScore, loadScoreData, getScoreData} = useContext(TrustScoreContext);
  const [activeLayer, setActiveLayer] = useState(null);

  useEffect(() => {
    if (candidateId) loadScoreData(candidateId);
  }, [candidateId]);

  const {total, breakdown} = getScore(candidateId || 'demo');
  const scoreData = getScoreData(candidateId || 'demo');

  if (activeLayer) {
    return (
      <View style={{flex: 1}}>
        {activeLayer === 'family' && (
          <FamilyReferenceForm
            candidateId={candidateId}
            candidateName={candidateName}
            onBack={() => setActiveLayer(null)}
          />
        )}
        {activeLayer === 'employer' && (
          <EmployerReferenceForm
            candidateId={candidateId}
            candidateName={candidateName}
            onBack={() => setActiveLayer(null)}
          />
        )}
        {activeLayer === 'community' && (
          <CommunityReferenceForm
            candidateId={candidateId}
            candidateName={candidateName}
            onBack={() => setActiveLayer(null)}
          />
        )}
        {activeLayer === 'peer' && (
          <PeerReferenceForm
            candidateId={candidateId}
            candidateName={candidateName}
            onBack={() => setActiveLayer(null)}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TransparentNav
        back
        backLabel="back"
        title="references"
        rightBtns={<TrustScoreBadge score={total} size="sm" />}
      />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Score overview */}
        <View style={styles.scoreCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginBottom: 8}]}>
            Reference Score Progress
          </Text>
          <TrustScoreBar
            label="References"
            score={breakdown.references}
            maxScore={20}
            barColor="#9C27B0"
          />
          <View style={styles.totalRow}>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
              {breakdown.references} / 20 points earned
            </Text>
            <Text style={[textStyles.text_Bold, {fontSize: scale(11), color: '#9C27B0'}]}>
              {20 - breakdown.references} pts remaining
            </Text>
          </View>
        </View>

        {/* Info box */}
        <View style={styles.infoBox}>
          <MaterialCommunityIcons name="information-outline" size={18} color={color.primary} />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 8, color: color.textGray}]}>
            Adding verified references builds trust and increases the worker's score. Employer references carry the highest weight (10 pts).
          </Text>
        </View>

        {/* 4 Layer cards */}
        <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginBottom: 10, paddingHorizontal: 2}]}>
          Reference Layers
        </Text>

        {LAYERS.map(layer => {
          const done = !!scoreData[layer.scoreKey];
          return (
            <TouchableOpacity
              key={layer.key}
              style={[styles.layerCard, done && {borderLeftColor: layer.color, borderLeftWidth: 4}]}
              onPress={() => setActiveLayer(layer.key)}
              activeOpacity={0.85}>
              <View style={[styles.layerIcon, {backgroundColor: layer.color + '20'}]}>
                <MaterialCommunityIcons name={layer.icon} size={28} color={layer.color} />
              </View>
              <View style={styles.layerInfo}>
                <View style={styles.layerTitleRow}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
                    {layer.label} References
                  </Text>
                  <View style={[styles.ptsBadge, {backgroundColor: layer.color + '20'}]}>
                    <Text style={[{color: layer.color, fontSize: scale(11), fontFamily: 'Kanit-Regular'}]}>
                      +{layer.pts} pts
                    </Text>
                  </View>
                </View>
                <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                  {layer.desc}
                </Text>
                <View style={styles.statusRow}>
                  {done ? (
                    <>
                      <AntDesign name="checkcircle" size={13} color={color.green} />
                      <Text style={[{color: color.green, fontSize: scale(11), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
                        Verified
                      </Text>
                    </>
                  ) : (
                    <>
                      <AntDesign name="clockcircleo" size={13} color={color.outline} />
                      <Text style={[{color: color.textGray, fontSize: scale(11), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
                        Not added yet
                      </Text>
                    </>
                  )}
                </View>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={color.textGray} />
            </TouchableOpacity>
          );
        })}

        {/* AI detection note */}
        <View style={[styles.infoBox, {backgroundColor: '#FFF3E0', marginTop: 6}]}>
          <MaterialCommunityIcons name="robot-outline" size={18} color="#FF9800" />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 8, color: color.textGray}]}>
            AI-powered fake reference detection is active. Inconsistent or suspicious references will be flagged automatically.
          </Text>
        </View>

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  scoreCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    elevation: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: color.white_primary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  layerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    gap: 12,
  },
  layerIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerInfo: {flex: 1, gap: 3},
  layerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ptsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusRow: {flexDirection: 'row', alignItems: 'center', marginTop: 2},
});
