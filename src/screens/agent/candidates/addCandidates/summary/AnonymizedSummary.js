/**
 * Step 5 (new): Anonymized Candidate Summary
 * Shows the agent what the household will SEE vs what remains HIDDEN
 * Agent confirms before submitting / proposing to household
 */
import React, {useContext} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TrustScoreBadge from '../../../../../components/TrustScore/TrustScoreBadge';
import TrustScoreBar from '../../../../../components/TrustScore/TrustScoreBar';
import {TrustScoreContext, getTrustTier} from '../../../../../Hooks/useContext/TrustScoreContext';

export default function AnonymizedSummary({candidateData}) {
  const {getScore} = useContext(TrustScoreContext);
  const candidateId = candidateData.temp_id || 'new_candidate';
  const {total, breakdown} = getScore(candidateId);
  const tier = getTrustTier(total);

  // Generate reference code (candidate stays anonymous)
  const refCode = `CAND-${(candidateData.first_name?.[0] || 'X').toUpperCase()}${
    (candidateData.last_name?.[0] || 'X').toUpperCase()}${
    Math.floor(Math.random()*900+100)}`;

  return (
    <View>

      {/* ── HOUSEHOLD SEES THIS ── */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AntDesign name="eye" size={18} color={color.green} />
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:color.green}]}>
            Household SEES This
          </Text>
        </View>

        {/* Anonymous profile card */}
        <View style={styles.anonCard}>
          <View style={styles.anonAvatar}>
            <MaterialCommunityIcons name="account-outline" size={36} color={color.primary} />
          </View>
          <View style={{flex:1, marginLeft:12}}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(15)}]}>
              Candidate {refCode}
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(12)}]}>
              Identity protected — managed by your agency
            </Text>
          </View>
          <TrustScoreBadge score={total} size="md" />
        </View>

        {/* What household sees */}
        <View style={styles.visibleInfo}>
          {[
            {icon:'star-circle-outline',        color:'#FFD700', label:'Trust Score',         val:`${total}/100 · ${tier.tier} Tier`},
            {icon:'briefcase-outline',          color:'#3680E1', label:'Experience',          val:candidateData.job_title || candidateData.job_catagory || 'Domestic Work'},
            {icon:'school-outline',             color:'#9C27B0', label:'Education',           val:candidateData.education_level?.name || 'Not specified'},
            {icon:'translate',                  color:'#FF9800', label:'Languages',           val:candidateData.languages || 'Amharic'},
            {icon:'card-account-details-outline',color:color.green,'label':'ID Verified',      val:candidateData.id_verified ? '✅ Verified' : '⏳ Pending'},
            {icon:'heart-pulse',                color:'#E91E63', label:'Health Status',       val:candidateData.medical_cert_valid ? '✅ Fit for Work' : '⏳ Pending'},
            {icon:'lungs',                      color:'#9C27B0', label:'TB Test',             val:candidateData.tb_test_negative ? '✅ Negative' : '⏳ Pending'},
          ].map((row,i) => (
            <View key={i} style={styles.visibleRow}>
              <MaterialCommunityIcons name={row.icon} size={16} color={row.color} />
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginLeft:8, width:100}]}>
                {row.label}
              </Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(12), flex:1}]}>
                {row.val}
              </Text>
            </View>
          ))}
        </View>

        {/* Score bars */}
        <View style={{marginTop:10, gap:6}}>
          <TrustScoreBar label="Identity Score" score={breakdown.identity}   maxScore={25} barColor="#3680E1" />
          <TrustScoreBar label="Health Score"   score={breakdown.health}     maxScore={15} barColor="#E91E63" />
          <TrustScoreBar label="References"     score={breakdown.references} maxScore={20} barColor="#9C27B0" />
          <TrustScoreBar label="Performance"    score={breakdown.performance}maxScore={25} barColor="#FF9800" />
          <TrustScoreBar label="Behavioral"     score={breakdown.behavioral} maxScore={15} barColor="#4CAF50" />
        </View>
      </View>

      {/* ── HOUSEHOLD NEVER SEES THIS ── */}
      <View style={[styles.section, {borderColor:color.red, borderWidth:1.5}]}>
        <View style={styles.sectionHead}>
          <AntDesign name="eye-invisible" size={18} color={color.red} />
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:color.red}]}>
            Hidden from Household
          </Text>
        </View>
        <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginBottom:10}]}>
          These details are only visible to your agency until an official contract is signed:
        </Text>
        {[
          {icon:'account',              label:'Full Name',      val:`${candidateData.first_name || ''} ${candidateData.last_name || ''}`.trim() || 'Not entered'},
          {icon:'phone',                label:'Phone Number',   val:candidateData.phone_number || 'Not entered'},
          {icon:'map-marker-outline',   label:'Home Address',   val:`${candidateData.city || ''}, ${candidateData.region || ''}`.trim() || 'Not entered'},
          {icon:'card-account-details', label:'ID Number',      val:candidateData.id_num ? `***${candidateData.id_num.slice(-4)}` : 'Not entered'},
          {icon:'image-outline',        label:'ID Photo',       val:candidateData.id_front_photo ? 'Uploaded (hidden)' : 'Not uploaded'},
        ].map((row,i) => (
          <View key={i} style={[styles.hiddenRow, i>0 && {borderTopWidth:1, borderColor:'#FFF0F0'}]}>
            <MaterialCommunityIcons name={row.icon} size={16} color={color.red} />
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginLeft:8, width:100}]}>
              {row.label}
            </Text>
            <Text style={[textStyles.text_regular, {fontSize:scale(12), flex:1, color:color.textGray}]}>
              {row.val}
            </Text>
            <View style={styles.lockIcon}>
              <AntDesign name="lock" size={12} color={color.red} />
            </View>
          </View>
        ))}
        <View style={styles.unlockNote}>
          <AntDesign name="infocirlceo" size={13} color={color.primary} />
          <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:6, color:color.textGray}]}>
            Worker's full identity is revealed ONLY after the household accepts the proposal and both parties sign the employment contract.
          </Text>
        </View>
      </View>

      {/* ── Reference code ── */}
      <View style={styles.refCard}>
        <MaterialCommunityIcons name="qrcode" size={22} color={color.primary} />
        <View style={{flex:1, marginLeft:10}}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>Candidate Reference Code</Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
            Use this code to track this candidate in all communications with the household
          </Text>
          <Text style={[textStyles.text_Bold, {fontSize:scale(18), color:color.primary, marginTop:4}]}>
            {refCode}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor:color.white, borderRadius:12, padding:14,
    marginBottom:12, borderWidth:1, borderColor:color.light_primary,
  },
  sectionHead: {flexDirection:'row', alignItems:'center', marginBottom:12},
  anonCard: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:'#F8F9FA', borderRadius:10, padding:12, marginBottom:12,
  },
  anonAvatar: {
    width:56, height:56, borderRadius:28,
    backgroundColor:color.light_primary, alignItems:'center', justifyContent:'center',
  },
  visibleInfo: {gap:2},
  visibleRow: {
    flexDirection:'row', alignItems:'center', paddingVertical:7,
    borderBottomWidth:1, borderColor:'#F4F6FB',
  },
  hiddenRow: {
    flexDirection:'row', alignItems:'center', paddingVertical:8,
  },
  lockIcon: {
    backgroundColor:color.light_red, borderRadius:6,
    paddingHorizontal:5, paddingVertical:2,
  },
  unlockNote: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:'#FFF8E1', borderRadius:8, padding:10, marginTop:10,
  },
  refCard: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white_primary, borderRadius:12, padding:14, marginBottom:12,
  },
});
