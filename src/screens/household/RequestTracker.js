/**
 * Household: My Requests list
 * Opens RequestDetails / ProposalView — no inline accept/reject or contact details.
 */
import React, {useContext, useEffect} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../components/Button/Button';
import {
  JobRequestContext,
  REQUEST_STATUS,
} from '../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

const PIPELINE_STAGES = [
  REQUEST_STATUS.PENDING,
  REQUEST_STATUS.PROPOSAL_SENT,
  REQUEST_STATUS.INTERVIEW_SCHEDULED,
  REQUEST_STATUS.ACTIVE,
];

function pipelineStep(status) {
  if (status === REQUEST_STATUS.ASSIGNED) return 1;
  if (
    status === REQUEST_STATUS.MATCH_ACCEPTED ||
    status === REQUEST_STATUS.CONTRACT_PENDING
  ) {
    return 3;
  }
  const i = PIPELINE_STAGES.indexOf(status);
  return i >= 0 ? i + 1 : 1;
}

export default function RequestTracker({navigation, route}) {
  const {householdId} = route?.params || {};
  const {userInfo} = useContext(AuthContext);
  const {
    getHouseholdRequests,
    fetchHouseholdRequests,
    STATUS_META,
  } = useContext(JobRequestContext);

  const hhId = householdId || userInfo?._id || userInfo?.party_id || 'demo_hh';

  useEffect(() => {
    fetchHouseholdRequests(hhId);
  }, [hhId, fetchHouseholdRequests]);

  const requests = getHouseholdRequests(hhId);

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="my_requests" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {requests.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons
              name="clipboard-text-clock-outline"
              size={56}
              color={color.outline}
            />
            <Text style={[textStyles.text_Bold, {fontSize: scale(16), marginTop: 12}]}>
              No requests yet
            </Text>
            <Text
              style={[
                textStyles.text_regular_gray,
                {fontSize: scale(13), textAlign: 'center', marginTop: 6},
              ]}>
              Post a job request and a licensed broker will find a verified worker for you.
            </Text>
            <View style={{marginTop: 20, width: '100%'}}>
              <Button
                theme="primary"
                label="post_job_request"
                onPress={() => navigation.navigate('post-request')}
              />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              {[
                {label: 'Total', val: requests.length, color: color.primary},
                {
                  label: 'Pending',
                  val: requests.filter(r => r.status === REQUEST_STATUS.PENDING).length,
                  color: '#9E9E9E',
                },
                {
                  label: 'Active',
                  val: requests.filter(r => r.status === REQUEST_STATUS.ACTIVE).length,
                  color: color.green,
                },
                {
                  label: 'Proposals',
                  val: requests.filter(r => r.status === REQUEST_STATUS.PROPOSAL_SENT).length,
                  color: '#3680E1',
                },
              ].map((s, i) => (
                <View key={i} style={[styles.summaryBox, {borderTopColor: s.color}]}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(18), color: s.color}]}>
                    {s.val}
                  </Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize: scale(9)}]}>
                    {s.label}
                  </Text>
                </View>
              ))}
            </View>

            {requests.map(req => (
              <RequestCard
                key={req.id}
                request={req}
                STATUS_META={STATUS_META}
                onPress={() =>
                  navigation.navigate('request-details', {
                    requestId: req.id,
                    householdId: hhId,
                  })
                }
              />
            ))}

            <View style={{marginTop: 6}}>
              <Button
                theme="secondary"
                label="post_new_request"
                onPress={() => navigation.navigate('post-request')}
              />
            </View>
          </>
        )}
        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

function RequestCard({request, STATUS_META, onPress}) {
  const meta = STATUS_META[request.status] || STATUS_META[REQUEST_STATUS.PENDING];
  const hasProposal = request.status === REQUEST_STATUS.PROPOSAL_SENT;

  return (
    <TouchableOpacity
      style={[styles.requestCard, hasProposal && styles.proposalHighlight]}
      onPress={onPress}
      activeOpacity={0.85}>
      {hasProposal && (
        <View style={styles.proposalBadge}>
          <MaterialCommunityIcons name="bell-ring" size={12} color={color.white} />
          <Text
            style={{
              color: color.white,
              fontSize: scale(9),
              marginLeft: 3,
              fontFamily: 'Kanit-Regular',
            }}>
            Proposal received!
          </Text>
        </View>
      )}
      <View style={styles.cardTop}>
        <View style={[styles.statusIcon, {backgroundColor: meta.bg}]}>
          <MaterialCommunityIcons name={meta.icon} size={22} color={meta.color} />
        </View>
        <View style={{flex: 1, marginLeft: 12}}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14)}]}>
            {request.job_type}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
            {request.arrangement}
            {request.offered_salary
              ? ` · ${Number(request.offered_salary).toLocaleString()} ETB`
              : request.salary_range
                ? ` · ${request.salary_range}`
                : ''}
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>
            {request.location_summary || request.subcity || request.region || '—'} · Ref:{' '}
            {request.id}
          </Text>
        </View>
        <AntDesign name="right" size={14} color={color.textGray} />
      </View>

      <View style={[styles.statusPill, {backgroundColor: meta.bg, borderColor: meta.color}]}>
        <View style={[styles.statusDot, {backgroundColor: meta.color}]} />
        <Text style={{color: meta.color, fontSize: scale(11), fontFamily: 'Kanit-Regular'}}>
          {meta.label}
        </Text>
      </View>

      <PipelineBar currentStatus={request.status} />

      <Text style={[textStyles.text_regular_gray, {fontSize: scale(9), marginTop: 6}]}>
        Submitted: {new Date(request.created_at).toLocaleDateString()}
        {request.agency_name ? `  ·  Broker: ${request.agency_name}` : ''}
      </Text>
    </TouchableOpacity>
  );
}

function PipelineBar({currentStatus}) {
  const currentStep = pipelineStep(currentStatus);

  return (
    <View style={styles.pipeline}>
      {PIPELINE_STAGES.map((stage, i) => {
        const step = i + 1;
        const done = step <= currentStep;
        const active = step === currentStep;
        return (
          <React.Fragment key={stage}>
            <View
              style={[
                styles.pipelineDot,
                {
                  backgroundColor: done ? color.primary : color.outline,
                  borderColor: active ? color.primary : 'transparent',
                  transform: [{scale: active ? 1.3 : 1}],
                },
              ]}>
              {done && !active && (
                <AntDesign name="check" size={8} color={color.white} />
              )}
            </View>
            {i < PIPELINE_STAGES.length - 1 && (
              <View
                style={[
                  styles.pipelineLine,
                  {
                    backgroundColor:
                      i + 2 <= currentStep ? color.primary : color.outline,
                  },
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  emptyBox: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 40,
    alignItems: 'center',
    elevation: 2,
  },
  summaryRow: {flexDirection: 'row', gap: 8, marginBottom: 14},
  summaryBox: {
    flex: 1,
    backgroundColor: color.white,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    elevation: 2,
    borderTopWidth: 3,
  },
  requestCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    position: 'relative',
  },
  proposalHighlight: {borderWidth: 2, borderColor: '#3680E1'},
  proposalBadge: {
    position: 'absolute',
    top: -8,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cardTop: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusDot: {width: 7, height: 7, borderRadius: 4, marginRight: 5},
  pipeline: {flexDirection: 'row', alignItems: 'center', marginTop: 8},
  pipelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pipelineLine: {flex: 1, height: 2},
});
