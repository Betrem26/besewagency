/**
 * Feature 6: Dispute Resolution
 * Broker-led resolution: In-App Report → Broker Mediation → Household Decision → External legal information if unresolved
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {ContractContext} from '../../../Hooks/useContext/ContractContext';

const DISPUTE_CATEGORIES = [
  {id:1, name:'Payment Dispute',     icon:'cash-remove',             color:'#4CAF50'},
  {id:2, name:'Performance Issue',   icon:'star-off-outline',        color:'#FF9800'},
  {id:3, name:'Contract Violation',  icon:'file-document-outline',     color:'#9C27B0'},
  {id:4, name:'Safety / Harassment', icon:'shield-alert-outline',    color:'#E91E63'},
  {id:5, name:'Early Termination',   icon:'account-cancel-outline',  color:'#F44336'},
  {id:6, name:'Other',               icon:'help-circle-outline',     color:'#9E9E9E'},
];

const RESOLUTION_STAGES = [
  {stage:1, label:'In-App Report',        days:'Day 1',    icon:'file-alert-outline',    color:'#3680E1', pct:''},
  {stage:2, label:'Broker Mediation',     days:'Days 2–5', icon:'handshake-outline',     color:'#9C27B0', pct:''},
  {stage:3, label:'Household Decision',   days:'After proposal', icon:'check-decagram-outline', color:'#FF9800', pct:''},
  {stage:4, label:'External Legal Option',days:'If unresolved', icon:'bank-outline',      color:'#F44336', pct:''},
];

const SEVERITIES = [{id:1,name:'Low'},{id:2,name:'Medium'},{id:3,name:'High'},{id:4,name:'Critical'}];

export default function DisputeScreen({navigation, route}) {
  const {contractId, workerId, workerName} = route?.params || {};
  const {getScore} = useContext(TrustScoreContext);
  const {submitContractDispute} = useContext(ContractContext);

  const {total} = getScore(workerId || 'demo');

  const [category, setCategory]   = useState(null);
  const [severity, setSeverity]   = useState(null);
  const [description, setDescription] = useState('');
  const [evidence, setEvidence]   = useState('');
  const [against, setAgainst]     = useState(null);   // 'worker' | 'household'
  const [errors, setErrors]       = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [disputeId, setDisputeId] = useState(null);
  const [modal, setModal]         = useState({visible:false, fail:false, title:'', message:''});

  const AGAINST_OPTIONS = [{id:1,name:'Worker'},{id:2,name:'Household'}];

  const validate = () => {
    const e = {};
    if (!contractId)       e.contractId  = 'A server-created contract is required to submit a dispute';
    if (!category)         e.category    = 'Please select dispute category';
    if (!severity)         e.severity    = 'Please select severity';
    if (!against)          e.against     = 'Please select who this is against';
    if (!description)      e.description = 'Please describe the issue';
    if (description.length < 30) e.description = 'Please provide more detail (at least 30 characters)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const categoryMap = {
        'Payment Dispute': 'payment',
        'Performance Issue': 'behavior',
        'Contract Violation': 'other',
        'Safety / Harassment': 'other',
        'Early Termination': 'absenteeism',
        Other: 'other',
      };
      const priorityMap = {Low: 'low', Medium: 'medium', High: 'high', Critical: 'high'};
      const result = await submitContractDispute(contractId, {
        category: categoryMap[category?.name] || 'other',
        priority: priorityMap[severity?.name] || 'medium',
        description: [
          `Against: ${against?.name || 'Unknown'}`,
          description,
          evidence ? `Evidence: ${evidence}` : '',
        ].filter(Boolean).join('\n'),
      });
      if (!result?.success) {
        throw new Error(result?.message || 'Could not submit dispute.');
      }

      const dispute = result.data?.data || result.data || {};
      setDisputeId(dispute.id || dispute._id || contractId);
      setSubmitted(true);
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not submit dispute.'});
    } finally {
      setIsLoading(false);
    }
  };

  if (submitted) {
    return <DisputeSubmitted disputeId={disputeId} navigation={navigation} />;
  }

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="report_dispute" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Resolution path info */}
        <View style={styles.stagesCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:10}]}>
            Resolution Process
          </Text>
          {RESOLUTION_STAGES.map((s, i) => (
            <View key={i} style={styles.stageRow}>
              <View style={[styles.stageDot, {backgroundColor: s.color + '20', borderColor: s.color}]}>
                <MaterialCommunityIcons name={s.icon} size={16} color={s.color} />
              </View>
              <View style={{flex:1, marginLeft:10}}>
                <Text style={[textStyles.text_Bold, {fontSize:scale(12)}]}>
                  {s.stage}. {s.label}
                </Text>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
                  {s.days}
                </Text>
              </View>
              {i < RESOLUTION_STAGES.length - 1 && <View style={styles.stageLine} />}
            </View>
          ))}
        </View>

        {/* Category selection */}
        <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
          Dispute Category
        </Text>
        <View style={styles.categoryGrid}>
          {DISPUTE_CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryCard,
                category?.id === cat.id && {borderColor: cat.color, borderWidth:2, backgroundColor: cat.color + '15'}]}
              onPress={() => { setCategory(cat); setErrors(p => ({...p, category:''})); }}>
              <MaterialCommunityIcons name={cat.icon} size={22} color={cat.color} />
              <Text style={[textStyles.text_regular, {fontSize:scale(11), marginTop:4,
                color: category?.id === cat.id ? cat.color : color.textGray,
                textAlign:'center', textTransform:'capitalize'}]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}

        <View style={styles.card}>
          <CustomDropDown
            label="dispute_against"
            data={AGAINST_OPTIONS}
            currentSelected={against}
            setSelected={v => { setAgainst(v); setErrors(p => ({...p, against:''})); }}
            PlaceHolders="Select"
            error={errors.against}
          />
          <CustomDropDown
            label="severity"
            data={SEVERITIES}
            currentSelected={severity}
            setSelected={v => { setSeverity(v); setErrors(p => ({...p, severity:''})); }}
            PlaceHolders="Select severity level"
            error={errors.severity}
          />

          <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginTop:8, marginBottom:4, textTransform:'capitalize'}]}>
            Describe the issue *
          </Text>
          <View style={[styles.textArea, errors.description && {borderColor:color.red}]}>
            <TextInput
              style={[textStyles.text_regular, {fontSize:scale(13), minHeight:100, textAlignVertical:'top'}]}
              placeholder="Provide a detailed description of the dispute. Include dates, amounts, and specific incidents..."
              placeholderTextColor={color.outline}
              value={description}
              onChangeText={v => { setDescription(v); setErrors(p => ({...p, description:''})); }}
              multiline
            />
          </View>
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(10), textAlign:'right', marginTop:2}]}>
            {description.length} chars
          </Text>

          <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginTop:8, marginBottom:4, textTransform:'capitalize'}]}>
            Evidence / supporting details (optional)
          </Text>
          <View style={styles.textArea}>
            <TextInput
              style={[textStyles.text_regular, {fontSize:scale(13), minHeight:70, textAlignVertical:'top'}]}
              placeholder="Messages, payment records, witnesses, photos..."
              placeholderTextColor={color.outline}
              value={evidence}
              onChangeText={setEvidence}
              multiline
            />
          </View>
        </View>

        {/* Trust score impact warning */}
        <View style={[styles.impactBox, {borderColor: against?.name === 'Worker' ? color.red : '#FF9800'}]}>
          <MaterialCommunityIcons
            name={against?.name === 'Worker' ? 'trending-down' : 'information'}
            size={18}
            color={against?.name === 'Worker' ? color.red : '#FF9800'}
          />
          <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:8, color:color.textGray}]}>
            {against?.name === 'Worker'
              ? 'A dispute is recorded for broker mediation. It does not automatically change the worker trust score; verified outcomes must be assessed through the trust-scoring workflow.'
              : 'The assigned broker will mediate. If no agreement is reached, the record can support an external legal process.'}
          </Text>
        </View>

        <View style={{marginBottom:40}}>
          <Button
            theme="primary"
            label={isLoading ? 'submitting...' : 'submit_dispute'}
            onPress={handleSubmit}
            disabled={isLoading}
          />
        </View>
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

