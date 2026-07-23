import React, {useContext, useState} from 'react';
import {Alert, Image, Text, TouchableOpacity, View, StyleSheet} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {TrustScoreContext} from '../../Hooks/useContext/TrustScoreContext';
import Button from '../Button/Button';
import TrustScoreBadge from '../TrustScore/TrustScoreBadge';
import {useNavigation} from '@react-navigation/native';

function CandidateCard({showRequest, Transfer, edit, items}) {
  const {translate} = useContext(PreferenceContext);
  const {getScore} = useContext(TrustScoreContext);
  const navigation = useNavigation();
  const [showDetails, setshowDetails] = useState(false);

  return (
    <View>
      {items && items.map((item, idx) => {
        const candidateId = item._id || item.id || `candidate_${idx}`;
        const {total} = getScore(candidateId);

        return (
          <View key={idx} style={styles.card}>
            {/* ── Header row ── */}
            <TouchableOpacity
              onPress={() => setshowDetails(!showDetails)}
              style={styles.headerRow}>
              <View style={styles.leftInfo}>
                <View style={styles.avatarRow}>
                  <Image
                    style={styles.avatar}
                    source={
                      item.photo
                        ? {uri: item.photo}
                        : require('../../assets/images/profile10.png')
                    }
                  />
                  <View style={{paddingLeft: 10, flex: 1}}>
                    <Text style={[textStyles.text_regular, {color: color.blue_black, fontSize: scale(15)}]}>
                      {item.first_name} {item.last_name}
                    </Text>
                    <Text style={[textStyles.text_regular, {color: color.textGray, fontSize: scale(12)}]}>
                      {item.education || item.job_category || ''}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>
                      {item.phone_number || ''}
                    </Text>
                  </View>
                </View>
                <Text style={[textStyles.text_regular_gray, {fontSize: scale(10), marginTop: 3}]}>
                  Added Oct 21/2023
                </Text>
              </View>

              {/* Trust Score Badge */}
              {showDetails ? (
                <FontAwesome name="angle-up" size={28} color={color.textGray} />
              ) : (
                <TrustScoreBadge score={total} size="sm" />
              )}
            </TouchableOpacity>

            {/* ── Expanded details ── */}
            {showDetails && (
              <View style={styles.detailsWrap}>
                {/* Trust score progress strip */}
                <TouchableOpacity
                  style={styles.trustBar}
                  onPress={() => navigation.navigate('trust-score', {candidateId, candidateName: `${item.first_name} ${item.last_name}`})}>
                  <View style={styles.trustBarFill}>
                    <View style={[styles.trustBarInner, {width: `${total}%`,
                      backgroundColor: total >= 85 ? '#FFD700' : total >= 70 ? '#A8A9AD' : total >= 55 ? '#CD7F32' : color.red}]} />
                  </View>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(11), color: color.primary, marginLeft: 8}]}>
                    {total}/100
                  </Text>
                  <AntDesign name="arrowright" size={13} color={color.primary} style={{marginLeft: 4}} />
                </TouchableOpacity>

                {/* Feature action buttons — 2 rows of 3 */}
                <View style={styles.featureBtns}>
                  {[
                    {label:'Trust Score',    icon:'shield-star-outline',      color:'#3680E1', route:'trust-score'},
                    {label:'Verify ID',      icon:'card-account-details',     color:'#9C27B0', route:'worker-verification'},
                    {label:'Health Docs',    icon:'heart-pulse',              color:'#E91E63', route:'health-verification'},
                    {label:'References',     icon:'account-multiple-check',   color:'#FF9800', route:'references'},
                    {label:'Ratings',        icon:'star-circle-outline',      color:'#4CAF50', route:'feedback-history'},
                    {label:'Contract',       icon:'file-sign',                color:'#673AB7', route:'create-contract'},
                  ].map((btn, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.featureBtn}
                      onPress={() => navigation.navigate(btn.route, {
                        candidateId,
                        candidateName: `${item.first_name} ${item.last_name}`,
                        workerId: candidateId,
                        workerName: `${item.first_name} ${item.last_name}`,
                      })}>
                      <View style={[styles.featureIcon, {backgroundColor: btn.color + '18'}]}>
                        <MaterialCommunityIcons name={btn.icon} size={20} color={btn.color} />
                      </View>
                      <Text style={[{fontSize: scale(9), color: color.textGray,
                        fontFamily: 'Kanit-Regular', marginTop: 3, textAlign: 'center'}]}>
                        {btn.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Original action buttons */}
                <View style={styles.actionRow}>
                  <View style={{flex: 1}}>
                    <Button borderRadius={30} btnBG={color.light_pink}
                      label={'Transfer'} height={36} onPress={Transfer} />
                  </View>
                  <View style={{flex: 1}}>
                    <Button borderRadius={30} btnBG={color.light_pink}
                      label={'show_request'} height={36} onPress={showRequest} />
                  </View>
                  <View style={{flex: 1}}>
                    <Button borderRadius={30} btnBG={'transparent'}
                      label={'edit'} height={36} onPress={edit} />
                  </View>
                </View>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.white,
    borderRadius: scale(14),
    padding: 12,
    marginVertical: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftInfo: {flex: 1},
  avatarRow: {flexDirection: 'row', alignItems: 'center'},
  avatar: {width: scale(48), height: scale(48), borderRadius: scale(24)},
  detailsWrap: {marginTop: 10, borderTopWidth: 1, borderColor: color.light_primary, paddingTop: 10},
  trustBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.white_primary, borderRadius: 20, padding: 8, marginBottom: 10,
  },
  trustBarFill: {
    flex: 1, height: 6, backgroundColor: color.outline, borderRadius: 10, overflow: 'hidden',
  },
  trustBarInner: {height: '100%', borderRadius: 10},
  featureBtns: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10,
  },
  featureBtn: {
    width: '30%', alignItems: 'center', paddingVertical: 8,
    backgroundColor: '#F8F9FA', borderRadius: 10, borderWidth: 1, borderColor: color.outline,
  },
  featureIcon: {
    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },
  actionRow: {flexDirection: 'row', gap: 6},
});

export default CandidateCard;
