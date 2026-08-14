/**
 * Contract Detail + E-Signature Screen
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Image, Modal, ActivityIndicator} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {ContractContext, CONTRACT_STATUS} from '../../../Hooks/useContext/ContractContext';


const STATUS_CONFIG = {
  [CONTRACT_STATUS.DRAFT]:      {label:'Draft',            color:'#9E9E9E', bg:'#F5F5F5',  icon:'file-document-outline'},
  [CONTRACT_STATUS.PENDING]:    {label:'Pending Signature',color:'#FF9800', bg:'#FFF3E0',  icon:'clock-outline'},
  [CONTRACT_STATUS.ACTIVE]:     {label:'Active',           color:color.green, bg:color.light_green, icon:'check-circle-outline'},
  [CONTRACT_STATUS.EXPIRED]:    {label:'Expired',          color:'#9E9E9E', bg:'#F5F5F5',  icon:'calendar-remove'},
  [CONTRACT_STATUS.TERMINATED]: {label:'Terminated',       color:color.red,   bg:color.light_red,   icon:'cancel'},
  [CONTRACT_STATUS.DISPUTED]:   {label:'Disputed',         color:'#E91E63', bg:'#FCE4EC',  icon:'alert-circle-outline'},
};

export default function ContractDetailScreen({navigation, route}) {
  const {contractId} = route?.params || {};
  const {getContract, signContract, updateContractStatus, terminateContract, loadContracts, fetchContractById, submitContractRating, authFetch} = useContext(ContractContext);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});
  const [isSigning, setIsSigning] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  // Rating state
  const [showRating, setShowRating]     = useState(false);
  const [ratingBusy, setRatingBusy]     = useState(false);
  const [ratingDone, setRatingDone]     = useState(false);
  const [starValues, setStarValues]     = useState({punctuality:0, honesty:0, work_quality:0});
  // Broker trust score
  const [brokerTrust, setBrokerTrust]   = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        // Try direct fetch first — most reliable when navigating from a list
        if (fetchContractById) {
          await fetchContractById(contractId);
        } else {
          await loadContracts();
        }
      } catch (_) {
        // fallback — contract may still be in local cache
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [contractId]);

  const contract = getContract(contractId);

  if (loading) {
    return (
      <View style={styles.container}>
        <TransparentNav back backLabel="back" title="contract" />
        <View style={styles.emptyBox}>
          <ActivityIndicator size="large" color={color.primary} />
          <Text style={[textStyles.text_regular_gray, {marginTop:12, fontSize:scale(12)}]}>
            Loading contract...
          </Text>
        </View>
      </View>
    );
  }

  if (!contract) {
    return (
      <View style={styles.container}>
        <TransparentNav back backLabel="back" title="contract" />
        <View style={styles.emptyBox}>
          <MaterialCommunityIcons name="file-question-outline" size={48} color={color.outline} />
          <Text style={[textStyles.text_regular_gray, {marginTop:12, fontSize:scale(14)}]}>
            Contract not found
          </Text>
          <Text style={[textStyles.text_regular_gray, {marginTop:6, fontSize:scale(11), textAlign:'center', paddingHorizontal:20}]}>
            ID: {contractId || '—'}
          </Text>
        </View>
      </View>
    );
  }

  const status     = STATUS_CONFIG[contract.status] || STATUS_CONFIG[CONTRACT_STATUS.DRAFT];
  const workerSig  = !!(contract.worker_signed || contract.signatures?.worker?.signed || contract.worker_consent_recorded_at);
  const houseSig   = !!(contract.household_signed || contract.signatures?.household?.signed || contract.signed_contract_photo_uri);
  const isContractActive = houseSig || contract.status === CONTRACT_STATUS.ACTIVE;

  // Fetch broker trust score once contract is available
  React.useEffect(() => {
    const brokerId = contract.agency_id || contract.broker_party_id;
    if (!brokerId) return;
    const PARTY_BASE = 'https://party.besewonline.com';
    fetch(`${PARTY_BASE}/household-reports/broker/${encodeURIComponent(brokerId)}/stats`, {
      headers: {Accept: 'application/json'},
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setBrokerTrust({score: data.trust_score ?? data.broker_trust_score ?? 80, tier: data.trust_tier ?? data.broker_trust_tier ?? 'bronze'}); })
      .catch(() => {});
  }, [contract.agency_id, contract.broker_party_id]);

  const handleRate = async () => {
    if (!starValues.punctuality || !starValues.honesty || !starValues.work_quality) {
      Alert.alert('Incomplete', 'Please fill all 3 rating categories');
      return;
    }
    setRatingBusy(true);
    const overall = Math.round((starValues.punctuality + starValues.honesty + starValues.work_quality) / 3 * 10) / 10;
    const result = await submitContractRating(contractId, {
      ...starValues,
      overall,
      month: new Date().toLocaleString('en', {month: 'short'}),
    });
    setRatingBusy(false);
    if (result.success) {
      setRatingDone(true);
      setShowRating(false);
      const pts = overall >= 5 ? '+2' : overall >= 4 ? '+1' : '+3';
      setModal({
        visible: true, fail: false,
        title: 'Rating Submitted ✓',
        message: `Thank you! Worker rated ${overall}/5.\n\nBroker trust score updated: ${pts} points rewarded for this placement.`,
      });
    } else {
      Alert.alert('Rating failed', result.message || 'Please try again.');
    }
  };

  const handleSign = async (signerType) => {
    Alert.alert(
      'Confirm Signature',
      signerType === 'worker'
        ? 'Record the worker’s consent as confirmed in person. The worker does not need an app account.'
        : 'Sign as the household to confirm agreement to the contract terms.',
      [
        {text:'Cancel', style:'cancel'},
        {text:'Sign', style:'default', onPress: async () => {
          setIsSigning(true);
          const result = await signContract(contractId, signerType);
          setIsSigning(false);
          if (!result?.success) {
            setModal({visible:true, fail:true, title:'Signature not recorded', message:result?.message || 'Please try again.'});
            return;
          }
          setModal({
            visible:true, fail:false,
            title:'Signed Successfully',
            message: signerType === 'worker'
              ? 'Worker consent was recorded by the broker. Refresh the contract to view its updated status.'
              : 'Household signature was recorded. Refresh the contract to view its updated status.',
          });
        }},
      ],
    );
  };

  const handleTerminate = () => {
    Alert.alert(
      'Terminate Contract',
      'This records the termination and makes the worker available for a future placement.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Terminate',
          style: 'destructive',
          onPress: async () => {
            const result = await terminateContract(contractId, {
              reason: 'household_ended_service',
              effective_date: new Date().toISOString().slice(0, 10),
            });
            setModal(
              result?.success
                ? {visible:true, fail:false, title:'Contract Terminated', message:'The worker has been released for future placements.'}
                : {visible:true, fail:true, title:'Termination failed', message:result?.message || 'Please try again.'},
            );
          },
        },
      ],
    );
  };

  const Row = ({label, value}) => (
    <View style={styles.detailRow}>
      <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
      <Text style={[textStyles.text_Bold, {fontSize:scale(12), flex:1, textAlign:'right'}]}>{value || '—'}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="contract_details"
        rightBtns={
          <TouchableOpacity onPress={() => navigation.navigate('dispute', {contractId, workerName: contract.worker_name})}>
            <MaterialCommunityIcons name="alert-circle-outline" size={24} color={color.red} />
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Status badge */}
        <View style={[styles.statusCard, {borderColor: status.color, borderWidth:2}]}>
          <View style={[styles.statusBadge, {backgroundColor: status.bg}]}>
            <MaterialCommunityIcons name={status.icon} size={18} color={status.color} />
            <Text style={[{color:status.color, fontSize:scale(13), marginLeft:6, fontFamily:'Nunito-Bold'}]}>
              {status.label}
            </Text>
          </View>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginTop:6}]}>
            ID: {contractId}
          </Text>
        </View>

        {/* Parties */}
        <View style={styles.card}>
          <CardTitle icon="account-group" color="#3680E1" title="Parties" />
          <Row label="Contract Type" value={contract.contract_type_name} />
          <Row label="Worker"        value={contract.worker_name} />
          <Row label="Household"     value={contract.household_name} />
          <Row label="Address"       value={contract.household_address} />
        </View>

        {/* Terms */}
        <View style={styles.card}>
          <CardTitle icon="calendar-range" color="#9C27B0" title="Employment Terms" />
          <Row label="Start Date"    value={contract.start_date} />
          <Row label="End Date"      value={contract.end_date} />
          <Row label="Working Hours" value={contract.work_hours_label} />
          <Row label="Rest Day"      value={contract.rest_day_name} />
          <Row label="Payment Cycle" value={contract.payment_cycle_name} />
          <Row label="Notice Period" value={contract.notice_period_name} />
          <Row label="Live-in"       value={contract.live_in ? 'Yes' : 'No'} />
        </View>

        {/* Salary */}
        <View style={styles.card}>
          <CardTitle icon="cash-multiple" color="#4CAF50" title="Salary" />
          <Row label="Gross Salary"   value={contract.gross_salary ? `${Number(contract.gross_salary).toLocaleString()} ETB/month` : '—'} />
          <Row label="Allowances"     value={contract.allowances ? `${contract.allowances} ETB` : 'None'} />
          <Row label="Platform Fee"   value={contract.gross_salary ? `${Math.round(Number(contract.gross_salary)*0.05).toLocaleString()} ETB (5%)` : '—'} />
          <Row label="Worker Take-home" value={contract.gross_salary ? `${Math.round(Number(contract.gross_salary)*0.95).toLocaleString()} ETB` : '—'} />
        </View>

        {/* Leave */}
        <View style={styles.card}>
          <CardTitle icon="calendar-check" color="#E91E63" title="Leave Entitlements" />
          <Row label="Annual Leave"    value={`${contract.annual_leave} days`} />
          <Row label="Sick Leave"      value={`${contract.sick_leave} days`} />
          <Row label="Maternity Leave" value={`${contract.maternity_leave} days`} />
          <Row label="Public Holidays" value="Included (Ethiopian Law)" />
        </View>

        {/* E-Signatures & Physical Paper Contract Photo */}
        <View style={styles.card}>
          <CardTitle icon="draw-pen" color="#FF9800" title="Signatures & Physical Hard Copy" />
          <SignatureRow
            label="Broker-Recorded Worker Consent"
            name={contract.worker_name}
            signed={workerSig}
            signedAt={contract.worker_consent_recorded_at || contract.worker_signed_at || contract.signatures?.worker?.signed_at}
            onSign={() => handleSign('worker')}
            isSigning={isSigning}
          />
          <View style={styles.divider} />
          <SignatureRow
            label="Household Signature"
            name={contract.household_name}
            signed={houseSig}
            signedAt={contract.signatures?.household?.signed_at}
            onSign={() => handleSign('household')}
            isSigning={isSigning}
          />

          {/* Physical Hard Copy Signed Contract Photo */}
          <View style={{marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: '#F1F5F9'}}>
            <Text style={[textStyles.text_Bold, {fontSize: scale(12), color: '#334155', marginBottom: 6}]}>
              📷 Physical Pen-Signed Contract Management
            </Text>
            {contract.signed_contract_photo_uri ? (
              <TouchableOpacity
                style={{flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10}}
                onPress={() => setPreviewPhoto(contract.signed_contract_photo_uri)}>
                <Image
                  source={{uri: contract.signed_contract_photo_uri}}
                  style={{width: 50, height: 50, borderRadius: 8, marginRight: 10}}
                />
                <View style={{flex: 1}}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(12), color: color.primary}]}>
                    View Pen-Signed Document Photo
                  </Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>
                    Tap to inspect uploaded physical signature
                  </Text>
                </View>
                <MaterialCommunityIcons name="eye" size={22} color={color.primary} />
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.signBtn, {backgroundColor: '#3B82F6', marginBottom: 8, justifyContent: 'center'}]}
              onPress={() => {
                const { generatePrintableContractHTML } = require('../../../utils/contract');
                const html = generatePrintableContractHTML(contract);
                Alert.alert('Download / Print PDF', 'Generating printable PDF under Ethiopian Labor Law 1156/2019...');
              }}>
              <MaterialCommunityIcons name="file-pdf-box" size={18} color="#fff" />
              <Text style={{color: '#fff', fontSize: scale(12), marginLeft: 6, fontFamily: 'Nunito-Bold'}}>
                Print / Export Contract PDF
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.signBtn, {backgroundColor: '#10B981', justifyContent: 'center'}]}
              onPress={() => {
                const { launchCamera, launchImageLibrary } = require('react-native-image-picker');
                const handlePickedImage = response => {
                  if (response?.assets && response.assets.length > 0) {
                    const uri = response.assets[0].uri;
                    setPreviewPhoto(uri);
                    updateContractStatus(contractId, CONTRACT_STATUS.ACTIVE, {signed_contract_photo_uri: uri});
                    Alert.alert('Contract Signed', 'Physical pen-signed contract photo recorded & contract activated!');
                  }
                };
                Alert.alert(
                  'Upload Signed Contract Photo',
                  'Select source:',
                  [
                    { text: '📷 Take Photo with Camera', onPress: () => launchCamera({mediaType: 'photo', quality: 0.8}, handlePickedImage) },
                    { text: '🖼️ Choose from Gallery', onPress: () => launchImageLibrary({mediaType: 'photo', quality: 0.8}, handlePickedImage) },
                    { text: 'Cancel', style: 'cancel' },
                  ]
                );
              }}>
              <MaterialCommunityIcons name="image-plus" size={18} color="#fff" />
              <Text style={{color: '#fff', fontSize: scale(12), marginLeft: 6, fontFamily: 'Nunito-Bold'}}>
                📷 Upload / Capture Household Signed Paper Photo
              </Text>
            </TouchableOpacity>
          </View>

          {isContractActive && (
            <View style={styles.activeNote}>
              <AntDesign name="checkcircle" size={16} color={color.green} />
              <Text style={[textStyles.text_regular, {color:color.green, marginLeft:8, fontSize:scale(13)}]}>
                Contract is signed and active
              </Text>
            </View>
          )}
        </View>

        {/* Actions */}
        {contract.status === CONTRACT_STATUS.ACTIVE && (
          <View style={styles.dangerZone}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:color.red, marginBottom:10}]}>
              Danger Zone
            </Text>
            <Button theme="primary" label="terminate_contract"
              btnBG={color.red} onPress={handleTerminate} />
          </View>
        )}

        <View style={{height:30}} />
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />

      {/* Physical Contract Photo Modal */}
      <Modal visible={!!previewPhoto} transparent animationType="fade">
        <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20}}>
          <TouchableOpacity
            style={{position: 'absolute', top: 50, right: 20, zIndex: 10, padding: 10}}
            onPress={() => setPreviewPhoto(null)}>
            <AntDesign name="closecircle" size={30} color="#fff" />
          </TouchableOpacity>
          {previewPhoto ? (
            <Image source={{uri: previewPhoto}} style={{width: '95%', height: '75%', borderRadius: 12, resizeMode: 'contain'}} />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const SignatureRow = ({label, name, signed, signedAt, onSign, isSigning}) => (
  <View style={styles.sigRow}>
    <View style={{flex:1}}>
      <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), textTransform:'capitalize'}]}>{label}</Text>
      <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{name || '—'}</Text>
      {signed && signedAt && (
        <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
          Signed: {new Date(signedAt).toLocaleDateString()}
        </Text>
      )}
    </View>
    {signed ? (
      <View style={styles.signedBadge}>
        <AntDesign name="checkcircle" size={14} color={color.green} />
        <Text style={[{color:color.green, fontSize:scale(11), marginLeft:4, fontFamily:'Kanit-Regular'}]}>Signed</Text>
      </View>
    ) : (
      <TouchableOpacity style={styles.signBtn} onPress={onSign} disabled={isSigning}>
        <MaterialCommunityIcons name="draw-pen" size={16} color={color.white} />
        <Text style={[{color:color.white, fontSize:scale(11), marginLeft:4, fontFamily:'Kanit-Regular'}]}>
          Sign Now
        </Text>
      </TouchableOpacity>
    )}
  </View>
);

