/**
 * Household: Request Status Tracker
 * Shows all job requests and their pipeline status.
 * Business Rule: Proposals show anonymized worker info only — NO direct contact.
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

// Pipeline stages in order
const PIPELINE_STAGES = [
  REQUEST_STATUS.PENDING,
  REQUEST_STATUS.ASSIGNED,
  REQUEST_STATUS.PROPOSAL_SENT,
  REQUEST_STATUS.MATCH_ACCEPTED,
  REQUEST_STATUS.CONTRACT_PENDING,
  REQUEST_STATUS.ACTIVE,
];

export default function RequestTracker({navigation, route}) {
  const {householdId} = route?.params || {};
  const {userInfo} = useContext(AuthContext);
  const {
    getHouseholdRequests, loadRequests, acceptProposal,
    rejectProposal, STATUS_META,
  } = useContext(JobRequestContext);

  const hhId = householdId || userInfo?._id || 'demo_hh';

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});

  useEffect(() => { loadRequests(hhId); }, [hhId]);

  const requests = getHouseholdRequests(hhId);

  const handleAccept = (request) => {
    Alert.alert(
      'Accept Proposal',
      `Confirm you want to proceed with this worker match. The agency will arrange an interview and prepare the contract.`,
      [
        {text:'Cancel', style:'cancel'},
        {text:'Accept', onPress: async () => {
          await acceptProposal(request.id, hhId);
          setModal({visible:true, fail:false,
            title:'Proposal Accepted!',
            message:'Great! The agency will now prepare the employment contract and arrange an interview. You will be notified shortly.',
          });
          setSelectedRequest(null);
        }},
      ],
    );
  };

  const handleReject = (request) => {
    Alert.alert(
      'Reject Proposal',
      'The agency will be notified to find a better match for your requirements.',
      [
        {text:'Cancel', style:'cancel'},
        {text:'Reject', style:'destructive', onPress: async () => {
          await rejectProposal(request.id, hhId);
          setModal({visible:true, fail:false,
            title:'Proposal Rejected',
            message:'The agency has been notified. They will work on finding a better match.',
          });
          setSelectedRequest(null);
        }},
      ],
    );
  };

  if (selectedRequest) {
    return (
      <RequestDetail
        request={selectedRequest}
        onBack={() => setSelectedRequest(null)}
        onAccept={() => handleAccept(selectedRequest)}
        onReject={() => handleReject(selectedRequest)}
        STATUS_META={STATUS_META}
      />
    );
  }

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="my_requests" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {requests.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons name="clipboard-text-clock-outline" size={56} color={color.outline} />
            <Text style={[textStyles.text_Bold, {fontSize:scale(16), marginTop:12}]}>
              No requests yet
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(13), textAlign:'center', marginTop:6}]}>
              Post a job request and a licensed agency will find a verified worker for you.
            </Text>
            <View style={{marginTop:20, width:'100%'}}>
              <Button theme="primary" label="post_job_request"
                onPress={() => navigation.navigate('post-request')} />
            </View>
          </View>
        ) : (
          <>
            {/* Summary bar */}
            <View style={styles.summaryRow}>
              {[
                {label:'Total',    val: requests.length,                                       color:color.primary},
                {label:'Pending',  val: requests.filter(r=>r.status===REQUEST_STATUS.PENDING).length, color:'#9E9E9E'},
                {label:'Active',   val: requests.filter(r=>r.status===REQUEST_STATUS.ACTIVE).length,  color:color.green},
                {label:'Proposals',val: requests.filter(r=>r.status===REQUEST_STATUS.PROPOSAL_SENT).length, color:'#3680E1'},
              ].map((s,i) => (
                <View key={i} style={[styles.summaryBox, {borderTopColor:s.color}]}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(18), color:s.color}]}>{s.val}</Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(9)}]}>{s.label}</Text>
                </View>
              ))}
            </View>

            {/* Request cards */}
            {requests.map((req, i) => (
              <RequestCard
                key={i}
                request={req}
                STATUS_META={STATUS_META}
                onPress={() => setSelectedRequest(req)}
              />
            ))}

            <View style={{marginTop:6}}>
              <Button theme="secondary" label="post_new_request"
                onPress={() => navigation.navigate('post-request')} />
            </View>
          </>
        )}
        <View style={{height:30}} />
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p=>({...p,visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p=>({...p,visible:false}))}
      />
    </View>
  );
}

