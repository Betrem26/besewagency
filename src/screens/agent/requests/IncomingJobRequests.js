/**
 * Incoming Household Job Requests (Agent/Broker)
 * Live: GET /household-requests/available + /claimed
 * Candidates: GET /employer/candidates
 * Proposal requires candidate_party_id
 */
import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {
  JobRequestContext,
  REQUEST_STATUS,
} from '../../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {rankCandidates} from '../../../services/MatchingService';
import {getUnifiedTrustScore} from '../../../utils/trustScoreCalculator';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';
import {
  agencyIdOf,
  agencyNameOf,
  candidateMatchesJobType,
  normalizeBrokerCandidates,
  requestIdOf,
} from '../../../utils/householdRequestHelpers';

const TIER_COLORS = {
  Gold: '#FFD700',
  Silver: '#A8A9AD',
  Bronze: '#CD7F32',
  Probation: color.red,
};

export default function IncomingJobRequests({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {getMyCandidates, partyProfile} = useContext(PartyContext);
  const {
    availableRequests,
    claimedRequests,
    claimRequest,
    sendProposal,
    fetchBrokerRequests,
    fetchBrokerRequestsServer,
    STATUS_META,
  } = useContext(JobRequestContext);

  const agentId = agencyIdOf(userInfo);
  const agentName = agencyNameOf(userInfo, partyProfile);

  const [view, setView] = useState('list');
  const [selectedRequest, setSelected] = useState(null);
  const [selectedCandidate, setCandidate] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [proposalNote, setProposalNote] = useState('');
  const [proposedSalary, setProposedSalary] = useState('');
  const [proposedStart, setProposedStart] = useState('');
  const [modal, setModal] = useState({
    visible: false,
    fail: false,
    title: '',
    message: '',
  });
  const [isLoading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // Agent uses job-service worker-requests, broker uses Party household-requests
  const [agentRequests, setAgentRequests] = useState([]);

  const refresh = useCallback(async () => {
    // Agent sees worker-requests from job-service (NOT Party household pipeline)
    const result = await fetchBrokerRequestsServer({});
    if (result?.success && result.data?.length > 0) {
      setAgentRequests(result.data.map(r => ({
        id: r._id || r.id,
        household_id: r.household_party_id,
        household_name: r.household_name || null,
        job_type: r.required_services?.[0] || 'Worker Request',
        arrangement: r.employment_type || '—',
        salary_range: r.salary_budget ? `${r.salary_budget} ${r.salary_currency || 'ETB'}` : '—',
        offered_salary: r.salary_budget,
        region: r.location || 'Addis Ababa',
        experience_level: r.experience_level || '—',
        status: r.status === 'open' ? REQUEST_STATUS.PENDING :
                r.status === 'assigned' ? REQUEST_STATUS.ASSIGNED :
                r.status,
        agency_id: r.broker_party_id || null,
        agency_name: null,
        created_at: r.created_at || r.createdAt || new Date().toISOString(),
        notes: r.schedule || null,
      })));
    } else {
      // Fallback: use availableRequests from context (Party API)
      setAgentRequests([]);
    }
  }, [fetchBrokerRequestsServer]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const loadCandidates = useCallback(async () => {
    setCandidatesLoading(true);
    try {
      const res = await getMyCandidates();
      setCandidates(res?.success ? normalizeBrokerCandidates(res.data) : []);
    } catch {
      setCandidates([]);
    } finally {
      setCandidatesLoading(false);
    }
  }, [getMyCandidates]);

  useEffect(() => {
    if (view === 'match') loadCandidates();
  }, [view, loadCandidates]);

  const openRequests = agentRequests.length > 0
    ? agentRequests
    : [
        ...availableRequests.filter(r => r.status === REQUEST_STATUS.PENDING),
        ...claimedRequests.filter(
          r =>
            r.status === REQUEST_STATUS.ASSIGNED ||
            r.status === REQUEST_STATUS.PROPOSAL_SENT,
        ),
      ].filter((r, i, arr) => {
        const id = requestIdOf(r);
        return id && arr.findIndex(x => requestIdOf(x) === id) === i;
      });

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const handleClaim = request => {
    const id = requestIdOf(request);
    Alert.alert(
      'Claim Request',
      `Claim this job request from ${request.household_name || 'household'}? You'll be responsible for finding a match.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Claim',
          onPress: async () => {
            setLoading(true);
            const result = await claimRequest(id, agentId, agentName);
            setLoading(false);
            if (!result?.success) {
              setModal({
                visible: true,
                fail: true,
                title: 'Claim failed',
                message: result?.message || 'Could not claim this request.',
              });
              return;
            }
            setSelected(
              result.data || {
                ...request,
                status: REQUEST_STATUS.ASSIGNED,
                agency_id: agentId,
                agency_name: agentName,
              },
            );
            setCandidate(null);
            setView('match');
          },
        },
      ],
    );
  };

  const handleSendProposal = async () => {
    if (!selectedCandidate?.candidate_party_id) {
      setModal({
        visible: true,
        fail: true,
        title: 'Select Candidate',
        message: 'Please select a candidate from your live roster.',
      });
      return;
    }
    if (!proposedSalary) {
      setModal({
        visible: true,
        fail: true,
        title: 'Missing Info',
        message: 'Please enter the proposed salary.',
      });
      return;
    }
    const amount = Number(proposedSalary);
    setLoading(true);
    try {
      const result = await sendProposal(requestIdOf(selectedRequest), {
        candidate_party_id: selectedCandidate.candidate_party_id,
        reference_code: selectedCandidate.reference_code,
        job_type: selectedRequest.job_type,
        experience_summary: selectedCandidate.experience_summary,
        trust_score: selectedCandidate.trust_score,
        trust_tier: selectedCandidate.trust_tier,
        id_verified: selectedCandidate.id_verified,
        health_verified: selectedCandidate.health_verified,
        tb_tested: selectedCandidate.tb_tested,
        languages: selectedCandidate.languages,
        employer_rating: selectedCandidate.employer_rating,
        proposed_salary: `${amount} ETB`,
        proposed_salary_amount: amount,
        proposed_start_date: proposedStart || 'To be agreed',
        agent_note: proposalNote,
      });
      if (!result?.success) {
        setModal({
          visible: true,
          fail: true,
          title: 'Proposal failed',
          message: result?.message || 'Could not send proposal.',
        });
        return;
      }
      setModal({
        visible: true,
        fail: false,
        title: 'Proposal Sent!',
        message: `Anonymized proposal for ${selectedCandidate.reference_code} has been sent to the household.`,
      });
    } catch {
      setModal({
        visible: true,
        fail: true,
        title: 'Error',
        message: 'Could not send proposal.',
      });
    } finally {
      setLoading(false);
    }
  };

  if (view === 'match' && selectedRequest) {
    const displayCandidates = rankCandidates(candidates, selectedRequest);

    return (
      <View style={{flex: 1, backgroundColor: color.white}}>
        <TransparentNav
          back
          backLabel="requests"
          title={`Match: ${selectedRequest.job_type}`}
          onBack={() => setView('list')}
        />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.requestSummary}>
            <Text
              style={[
                textStyles.text_Bold,
                {fontSize: scale(14), marginBottom: 6},
              ]}>
              Request from {selectedRequest.household_name || 'Household'}
            </Text>
            {[
              ['Job Type', selectedRequest.job_type],
              ['Arrangement', selectedRequest.employment_type || selectedRequest.arrangement],
              [
                'Salary',
                selectedRequest.salary_range ||
                  (selectedRequest.salary_budget != null
                    ? `${Number(selectedRequest.salary_budget).toLocaleString()} ETB`
                    : selectedRequest.offered_salary != null
                      ? `${Number(selectedRequest.offered_salary).toLocaleString()} ETB`
                      : null),
              ],
              ['Experience', selectedRequest.experience_level],
              [
                'Region',
                selectedRequest.region || selectedRequest.location_summary,
              ],
            ].map(([label, val], i) => (
              <View key={i} style={styles.summaryRow}>
                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {fontSize: scale(12), flex: 1},
                  ]}>
                  {label}
                </Text>
                <Text style={[textStyles.text_Bold, {fontSize: scale(12)}]}>
                  {val || '—'}
                </Text>
              </View>
            ))}
          </View>

          <Text
            style={[
              textStyles.text_Bold,
              {fontSize: scale(14), marginBottom: 10},
            ]}>
            Ranked Candidate Matches ({displayCandidates.length})
          </Text>
          <View style={styles.privacyNote}>
            <MaterialCommunityIcons
              name="shield-lock-outline"
              size={14}
              color="#FF9800"
            />
            <Text
              style={[
                textStyles.text_regular,
                {
                  fontSize: scale(11),
                  flex: 1,
                  marginLeft: 6,
                  color: color.textGray,
                },
              ]}>
              Only Trust Score, verification status, and experience are sent.
              Worker name/contact stay confidential until contract is signed.
            </Text>
          </View>

          {candidatesLoading ? (
            <ActivityIndicator color={color.primary} style={{marginVertical: 20}} />
          ) : candidates.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {textAlign: 'center', fontSize: scale(13)},
                ]}>
                No candidates in your roster. Register one first.
              </Text>
            </View>
          ) : (
            displayCandidates.map(c => {
              const matchScore = c.matchScore || 0;
              const details = c.matchDetails || {};
              const isTopMatch = details.isTopMatch;
              const candId = c.candidate_party_id || c.party_id || c._id || c.id;
              const selId = selectedCandidate ? (selectedCandidate.candidate_party_id || selectedCandidate.party_id || selectedCandidate._id || selectedCandidate.id) : null;
              const isSelected = !!selId && selId === candId;
              const computedScore = getUnifiedTrustScore(c);
              const tc = TIER_COLORS[c.trust_tier] || color.outline;
              const badgeBg = isTopMatch ? '#E8F5E9' : matchScore >= 60 ? '#FFF3E0' : '#F5F5F5';
              const badgeColor = isTopMatch ? '#2E7D32' : matchScore >= 60 ? '#E65100' : color.textGray;

              return (
                <TouchableOpacity
                  key={candId}
                  style={[
                    styles.candidateCard,
                    isSelected && {
                      borderColor: color.primary,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setCandidate(c)}>
                  {/* Match Score Badge */}
                  <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6}}>
                    <View style={{flexDirection: 'row', alignItems: 'center', backgroundColor: badgeBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6}}>
                      <AntDesign name={isTopMatch ? "star" : "checkcircleo"} size={12} color={badgeColor} />
                      <Text style={{fontSize: scale(11), color: badgeColor, fontFamily: 'Nunito-Bold', marginLeft: 4}}>
                        {matchScore}% Match {isTopMatch ? '★ Recommended Match' : ''}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.candTop}>
                    <View
                      style={[
                        styles.candAvatar,
                        {backgroundColor: tc + '20'},
                      ]}>
                      <MaterialCommunityIcons
                        name="account-outline"
                        size={26}
                        color={tc}
                      />
                    </View>
                    <View style={{flex: 1, marginLeft: 10}}>
                      <Text
                        style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
                        {c.reference_code}
                      </Text>
                      <Text
                        style={[
                          textStyles.text_regular_gray,
                          {fontSize: scale(11)},
                        ]}>
                        {c.experience_summary}
                      </Text>
                      <Text
                        style={[
                          textStyles.text_regular_gray,
                          {fontSize: scale(10)},
                        ]}>
                        {(c.languages || []).join(', ') || '—'}
                      </Text>
                    </View>
                    <View style={{alignItems: 'center'}}>
                      <View
                        style={[
                          styles.scoreBubble,
                          {borderColor: tc, backgroundColor: tc + '15'},
                        ]}>
                        <Text
                          style={[
                            textStyles.text_Bold,
                            {fontSize: scale(16), color: tc},
                          ]}>
                          {computedScore}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: scale(9),
                          color: tc,
                          fontFamily: 'Kanit-Regular',
                        }}>
                        {c.trust_tier}
                      </Text>
                    </View>
                  </View>

                  {/* Match Reasons Pills */}
                  {details.badges && details.badges.length > 0 && (
                    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6, marginBottom: 4}}>
                      {details.badges.map((b, idx) => (
                        <View key={idx} style={{backgroundColor: color.light_primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4}}>
                          <Text style={{fontSize: scale(9), color: color.primary, fontFamily: 'Kanit-Regular'}}>
                            ✓ {b}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.verifyBadges}>
                    {[
                      {
                        icon: 'card-account-details-outline',
                        label: 'ID',
                        done: c.id_verified,
                      },
                      {
                        icon: 'heart-pulse',
                        label: 'Health',
                        done: c.health_verified,
                      },
                      {icon: 'lungs', label: 'TB Test', done: c.tb_tested},
                    ].map((b, j) => (
                      <View
                        key={j}
                        style={[
                          styles.verifyChip,
                          {
                            backgroundColor: b.done
                              ? color.light_green
                              : '#F5F5F5',
                          },
                        ]}>
                        <MaterialCommunityIcons
                          name={b.icon}
                          size={12}
                          color={b.done ? color.green : color.outline}
                        />
                        <Text
                          style={{
                            fontSize: scale(9),
                            marginLeft: 3,
                            fontFamily: 'Kanit-Regular',
                            color: b.done ? color.green : color.textGray,
                          }}>
                          {b.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                  {isSelected && (
                    <View style={styles.selectedOverlay}>
                      <AntDesign
                        name="checkcircle"
                        size={16}
                        color={color.primary}
                      />
                      <Text
                        style={{
                          color: color.primary,
                          fontSize: scale(11),
                          marginLeft: 4,
                          fontFamily: 'Kanit-Regular',
                        }}>
                        Selected for proposal
                      </Text>
                    </View>
                  )}

                  {/* Inline Proposal Details for Selected Candidate */}
                  {isSelected && (
                    <View style={[styles.proposalFormCard, {marginTop: 12, borderColor: color.primary, borderWidth: 1.5, backgroundColor: '#FAFAFA'}]}>
                      <Text
                        style={[
                          textStyles.text_Bold,
                          {fontSize: scale(14), marginBottom: 12, color: color.primary},
                        ]}>
                        Proposal Details
                      </Text>
                      <View style={{marginBottom: 10}}>
                        <Text
                          style={[
                            textStyles.text_regular_gray,
                            {
                              fontSize: scale(12),
                              marginBottom: 4,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          Proposed salary (ETB/month) *
                        </Text>
                        <View style={styles.inputBox}>
                          <TextInput
                            style={[
                              textStyles.text_regular,
                              {flex: 1, fontSize: scale(13)},
                            ]}
                            placeholder="e.g. 3500"
                            placeholderTextColor={color.outline}
                            value={proposedSalary}
                            onChangeText={setProposedSalary}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>
                      <View style={{marginBottom: 10}}>
                        <Text
                          style={[
                            textStyles.text_regular_gray,
                            {
                              fontSize: scale(12),
                              marginBottom: 4,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          Proposed start date
                        </Text>
                        <View style={styles.inputBox}>
                          <TextInput
                            style={[
                              textStyles.text_regular,
                              {flex: 1, fontSize: scale(13)},
                            ]}
                            placeholder="DD/MM/YYYY or 'As soon as possible'"
                            placeholderTextColor={color.outline}
                            value={proposedStart}
                            onChangeText={setProposedStart}
                          />
                        </View>
                      </View>
                      <View style={{marginBottom: 14}}>
                        <Text
                          style={[
                            textStyles.text_regular_gray,
                            {
                              fontSize: scale(12),
                              marginBottom: 4,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          Agent note to household
                        </Text>
                        <View style={[styles.inputBox, {minHeight: 80}]}>
                          <TextInput
                            style={[
                              textStyles.text_regular,
                              {
                                flex: 1,
                                fontSize: scale(13),
                                textAlignVertical: 'top',
                              },
                            ]}
                            placeholder="Brief note about this candidate's suitability..."
                            placeholderTextColor={color.outline}
                            value={proposalNote}
                            onChangeText={v => v.length <= 300 && setProposalNote(v)}
                            multiline
                          />
                        </View>
                      </View>
                      <Button
                        theme="primary"
                        label={isLoading ? 'Sending Proposal...' : 'Send Proposal to Household'}
                        onPress={handleSendProposal}
                        disabled={isLoading}
                      />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}

          <View style={{marginTop: 10}}>
            <Button
              theme="secondary"
              label="Back to Requests"
              onPress={() => setView('list')}
            />
          </View>
          <View style={{height: 30}} />
        </ScrollView>

        <SuccessFailModal
          modalVisibility={modal.visible}
          setModalVisibility={v => setModal(p => ({...p, visible: v}))}
          fail={modal.fail}
          title={modal.title}
          message={modal.message}
          handleClose={() => {
            setModal(p => ({...p, visible: false}));
            if (!modal.fail) {
              setView('list');
              setSelected(null);
              setCandidate(null);
              refresh();
            }
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="home" title="job_requests" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {openRequests.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="inbox-outline"
              size={48}
              color={color.outline}
            />
            <Text
              style={[
                textStyles.text_Bold,
                {fontSize: scale(15), marginTop: 12},
              ]}>
              No open requests
            </Text>
            <Text
              style={[
                textStyles.text_regular_gray,
                {
                  textAlign: 'center',
                  fontSize: scale(12),
                  marginTop: 6,
                },
              ]}>
              New household job requests will appear here. Pull to refresh.
            </Text>
          </View>
        ) : (
          openRequests.map(req => {
            const meta =
              STATUS_META[req.status] || STATUS_META[REQUEST_STATUS.PENDING];
            const isClaimed =
              agentId && String(req.agency_id) === String(agentId);
            const id = requestIdOf(req);
            return (
              <View key={id} style={styles.requestCard}>
                <View style={styles.cardHeader}>
                  <View style={[styles.reqIcon, {backgroundColor: meta.bg}]}>
                    <MaterialCommunityIcons
                      name="home-outline"
                      size={20}
                      color={meta.color}
                    />
                  </View>
                  <View style={{flex: 1, marginLeft: 10}}>
                    <Text
                      style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
                      {req.job_type}
                    </Text>
                    <Text
                      style={[
                        textStyles.text_regular_gray,
                        {fontSize: scale(11)},
                      ]}>
                      {req.employment_type || req.arrangement} ·{' '}
                      {req.salary_range ||
                        (req.salary_budget != null
                          ? `${Number(req.salary_budget).toLocaleString()} ETB`
                          : req.offered_salary != null
                            ? `${Number(req.offered_salary).toLocaleString()} ETB`
                            : '—')}
                    </Text>
                    <Text
                      style={[
                        textStyles.text_regular_gray,
                        {fontSize: scale(10)},
                      ]}>
                      {req.region || req.location_summary || '—'}
                      {req.experience_level
                        ? ` · ${req.experience_level}`
                        : ''}
                    </Text>
                  </View>
                  <View
                    style={[styles.statusChip, {backgroundColor: meta.bg}]}>
                    <Text
                      style={{
                        color: meta.color,
                        fontSize: scale(9),
                        fontFamily: 'Kanit-Regular',
                      }}>
                      {meta.label}
                    </Text>
                  </View>
                </View>

                {req.additional_notes || req.notes ? (
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {
                        fontSize: scale(11),
                        marginTop: 6,
                        fontStyle: 'italic',
                        paddingHorizontal: 4,
                      },
                    ]}>
                    "{req.additional_notes || req.notes}"
                  </Text>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {fontSize: scale(10)},
                    ]}>
                    Ref: {id}
                    {req.created_at
                      ? ` · ${new Date(req.created_at).toLocaleDateString()}`
                      : ''}
                  </Text>
                  {req.status === REQUEST_STATUS.PENDING && (
                    <TouchableOpacity
                      style={styles.claimBtn}
                      onPress={() => handleClaim(req)}>
                      <MaterialCommunityIcons
                        name="briefcase-plus-outline"
                        size={15}
                        color={color.white}
                      />
                      <Text
                        style={{
                          color: color.white,
                          fontSize: scale(11),
                          fontFamily: 'Nunito-Bold',
                          marginLeft: 4,
                        }}>
                        Claim & Match
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isClaimed &&
                    req.status === REQUEST_STATUS.ASSIGNED && (
                      <TouchableOpacity
                        style={[
                          styles.claimBtn,
                          {backgroundColor: '#9C27B0'},
                        ]}
                        onPress={() => {
                          setSelected(req);
                          setView('match');
                        }}>
                        <MaterialCommunityIcons
                          name="account-search-outline"
                          size={15}
                          color={color.white}
                        />
                        <Text
                          style={{
                            color: color.white,
                            fontSize: scale(11),
                            fontFamily: 'Nunito-Bold',
                            marginLeft: 4,
                          }}>
                          Select Candidate
                        </Text>
                      </TouchableOpacity>
                    )}
                </View>
              </View>
            );
          })
        )}
        <View style={{height: 30}} />
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => setModal(p => ({...p, visible: false}))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  emptyCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 40,
    alignItems: 'center',
    elevation: 2,
  },
  requestCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'flex-start'},
  reqIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChip: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: color.light_primary,
  },
  claimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  requestSummary: {
    backgroundColor: color.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    elevation: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderColor: '#F8F9FA',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF3E0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  candidateCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
    borderWidth: 1.5,
    borderColor: color.outline,
  },
  candTop: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  candAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBadges: {flexDirection: 'row', gap: 6, flexWrap: 'wrap'},
  verifyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  selectedOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: color.white_primary,
    borderRadius: 8,
    padding: 6,
  },
  proposalFormCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginTop: 6,
    elevation: 2,
  },
  inputBox: {
    borderWidth: 1.5,
    borderColor: color.outline,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