// ── Submitted confirmation ────────────────────────────────────────────────────
function DisputeSubmitted({disputeId, navigation}) {
  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="dispute_submitted" />
      <ScrollView contentContainerStyle={[styles.scroll, {alignItems:'center'}]}>
        <View style={styles.successIcon}>
          <MaterialCommunityIcons name="check-circle" size={60} color={color.green} />
        </View>
        <Text style={[textStyles.text_Bold, {fontSize:scale(20), color:color.green, marginTop:12}]}>
          Dispute Submitted
        </Text>
        <Text style={[textStyles.text_regular_gray, {textAlign:'center', marginTop:8, fontSize:scale(13)}]}>
          Your dispute has been recorded and will be reviewed by a licensed broker within 24 hours.
        </Text>
        <View style={styles.disputeIdBox}>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>Dispute Reference</Text>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), color:color.primary, marginTop:4}]}>
            {disputeId}
          </Text>
        </View>

        {/* What happens next */}
        <View style={styles.nextStepsCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>What Happens Next?</Text>
          {[
            {step:'1', icon:'phone-check', color:'#3680E1', text:'Assigned broker acknowledges and contacts the parties'},
            {step:'2', icon:'handshake-outline', color:'#9C27B0', text:'Broker records mediation and proposes a resolution'},
            {step:'3', icon:'check-decagram-outline', color:'#FF9800', text:'Household accepts or rejects the broker proposal'},
            {step:'4', icon:'bank-outline', color:'#F44336', text:'If unresolved, parties may seek external legal advice'}, 
          ].map((item, i) => (
            <View key={i} style={styles.nextRow}>
              <View style={[styles.nextDot, {backgroundColor: item.color + '20'}]}>
                <MaterialCommunityIcons name={item.icon} size={16} color={item.color} />
              </View>
              <Text style={[textStyles.text_regular, {fontSize:scale(12), marginLeft:10, flex:1}]}>
                {item.text}
              </Text>
            </View>
          ))}
        </View>

        <View style={{width:'100%', gap:10, marginTop:10}}>
          <Button theme="primary" label="back_to_home" onPress={() => navigation.navigate('home')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  scroll:    {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  stagesCard:{
    backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:16, elevation:2,
  },
  stageRow:  {flexDirection:'row', alignItems:'flex-start', marginBottom:8, position:'relative'},
  stageDot: {
    width:36, height:36, borderRadius:18, borderWidth:1.5,
    alignItems:'center', justifyContent:'center',
  },
  stageLine: {
    position:'absolute', left:17, top:36, width:2, height:16,
    backgroundColor:color.outline,
  },
  categoryGrid: {
    flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:6,
  },
  categoryCard: {
    width:'30%', backgroundColor:color.white, borderRadius:12,
    padding:10, alignItems:'center', elevation:2, borderWidth:1.5, borderColor:color.outline,
  },
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:12, elevation:2},
  textArea: {
    borderWidth:1.5, borderColor:color.outline, borderRadius:10, padding:10,
  },
  impactBox: {
    flexDirection:'row', alignItems:'flex-start',
    borderWidth:1.5, borderRadius:12, padding:12, marginBottom:14,
    backgroundColor:color.white,
  },
  errorText: {color:color.red, fontSize:scale(11), fontFamily:'Kanit-Regular', marginBottom:6},
  successIcon: {marginTop:30},
  disputeIdBox: {
    backgroundColor:color.white_primary, borderRadius:12,
    padding:16, marginTop:20, alignItems:'center', width:'100%',
  },
  nextStepsCard: {
    backgroundColor:color.white, borderRadius:14, padding:16,
    marginTop:16, elevation:2, width:'100%',
  },
  nextRow: {flexDirection:'row', alignItems:'center', marginBottom:10},
  nextDot: {
    width:36, height:36, borderRadius:18,
    alignItems:'center', justifyContent:'center',
  },
});
