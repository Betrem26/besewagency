/**
 * Broker Request Feed — live Party APIs
 * GET /household-requests/available | /claimed
 * POST claim + proposals (requires candidate_party_id)
 * Candidates: GET /employer/candidates (no demo list)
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
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {
  JobRequestContext,
  REQUEST_STATUS,
} from '../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {
  agencyIdOf,
  agencyNameOf,
  candidateMatchesJobType,
  normalizeBrokerCandidates,
  requestIdOf,
} from '../../utils/householdRequestHelpers';

const TIER_COLORS = {Gold: '#FFD700', Silver: '#A8A9AD', Bronze: '#CD7F32'};

export default function BrokerRequestFeed({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {getMyCandidates, partyProfile} = useContext(PartyContext);
  const {
    availableRequests,
    claimedRequests,
    claimRequest,
    sendProposal,
    loadBrokerRequests,
    STATUS_META,
    isLoading: ctxLoading,
  } = useContext(JobRequestContext);

  const brokerId = agencyIdOf(userInfo);
  const brokerName = agencyNameOf(userInfo, partyProfile);

  const [view, setView] = useState('list');
  const [selected, setSelected] = useState(null);
  const [candidate, setCandidate] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [proposedSalary, setSalary] = useState('');
  const [note, setNote] = useState('');
  const [isLoading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState({
    visible: false,
    fail: false,
    title: '',
    message: '',
  });
  const [activeTab, setActiveTab] = useState('open');
  const [feedHint, setFeedHint] = useState('');

  const refreshFeeds = useCallback(async () => {
    const result = await loadBrokerRequests();
    const check = result?.authCheck;
    const meta = result?.availableMeta;
    if (meta && meta.ok === false) {
      setFeedHint(meta.message || 'Could not load open requests.');
      return;
    }
    if (check?.ok) {
      if (check.can_access_available === false) {
        setFeedHint(
          `No access to open feed. JWT role=${check.role || '?'} (need broker or agency). Log out and login as broker.`,
        );
      } else if (
        (check.pending_count === 0 || check.pending_count == null) &&
        !(result?.available?.length > 0)
      ) {
        setFeedHint(
          'Server pending_count is 0 — no pending requests in DB. Household must create again (201 + pending), then pull to refresh here.',
        );
      } else {
        setFeedHint('');
      }
    } else if (check && !check.ok) {
      setFeedHint(
        check.message ||
          'auth-check failed. Re-login after Account/Party deploy so JWT claims match.',
      );
    } else {
      setFeedHint('');
    }
  }, [loadBrokerRequests]);

  useEffect(() => {
    refreshFeeds();
  }, [refreshFeeds]);

  const loadCandidates = useCallback(async () => {
    setCandidatesLoading(true);
    try {
      const res = await getMyCandidates();
      if (res?.success) {
        setCandidates(normalizeBrokerCandidates(res.data));
      } else {
        setCandidates([]);
      }
    } catch {
      setCandidates([]);
    } finally {
      setCandidatesLoading(false);
    }
  }, [getMyCandidates]);

  useEffect(() => {
    if (view === 'match') loadCandidates();
  }, [view, loadCandidates]);

  const openReqs = availableRequests.filter(
    r => r.status === REQUEST_STATUS.PENDING,
  );
  const claimedReqs = claimedRequests.filter(
    r =>
      r.status === REQUEST_STATUS.ASSIGNED ||
      (brokerId &&
        String(r.agency_id) === String(brokerId) &&
        r.status === REQUEST_STATUS.ASSIGNED),
  );
  // Prefer dedicated claimed list; dedupe by id
  const claimedUnique = (() => {
    const map = new Map();
    [...claimedRequests, ...claimedReqs].forEach(r => {
      const id = requestIdOf(r);
      if (id) map.set(id, r);
    });
    return [...map.values()].filter(
      r =>
        r.status === REQUEST_STATUS.ASSIGNED ||
        r.status === REQUEST_STATUS.PROPOSAL_SENT,
    );
  })();

  const doneReqs = claimedRequests.filter(r =>
    [
      REQUEST_STATUS.PROPOSAL_SENT,
      REQUEST_STATUS.MATCH_ACCEPTED,
      REQUEST_STATUS.INTERVIEW_SCHEDULED,
      REQUEST_STATUS.CONTRACT_PENDING,
      REQUEST_STATUS.ACTIVE,
      REQUEST_STATUS.COMPLETED,
    ].includes(r.status),
  );

  const TABS = [
    {key: 'open', label: `Open (${openReqs.length})`, data: openReqs},
    {
      key: 'claimed',
      label: `Claimed (${claimedUnique.filter(r => r.status === REQUEST_STATUS.ASSIGNED).length})`,
      data: claimedUnique.filter(r => r.status === REQUEST_STATUS.ASSIGNED),
    },
    {key: 'done', label: `Done (${doneReqs.length})`, data: doneReqs},
  ];
  const currentData = TABS.find(t => t.key === activeTab)?.data || [];

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshFeeds();
    setRefreshing(false);
  };

  const handleClaim = req => {
    const id = requestIdOf(req);
    Alert.alert(
      'Claim Request',
      `Claim request from "${req.household_name || 'Household'}" for ${req.job_type}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Claim',
          onPress: async () => {
            setLoading(true);
            const result = await claimRequest(id, brokerId, brokerName);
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
            const updated = result.data || {
              ...req,
              status: REQUEST_STATUS.ASSIGNED,
              agency_id: brokerId,
              agency_name: brokerName,
            };
            setSelected(updated);
            setCandidate(null);
            setSalary('');
            setNote('');
            setView('match');
          },
        },
      ],
    );
  };

  const handleSendProposal = async () => {
    if (!candidate?.candidate_party_id) {
      setModal({
        visible: true,
        fail: true,
        title: 'Select candidate',
        message: 'Pick a candidate from your live roster.',
      });
      return;
    }
    if (!proposedSalary) {
      setModal({
        visible: true,
        fail: true,
        title: 'Missing salary',
        message: 'Enter proposed salary (ETB/month).',
      });
      return;
    }
    const amount = Number(proposedSalary);
    setLoading(true);
    try {
      const result = await sendProposal(requestIdOf(selected), {
        candidate_party_id: candidate.candidate_party_id,
        reference_code: candidate.reference_code,
        job_type: selected.job_type,
        experience_summary: candidate.experience_summary,
        trust_score: candidate.trust_score,
        trust_tier: candidate.trust_tier,
        id_verified: candidate.id_verified,
        health_verified: candidate.health_verified,
        tb_tested: candidate.tb_tested,
        languages: candidate.languages,
        employer_rating: candidate.employer_rating,
        proposed_salary: `${amount} ETB`,
        proposed_salary_amount: amount,
        proposed_start_date: 'Within 7 days',
        agent_note: note,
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
        message: `Anonymized proposal for ${candidate.reference_code} sent. Commission: ${Math.round(amount * 0.1).toLocaleString()} ETB (10% first month).`,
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

  if (view === 'match' && selected) {
    const matched = candidates.filter(c =>
      candidateMatchesJobType(c, selected.job_type),
    );
    return (
      <View style={{flex: 1, backgroundColor: color.white}}>
        <TransparentNav back backLabel="requests" title="select_candidate" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View
            style={[
              styles.card,
              {borderLeftWidth: 4, borderLeftColor: color.primary},
            ]}>
            <Text
              style={[
                textStyles.text_Bold,
                {fontSize: scale(14), marginBottom: 8},
              ]}>
              Household Request
            </Text>
            {[
              ['Job Type', selected.job_type],
              ['Arrangement', selected.arrangement],
              [
                'Salary',
                selected.salary_range ||
                  (selected.offered_salary != null
                    ? `${Number(selected.offered_salary).toLocaleString()} ETB`
                    : null),
              ],
              ['Region', selected.region || selected.location_summary],
              ['Experience Needed', selected.experience_level],
              ['Notes', selected.additional_notes || selected.notes],
            ].map(([l, v], i) => (
              <View key={i} style={styles.detailRow}>
                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {fontSize: scale(12), flex: 1},
                  ]}>
                  {l}
                </Text>
                <Text
                  style={[
                    textStyles.text_Bold,
                    {fontSize: scale(12), flex: 1.4, textAlign: 'right'},
                  ]}>
                  {v || '—'}
                </Text>
              </View>
            ))}
          </View>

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
              Only Trust Score, verification, and experience are sent. Worker
              name, phone, address, and candidate_party_id stay hidden from the
              household.
            </Text>
          </View>

          <Text
            style={[
              textStyles.text_Bold,
              {fontSize: scale(14), marginBottom: 10},
            ]}>
            Your Candidates (live roster)
          </Text>

          {candidatesLoading ? (
            <ActivityIndicator color={color.primary} style={{marginVertical: 24}} />
          ) : matched.length === 0 ? (
            <View style={[styles.card, {alignItems: 'center', padding: 30}]}>
              <Text
                style={[textStyles.text_regular_gray, {textAlign: 'center'}]}>
                {candidates.length === 0
                  ? 'No candidates in your roster yet.'
                  : `No candidates match "${selected.job_type}".`}
              </Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => navigation.navigate('broker-add-candidate')}>
                <AntDesign name="pluscircleo" size={16} color={color.primary} />
                <Text
                  style={[
                    textStyles.text_regular,
                    {
                      color: color.primary,
                      marginLeft: 6,
                      fontSize: scale(13),
                    },
                  ]}>
                  Register a Candidate
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            matched.map(c => {
              const tc = TIER_COLORS[c.trust_tier] || color.outline;
              const isSelected =
                candidate?.candidate_party_id === c.candidate_party_id;
              return (
                <TouchableOpacity
                  key={c.candidate_party_id}
                  style={[
                    styles.candCard,
                    isSelected && {
                      borderColor: color.primary,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setCandidate(c)}>
                  <View style={styles.candTop}>
                    <View
                      style={[styles.candAvatar, {backgroundColor: tc + '20'}]}>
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
                        {c.job_types?.length
                          ? ` · ${c.job_types.join(', ')}`
                          : ''}
                      </Text>
                    </View>
                    <TrustScoreBadge score={c.trust_score} size="sm" />
                  </View>
                  <View style={styles.verBadges}>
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
                      {icon: 'lungs', label: 'TB', done: c.tb_tested},
                    ].map((b, j) => (
                      <View
                        key={j}
                        style={[
                          styles.vChip,
                          {
                            backgroundColor: b.done
                              ? color.light_green
                              : '#F5F5F5',
                          },
                        ]}>
                        <MaterialCommunityIcons
                          name={b.icon}
                          size={11}
                          color={b.done ? color.green : color.outline}
                        />
                        <Text
                          style={{
                            fontSize: scale(9),
                            marginLeft: 2,
                            fontFamily: 'Kanit-Regular',
                            color: b.done ? color.green : color.textGray,
                          }}>
                          {b.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                  {isSelected && (
                    <View style={styles.selectedRow}>
                      <AntDesign
                        name="checkcircle"
                        size={14}
                        color={color.primary}
                      />
                      <Text
                        style={[
                          textStyles.text_regular,
                          {
                            color: color.primary,
                            marginLeft: 6,
                            fontSize: scale(12),
                          },
                        ]}>
                        Selected for proposal
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}

          {candidate && (
            <View style={styles.card}>
              <Text
                style={[
                  textStyles.text_Bold,
                  {fontSize: scale(14), marginBottom: 10},
                ]}>
                Proposal Details
              </Text>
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
                  onChangeText={setSalary}
                  keyboardType="numeric"
                />
              </View>
              {proposedSalary && !isNaN(Number(proposedSalary)) && (
                <Text
                  style={[
                    textStyles.text_Bold,
                    {
                      color: color.green,
                      fontSize: scale(12),
                      marginBottom: 8,
                    },
                  ]}>
                  Your commission:{' '}
                  {Math.round(Number(proposedSalary) * 0.1).toLocaleString()}{' '}
                  ETB (10% first month)
                </Text>
              )}
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {
                    fontSize: scale(12),
                    marginBottom: 4,
                    marginTop: 4,
                    textTransform: 'capitalize',
                  },
                ]}>
                Note to household (optional)
              </Text>
              <View style={[styles.inputBox, {minHeight: 70}]}>
                <TextInput
                  style={[
                    textStyles.text_regular,
                    {
                      flex: 1,
                      fontSize: scale(13),
                      textAlignVertical: 'top',
                    },
                  ]}
                  placeholder="Brief note about suitability..."
                  placeholderTextColor={color.outline}
                  value={note}
                  onChangeText={v => v.length <= 300 && setNote(v)}
                  multiline
                />
              </View>
              <View style={{marginTop: 10}}>
                <Button
                  theme="primary"
                  label={isLoading ? 'sending...' : 'send_anonymized_proposal'}
                  onPress={handleSendProposal}
                  disabled={isLoading}
                />
              </View>
            </View>
          )}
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
              refreshFeeds();
            }
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="home" title="household_requests" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        <View style={styles.tabBar}>
          {TABS.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, activeTab === t.key && styles.tabActive]}
              onPress={() => setActiveTab(t.key)}>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    fontSize: scale(12),
                    color:
                      activeTab === t.key ? color.primary : color.textGray,
                  },
                ]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {(ctxLoading || isLoading) && currentData.length === 0 ? (
          <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
        ) : currentData.length === 0 ? (
          <View style={[styles.card, {alignItems: 'center', padding: 40}]}>
            <MaterialCommunityIcons
              name="inbox-outline"
              size={48}
              color={color.outline}
            />
            <Text
              style={[
                textStyles.text_regular_gray,
                {
                  marginTop: 12,
                  textAlign: 'center',
                  fontSize: scale(13),
                },
              ]}>
              {activeTab === 'open'
                ? 'No open household requests.'
                : activeTab === 'claimed'
                  ? 'No claimed requests.'
                  : 'No completed requests.'}
            </Text>
            {activeTab === 'open' && !!feedHint && (
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    marginTop: 12,
                    textAlign: 'center',
                    fontSize: scale(11),
                    color: '#B45309',
                    lineHeight: scale(16),
                  },
                ]}>
                {feedHint}
              </Text>
            )}
            <Text
              style={[
                textStyles.text_regular_gray,
                {
                  marginTop: 10,
                  textAlign: 'center',
                  fontSize: scale(11),
                },
              ]}>
              Broker must login with Account role broker (or agency for agency
              accounts). Pull to refresh after household creates a live request.
            </Text>
          </View>
        ) : (
          currentData.map(req => {
            const meta =
              STATUS_META[req.status] || STATUS_META[REQUEST_STATUS.PENDING];
            const isMine =
              brokerId && String(req.agency_id) === String(brokerId);
            const id = requestIdOf(req);
            return (
              <View key={id} style={styles.reqCard}>
                <View style={styles.reqTop}>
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
                      {req.arrangement} ·{' '}
                      {req.salary_range ||
                        (req.offered_salary != null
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
                <View style={styles.reqFooter}>
                  <Text
                    style={[
                      textStyles.text_regular_gray,
                      {fontSize: scale(10), flex: 1},
                    ]}>
                    {req.created_at
                      ? new Date(req.created_at).toLocaleDateString()
                      : ''}
                    {req.household_name ? `  ·  ${req.household_name}` : ''}
                  </Text>
                  {req.status === REQUEST_STATUS.PENDING && (
                    <TouchableOpacity
                      style={styles.claimBtn}
                      onPress={() => handleClaim(req)}>
                      <MaterialCommunityIcons
                        name="briefcase-plus-outline"
                        size={14}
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
                  {(isMine || !brokerId) &&
                    req.status === REQUEST_STATUS.ASSIGNED && (
                      <TouchableOpacity
                        style={[
                          styles.claimBtn,
                          {backgroundColor: '#9C27B0'},
                        ]}
                        onPress={() => {
                          setSelected(req);
                          setCandidate(null);
                          setSalary(
                            req.offered_salary != null
                              ? String(req.offered_salary)
                              : '',
                          );
                          setNote('');
                          setView('match');
                        }}>
                        <MaterialCommunityIcons
                          name="account-search-outline"
                          size={14}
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
  tabBar: {
    flexDirection: 'row',
    backgroundColor: color.white,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    elevation: 1,
  },
  tab: {flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10},
  tabActive: {backgroundColor: color.light_primary},
  card: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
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
  reqCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  reqTop: {flexDirection: 'row', alignItems: 'flex-start'},
  reqIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChip: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  reqFooter: {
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
  candCard: {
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
  verBadges: {flexDirection: 'row', gap: 6, flexWrap: 'wrap'},
  vChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.white_primary,
    borderRadius: 8,
    padding: 6,
    marginTop: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: color.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 12,
  },
  inputBox: {
    borderWidth: 1.5,
    borderColor: color.outline,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 4,
  },
});
