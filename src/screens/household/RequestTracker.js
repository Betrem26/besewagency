/**
 * Household: My Requests list
 * Opens RequestDetails / ProposalView — no inline accept/reject or contact details.
 */
import React, {useContext, useEffect} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import {hh, hhShadow} from '../../styles/householdTheme';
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
      <StatusBar backgroundColor={hh.primaryDeep} barStyle="light-content" />
      <LinearGradient
        colors={hh.headerGradient}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.header}>
        <Text style={styles.hTitle}>My requests</Text>
        <Text style={styles.hSub}>
          Track worker requests your household sent to brokers
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {requests.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons
                name="clipboard-text-clock-outline"
                size={36}
                color={hh.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>No requests yet</Text>
            <Text style={styles.emptySub}>
              Your household sends a request once — licensed brokers match verified
              workers.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('post-request')}
              activeOpacity={0.9}>
              <Text style={styles.primaryBtnText}>Request a worker</Text>
              <AntDesign name="arrowright" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              {[
                {label: 'Total', val: requests.length, tint: hh.primary},
                {
                  label: 'Pending',
                  val: requests.filter(r => r.status === REQUEST_STATUS.PENDING)
                    .length,
                  tint: hh.muted,
                },
                {
                  label: 'Active',
                  val: requests.filter(r => r.status === REQUEST_STATUS.ACTIVE)
                    .length,
                  tint: hh.success,
                },
                {
                  label: 'Proposals',
                  val: requests.filter(
                    r => r.status === REQUEST_STATUS.PROPOSAL_SENT,
                  ).length,
                  tint: hh.primaryDeep,
                },
              ].map((s, i) => (
                <View
                  key={i}
                  style={[styles.summaryBox, {borderTopColor: s.tint}]}>
                  <Text style={[styles.summaryVal, {color: s.tint}]}>
                    {s.val}
                  </Text>
                  <Text style={styles.summaryLabel}>{s.label}</Text>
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

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => navigation.navigate('post-request')}
              activeOpacity={0.88}>
              <MaterialCommunityIcons name="plus" size={18} color={hh.primary} />
              <Text style={styles.secondaryBtnText}>New request</Text>
            </TouchableOpacity>
          </>
        )}
        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

function RequestCard({request, STATUS_META, onPress}) {
  const meta =
    STATUS_META[request.status] || STATUS_META[REQUEST_STATUS.PENDING];
  const hasProposal = request.status === REQUEST_STATUS.PROPOSAL_SENT;

  return (
    <TouchableOpacity
      style={[styles.requestCard, hasProposal && styles.proposalHighlight]}
      onPress={onPress}
      activeOpacity={0.85}>
      {hasProposal ? (
        <View style={styles.proposalBadge}>
          <MaterialCommunityIcons name="bell-ring" size={12} color="#fff" />
          <Text style={styles.proposalBadgeText}>Proposal received</Text>
        </View>
      ) : null}
      <View style={styles.cardTop}>
        <View style={[styles.statusIcon, {backgroundColor: meta.bg}]}>
          <MaterialCommunityIcons
            name={meta.icon}
            size={22}
            color={meta.color}
          />
        </View>
        <View style={{flex: 1, marginLeft: 12}}>
          <Text style={styles.cardTitle}>{request.job_type}</Text>
          <Text style={styles.cardMeta}>
            {request.arrangement}
            {request.offered_salary
              ? ` · ${Number(request.offered_salary).toLocaleString()} ETB`
              : request.salary_range
                ? ` · ${request.salary_range}`
                : ''}
          </Text>
          <Text style={styles.cardRef}>
            {request.location_summary ||
              request.subcity ||
              request.region ||
              '—'}{' '}
            · Ref: {request.id}
          </Text>
        </View>
        <AntDesign name="right" size={14} color={hh.faint} />
      </View>

      <View
        style={[
          styles.statusPill,
          {backgroundColor: meta.bg, borderColor: meta.color},
        ]}>
        <View style={[styles.statusDot, {backgroundColor: meta.color}]} />
        <Text style={[styles.statusPillText, {color: meta.color}]}>
          {meta.label}
        </Text>
      </View>

      <PipelineBar currentStatus={request.status} />

      <Text style={styles.cardDate}>
        Requested: {new Date(request.created_at).toLocaleDateString()}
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
                  backgroundColor: done ? hh.primary : '#fff',
                  borderColor: done ? hh.primary : hh.line,
                },
                active && {transform: [{scale: 1.15}]},
              ]}
            />
            {i < PIPELINE_STAGES.length - 1 ? (
              <View
                style={[
                  styles.pipelineLine,
                  {
                    backgroundColor:
                      i + 2 <= currentStep ? hh.primary : hh.line,
                  },
                ]}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: hh.bg},
  header: {
    paddingTop: 52,
    paddingBottom: 22,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  hTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(20),
    color: '#fff',
  },
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  scroll: {padding: 16, paddingBottom: 40},
  emptyBox: {
    backgroundColor: hh.card,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.soft,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: hh.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: hh.ink,
    marginTop: 14,
  },
  emptySub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: hh.muted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  primaryBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: hh.primary,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 13,
    ...hhShadow.glow,
  },
  primaryBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
  },
  secondaryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: hh.card,
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: hh.primaryWash,
  },
  secondaryBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: hh.primary,
  },
  summaryRow: {flexDirection: 'row', gap: 8, marginBottom: 14},
  summaryBox: {
    flex: 1,
    backgroundColor: hh.card,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: hh.lineSoft,
    borderTopWidth: 3,
    ...hhShadow.card,
  },
  summaryVal: {fontFamily: 'Nunito-Bold', fontSize: scale(16)},
  summaryLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(9),
    color: hh.muted,
    marginTop: 2,
  },
  requestCard: {
    backgroundColor: hh.card,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
    position: 'relative',
  },
  proposalHighlight: {borderWidth: 1.5, borderColor: hh.primary},
  proposalBadge: {
    position: 'absolute',
    top: -8,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: hh.primary,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    zIndex: 2,
  },
  proposalBadgeText: {
    color: '#fff',
    fontSize: scale(9),
    marginLeft: 3,
    fontFamily: 'Nunito-Bold',
  },
  cardTop: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: hh.ink},
  cardMeta: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginTop: 1,
  },
  cardRef: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: hh.faint,
    marginTop: 1,
  },
  cardDate: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(9),
    color: hh.muted,
    marginTop: 6,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusPillText: {fontSize: scale(11), fontFamily: 'Kanit-Regular'},
  statusDot: {width: 7, height: 7, borderRadius: 4, marginRight: 5},
  pipeline: {flexDirection: 'row', alignItems: 'center', marginTop: 8},
  pipelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  pipelineLine: {flex: 1, height: 2, marginHorizontal: 2},
});