// ── Request summary card ────────────────────────────────────────────────────
function RequestCard({request, STATUS_META, onPress}) {
  const meta = STATUS_META[request.status] || STATUS_META[REQUEST_STATUS.PENDING];
  const hasProposal = request.status === REQUEST_STATUS.PROPOSAL_SENT;

  return (
    <TouchableOpacity style={[styles.requestCard, hasProposal && styles.proposalHighlight]}
      onPress={onPress} activeOpacity={0.85}>
      {hasProposal && (
        <View style={styles.proposalBadge}>
          <MaterialCommunityIcons name="bell-ring" size={12} color={color.white} />
          <Text style={[{color:color.white, fontSize:scale(9), marginLeft:3, fontFamily:'Kanit-Regular'}]}>
            Proposal received!
          </Text>
        </View>
      )}
      <View style={styles.cardTop}>
        <View style={[styles.statusIcon, {backgroundColor: meta.bg}]}>
          <MaterialCommunityIcons name={meta.icon} size={22} color={meta.color} />
        </View>
        <View style={{flex:1, marginLeft:12}}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>{request.job_type}</Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
            {request.arrangement} · {request.salary_range}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
            {request.region} · Ref: {request.id}
          </Text>
        </View>
        <AntDesign name="right" size={14} color={color.textGray} />
      </View>

      {/* Status pill */}
      <View style={[styles.statusPill, {backgroundColor: meta.bg, borderColor: meta.color}]}>
        <View style={[styles.statusDot, {backgroundColor: meta.color}]} />
        <Text style={[{color: meta.color, fontSize:scale(11), fontFamily:'Kanit-Regular'}]}>
          {meta.label}
        </Text>
      </View>

      {/* Pipeline progress */}
      <PipelineBar currentStatus={request.status} STATUS_META={STATUS_META} />

      <Text style={[textStyles.text_regular_gray, {fontSize:scale(9), marginTop:6}]}>
        Submitted: {new Date(request.created_at).toLocaleDateString()}
        {request.agency_name ? `  ·  Agency: ${request.agency_name}` : ''}
      </Text>
    </TouchableOpacity>
  );
}

