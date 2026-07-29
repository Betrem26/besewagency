/**
 * Step 6 — Review & Trust Score Preview
 * Shows anonymized summary (what household will see) + full details
 */
import React, {useContext} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TrustScoreBar  from '../../../../../components/TrustScore/TrustScoreBar';
import TrustScoreBadge from '../../../../../components/TrustScore/TrustScoreBadge';
import {calculateTrustScore, getTrustTier} from '../../../../../Hooks/useContext/TrustScoreContext';

export default function Step6Review({candidate}) {
  // Calculate projected trust score — use API-verified flag if available
  const scoreData = {
    national_id_verified:
      candidate.national_id_api_valid === true ||
      (!!candidate.id_num && !!candidate.id_front_photo),
    biometric_matched:      !!candidate.id_front_photo && !!candidate.photo,
    address_verified:       !!candidate.woreda && !!candidate.kebele,
    criminal_record_clean:  candidate.criminal_record_clean,
    medical_cert_valid:     !!candidate.medical_cert_photo && candidate.health_status?.name==='Fit for Work',
    tb_test_negative:       candidate.tb_result?.name==='Negative',
    additional_tests_done:  candidate.hiv_tested?.name==='Yes',
    first_aid_certified:    !!candidate.first_aid_cert_photo,
    family_refs_verified:   (candidate.family_refs||[]).filter(r=>r.full_name).length >= 1,
    employer_refs_positive: (candidate.employer_refs||[]).filter(r=>r.would_rehire?.name==='Yes').length >= 2,
    community_ref_verified: false,
    peer_refs_verified:     false,
    avg_rating:0, completion_rate:0, punctuality_score:0, reliability_score:0,
    no_disputes:true, positive_feedback_ratio:0,
    training_completed:false, platform_engagement:1,
  };
  const {total, breakdown} = calculateTrustScore(scoreData);
  const tier = getTrustTier(total);

  const CheckRow = ({label, done}) => (
    <View style={s.checkRow}>
      <AntDesign name={done?'checkcircle':'clockcircleo'} size={13}
        color={done?color.green:color.outline}/>
      <Text style={[textStyles.text_regular,{fontSize:scale(12),marginLeft:6,
        color:done?color.textBlack:color.textGray}]}>{label}</Text>
    </View>
  );

  return (
    <View>
      {/* Trust score preview */}
      <View style={[s.card, {borderTopWidth:3, borderTopColor:tier.color}]}>
        <View style={s.scoreHeader}>
          <View style={{flex:1}}>
            <Text style={[textStyles.text_Bold,{fontSize:scale(15)}]}>
              {candidate.first_name} {candidate.last_name}
            </Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(12)}]}>
              {candidate.job_category?.name || 'Domestic Worker'}
            </Text>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
              {candidate.experience_level?.name} · {candidate.region}
            </Text>
          </View>
          <TrustScoreBadge score={total} size="lg"/>
        </View>
        <TrustScoreBar label="Identity (25)"    score={breakdown.identity}   maxScore={25} barColor="#3680E1"/>
        <TrustScoreBar label="Health (15)"       score={breakdown.health}     maxScore={15} barColor="#E91E63"/>
        <TrustScoreBar label="References (20)"   score={breakdown.references} maxScore={20} barColor="#9C27B0"/>
        <TrustScoreBar label="Performance (25)"  score={breakdown.performance}maxScore={25} barColor="#FF9800"/>
        <TrustScoreBar label="Behavioral (15)"   score={breakdown.behavioral} maxScore={15} barColor="#4CAF50"/>
      </View>

      {/* Anonymized view — what household sees */}
      <View style={[s.card, {borderLeftWidth:4, borderLeftColor:'#FF9800'}]}>
        <View style={s.head}>
          <MaterialCommunityIcons name="eye-off-outline" size={18} color="#FF9800"/>
          <Text style={[textStyles.text_Bold,{fontSize:scale(13),marginLeft:8,color:'#FF9800'}]}>
            Anonymized Proposal Preview (Household View)
          </Text>
        </View>
        <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginBottom:10}]}>
          This is what the household will see — NO personal details shown:
        </Text>
        {[
          {label:'Reference Code',      val:`CAND-${candidate.id_num?.slice(-4)||'XXXX'}`},
          {label:'Trust Score',         val:`${total}/100 (${tier.tier})`},
          {label:'Experience',          val:candidate.experience_level?.name||'—'},
          {label:'Skills',              val:(candidate.domestic_skills||[]).join(', ')||'—'},
          {label:'Languages',           val:(candidate.languages||[]).join(', ')||'—'},
          {label:'ID Verified',         val:scoreData.national_id_verified ? (candidate.national_id_api_valid ? '✅ API Verified' : '✅ Yes') : '⏳ Pending'},
          {label:'Health Verified',     val:scoreData.medical_cert_valid?'✅ Yes':'⏳ Pending'},
          {label:'TB Tested',           val:scoreData.tb_test_negative?'✅ Negative':'⏳ Pending'},
        ].map(({label,val},i)=>(
          <View key={i} style={s.detailRow}>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(12),flex:1}]}>{label}</Text>
            <Text style={[textStyles.text_Bold,{fontSize:scale(12)}]}>{val}</Text>
          </View>
        ))}
        <View style={s.hiddenBox}>
          <MaterialCommunityIcons name="lock-outline" size={14} color={color.red}/>
          <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:6,color:color.red}]}>
            Hidden from household: Full name, phone number, address, ID number, photo
          </Text>
        </View>
      </View>

      {/* Verification checklist */}
      <View style={s.card}>
        <Text style={[textStyles.text_Bold,{fontSize:scale(14),marginBottom:10}]}>
          Verification Checklist
        </Text>
        <CheckRow label="Personal info complete"        done={!!candidate.first_name && !!candidate.phone_number}/>
        <CheckRow label="National ID uploaded"          done={!!candidate.id_front_photo}/>
        <CheckRow label="Medical certificate uploaded"  done={!!candidate.medical_cert_photo}/>
        <CheckRow label="TB test result recorded"       done={!!candidate.tb_result}/>
        <CheckRow label="Family reference added"        done={(candidate.family_refs||[]).length>0 && !!candidate.family_refs[0]?.full_name}/>
        <CheckRow label="Employer references (min 2)"  done={(candidate.employer_refs||[]).filter(r=>r.name).length>=2}/>
        <CheckRow label="Job category selected"        done={!!candidate.job_category}/>
        <CheckRow label="Skills selected"              done={(candidate.domestic_skills||[]).length>0}/>
      </View>

      <View style={s.legalNote}>
        <MaterialCommunityIcons name="gavel" size={16} color={color.primary}/>
        <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:8,color:color.textGray}]}>
          By registering, you confirm this worker's details are accurate and compliant with Ethiopian Labor Proclamation No. 1156/2019.
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card:      {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  scoreHeader:{flexDirection:'row',alignItems:'center',marginBottom:14},
  head:      {flexDirection:'row',alignItems:'center',marginBottom:10},
  checkRow:  {flexDirection:'row',alignItems:'center',marginBottom:8},
  detailRow: {flexDirection:'row',justifyContent:'space-between',paddingVertical:5,
    borderBottomWidth:1,borderColor:'#F8F9FA'},
  hiddenBox: {flexDirection:'row',alignItems:'flex-start',backgroundColor:color.light_red,
    borderRadius:8,padding:10,marginTop:10},
  legalNote: {flexDirection:'row',alignItems:'flex-start',backgroundColor:color.white_primary,
    borderRadius:10,padding:12,marginBottom:12},
});
