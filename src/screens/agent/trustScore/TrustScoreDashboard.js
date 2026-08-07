/**
 * TrustScoreDashboard — one source of truth for worker trust score
 * Shows: current score, what's done, what's missing, what's expired
 */
import React, {useContext, useEffect} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {TrustScoreContext, getTrustTier} from '../../../Hooks/useContext/TrustScoreContext';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';

// ── Expiry check ─────────────────────────────────────────────────────────────
const getExpiryStatus = (dateStr) => {
  if (!dateStr) return null;
  const parts = String(dateStr).split('/');
  if (parts.length !== 3) return null;
  const d = new Date(+parts[2], +parts[1] - 1, +parts[0]);
  if (isNaN(d.getTime())) return null;
  const daysLeft = Math.round((d - Date.now()) / 86400000);
  if (daysLeft < 0)   return {label: 'Expired', color: color.red,    bg: color.light_red};
  if (daysLeft < 30)  return {label: `Expires in ${daysLeft} days`, color: '#D97706', bg: '#FEF3C7'};
  if (daysLeft < 90)  return {label: `Expires in ${Math.round(daysLeft/30)} months`, color: '#D97706', bg: '#FEF3C7'};
  return null; // valid — no warning needed
};

export default function TrustScoreDashboard({navigation, route}) {
  const {candidateId, candidateName} = route?.params || {};
  const {getScore, loadScoreData, getScoreData} = useContext(TrustScoreContext);
  const [expandedSections, setExpandedSections] = React.useState({});

  useEffect(() => {
    if (candidateId) loadScoreData(candidateId);
  }, [candidateId]);

  const scoreData = getScoreData(candidateId || 'demo');
  const unifiedScore = getUnifiedTrustScore({trust_score: getScore(candidateId || 'demo').total}, scoreData);
  const {breakdown} = getScore(candidateId || 'demo');
  const total = unifiedScore;
  const tier = getUnifiedTrustTier(total);
  const [showExpired, setShowExpired] = React.useState(true);
  const [showActionItems, setShowActionItems] = React.useState(true);

  const toggleSection = (key) => {
    setExpandedSections(prev => ({...prev, [key]: !prev[key]}));
  };

  // Check expiry on documents
  const idExpiry     = getExpiryStatus(scoreData.id_expiry_date);
  const healthExpiry = getExpiryStatus(scoreData.medical_cert_expiry);
  const tbExpiry     = getExpiryStatus(scoreData.tb_test_date
    ? (() => { // TB test valid for 1 year
        const parts = String(scoreData.tb_test_date).split('/');
        if (parts.length !== 3) return null;
        const d = new Date(+parts[2]+1, +parts[1]-1, +parts[0]);
        return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
      })()
    : null);

  // Each section shows items with 3 states: done ✅, missing ❌, expired ⚠️
  const sections = [
    {
      key: 'identity', label: 'Identity', color: '#3680E1',
      icon: 'card-account-details-outline',
      score: breakdown.identity, max: 25,
      route: {name:'worker-verification', params:{candidateId, candidateName, initialTab:0}},
      items: [
        {label:'National ID verified',  pts:10, done:scoreData.national_id_verified,
         expiry: idExpiry, action:'Re-upload ID'},
        {label:'Address verified',      pts:5,  done:scoreData.address_verified},
        {label:'Criminal record clean', pts:5,  done:scoreData.criminal_record_clean},
        {label:'Biometric match',       pts:5,  done:scoreData.biometric_matched, note:'Auto — via Fayda'},
      ],
    },
    {
      key: 'health', label: 'Health & Safety', color: '#E91E63',
      icon: 'heart-pulse',
      score: breakdown.health, max: 15,
      route: {name:'worker-verification', params:{candidateId, candidateName, initialTab:1}},
      items: [
        {label:'Medical certificate',   pts:5, done:scoreData.medical_cert_valid,
         expiry: healthExpiry, action:'Renew certificate'},
        {label:'TB test negative',      pts:5, done:scoreData.tb_test_negative,
         expiry: tbExpiry, action:'Re-test'},
        {label:'Additional tests done', pts:3, done:scoreData.additional_tests_done},
        {label:'First aid certified',   pts:2, done:scoreData.first_aid_certified},
      ],
    },
    {
      key: 'references', label: 'References', color: '#9C27B0',
      icon: 'account-multiple-check',
      score: breakdown.references, max: 20,
      route: {name:'references', params:{candidateId, candidateName}},
      items: [
        {label:'Family references (1+)',     pts:5,  done:scoreData.family_refs_verified},
        {label:'Employer references (2+)',   pts:10, done:scoreData.employer_refs_positive},
        {label:'Community leader reference', pts:3,  done:scoreData.community_ref_verified},
        {label:'Peer references (2+)',       pts:2,  done:scoreData.peer_refs_verified},
      ],
    },
    {
      key: 'performance', label: 'Performance', color: '#FF9800',
      icon: 'star-circle-outline',
      score: breakdown.performance, max: 25,
      route: null, // auto — from assignments
      items: [
        {label:`Rating: ${scoreData.avg_rating?.toFixed(1)||'0.0'}/5 ★`, pts:15, done:scoreData.avg_rating>=3, note:'From household ratings'},
        {label:`Completion: ${scoreData.completion_rate||0}%`,            pts:5,  done:scoreData.completion_rate>=80, note:'Auto'},
        {label:'Punctuality',   pts:3, done:scoreData.punctuality_score>=2, note:'Auto'},
        {label:'Reliability',   pts:2, done:scoreData.reliability_score>=1, note:'Auto'},
      ],
    },
    {
      key: 'behavioral', label: 'Behavioral', color: '#4CAF50',
      icon: 'shield-check-outline',
      score: breakdown.behavioral, max: 15,
      route: {name:'training', params:{candidateId, candidateName}},
      items: [
        {label:'No disputes/complaints',  pts:5, done:scoreData.no_disputes, note:'Auto'},
        {label:'Positive feedback ≥3/5',  pts:5, done:scoreData.positive_feedback_ratio>=3, note:'Auto'},
        {label:'Training completed',      pts:3, done:scoreData.training_completed},
        {label:'Platform engagement',     pts:2, done:scoreData.platform_engagement>=1, note:'Auto'},
      ],
    },
  ];

  // Items broker still needs to do (not done, not auto)
  const actionItems = sections.flatMap(sec =>
    sec.items
      .filter(it => !it.done && !it.note)
      .map(it => ({...it, sectionColor: sec.color, route: sec.route, sectionLabel: sec.label}))
  );
  // Expired items (done but expired)
  const expiredItems = sections.flatMap(sec =>
    sec.items
      .filter(it => it.done && it.expiry)
      .map(it => ({...it, sectionColor: sec.color, route: sec.route}))
  );

  return (
    <View style={s.root}>
      <TransparentNav back title="Trust Score" />
      <ScrollView contentContainerStyle={s.scroll}>

        {/* Hero */}
        <View style={[s.hero, {borderColor: tier.color}]}>
          <TrustScoreBadge score={unifiedScore} size="lg"/>
          <View style={{flex:1, marginLeft:14}}>
            <Text style={s.heroName}>{candidateName || 'Worker'}</Text>
            <View style={[s.tierChip, {backgroundColor:tier.bg, borderColor:tier.color}]}>
              <Text style={[s.tierText, {color:tier.color}]}>{tier.label}</Text>
            </View>
            <Text style={s.heroSub}>{total}/100 trust score</Text>
          </View>
        </View>

        {/* Expired items — highest priority */}
        {expiredItems.length > 0 && (
          <View style={s.urgentCard}>
            <TouchableOpacity style={s.cardHeader} onPress={() => setShowExpired(prev => !prev)}>
              <View style={{flexDirection:'row', alignItems:'center', gap:6}}>
                <MaterialCommunityIcons name="alert-circle-outline" size={16} color={color.red}/>
                <Text style={s.urgentTitle}>Needs Renewal ({expiredItems.length})</Text>
              </View>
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

        {/* Missing items — what broker needs to do */}
        {actionItems.length > 0 && (
          <View style={s.missingCard}>
            <TouchableOpacity style={s.cardHeader} onPress={() => setShowActionItems(prev => !prev)}>
              <View style={{flexDirection:'row', alignItems:'center', gap:6}}>
                <Text style={s.missingTitle}>To improve score ({actionItems.length} remaining)</Text>
              </View>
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

        {/* Section breakdown — collapsed by default */}
        {sections.map(sec => {
          const expanded = !!expandedSections[sec.key];
          return (
            <View key={sec.key} style={s.sectionCard}>
              <TouchableOpacity style={s.sectionHeader} onPress={() => toggleSection(sec.key)}>
                <View style={{flexDirection:'row', alignItems:'center', gap:8, flex:1}}>
                  <MaterialCommunityIcons name={sec.icon} size={18} color={sec.color}/>
                  <Text style={[s.sectionTitle, {color: sec.color}]}>{sec.label}</Text>
                </View>
                <View style={{flexDirection:'row', alignItems:'center', gap:8}}>
                  <Text style={[s.sectionScore, {color: sec.color}]}>{sec.score}/{sec.max}</Text>
                  <AntDesign name={expanded ? 'up' : 'down'} size={14} color={sec.color}/>
                </View>
              </TouchableOpacity>
              <TrustScoreBar label="" score={sec.score} maxScore={sec.max} barColor={sec.color}/>
              {expanded && (
                <View style={{marginTop:8}}>
                  {sec.items.map((it, i) => (
                    <View key={i} style={s.itemRow}>
                      <AntDesign
                        name={it.done ? 'checkcircle' : 'closecircle'}
                        size={12}
                        color={it.done ? (it.expiry ? '#D97706' : color.green) : '#CBD5E1'}
                      />
                      <Text style={[s.itemLabel, {color: it.done ? '#374151' : '#9CA3AF'}]}>
                        {it.label}
                      </Text>
                      {it.expiry && (
                        <View style={[s.expiryBadge, {backgroundColor:it.expiry.bg}]}> 
                          <Text style={[s.expiryText, {color:it.expiry.color}]}>{it.expiry.label}</Text>
                        </View>
                      )}
                      {it.note && !it.done && (
                        <Text style={s.autoNote}>{it.note}</Text>
                      )}
                      {!it.done && !it.note && (
                        <Text style={[s.ptsLabel, {color: sec.color}]}>+{it.pts}</Text>
                      )}
                    </View>
                  ))}
                  {sec.route && sec.score < sec.max && (
                    <TouchableOpacity style={[s.updateBtn, {borderColor:sec.color}]}
                      onPress={() => navigation.navigate(sec.route.name, sec.route.params)}>
                      <Text style={[s.updateBtnText, {color:sec.color}]}>Update {sec.label} →</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          );
        })}
        <View style={{height:30}}/>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:         {flex:1, backgroundColor:'#F4F6FB'},
  scroll:       {padding:16, paddingBottom:40},
  hero:         {flexDirection:'row', alignItems:'center', backgroundColor:'#fff',
                 borderRadius:14, padding:16, marginBottom:12, borderWidth:2, elevation:2},
  heroName:     {fontFamily:'Nunito-Bold', fontSize:scale(17), color:'#111827'},
  heroSub:      {fontFamily:'Kanit-Regular', fontSize:scale(11), color:color.textGray, marginTop:4},
  tierChip:     {alignSelf:'flex-start', borderWidth:1, borderRadius:10,
                 paddingHorizontal:8, paddingVertical:2, marginTop:4},
  tierText:     {fontFamily:'Nunito-Bold', fontSize:scale(11)},
  urgentCard:   {backgroundColor:'#FFF5F5', borderRadius:12, padding:14, marginBottom:12,
                 borderWidth:1, borderColor:color.light_red},
  cardHeader:  {flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom:10},
  urgentHeader: {flexDirection:'row', alignItems:'center', gap:6, marginBottom:10},
  urgentTitle:  {fontFamily:'Nunito-Bold', fontSize:scale(13), color:color.red},
  urgentRow:    {flexDirection:'row', alignItems:'center', gap:8, marginBottom:8},
  urgentLabel:  {fontFamily:'Kanit-Regular', fontSize:scale(12), color:'#374151', flex:1},
  urgentAction: {fontFamily:'Nunito-Bold', fontSize:scale(11), color:color.red},
  missingCard:  {backgroundColor:'#fff', borderRadius:12, padding:14, marginBottom:12, elevation:1},
  missingTitle: {fontFamily:'Nunito-Bold', fontSize:scale(13), color:'#111827'},
  missingRow:   {flexDirection:'row', alignItems:'center', gap:8, paddingVertical:6,
                 borderBottomWidth:1, borderColor:'#F3F4F6'},
  missingDot:   {width:8, height:8, borderRadius:4},
  missingLabel: {fontFamily:'Kanit-Regular', fontSize:scale(12), color:'#374151', flex:1},
  missingPts:   {fontFamily:'Nunito-Bold', fontSize:scale(11)},
  sectionCard:  {backgroundColor:'#fff', borderRadius:12, padding:14, marginBottom:8, elevation:1},
  sectionHeader:{flexDirection:'row', alignItems:'center', gap:8, marginBottom:8, justifyContent:'space-between'},
  sectionTitle: {fontFamily:'Nunito-Bold', fontSize:scale(13), flex:1},
  sectionScore: {fontFamily:'Nunito-Bold', fontSize:scale(12)},
  itemRow:      {flexDirection:'row', alignItems:'center', gap:6, paddingVertical:4},
  itemLabel:    {fontFamily:'Kanit-Regular', fontSize:scale(11), flex:1},
  expiryBadge:  {paddingHorizontal:6, paddingVertical:2, borderRadius:6},
  expiryText:   {fontFamily:'Nunito-Bold', fontSize:scale(9)},
  autoNote:     {fontFamily:'Kanit-Regular', fontSize:scale(9), color:'#9CA3AF'},
  ptsLabel:     {fontFamily:'Nunito-Bold', fontSize:scale(10)},
  updateBtn:    {marginTop:10, alignSelf:'flex-start', borderWidth:1,
                 borderRadius:8, paddingHorizontal:10, paddingVertical:4},
  updateBtnText:{fontFamily:'Nunito-Bold', fontSize:scale(11)},
});
