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
import {color} from '../../styles/Styles';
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
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <View style={s.header}>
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
        <View style={[s.statusChip, {backgroundColor: 'rgba(255,255,255,0.2)'}]}>
          <Text style={s.statusChipText}>{meta.label}</Text>
        </View>
      </View>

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
  root: {flex: 1, backgroundColor: '#F4F6FB'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  empty: {fontFamily: 'Nunito-Bold', fontSize: scale(16), marginBottom: 10},
  header: {
    backgroundColor: color.primary, paddingTop: 48, paddingBottom: 16,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  hBack: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: '#fff'},
  hSub: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: 'rgba(255,255,255,0.75)'},
  statusChip: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10},
  statusChipText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(10)},
  scroll: {padding: 16, paddingBottom: 40},
  section: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827', marginBottom: 10},
  pipeline: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 6, marginBottom: 18, elevation: 2,
  },
  pipeItem: {flex: 1, alignItems: 'center'},
  pipeDot: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#E5E7EB',
    alignItems: 'center', justifyContent: 'center', zIndex: 1,
  },
  pipeLine: {
    position: 'absolute', top: 13, left: '55%', right: '-45%',
    height: 2, backgroundColor: '#E5E7EB', zIndex: 0,
  },
  pipeLabel: {
    fontFamily: 'Kanit-Regular', fontSize: scale(8), color: '#9CA3AF',
    textAlign: 'center', marginTop: 6, paddingHorizontal: 2,
  },
  card: {backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 16, elevation: 2},
  row: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, gap: 12},
  k: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray},
  v: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#111827', flexShrink: 1, textAlign: 'right'},
  vLeft: {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: '#374151', marginTop: 2},
  propCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 16,
    elevation: 3, borderWidth: 1.5, borderColor: color.light_primary,
  },
  propRef: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  propExp: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 2},
  badgeMini: {flexDirection: 'row', gap: 6, marginTop: 6},
  wait: {
    backgroundColor: '#fff', borderRadius: 14, padding: 24, alignItems: 'center',
    marginBottom: 16, elevation: 1,
  },
  waitTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(14), marginTop: 8},
  waitSub: {
    fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray,
    textAlign: 'center', marginTop: 6, lineHeight: 18,
  },
  contractCta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 14, paddingVertical: 14, marginTop: 4,
  },
  contractCtaText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
});