// ── Pipeline progress bar ───────────────────────────────────────────────────
function PipelineBar({currentStatus, STATUS_META}) {
  const stages = PIPELINE_STAGES;
  const currentStep = STATUS_META[currentStatus]?.step || 1;

  return (
    <View style={styles.pipeline}>
      {stages.map((stage, i) => {
        const meta  = STATUS_META[stage];
        const done  = meta.step <= currentStep;
        const active= meta.step === currentStep;
        return (
          <React.Fragment key={i}>
            <View style={[styles.pipelineDot,
              {backgroundColor: done ? color.primary : color.outline,
               borderColor: active ? color.primary : 'transparent',
               transform: [{scale: active ? 1.3 : 1}]}]}>
              {done && !active && <AntDesign name="check" size={8} color={color.white} />}
            </View>
            {i < stages.length - 1 && (
              <View style={[styles.pipelineLine,
                {backgroundColor: STATUS_META[stages[i+1]]?.step <= currentStep ? color.primary : color.outline}]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

// ── Request detail with proposal ────────────────────────────────────────────
function RequestDetail({request, onBack, onAccept, onReject, STATUS_META}) {
  const meta     = STATUS_META[request.status];
  const proposal = request.proposal;

  return (
    <View style={{flex:1, backgroundColor:color.white}}>
      <TransparentNav back={false}
        backIconType={
          <TouchableOpacity onPress={onBack} style={{flexDirection:'row', alignItems:'center'}}>
            <AntDesign name="arrowleft" size={22} color={color.textBlack} />
            <Text style={[textStyles.text_Bold, {fontSize:scale(16), marginLeft:8}]}>Request</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Status card */}
        <View style={[styles.detailStatusCard, {borderColor: meta.color}]}>
          <View style={[styles.statusIcon, {backgroundColor:meta.bg, alignSelf:'center', marginBottom:8}]}>
            <MaterialCommunityIcons name={meta.icon} size={28} color={meta.color} />
          </View>
          <Text style={[textStyles.text_Bold, {fontSize:scale(16), textAlign:'center', color:meta.color}]}>
            {meta.label}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), textAlign:'center', marginTop:4}]}>
            Request ID: {request.id}
          </Text>
          <PipelineBar currentStatus={request.status} STATUS_META={STATUS_META} />
        </View>

        {/* Request details */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>Request Details</Text>
          {[
            ['Job Type',       request.job_type],
            ['Arrangement',    request.arrangement],
            ['Salary Range',   request.salary_range],
            ['Experience',     request.experience_level],
            ['Language',       request.language || 'Any'],
            ['Region',         request.region],
            ['Address',        request.address],
          ].map(([label, val], i) => (
            <View key={i} style={styles.detailRow}>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(12), flex:1, textAlign:'right'}]}>{val || '—'}</Text>
            </View>
          ))}
        </View>

        {/* Agency info */}
        {request.agency_name && (
          <View style={styles.agencyCard}>
            <MaterialCommunityIcons name="briefcase-account" size={22} color={color.primary} />
            <View style={{flex:1, marginLeft:10}}>
              <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>Assigned Agency</Text>
              <Text style={[textStyles.text_regular, {fontSize:scale(13), color:color.primary}]}>
                {request.agency_name}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                Licensed Employment Agency
              </Text>
            </View>
            <AntDesign name="checkcircle" size={18} color={color.green} />
          </View>
        )}

        {/* ── Proposal (anonymized) ── */}
        {proposal && (
          <View style={styles.proposalCard}>
            <View style={styles.proposalHeader}>
              <MaterialCommunityIcons name="account-check-outline" size={22} color="#3680E1" />
              <Text style={[textStyles.text_Bold, {fontSize:scale(15), marginLeft:8, color:'#3680E1'}]}>
                Worker Proposal
              </Text>
              <View style={styles.anonymousBadge}>
                <MaterialCommunityIcons name="shield-lock-outline" size={12} color="#3680E1" />
                <Text style={[{color:'#3680E1', fontSize:scale(9), marginLeft:3, fontFamily:'Kanit-Regular'}]}>
                  Anonymized
                </Text>
              </View>
            </View>

            {/* Anonymous worker profile */}
            <View style={styles.workerProposal}>
              <View style={styles.workerAnonAvatar}>
                <MaterialCommunityIcons name="account-outline" size={36} color={color.primary} />
              </View>
              <View style={{flex:1, marginLeft:12}}>
                <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>
                  Candidate {proposal.reference_code}
                </Text>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(12)}]}>
                  {proposal.experience_summary}
                </Text>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                  Languages: {proposal.languages}
                </Text>
              </View>
              <TrustScoreBadge score={proposal.trust_score || 0} size="md" />
            </View>

            {/* Verification badges */}
            <View style={styles.verifyBadges}>
              <VerifyBadge icon="card-account-details-outline" label="ID Verified"
                done={proposal.id_verified} />
              <VerifyBadge icon="heart-pulse"     label="Health Verified"  done={proposal.health_verified} />
              <VerifyBadge icon="lungs"            label="TB Tested"        done={proposal.tb_tested} />
            </View>

            {/* Proposal terms */}
            <View style={styles.proposalTerms}>
              {[
                ['Proposed Salary',    proposal.proposed_salary],
                ['Proposed Start',     proposal.proposed_start_date],
              ].map(([label, val], i) => (
                <View key={i} style={styles.detailRow}>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(12)}]}>{val || '—'}</Text>
                </View>
              ))}
            </View>

            {/* Agent note */}
            {proposal.agent_note && (
              <View style={styles.agentNoteBox}>
                <MaterialCommunityIcons name="comment-text-outline" size={14} color={color.primary} />
                <Text style={[textStyles.text_regular, {fontSize:scale(12), flex:1, marginLeft:6, color:color.textGray, fontStyle:'italic'}]}>
                  "{proposal.agent_note}"
                </Text>
              </View>
            )}

            {/* Privacy notice */}
            <View style={styles.privacyNote}>
              <MaterialCommunityIcons name="information-outline" size={14} color={color.textGray} />
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(10), flex:1, marginLeft:6}]}>
                Worker's name, phone, and address are managed by the agency. Full details will be shared only after both parties agree and sign the contract.
              </Text>
            </View>

            {/* Accept / Reject */}
            {request.status === REQUEST_STATUS.PROPOSAL_SENT && (
              <View style={styles.proposalActions}>
                <View style={{flex:1}}>
                  <Button theme="secondary" label="reject_proposal" textcolor={color.red}
                    outlineColor={color.red} onPress={onReject} />
                </View>
                <View style={{flex:1}}>
                  <Button theme="primary" label="accept_proposal" onPress={onAccept} />
                </View>
              </View>
            )}
          </View>
        )}

        {/* Status guidance */}
        <View style={styles.guidanceCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:8}]}>What's next?</Text>
          <Text style={[textStyles.text_regular, {fontSize:scale(12), color:color.textGray}]}>
            {request.status === REQUEST_STATUS.PENDING &&
              'Your request has been submitted. Licensed agencies in your area will review it and claim it soon.'}
            {request.status === REQUEST_STATUS.ASSIGNED &&
              `${request.agency_name || 'An agency'} has accepted your request and is currently searching their candidate database for a qualified match.`}
            {request.status === REQUEST_STATUS.PROPOSAL_SENT &&
              'An agency has found a verified candidate. Review the proposal above and accept or request a different match.'}
            {request.status === REQUEST_STATUS.MATCH_ACCEPTED &&
              'You accepted the proposal! The agency is now preparing the employment contract. You will receive it for signing shortly.'}
            {request.status === REQUEST_STATUS.CONTRACT_PENDING &&
              'The contract is ready. Please review and sign it to finalize the hiring.'}
            {request.status === REQUEST_STATUS.ACTIVE &&
              'The worker has been placed! Rate them monthly to build their trust score.'}
          </Text>
        </View>

        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
}