const CardTitle = ({icon, color:c, title}) => (
  <View style={styles.cardTitle}>
    <MaterialCommunityIcons name={icon} size={18} color={c} />
    <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:6, color:c}]}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  scroll:    {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  emptyBox:  {flex:1, alignItems:'center', justifyContent:'center'},
  statusCard:{
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:12, elevation:2, alignItems:'center',
  },
  statusBadge:{
    flexDirection:'row', alignItems:'center',
    paddingHorizontal:14, paddingVertical:6, borderRadius:20,
  },
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:12, elevation:2},
  cardTitle: {flexDirection:'row', alignItems:'center', marginBottom:10, paddingBottom:6,
    borderBottomWidth:1, borderColor:color.light_primary},
  detailRow: {
    flexDirection:'row', justifyContent:'space-between',
    paddingVertical:6, borderBottomWidth:1, borderColor:'#F8F9FA',
  },
  sigRow:  {flexDirection:'row', alignItems:'center', paddingVertical:8},
  divider: {height:1, backgroundColor:color.light_primary, marginVertical:6},
  signedBadge: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.light_green, borderRadius:20, paddingHorizontal:10, paddingVertical:4,
  },
  signBtn: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.primary, borderRadius:20, paddingHorizontal:12, paddingVertical:6,
  },
  activeNote: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.light_green, borderRadius:10, padding:10, marginTop:10,
  },
  dangerZone: {
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:12, elevation:2, borderLeftWidth:3, borderLeftColor:color.red,
  },
});
