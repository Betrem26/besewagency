/**
 * RequestDetails — status tracker + proposal entry point
 * Pipeline: Pending → Proposal Received → Interview Scheduled → Contract Active
 */
import React, {useContext, useEffect} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {hh, hhShadow} from '../../styles/householdTheme';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  JobRequestContext,
  REQUEST_STATUS,
  STATUS_META,
} from '../../Hooks/useContext/JobRequestContext';

const PIPELINE = [
  REQUEST_STATUS.PENDING,
  REQUEST_STATUS.PROPOSAL_SENT,
  REQUEST_STATUS.INTERVIEW_SCHEDULED,
  REQUEST_STATUS.ACTIVE,
];

function pipelineIndex(status) {
  if (status === REQUEST_STATUS.ASSIGNED) return 0;
  if (status === REQUEST_STATUS.MATCH_ACCEPTED) return 2;
  if (status === REQUEST_STATUS.CONTRACT_PENDING) return 3;
  const i = PIPELINE.indexOf(status);
  return i >= 0 ? i : 0;
}

export default function RequestDetails({navigation, route}) {
  const {requestId, householdId: hhFromRoute} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {getRequestById, fetchHouseholdRequests} = useContext(JobRequestContext);
  const householdId = hhFromRoute || userInfo?._id || userInfo?.party_id || 'demo_hh';

  useEffect(() => {
    fetchHouseholdRequests(householdId);
  }, [householdId, fetchHouseholdRequests]);

  const request = getRequestById(householdId, requestId);
  if (!request) {
    return (
      <View style={s.center}>
        <Text style={s.empty}>Request not found</Text>
        <TouchableOpacity
          onPress={() => {
            if (navigation.canGoBack()) navigation.goBack();
            else navigation.getParent()?.navigate?.('hh-home');
          }}>
          <Text style={{color: color.primary, fontFamily: 'Nunito-Bold'}}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const meta = STATUS_META[request.status] || STATUS_META[REQUEST_STATUS.PENDING];
  const stepIdx = pipelineIndex(request.status);
  const proposal = request.proposal;

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={hh.primaryDeep} barStyle="light-content" />
      <LinearGradient
        colors={hh.headerGradient}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={s.header}>
        <TouchableOpacity
          style={s.hBack}
          onPress={() => {
            if (navigation.canGoBack()) navigation.goBack();
            else navigation.getParent()?.navigate?.('hh-home');
          }}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={s.hTitle}>{request.job_type || 'Worker request'}</Text>
          <Text style={s.hSub}>{request.id}</Text>
        </View>
        <View style={s.statusChip}>
          <Text style={s.statusChipText}>{meta.label}</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={s.scroll}>
        {/* Pipeline */}
        <Text style={s.section}>Status tracker</Text>
        <View style={s.pipeline}>
          {PIPELINE.map((st, i) => {
            const m = STATUS_META[st];
            const done = i <= stepIdx;
            return (
              <View key={st} style={s.pipeItem}>
                <View style={[s.pipeDot, done && {backgroundColor: m.color}]}>
                  <MaterialCommunityIcons
                    name={m.icon}
                    size={14}
                    color={done ? '#fff' : '#9CA3AF'}
                  />
                </View>
                {i < PIPELINE.length - 1 && (
                  <View style={[s.pipeLine, i < stepIdx && {backgroundColor: color.primary}]} />
                )}
                <Text style={[s.pipeLabel, done && {color: m.color}]}>{m.label}</Text>
              </View>
            );
          })}
        </View>

        {/* Request summary */}
        <Text style={s.section}>Request details</Text>
        <View style={s.card}>
          {[
            ['Arrangement', request.arrangement],
            ['Working days', (request.working_days || []).join(', ') || '—'],
            ['Offered salary', request.offered_salary ? `${Number(request.offered_salary).toLocaleString()} ETB` : '—'],
            ['Experience', request.experience_level || '—'],
            ['Languages', (request.languages || []).join(', ') || '—'],
            ['Location', request.location_summary || `${request.subcity || ''} ${request.woreda || ''}`.trim() || '—'],
            ['Broker', request.agency_name || 'Awaiting licensed broker'],
          ].map(([k, v], i) => (
            <View key={i} style={s.row}>
              <Text style={s.k}>{k}</Text>
              <Text style={s.v}>{v}</Text>
            </View>
          ))}
          {!!request.notes && (
            <View style={{marginTop: 8}}>
              <Text style={s.k}>Notes</Text>
              <Text style={s.vLeft}>{request.notes}</Text>
            </View>
          )}
        </View>

        {/* Proposal */}
        {proposal ? (
          <>
            <Text style={s.section}>Anonymized candidate proposal</Text>
            <TouchableOpacity
              style={s.propCard}
              activeOpacity={0.88}
              onPress={() =>
                navigation.navigate('proposal-view', {requestId, householdId})
              }>
              <TrustScoreBadge score={proposal.trust_score || 0} size="md" />
              <View style={{flex: 1, marginLeft: 12}}>
                <Text style={s.propRef}>{proposal.reference_code}</Text>
                <Text style={s.propExp} numberOfLines={2}>
                  {proposal.experience_summary || 'Verified candidate'}
                </Text>
                <View style={s.badgeMini}>
                  {proposal.id_verified && (
                    <MaterialCommunityIcons name="card-account-details" size={14} color={color.green} />
                  )}
                  {proposal.health_verified && (
                    <MaterialCommunityIcons name="hospital-box" size={14} color={color.green} />
                  )}
                  {proposal.tb_tested && (
                    <MaterialCommunityIcons name="shield-check" size={14} color={color.green} />
                  )}
                </View>
              </View>
              <AntDesign name="arrowright" size={18} color={color.primary} />
            </TouchableOpacity>
          </>
        ) : (
          <View style={s.wait}>
            <MaterialCommunityIcons name="account-search-outline" size={36} color={color.outline} />
            <Text style={s.waitTitle}>Waiting for broker proposal</Text>
            <Text style={s.waitSub}>
              Licensed agencies review your request and send anonymized matches. You cannot browse candidates directly.
            </Text>
          </View>
        )}

        {request.interview && (
          <>
            <Text style={s.section}>Interview</Text>
            <View style={s.card}>
              <Text style={s.vLeft}>{request.interview.location}</Text>
              <Text style={s.k}>{request.interview.note}</Text>
            </View>
          </>
        )}

        {(request.status === REQUEST_STATUS.INTERVIEW_SCHEDULED ||
          request.status === REQUEST_STATUS.MATCH_ACCEPTED ||
          request.status === REQUEST_STATUS.CONTRACT_PENDING ||
          request.status === REQUEST_STATUS.ACTIVE) && (
          <TouchableOpacity
            style={s.contractCta}
            onPress={() =>
              navigation.navigate(
                request.status === REQUEST_STATUS.ACTIVE ? 'active-contract' : 'contract-screen',
                {
                  requestId,
                  contractId: request.contract_id,
                  workerId: proposal?.reference_code,
                  workerName: proposal?.reference_code || 'Matched worker',
                  householdId,
                },
              )
            }>
            <MaterialCommunityIcons name="file-document-outline" size={20} color="#fff" />
            <Text style={s.contractCtaText}>
              {request.status === REQUEST_STATUS.ACTIVE ? 'View active contract' : 'Open digital contract'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: hh.bg},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hh.bg,
  },
  empty: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    marginBottom: 10,
    color: hh.ink,
  },
  header: {
    paddingTop: 52,
    paddingBottom: 22,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  hBack: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(17),
    color: '#fff',
    letterSpacing: 0.2,
  },
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: 'rgba(255,255,255,0.82)',
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statusChipText: {
    color: '#fff',
    fontFamily: 'Nunito-Bold',
    fontSize: scale(10),
  },
  scroll: {padding: 18, paddingBottom: 40},
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: hh.ink,
    marginBottom: 10,
    letterSpacing: 0.15,
  },
  pipeline: {
    flexDirection: 'row',
    backgroundColor: hh.card,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 6,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  pipeItem: {flex: 1, alignItems: 'center'},
  pipeDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: hh.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  pipeLine: {
    position: 'absolute',
    top: 14,
    left: '55%',
    right: '-45%',
    height: 2,
    backgroundColor: hh.line,
    zIndex: 0,
  },
  pipeLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(8),
    color: hh.faint,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 2,
  },
  card: {
    backgroundColor: hh.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 12,
  },
  k: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: hh.muted},
  v: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
  vLeft: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: hh.inkSoft,
    marginTop: 2,
  },
  propCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: hh.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: hh.primaryWash,
    ...hhShadow.card,
  },
  propRef: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: hh.ink},
  propExp: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 2,
  },
  badgeMini: {flexDirection: 'row', gap: 6, marginTop: 6},
  wait: {
    backgroundColor: hh.card,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: hh.lineSoft,
  },
  waitTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    marginTop: 8,
    color: hh.ink,
  },
  waitSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: hh.muted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  contractCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: hh.primary,
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 4,
    ...hhShadow.glow,
  },
  contractCtaText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
  },
});