const VerifyBadge = ({icon, label, done}) => (
  <View style={[styles.verifyChip, {backgroundColor: done ? color.light_green : '#F5F5F5'}]}>
    <MaterialCommunityIcons name={icon} size={13} color={done ? color.green : color.outline} />
    <Text style={[{fontSize:scale(9), marginLeft:3, fontFamily:'Kanit-Regular',
      color: done ? color.green : color.textGray}]}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  scroll:    {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  emptyBox:  {
    backgroundColor:color.white, borderRadius:14, padding:40,
    alignItems:'center', elevation:2,
  },
  summaryRow: {flexDirection:'row', gap:8, marginBottom:14},
  summaryBox: {
    flex:1, backgroundColor:color.white, borderRadius:12, padding:10,
    alignItems:'center', elevation:2, borderTopWidth:3,
  },
  requestCard: {
    backgroundColor:color.white, borderRadius:14,
    padding:14, marginBottom:12, elevation:2, position:'relative',
  },
  proposalHighlight: {
    borderWidth:2, borderColor:'#3680E1',
  },
  proposalBadge: {
    position:'absolute', top:-8, right:12,
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.primary, borderRadius:10,
    paddingHorizontal:8, paddingVertical:3,
  },
  cardTop:      {flexDirection:'row', alignItems:'center', marginBottom:10},
  statusIcon:   {width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center'},
  statusPill: {
    flexDirection:'row', alignItems:'center', alignSelf:'flex-start',
    paddingHorizontal:10, paddingVertical:3, borderRadius:12,
    borderWidth:1, marginBottom:8,
  },
  statusDot: {width:7, height:7, borderRadius:4, marginRight:5},
  pipeline:   {flexDirection:'row', alignItems:'center', marginTop:8},
  pipelineDot:{
    width:14, height:14, borderRadius:7, borderWidth:2,
    alignItems:'center', justifyContent:'center',
  },
  pipelineLine:{flex:1, height:2},
  // Detail
  detailStatusCard: {
    backgroundColor:color.white, borderRadius:14, padding:16,
    marginBottom:12, elevation:2, borderWidth:1.5, alignItems:'center',
  },
  card:    {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:12, elevation:2},
  detailRow: {
    flexDirection:'row', justifyContent:'space-between',
    paddingVertical:5, borderBottomWidth:1, borderColor:'#F8F9FA',
  },
  agencyCard: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white_primary, borderRadius:12, padding:14, marginBottom:12,
  },
  proposalCard: {
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:12, elevation:3, borderLeftWidth:4, borderLeftColor:'#3680E1',
  },
  proposalHeader: {flexDirection:'row', alignItems:'center', marginBottom:14},
  anonymousBadge: {
    marginLeft:'auto', flexDirection:'row', alignItems:'center',
    backgroundColor:'#E3F2FD', borderRadius:8, paddingHorizontal:7, paddingVertical:2,
  },
  workerProposal: {flexDirection:'row', alignItems:'center', marginBottom:12},
  workerAnonAvatar: {
    width:52, height:52, borderRadius:26,
    backgroundColor:color.light_primary, alignItems:'center', justifyContent:'center',
  },
  verifyBadges: {flexDirection:'row', gap:6, flexWrap:'wrap', marginBottom:12},
  verifyChip: {
    flexDirection:'row', alignItems:'center',
    paddingHorizontal:8, paddingVertical:3, borderRadius:8,
  },
  proposalTerms: {marginBottom:10},
  agentNoteBox: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:color.white_primary, borderRadius:8, padding:10, marginBottom:10,
  },
  privacyNote: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:'#FFF8E1', borderRadius:8, padding:10, marginBottom:12,
  },
  proposalActions: {flexDirection:'row', gap:10},
  guidanceCard: {
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:12, elevation:2, borderLeftWidth:3, borderLeftColor:color.primary,
  },
});
