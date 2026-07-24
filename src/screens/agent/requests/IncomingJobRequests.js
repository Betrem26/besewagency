/**
 * Agent: Incoming Household Job Requests
 * Agents see available requests, claim them, match a candidate, and send proposal.
 * Business Rule: Only verified candidates (from agent DB) can be proposed.
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {JobRequestContext, REQUEST_STATUS} from '../../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

// Demo candidate pool — in production fetched from /candidate-profiles (agent-only endpoint)
const VERIFIED_CANDIDATES = [
  {id:'c1', ref_code:'CAND-AB123', experience:'3 years housekeeping', trust_score:88,
   trust_tier:'Gold', id_verified:true, health_verified:true, tb_tested:true,
   languages:'Amharic, English', job_types:['Housemaid / General Help','Cleaner']},
  {id:'c2', ref_code:'CAND-TH456', experience:'2 years nanny / childcare', trust_score:74,
   trust_tier:'Silver', id_verified:true, health_verified:true, tb_tested:true,
   languages:'Amharic', job_types:['Nanny / Childcare','Housemaid / General Help']},
  {id:'c3', ref_code:'CAND-BT789', experience:'5 years elderly care', trust_score:91,
   trust_tier:'Gold', id_verified:true, health_verified:true, tb_tested:true,
   languages:'Amharic, Oromiffa', job_types:['Elderly Care']},
  {id:'c4', ref_code:'CAND-HG012', experience:'1 year cook / catering', trust_score:60,
   trust_tier:'Bronze', id_verified:true, health_verified:false, tb_tested:true,
   languages:'Amharic', job_types:['Cook / Chef']},
];

const TIER_COLORS = {Gold:'#FFD700', Silver:'#A8A9AD', Bronze:'#CD7F32', Probation:color.red};

export default function IncomingJobRequests({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, claimRequest, sendProposal, STATUS_META, claimRequestServer, sendProposalServer} = useContext(JobRequestContext);

  const agentId   = userInfo?._id || 'demo_agent';
  const agentName = userInfo?.agency_name || 'Demo Agency';

  const [view, setView]               = useState('list');   // 'list' | 'match' | 'proposal'
  const [selectedRequest, setSelected] = useState(null);
  const [selectedCandidate, setCandidate] = useState(null);
  const [proposalNote, setProposalNote] = useState('');
  const [proposedSalary, setProposedSalary] = useState('');
  const [proposedStart, setProposedStart]   = useState('');
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:''});
  const [isLoading, setLoading] = useState(false);

  // Only show pending requests
  const openRequests = availableRequests.filter(r =>
    r.status === REQUEST_STATUS.PENDING || r.status === REQUEST_STATUS.ASSIGNED
  );

  const handleClaim = async (request) => {
    Alert.alert('Claim Request',
      `Claim this job request from ${request.household_name || 'household'}? You'll be responsible for finding a match.`,
      [
        {text:'Cancel', style:'cancel'},
        {text:'Claim', onPress: async () => {
          if (!userInfo?.isDemo && typeof claimRequestServer === 'function') {
            const r = await claimRequestServer(request.id, agentId, agentName);
            if (r?.success) await claimRequest(request.id, agentId, agentName);
          } else {
            await claimRequest(request.id, agentId, agentName);
          }
          setSelected({...request, status:REQUEST_STATUS.ASSIGNED,
            agency_id:agentId, agency_name:agentName});
          setView('match');
        }},
      ],
    );
  };

  const handleSendProposal = async () => {
    if (!selectedCandidate) {
      setModal({visible:true, fail:true, title:'Select Candidate',
        message:'Please select a candidate to propose.'});
      return;
    }
    if (!proposedSalary) {
      setModal({visible:true, fail:true, title:'Missing Info',
        message:'Please enter the proposed salary.'});
      return;
    }
    setLoading(true);
    try {
      await sendProposal(selectedRequest.id, {
        reference_code:      selectedCandidate.ref_code,
        experience_summary:  selectedCandidate.experience,
        trust_score:         selectedCandidate.trust_score,
        trust_tier:          selectedCandidate.trust_tier,
        id_verified:         selectedCandidate.id_verified,
        health_verified:     selectedCandidate.health_verified,
        tb_tested:           selectedCandidate.tb_tested,
        languages:           selectedCandidate.languages,
        proposed_salary:     `${proposedSalary} ETB/month`,
        proposed_start_date: proposedStart || 'To be agreed',
        agent_note:          proposalNote,
        // ⛔ NO name, phone, or address sent to household
      });
      setModal({visible:true, fail:false,
        title:'Proposal Sent!',
        message:`Anonymized proposal for ${selectedCandidate.ref_code} has been sent to the household. They will review and respond.`});
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not send proposal.'});
    } finally {
      setLoading(false);
    }
  };

  // ── Match view ────────────────────────────────────────────────────────────
  if (view === 'match' && selectedRequest) {
    const matchedCandidates = VERIFIED_CANDIDATES.filter(c =>
      c.job_types.includes(selectedRequest.job_type)
    );

    return (
      <View style={{flex:1, backgroundColor:color.white}}>
        <TransparentNav back backLabel="requests"
          title={`Match: ${selectedRequest.job_type}`} />
        <ScrollView contentContainerStyle={styles.scroll}>

          <View style={styles.requestSummary}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:6}]}>
              Request from {selectedRequest.household_name || 'Household'}
            </Text>
            {[
              ['Job Type',    selectedRequest.job_type],
              ['Arrangement', selectedRequest.arrangement],
              ['Salary',      selectedRequest.salary_range],
              ['Experience',  selectedRequest.experience_level],
              ['Region',      selectedRequest.region],
            ].map(([label, val], i) => (
              <View key={i} style={styles.summaryRow}>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
                <Text style={[textStyles.text_Bold, {fontSize:scale(12)}]}>{val || '—'}</Text>
              </View>
            ))}
          </View>

          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
            Select a Verified Candidate
          </Text>
          <View style={styles.privacyNote}>
            <MaterialCommunityIcons name="shield-lock-outline" size={14} color="#FF9800" />
            <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:6, color:color.textGray}]}>
              Only Trust Score, verification status, and experience will be sent to the household.
              Worker's name and contact remain confidential until contract is signed.
            </Text>
          </View>

          {matchedCandidates.length === 0 && (
            <View style={styles.emptyCard}>
              <Text style={[textStyles.text_regular_gray, {textAlign:'center', fontSize:scale(13)}]}>
                No verified candidates match this job type yet.
              </Text>
            </View>
          )}

          {matchedCandidates.map((c, i) => {
            const isSelected = selectedCandidate?.id === c.id;
            const tc = TIER_COLORS[c.trust_tier];
            return (
              <TouchableOpacity
                key={i}
                style={[styles.candidateCard, isSelected && {borderColor:color.primary, borderWidth:2}]}
                onPress={() => setCandidate(c)}>
                <View style={styles.candTop}>
                  <View style={[styles.candAvatar, {backgroundColor: tc+'20'}]}>
                    <MaterialCommunityIcons name="account-outline" size={26} color={tc} />
                  </View>
                  <View style={{flex:1, marginLeft:10}}>
                    <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>
                      {c.ref_code}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                      {c.experience}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
                      {c.languages}
                    </Text>
                  </View>
                  <View style={{alignItems:'center'}}>
                    <View style={[styles.scoreBubble, {borderColor:tc, backgroundColor:tc+'15'}]}>
                      <Text style={[textStyles.text_Bold, {fontSize:scale(16), color:tc}]}>
                        {c.trust_score}
                      </Text>
                    </View>
                    <Text style={[{fontSize:scale(9), color:tc, fontFamily:'Kanit-Regular'}]}>
                      {c.trust_tier}
                    </Text>
                  </View>
                </View>
                <View style={styles.verifyBadges}>
                  {[
                    {icon:'card-account-details-outline', label:'ID', done:c.id_verified},
                    {icon:'heart-pulse',                  label:'Health', done:c.health_verified},
                    {icon:'lungs',                        label:'TB Test', done:c.tb_tested},
                  ].map((b, j) => (
                    <View key={j} style={[styles.verifyChip,
                      {backgroundColor: b.done ? color.light_green : '#F5F5F5'}]}>
                      <MaterialCommunityIcons name={b.icon} size={12}
                        color={b.done ? color.green : color.outline} />
                      <Text style={[{fontSize:scale(9), marginLeft:3, fontFamily:'Kanit-Regular',
                        color:b.done?color.green:color.textGray}]}>
                        {b.label}
                      </Text>
                    </View>
                  ))}
                </View>
                {isSelected && (
                  <View style={styles.selectedOverlay}>
                    <AntDesign name="checkcircle" size={16} color={color.primary} />
                    <Text style={[{color:color.primary, fontSize:scale(11),
                      marginLeft:4, fontFamily:'Kanit-Regular'}]}>
                      Selected for proposal
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {selectedCandidate && (
            <View style={styles.proposalFormCard}>
              <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:12}]}>
                Proposal Details
              </Text>
              <View style={{marginBottom:10}}>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginBottom:4, textTransform:'capitalize'}]}>
                  Proposed salary (ETB/month) *
                </Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={[textStyles.text_regular, {flex:1, fontSize:scale(13)}]}
                    placeholder="e.g. 3500"
                    placeholderTextColor={color.outline}
                    value={proposedSalary}
                    onChangeText={setProposedSalary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <View style={{marginBottom:10}}>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginBottom:4, textTransform:'capitalize'}]}>
                  Proposed start date
                </Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={[textStyles.text_regular, {flex:1, fontSize:scale(13)}]}
                    placeholder="DD/MM/YYYY or 'As soon as possible'"
                    placeholderTextColor={color.outline}
                    value={proposedStart}
                    onChangeText={setProposedStart}
                  />
                </View>
              </View>
              <View style={{marginBottom:14}}>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginBottom:4, textTransform:'capitalize'}]}>
                  Agent note to household
                </Text>
                <View style={[styles.inputBox, {minHeight:80}]}>
                  <TextInput
                    style={[textStyles.text_regular, {flex:1, fontSize:scale(13), textAlignVertical:'top'}]}
                    placeholder="Brief note about this candidate's suitability..."
                    placeholderTextColor={color.outline}
                    value={proposalNote}
                    onChangeText={v => v.length <= 300 && setProposalNote(v)}
                    multiline
                  />
                </View>
              </View>
              <Button theme="primary"
                label={isLoading ? 'sending...' : 'send_proposal_to_household'}
                onPress={handleSendProposal}
                disabled={isLoading}
              />
            </View>
          )}

          <View style={{marginTop:10}}>
            <Button theme="secondary" label="back_to_requests" onPress={() => setView('list')} />
          </View>
          <View style={{height:30}} />
        </ScrollView>

        <SuccessFailModal
          modalVisibility={modal.visible}
          setModalVisibility={v => setModal(p=>({...p,visible:v}))}
          fail={modal.fail} title={modal.title} message={modal.message}
          handleClose={() => {
            setModal(p=>({...p,visible:false}));
            if (!modal.fail) { setView('list'); setSelected(null); setCandidate(null); }
          }}
        />
      </View>
    );
  }

  // ── Request list ──────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="home" title="household_requests" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {openRequests.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons name="inbox-outline" size={48} color={color.outline} />
            <Text style={[textStyles.text_Bold, {fontSize:scale(15), marginTop:12}]}>
              No open requests
            </Text>
            <Text style={[textStyles.text_regular_gray, {textAlign:'center', fontSize:scale(12), marginTop:6}]}>
              New household job requests in your region will appear here.
            </Text>
          </View>
        ) : (
          openRequests.map((req, i) => {
            const meta      = STATUS_META[req.status];
            const isClaimed = req.agency_id === agentId;
            return (
              <View key={i} style={styles.requestCard}>
                <View style={styles.cardHeader}>
                  <View style={[styles.reqIcon, {backgroundColor:meta.bg}]}>
                    <MaterialCommunityIcons name="home-outline" size={20} color={meta.color} />
                  </View>
                  <View style={{flex:1, marginLeft:10}}>
                    <Text style={[textStyles.text_Bold, {fontSize:scale(14)}]}>
                      {req.job_type}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                      {req.arrangement} · {req.salary_range}
                    </Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
                      {req.region} · {req.experience_level}
                    </Text>
                  </View>
                  <View style={[styles.statusChip, {backgroundColor:meta.bg}]}>
                    <Text style={[{color:meta.color, fontSize:scale(9), fontFamily:'Kanit-Regular'}]}>
                      {meta.label}
                    </Text>
                  </View>
                </View>

                {req.additional_notes ? (
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginTop:6,
                    fontStyle:'italic', paddingHorizontal:4}]}>
                    "{req.additional_notes}"
                  </Text>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
                    Ref: {req.id} · {new Date(req.created_at).toLocaleDateString()}
                  </Text>
                  {req.status === REQUEST_STATUS.PENDING && (
                    <TouchableOpacity
                      style={styles.claimBtn}
                      onPress={() => { setSelected(req); handleClaim(req); }}>
                      <MaterialCommunityIcons name="briefcase-plus-outline" size={15} color={color.white} />
                      <Text style={[{color:color.white, fontSize:scale(11),
                        fontFamily:'Nunito-Bold', marginLeft:4}]}>
                        Claim & Match
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isClaimed && req.status === REQUEST_STATUS.ASSIGNED && (
                    <TouchableOpacity
                      style={[styles.claimBtn, {backgroundColor:'#9C27B0'}]}
                      onPress={() => { setSelected(req); setView('match'); }}>
                      <MaterialCommunityIcons name="account-search-outline" size={15} color={color.white} />
                      <Text style={[{color:color.white, fontSize:scale(11),
                        fontFamily:'Nunito-Bold', marginLeft:4}]}>
                        Select Candidate
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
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

const styles = StyleSheet.create({
  container:  {flex:1, backgroundColor:color.white},
  scroll:     {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  emptyCard: {
    backgroundColor:color.white, borderRadius:14, padding:40,
    alignItems:'center', elevation:2,
  },
  requestCard: {
    backgroundColor:color.white, borderRadius:14,
    padding:14, marginBottom:12, elevation:2,
  },
  cardHeader: {flexDirection:'row', alignItems:'flex-start'},
  reqIcon: {width:42, height:42, borderRadius:21, alignItems:'center', justifyContent:'center'},
  statusChip: {paddingHorizontal:8, paddingVertical:3, borderRadius:8},
  cardFooter: {
    flexDirection:'row', justifyContent:'space-between',
    alignItems:'center', marginTop:10, paddingTop:8,
    borderTopWidth:1, borderColor:color.light_primary,
  },
  claimBtn: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.primary, borderRadius:10,
    paddingHorizontal:12, paddingVertical:6,
  },
  // Match view
  requestSummary: {
    backgroundColor:color.white, borderRadius:12, padding:14, marginBottom:14, elevation:2,
  },
  summaryRow: {
    flexDirection:'row', justifyContent:'space-between',
    paddingVertical:4, borderBottomWidth:1, borderColor:'#F8F9FA',
  },
  privacyNote: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:'#FFF3E0', borderRadius:10, padding:10, marginBottom:14,
  },
  candidateCard: {
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginBottom:10, elevation:2, borderWidth:1.5, borderColor:color.outline,
  },
  candTop: {flexDirection:'row', alignItems:'center', marginBottom:10},
  candAvatar: {width:48, height:48, borderRadius:24, alignItems:'center', justifyContent:'center'},
  scoreBubble: {
    width:44, height:44, borderRadius:22, borderWidth:2,
    alignItems:'center', justifyContent:'center',
  },
  verifyBadges: {flexDirection:'row', gap:6, flexWrap:'wrap'},
  verifyChip: {
    flexDirection:'row', alignItems:'center',
    paddingHorizontal:7, paddingVertical:3, borderRadius:8,
  },
  selectedOverlay: {
    flexDirection:'row', alignItems:'center',
    marginTop:8, backgroundColor:color.white_primary,
    borderRadius:8, padding:6,
  },
  proposalFormCard: {
    backgroundColor:color.white, borderRadius:14, padding:14,
    marginTop:6, elevation:2,
  },
  inputBox: {
    borderWidth:1.5, borderColor:color.outline, borderRadius:10,
    paddingHorizontal:10, paddingVertical:8,
  },
});
