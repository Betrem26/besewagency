/**
 * TrustScoreDashboard — one source of truth for worker trust score
 * Shows: current score, expired items (needs renewal), missing items (to improve),
 * then collapsible section cards per category.
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, StatusBar} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';

// ── Expiry helper ─────────────────────────────────────────────────────────────
const getExpiryStatus = (dateStr) => {
  if (!dateStr) return null;
  const parts = String(dateStr).split('/');
  if (parts.length !== 3) return null;
  const d = new Date(+parts[2], +parts[1] - 1, +parts[0]);
  if (isNaN(d.getTime())) return null;
  const daysLeft = Math.round((d - Date.now()) / 86400000);
  if (daysLeft < 0)  return {label: 'Expired',                                 color: color.red,    bg: '#FEE2E2', expired: true};
  if (daysLeft < 30) return {label: `Expires in ${daysLeft}d`,                 color: '#D97706', bg: '#FEF3C7', expired: false};
  if (daysLeft < 90) return {label: `Expires in ${Math.round(daysLeft/30)}mo`, color: '#D97706', bg: '#FEF3C7', expired: false};
  return null;
};

export default function TrustScoreDashboard({navigation, route}) {
  const {candidateId, candidateName} = route?.params || {};
  const {getScore, loadScoreData, getScoreData} = useContext(TrustScoreContext);
  const [expanded, setExpanded] = useState({});
  const [showExpired, setShowExpired] = useState(true);
  const [showActionItems, setShowActionItems] = useState(true);

  useEffect(() => {
    if (candidateId) loadScoreData(candidateId);
  }, [candidateId]);

  const scoreData  = getScoreData(candidateId || 'demo');
  const {breakdown} = getScore(candidateId || 'demo');
  const rawTotal   = getUnifiedTrustScore({trust_score: getScore(candidateId || 'demo').total}, scoreData);

  // Expiry checks
  const idExpiry     = getExpiryStatus(scoreData.id_expiry_date);
  const healthExpiry = getExpiryStatus(scoreData.medical_cert_expiry);
  const tbExpiry     = getExpiryStatus(scoreData.tb_test_date
    ? (() => {
        const p = String(scoreData.tb_test_date).split('/');
        if (p.length !== 3) return null;
        const d = new Date(+p[2]+1, +p[1]-1, +p[0]);
        return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
      })()
    : null);

  // ── Use UNIFIED scoring system (matches trustScoreCalculator.js) ──
  // Identity 30 · Health 15 · References 25 · Training 10 · Performance 20 = 100
  const sections = [
    {
      key: 'identity', label: 'Identity Verification', icon: 'card-account-details-outline',
      color: '#3680E1', max: 30,
      route: {name:'worker-verification', params:{candidateId, candidateName, initialTab:0}},
      items: [
        {
          label: scoreData.fayda_id_verified
            ? 'Fayda National ID (+15 pts)'
            : scoreData.national_id_verified || scoreData.id_verified
            ? 'Standard ID verified (+10 pts)'
            : 'ID verification (Fayda +15 / Standard +10)',
          pts: scoreData.fayda_id_verified ? 15 : 10,
          done: !!scoreData.fayda_id_verified || !!scoreData.national_id_verified || !!scoreData.id_verified,
          expiry: idExpiry,
        },
        {label:'Address verified (region + woreda)',        pts:5, done:!!scoreData.address_verified},
        {label:'Police clearance (criminal record clean)',  pts:5, done:!!scoreData.criminal_record_clean || !!scoreData.police_clearance || !!scoreData.background_checked},
        {label:'Biometric match',                          pts:5, done:!!scoreData.biometric_matched},
      ],
    },
    {
      key: 'health', label: 'Health Verification', icon: 'heart-pulse',
      color: '#E91E63', max: 15,
      route: {name:'worker-verification', params:{candidateId, candidateName, initialTab:1}},
      items: [
        {label:'Medical certificate valid',      pts:5, done:!!scoreData.medical_cert_valid || !!scoreData.health_verified || !!scoreData.full_medical_cert, expiry:healthExpiry},
        {label:'TB test negative',               pts:5, done:!!scoreData.tb_test_negative, expiry:tbExpiry},
        {label:'Additional tests (HIV / HepB)',  pts:3, done:!!scoreData.additional_tests_done},
        {label:'First aid certified',            pts:2, done:!!scoreData.first_aid_certified},
      ],
    },
    {
      key: 'references', label: 'References', icon: 'account-multiple-check',
      color: '#9C27B0', max: 25,
      route: {name:'references', params:{candidateId, candidateName}},
      items: [
        {label:'Family references (also guarantor)',  pts:10, done:!!scoreData.family_refs_verified || !!scoreData.guarantor_verified},
        {label:'Employer references (2+)',            pts:15, done:!!scoreData.employer_refs_positive || !!scoreData.work_reference_verified},
      ],
    },
    {
      key: 'skills', label: 'Skills & Training', icon: 'school-outline',
      color: '#FF7043', max: 10,
      route: {name:'training', params:{workerId: candidateId, workerName: candidateName}},
      items: [
        {
          label: scoreData.completed_trainings?.length > 0
            ? `${scoreData.completed_trainings.length} training${scoreData.completed_trainings.length > 1 ? 's' : ''} recorded`
            : 'Certified training document',
          pts: 10,
          done: !!scoreData.training_certified || !!scoreData.training_completed || !!scoreData.first_aid_certified,
        },
      ],
    },
    {
      key: 'performance', label: 'Performance & Reputation', icon: 'star-circle-outline',
      color: '#F59E0B', max: 20,
      route: null,
      items: [
        {
          label: (scoreData.rating_count || 0) > 0
            ? `Avg rating ${(scoreData.avg_rating || 0).toFixed(1)}/5 · ${scoreData.rating_count} review${scoreData.rating_count > 1 ? 's' : ''}`
            : 'Avg rating (earned from household reviews)',
          pts: 15,
          done: (scoreData.rating_count || 0) > 0 && (scoreData.avg_rating || 0) >= 3.0,
          auto: true,
          note: (scoreData.rating_count || 0) === 0 ? 'Household rates after placement' : null,
        },
        {
          label: 'Household would recommend this worker',
          pts: 5,
          done: (scoreData.rating_count || 0) > 0 && (scoreData.positive_feedback_ratio || 0) > 0,
          auto: true,
          note: (scoreData.rating_count || 0) === 0 ? 'Earned from household recommendation' : null,
        },
      ],
    },
  ];

  // Calculate actual section scores dynamically
  const processedSections = sections.map(sec => {
    const sectionScore = sec.items.reduce((sum, i) => {
      const isDone = i.done && !i.expiry?.expired;
      return isDone ? sum + i.pts : sum;
    }, 0);
    return {...sec, score: Math.min(sectionScore, sec.max)};
  });

  // Use the SAME unified score function used by MyWorkers/WorkerProfile
  // This ensures the score shown here always matches the roster card
  const total = rawTotal || 0;
  const tier = getUnifiedTrustTier(total);

  const toggle = (key) => setExpanded(prev => ({...prev, [key]: !prev[key]}));

  // Expired items (done but document expired)
  const expiredItems = processedSections.flatMap(sec =>
    sec.items
      .filter(it => it.done && it.expiry?.expired)
      .map(it => ({...it, sectionColor: sec.color, route: sec.route, sectionLabel: sec.label}))
  );

  // Missing items broker still needs to do (not done, not auto-generated)
  const actionItems = processedSections.flatMap(sec =>
    sec.items
      .filter(it => !it.done && !it.auto)
      .map(it => ({...it, sectionColor: sec.color, route: sec.route, sectionLabel: sec.label}))
  );

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={color.primary}/>
      <LinearGradient
        colors={[color.primary, color.primary_mid, color.primary_light]}
        start={{x:0,y:0}} end={{x:1,y:1}}
        style={s.gradHeader}>
        <TouchableOpacity style={s.gradBack} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff"/>
        </TouchableOpacity>
        <View style={{flex:1, marginLeft:12}}>
          <Text style={s.gradTitle}>Trust Score</Text>
          <Text style={s.gradSub}>{candidateName || 'Worker'}</Text>
        </View>
        <View style={[s.gradScorePill, {backgroundColor: tier.bg, borderColor: tier.color}]}>
          <Text style={[s.gradScoreText, {color: tier.color}]}>{total}/100</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={s.scroll}>

        {/* ── Hero ── */}
        <View style={[s.hero, {borderColor: tier.color}]}>
          <TrustScoreBadge score={total} size="lg" showTierLabel={false}/>
          <View style={s.heroRight}>
            <Text style={s.heroName} numberOfLines={1}>{candidateName || 'Worker'}</Text>
            <Text style={s.heroSub}>{total}/100 trust score</Text>
            <View style={[s.tierChip, {backgroundColor: tier.bg, borderColor: tier.color}]}>
              <Text style={[s.tierText, {color: tier.color}]}>{tier.label}</Text>
            </View>
          </View>
        </View>

        {/* ── Expired items — highest priority ── */}
        {expiredItems.length > 0 && (
          <View style={s.urgentCard}>
            <TouchableOpacity style={s.urgentHeader} onPress={() => setShowExpired(prev => !prev)}>
              <MaterialCommunityIcons name="alert-circle-outline" size={16} color={color.red}/>
              <Text style={s.urgentTitle}>Needs Renewal ({expiredItems.length})</Text>
              <AntDesign name={showExpired ? 'up' : 'down'} size={14} color={color.red}/>
            </TouchableOpacity>
            {showExpired && expiredItems.map((it, i) => (
              <TouchableOpacity key={i} style={s.urgentRow}
                onPress={() => it.route && navigation.navigate(it.route.name, it.route.params)}>
                <View style={[s.expiryBadge, {backgroundColor: it.expiry.bg}]}>
                  <Text style={[s.expiryText, {color: it.expiry.color}]}>{it.expiry.label}</Text>
                </View>
                <Text style={s.urgentLabel}>{it.label}</Text>
                <Text style={s.urgentAction}>{it.action || 'Update →'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ── Missing items — what broker needs to do ── */}
        {actionItems.length > 0 && (
          <View style={s.missingCard}>
            <TouchableOpacity style={s.missingHeader} onPress={() => setShowActionItems(prev => !prev)}>
              <Text style={s.missingTitle}>To improve score ({actionItems.length} remaining)</Text>
              <AntDesign name={showActionItems ? 'up' : 'down'} size={14} color={color.textGray}/>
            </TouchableOpacity>
            {showActionItems && actionItems.map((it, i) => (
              <TouchableOpacity key={i} style={s.missingRow}
                onPress={() => it.route && navigation.navigate(it.route.name, it.route.params)}>
                <View style={[s.missingDot, {backgroundColor: it.sectionColor}]}/>
                <Text style={s.missingLabel}>{it.label}</Text>
                <Text style={[s.missingPts, {color: it.sectionColor}]}>+{it.pts} pts</Text>
                {it.route && <AntDesign name="arrowright" size={12} color={color.textGray}/>}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ── Section Cards ── */}
        {processedSections.map(sec => {
          const isOpen      = !!expanded[sec.key];
          const doneCount   = sec.items.filter(i => i.done && !i.expiry?.expired).length;
          const total_items = sec.items.length;
          const hasUrgent   = sec.items.some(i => i.expiry?.expired);
          const hasPending  = sec.items.some(i => !i.done && !i.auto);

          // card border tint
          const borderTint = hasUrgent ? color.red : hasPending ? sec.color : '#E5E7EB';

          return (
            <View key={sec.key} style={[s.card, {borderLeftColor: borderTint, borderLeftWidth: 4}]}>

              {/* Header — always visible */}
              <View style={s.cardHeaderRow}>
                <TouchableOpacity style={s.cardHeaderMain} onPress={() => toggle(sec.key)} activeOpacity={0.7}>
                  <View style={[s.iconBox, {backgroundColor: sec.color + '18'}]}>
                    <MaterialCommunityIcons name={sec.icon} size={20} color={sec.color}/>
                  </View>
                  <View style={s.headerMid}>
                    <Text style={s.cardLabel}>{sec.label}</Text>
                    <Text style={s.cardSub}>{doneCount}/{total_items} complete · {sec.score}/{sec.max} pts</Text>
                  </View>
                  <View style={s.headerRight}>
                    {hasUrgent && (
                      <View style={s.alertDot}/>
                    )}
                    <AntDesign name={isOpen ? 'up' : 'down'} size={13} color="#94A3B8"/>
                  </View>
                </TouchableOpacity>

                {/* Compact action button — always visible, no need to expand */}
                {sec.route && (
                  <TouchableOpacity
                    style={[s.headerActionBtn, {backgroundColor: sec.color + '14', borderColor: sec.color + '40'}]}
                    onPress={() => navigation.navigate(sec.route.name, sec.route.params)}
                    activeOpacity={0.8}>
                    <MaterialCommunityIcons
                      name={doneCount > 0 ? 'pencil-outline' : 'plus-circle-outline'}
                      size={13}
                      color={sec.color}
                    />
                    <Text style={[s.headerActionBtnText, {color: sec.color}]}>
                      {doneCount > 0 ? 'Edit' : 'Add'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Progress bar — always visible */}
              <TrustScoreBar label="" score={sec.score} maxScore={sec.max} barColor={sec.color}/>

              {/* Items — only when expanded */}
              {isOpen && (
                <View style={s.itemsWrap}>
                  {sec.items.map((it, idx) => {
                    const isExpired  = it.done && it.expiry?.expired;
                    const isExpiring = it.done && it.expiry && !it.expiry.expired;
                    const isDone     = it.done && !it.expiry?.expired;

                    return (
                      <View key={idx} style={[s.item, idx < sec.items.length - 1 && s.itemBorder]}>
                        <View style={s.itemLeft}>
                          {/* Status icon */}
                          {isDone     && <AntDesign name="checkcircle"        size={14} color={color.green}/>}
                          {isExpiring && <AntDesign name="clockcircle"        size={14} color="#D97706"/>}
                          {isExpired  && <AntDesign name="exclamationcircle"  size={14} color={color.red}/>}
                          {!it.done   && <AntDesign name="closecircle"        size={14} color="#CBD5E1"/>}

                          <View style={{flex:1}}>
                            <Text style={[s.itemLabel, !isDone && !isExpiring && s.itemLabelFaded]}>
                              {it.label}
                            </Text>
                            {/* Expiry badge inline */}
                            {it.expiry && (
                              <View style={[s.expiryBadge, {backgroundColor: it.expiry.bg}]}>
                                <Text style={[s.expiryText, {color: it.expiry.color}]}>{it.expiry.label}</Text>
                              </View>
                            )}
                          </View>
                        </View>

                        <Text style={[s.ptsText, {color: isDone ? color.green : '#CBD5E1'}]}>
                          {`+${it.pts}`}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}

        <View style={{height: 40}}/>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex:1, backgroundColor: color.background},
  scroll: {padding:14, paddingBottom:40, backgroundColor: color.background},

  // Gradient header
  gradHeader:    {flexDirection:'row', alignItems:'center', paddingTop:16, paddingBottom:20, paddingHorizontal:20},
  gradBack:      {width:40, height:40, borderRadius:20, backgroundColor:'rgba(255,255,255,0.15)', alignItems:'center', justifyContent:'center'},
  gradTitle:     {fontFamily:'Nunito-Bold', fontSize:scale(18), color:'#fff'},
  gradSub:       {fontFamily:'Kanit-Regular', fontSize:scale(11), color:'rgba(255,255,255,0.7)', marginTop:2},
  gradScorePill: {paddingHorizontal:10, paddingVertical:4, borderRadius:12, borderWidth:1},
  gradScoreText: {fontFamily:'Nunito-Bold', fontSize:scale(13)},

  // Hero
  hero: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 16,
    padding: 16, marginBottom: 14,
    borderWidth: 2, elevation: 3,
  },
  heroRight:  {flex: 1, marginLeft: 14},
  heroName:   {fontFamily: 'Nunito-Bold', fontSize: scale(17), color: '#111827'},
  heroSub:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#64748B', marginTop: 2},
  tierChip:   {alignSelf: 'flex-start', borderWidth: 1, borderRadius: 10,
               paddingHorizontal: 8, paddingVertical: 2, marginTop: 6},
  tierText:   {fontFamily: 'Nunito-Bold', fontSize: scale(11)},

  // Priority cards (from Betre)
  urgentCard:   {backgroundColor:'#FFF5F5', borderRadius:12, padding:14, marginBottom:12, borderWidth:1, borderColor:'#FECACA'},
  urgentHeader: {flexDirection:'row', alignItems:'center', gap:6, marginBottom:8, justifyContent:'space-between'},
  urgentTitle:  {fontFamily:'Nunito-Bold', fontSize:scale(13), color:color.red, flex:1},
  urgentRow:    {flexDirection:'row', alignItems:'center', gap:8, marginBottom:8},
  urgentLabel:  {fontFamily:'Kanit-Regular', fontSize:scale(12), color:'#374151', flex:1},
  urgentAction: {fontFamily:'Nunito-Bold', fontSize:scale(11), color:color.red},
  missingCard:  {backgroundColor:'#fff', borderRadius:12, padding:14, marginBottom:12, elevation:1},
  missingHeader:{flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom:8},
  missingTitle: {fontFamily:'Nunito-Bold', fontSize:scale(13), color:'#111827'},
  missingRow:   {flexDirection:'row', alignItems:'center', gap:8, paddingVertical:6, borderBottomWidth:1, borderColor:'#F3F4F6'},
  missingDot:   {width:8, height:8, borderRadius:4},
  missingLabel: {fontFamily:'Kanit-Regular', fontSize:scale(12), color:'#374151', flex:1},
  missingPts:   {fontFamily:'Nunito-Bold', fontSize:scale(11)},

  // Section Cards
  card: {
    backgroundColor: '#fff', borderRadius: 14,
    padding: 14, marginBottom: 10, elevation: 1,
    borderWidth: 1, borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  cardHeaderRow:  {flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8},
  cardHeaderMain: {flex: 1, flexDirection: 'row', alignItems: 'center'},
  cardHeader:     {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  iconBox:    {width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10},
  headerMid:  {flex: 1},
  cardLabel:  {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  cardSub:    {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#64748B', marginTop: 1},
  headerRight:{flexDirection: 'row', alignItems: 'center', gap: 8},
  alertDot:   {width: 8, height: 8, borderRadius: 4, backgroundColor: color.red},

  // Item rows
  itemsWrap: {marginTop: 10},
  item: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingVertical: 10, gap: 8,
  },
  itemBorder: {borderBottomWidth: 1, borderColor: '#F1F5F9'},
  itemLeft:   {flex: 1, flexDirection: 'row', gap: 8, alignItems: 'flex-start'},
  itemLabel:  {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#111827', flexShrink: 1},
  itemLabelFaded: {color: '#64748B'},

  expiryBadge: {alignSelf: 'flex-start', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1, marginTop: 3},
  expiryText:  {fontFamily: 'Nunito-Bold', fontSize: scale(9)},
  autoNote:    {fontFamily: 'Kanit-Regular', fontSize: scale(9), color: '#94A3B8', marginTop: 2},

  headerActionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderRadius: 14,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  headerActionBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(11)},
  sectionActionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 14,
    marginTop: 10, marginBottom: 4,
  },
  sectionActionBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(12)},
  ptsText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), minWidth: 30, textAlign: 'right'},
});
