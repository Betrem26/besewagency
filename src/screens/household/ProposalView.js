/**
 * ProposalView — anonymized candidate evaluation
 * Shows Trust Score, verification badges, skills — NEVER contact details.
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {hh, hhShadow} from '../../styles/householdTheme';
import TrustScoreBadge from '../../components/TrustScore/TrustScoreBadge';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {JobRequestContext} from '../../Hooks/useContext/JobRequestContext';

function Stars({rating = 0}) {
  const r = Math.round(Number(rating) || 0);
  return (
    <View style={{flexDirection: 'row', gap: 2}}>
      {[1, 2, 3, 4, 5].map(i => (
        <MaterialCommunityIcons
          key={i}
          name={i <= r ? 'star' : 'star-outline'}
          size={16}
          color={i <= r ? '#FFC107' : '#D1D5DB'}
        />
      ))}
    </View>
  );
}

export default function ProposalView({navigation, route}) {
  const {requestId, householdId: hhFromRoute} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {
    getRequestById,
    acceptProposal,
    rejectProposal,
  } = useContext(JobRequestContext);

  const householdId = hhFromRoute || userInfo?._id || userInfo?.party_id || 'demo_hh';
  const request = getRequestById(householdId, requestId);
  const proposal = request?.proposal;
  const [busy, setBusy] = useState(false);

  if (!request || !proposal) {
    return (
      <View style={s.center}>
        <MaterialCommunityIcons name="account-off-outline" size={48} color={color.outline} />
        <Text style={s.emptyTitle}>No proposal to review</Text>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => {
            if (navigation.canGoBack()) navigation.goBack();
            else navigation.getParent()?.navigate?.('hh-home');
          }}>
          <Text style={s.backBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const onAccept = () => {
    Alert.alert(
      'Accept & request interview',
      'Your licensed broker will schedule a meeting. Worker contact details stay private until contract.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Accept',
          onPress: async () => {
            setBusy(true);
            const result = await acceptProposal(requestId, householdId);
            setBusy(false);
            if (!result?.success) {
              Alert.alert('Could not accept proposal', result?.message || 'Please try again.');
              return;
            }
            Alert.alert(
              'Proposal accepted',
              'Your broker will now coordinate an interview time and place.',
              [{text: 'OK', onPress: () => navigation.replace('request-details', {requestId, householdId})}],
            );
          },
        },
      ],
    );
  };

  const onDecline = () => {
    Alert.alert(
      'Decline Proposal & Send Feedback',
      'Please select a reason so your broker can find a better candidate match:',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Salary Too High',
          onPress: () => submitDecline('Proposed salary is higher than budget.'),
        },
        {
          text: 'Need Different Experience',
          onPress: () => submitDecline('Requesting a candidate with different work experience.'),
        },
        {
          text: 'Decline & Re-match',
          style: 'destructive',
          onPress: () => submitDecline('Household requested a different candidate match.'),
        },
      ],
    );
  };

  const submitDecline = async (reason) => {
    setBusy(true);
    const result = await rejectProposal(requestId, reason);
    setBusy(false);
    if (!result?.success) {
      Alert.alert('Could not decline proposal', result?.message || 'Please try again.');
      return;
    }
    Alert.alert(
      'Feedback Sent to Broker',
      'Your broker has been notified and will prepare a new candidate proposal for you.',
      [{text: 'OK', onPress: () => {
        if (navigation.canGoBack()) navigation.goBack();
        else navigation.navigate('request-details', {requestId, householdId});
      }}],
    );
  };

  const badges = [
    {ok: proposal.id_verified, label: 'National ID verified', icon: 'card-account-details-outline'},
    {ok: proposal.health_verified, label: 'Medical certificate', icon: 'hospital-box-outline'},
    {ok: proposal.tb_tested, label: 'TB cleared', icon: 'shield-check-outline'},
  ];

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
          <Text style={s.hTitle}>Anonymized proposal</Text>
          <Text style={s.hSub}>{proposal.reference_code || 'Candidate profile'}</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.privacy}>
          <MaterialCommunityIcons name="eye-off-outline" size={18} color={color.primary} />
          <Text style={s.privacyText}>
            Name, phone, photo and address are hidden. Only your licensed broker can share contact after contract.
          </Text>
        </View>

        <View style={s.hero}>
          <TrustScoreBadge score={proposal.trust_score || 0} size="lg" />
          <View style={{flex: 1, marginLeft: 14}}>
            <Text style={s.ref}>{proposal.reference_code}</Text>
            <Text style={s.role}>{proposal.job_type || request.job_type}</Text>
            <Text style={s.tier}>{proposal.trust_tier || 'Trust'} tier</Text>
          </View>
        </View>

        <Text style={s.section}>Verification</Text>
        <View style={s.card}>
          {badges.map((b, i) => (
            <View key={i} style={s.badgeRow}>
              <MaterialCommunityIcons
                name={b.ok ? 'check-circle' : 'close-circle-outline'}
                size={20}
                color={b.ok ? color.green : '#D1D5DB'}
              />
              <MaterialCommunityIcons name={b.icon} size={18} color={color.textGray} style={{marginLeft: 8}} />
              <Text style={[s.badgeLabel, !b.ok && {color: '#9CA3AF'}]}>{b.label}</Text>
            </View>
          ))}
        </View>

        <Text style={s.section}>Experience & languages</Text>
        <View style={s.card}>
          <Text style={s.body}>{proposal.experience_summary || 'Experience summary provided by broker'}</Text>
          <View style={s.langRow}>
            {(proposal.languages || []).length === 0 ? (
              <Text style={s.muted}>Languages not specified</Text>
            ) : (
              proposal.languages.map((l, i) => (
                <View key={i} style={s.langChip}><Text style={s.langText}>{l}</Text></View>
              ))
            )}
          </View>
        </View>

        <Text style={s.section}>Previous employer rating</Text>
        <View style={[s.card, s.ratingRow]}>
          <Stars rating={proposal.employer_rating} />
          <Text style={s.ratingText}>
            {proposal.employer_rating ? `${Number(proposal.employer_rating).toFixed(1)} / 5` : 'No ratings yet'}
          </Text>
        </View>

        <Text style={s.section}>Proposed terms</Text>
        <View style={s.card}>
          <View style={s.term}>
            <Text style={s.termK}>Proposed salary</Text>
            <Text style={s.termV}>
              {proposal.proposed_salary
                ? `${Number(proposal.proposed_salary).toLocaleString()} ETB / month`
                : '—'}
            </Text>
          </View>
          <View style={s.term}>
            <Text style={s.termK}>Proposed start</Text>
            <Text style={s.termV}>{proposal.proposed_start_date || 'Flexible'}</Text>
          </View>
          {!!proposal.agent_note && (
            <View style={s.note}>
              <Text style={s.termK}>Broker note</Text>
              <Text style={s.body}>{proposal.agent_note}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={s.footer}>
        <TouchableOpacity style={s.decline} onPress={onDecline} disabled={busy}>
          <Text style={s.declineText}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.accept} onPress={onAccept} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <MaterialCommunityIcons name="calendar-check" size={18} color="#fff" />
              <Text style={s.acceptText}>Accept & request interview</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: hh.bg},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: hh.bg,
  },
  emptyTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    marginTop: 10,
    color: hh.ink,
  },
  backBtn: {
    marginTop: 16,
    backgroundColor: hh.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    ...hhShadow.glow,
  },
  backBtnText: {color: '#fff', fontFamily: 'Nunito-Bold'},
  header: {
    paddingTop: 48,
    paddingBottom: 20,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  hBack: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(18),
    color: '#fff',
    letterSpacing: 0.2,
  },
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  scroll: {padding: 16, paddingBottom: 30},
  privacy: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: hh.primarySoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: hh.primaryWash,
  },
  privacyText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.primaryDeep,
    lineHeight: 16,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: hh.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  ref: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: hh.ink},
  role: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: hh.muted,
    marginTop: 2,
  },
  tier: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.primary,
    marginTop: 4,
  },
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: hh.ink,
    marginBottom: 8,
    letterSpacing: 0.15,
  },
  card: {
    backgroundColor: hh.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  badgeRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  badgeLabel: {
    marginLeft: 8,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: hh.ink,
  },
  body: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: hh.inkSoft,
    lineHeight: 20,
  },
  muted: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: hh.faint},
  langRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10},
  langChip: {
    backgroundColor: hh.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: hh.primaryWash,
  },
  langText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.primary,
  },
  ratingRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  ratingText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: hh.ink,
  },
  term: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8},
  termK: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: hh.muted},
  termV: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: hh.ink},
  note: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: hh.lineSoft,
    paddingTop: 10,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: hh.card,
    borderTopWidth: 1,
    borderTopColor: hh.lineSoft,
  },
  decline: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: color.red,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: hh.dangerSoft,
  },
  declineText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: color.red,
  },
  accept: {
    flex: 2, backgroundColor: color.primary, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 6,
    shadowColor: color.primary, shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  acceptText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},
});
