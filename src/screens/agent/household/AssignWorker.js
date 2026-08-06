/**
 * AssignWorker — select multiple workers, send proposals to household
 * Each worker's own data (name, age, score, salary) is sent — no extra input needed.
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {getBrokerWorkers, rankWorkersForRequest} from '../../../services/BrokerApiService';
import {rankCandidates} from '../../../services/MatchingService';
import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../../utils/trustScoreCalculator';

const JOB_TO_SERVICE = {
  'driver':'driving','driving':'driving','cook':'cooking','cooking':'cooking',
  'housemaid':'cleaning','cleaner':'cleaning','cleaning':'cleaning',
  'nanny':'childcare','childcare':'childcare','elderly care':'eldercare',
  'eldercare':'eldercare','gardener':'gardening','gardening':'gardening',
  'security guard':'security','security':'security','laundry':'laundry',
};

export default function AssignWorker({route, navigation}) {
  const {request, preSelectedWorker} = route.params || {};
  const {getScoreData, loadScoreData} = useContext(TrustScoreContext);

  const [workers,         setWorkers]         = useState([]);
  const [isLoading,       setIsLoading]       = useState(true);
  const [filterText,      setFilterText]      = useState('');
  const [selectedWorkers, setSelectedWorkers] = useState(preSelectedWorker ? [preSelectedWorker] : []);
  const [expandedRows,    setExpandedRows]    = useState({});
  const [localMatches, setLocalMatches] = useState({});

  useEffect(() => { fetchWorkers(); }, []);

  const fetchWorkers = async () => {
    setIsLoading(true);
    try {
      const data = await getBrokerWorkers();
      const all  = Array.isArray(data) ? data : data?.workers || data?.data || [];
      const available = all.filter(w => !w.availability_status || w.availability_status === 'available');      if (available.length === 0) { setWorkers([]); setIsLoading(false); return; }

      // Load score data for each worker
      available.forEach(w => { const id = w.party_id||w._id; if (id) loadScoreData(id); });

      // Try server ranking
      const partyIds = available.map(w => w.party_id||w._id).filter(Boolean);
      const matchResult = await rankWorkersForRequest(request, partyIds);
      if (matchResult.success && matchResult.data.length > 0) {
        const wMap = {};
        available.forEach(w => { wMap[w.party_id||w._id] = w; });
        const ranked = matchResult.data
          .map(r => wMap[r.party_id] ? {...wMap[r.party_id], _score:r.score, _service_matched:r.service_matched} : null)
          .filter(Boolean);
        const rankedIds = new Set(ranked.map(w => w.party_id||w._id));
        setWorkers([...ranked, ...available.filter(w => !rankedIds.has(w.party_id||w._id))]);
        setIsLoading(false); return;
      }

      // Local scoring fallback
      const reqServNorm = (request?.required_services||[]).map(s=>s.toLowerCase());
      const mappedJob   = JOB_TO_SERVICE[(request?.job_type||'').toLowerCase()] || (request?.job_type||'').toLowerCase();
      const reqEmpType  = request?.employment_type || request?.arrangement || '';
      const reqRegion   = (request?.region||'').toLowerCase();
      const reqSubcity  = (request?.subcity||'').toLowerCase();

      const localScore = w => {
        let s = 0;
        const ws = (w.offered_services||[]).map(sv=>sv.toLowerCase());
        const hits = reqServNorm.filter(sv => ws.includes(JOB_TO_SERVICE[sv]||sv)).length;
        const jobHit = mappedJob && ws.includes(mappedJob) ? 1 : 0;
        s += Math.max(hits, jobHit) * 10;
        if (reqEmpType && w.employment_type === reqEmpType) s += 15;
        const loc = (w.preferred_location||'').toLowerCase();
        if (reqSubcity && loc.includes(reqSubcity)) s += 10;
        else if (reqRegion && loc.includes(reqRegion.split(' ')[0])) s += 5;
        return s;
      };

      setWorkers([...available].sort((a,b) => {
        const aH = Math.max((request?.required_services||[]).filter(sv=>(a.offered_services||[]).map(s=>s.toLowerCase()).includes(JOB_TO_SERVICE[sv.toLowerCase()]||sv.toLowerCase())).length, (a.offered_services||[]).map(s=>s.toLowerCase()).includes(mappedJob)?1:0);
        const bH = Math.max((request?.required_services||[]).filter(sv=>(b.offered_services||[]).map(s=>s.toLowerCase()).includes(JOB_TO_SERVICE[sv.toLowerCase()]||sv.toLowerCase())).length, (b.offered_services||[]).map(s=>s.toLowerCase()).includes(mappedJob)?1:0);
        if (aH > 0 && bH === 0) return -1;
        if (bH > 0 && aH === 0) return 1;
        return localScore(b) - localScore(a);
      }));
      // compute local match scores/details for UI (percentage)
      try {
        // Enrich workers with unified trust score so MatchingService uses real score
        const enriched = available.map(w => ({
          ...w,
          trust_score: getUnifiedTrustScore(w, getScoreData(w.party_id||w._id||'')),
        }));
        const scored = rankCandidates(enriched, request || {});
        const map = {};
        scored.forEach(s => {
          const id = s.party_id || s._id || s.id;
          if (id) map[id] = {matchScore: Math.round(s.matchScore || 0), matchDetails: s.matchDetails || {}};
        });
        setLocalMatches(map);
      } catch (_) { setLocalMatches({}); }
    } catch (_) { setWorkers([]); }
    finally { setIsLoading(false); }
  };

  const toggleWorker = w => {
    const id = w.party_id||w._id||w.id;
    setSelectedWorkers(prev =>
      prev.some(s => (s.party_id||s._id||s.id) === id)
        ? prev.filter(s => (s.party_id||s._id||s.id) !== id)
        : [...prev, w],
    );
  };

  const toggleExpand = (id, event) => {
    event?.stopPropagation?.();
    setExpandedRows(prev => ({...prev, [id]: !prev[id]}));
  };

  const isSelected = w => {
    const id = w.party_id||w._id||w.id;
    return selectedWorkers.some(s => (s.party_id||s._id||s.id) === id);
  };

  const filteredWorkers = workers.filter(w => {
    const q = filterText.toLowerCase().trim();
    if (!q) return true;
    return (
      (w.full_name||w.name||'').toLowerCase().includes(q) ||
      (w.offered_services||[]).join(' ').toLowerCase().includes(q) ||
      (w.preferred_location||'').toLowerCase().includes(q)
    );
  });

  if (!request) {
    return (
      <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:32}}>
        <MaterialCommunityIcons name="home-search-outline" size={56} color={color.outline}/>
        <Text style={{fontFamily:'Nunito-Bold',fontSize:scale(16),color:'#111827',marginTop:16,textAlign:'center'}}>
          Select a request first
        </Text>
        <Text style={{fontFamily:'Kanit-Regular',fontSize:scale(13),color:color.textGray,textAlign:'center',marginTop:8,marginBottom:24}}>
          Go to HH Requests tab, claim a request, then assign a worker.
        </Text>
        <TouchableOpacity
          style={{backgroundColor:color.primary,borderRadius:12,paddingVertical:13,paddingHorizontal:24}}
          onPress={() => navigation.navigate('broker-req-home')}>
          <Text style={{color:'#fff',fontFamily:'Nunito-Bold',fontSize:scale(14)}}>Go to HH Requests</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{flex:1,backgroundColor:'#F4F6FB'}}>
      <TransparentNav back backLabel="Back" />
      <ScrollView contentContainerStyle={{padding:14,paddingBottom:120}} showsVerticalScrollIndicator={false}>

        {/* Request card */}
        <View style={s.reqCard}>
          <Text style={s.reqTitle}>{request.job_type || 'Household Request'}</Text>
          <Text style={s.reqSub}>📍 {request.region||'—'} · {request.employment_type||request.arrangement||'—'}</Text>
          <Text style={s.reqSub}>Budget: {request.salary_budget ? `${Number(request.salary_budget).toLocaleString()} ${request.salary_currency||'ETB'}/mo` : '—'}</Text>
          {(request.required_services||[]).length > 0 && (
            <View style={s.chipsRow}>
              {(request.required_services||[]).map((sv,i)=>(
                <View key={i} style={s.chip}><Text style={s.chipText}>{sv}</Text></View>
              ))}
            </View>
          )}
        </View>

        {/* Hint */}
        <View style={s.hint}>
          <MaterialCommunityIcons name="information-outline" size={13} color={color.primary}/>
          <Text style={s.hintText}>Tap workers to select. Each selected worker sends a separate proposal. Household picks the best.</Text>
        </View>

        {/* Selected summary */}
        {selectedWorkers.length > 0 && (
          <View style={s.selectedBar}>
            <MaterialCommunityIcons name="check-circle" size={16} color="#fff"/>
            <Text style={s.selectedBarText}>{selectedWorkers.length} worker{selectedWorkers.length>1?'s':''} selected</Text>
            <TouchableOpacity onPress={() => setSelectedWorkers([])} style={{marginLeft:'auto'}}>
              <Text style={{color:'rgba(255,255,255,0.8)',fontFamily:'Kanit-Regular',fontSize:scale(11)}}>Clear all</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Search */}
        <View style={s.searchRow}>
          <MaterialCommunityIcons name="magnify" size={15} color={color.textGray}/>
          <TextInput style={s.searchInput} placeholder="Search by name, service, location..."
            placeholderTextColor="#9CA3AF" value={filterText} onChangeText={setFilterText}/>
          {filterText ? <TouchableOpacity onPress={()=>setFilterText('')}><AntDesign name="close" size={13} color={color.textGray}/></TouchableOpacity> : null}
        </View>

        <Text style={s.sectionTitle}>Workers ({filteredWorkers.length})</Text>

        {isLoading ? (
          <ActivityIndicator color={color.primary} style={{margin:30}}/>
        ) : workers.length === 0 ? (
          <View style={s.empty}>
            <MaterialCommunityIcons name="account-off-outline" size={48} color={color.outline}/>
            <Text style={s.emptyTitle}>No available workers</Text>
            <TouchableOpacity style={s.registerBtn} onPress={()=>navigation.navigate('register-domestic-worker')}>
              <Text style={{color:color.primary,fontFamily:'Nunito-Bold',fontSize:scale(13)}}>+ Register a worker</Text>
            </TouchableOpacity>
          </View>
        ) : filteredWorkers.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No workers match your search</Text>
          </View>
        ) : (
          filteredWorkers.map((w, i) => {
            const sel     = isSelected(w);
            const sid     = getScoreData(w.party_id||w._id||'');
            const score   = getUnifiedTrustScore(w, sid);
            const tier    = getUnifiedTrustTier(score);
            const local = localMatches[w.party_id||w._id||''] || {};
            const reqSN   = (request?.required_services||[]).map(s=>s.toLowerCase());
            const wSN     = (w.offered_services||[]).map(s=>s.toLowerCase());
            const mapJob  = JOB_TO_SERVICE[(request?.job_type||'').toLowerCase()]||(request?.job_type||'').toLowerCase();
            const hits    = reqSN.filter(sv=>wSN.includes(JOB_TO_SERVICE[sv]||sv)).length + (wSN.includes(mapJob)?1:0);
            const matchedServices = (() => {
              const matched = (request?.required_services||[])
                .map(s => String(s).toLowerCase())
                .filter(sv => wSN.includes(JOB_TO_SERVICE[sv]||sv));
              if (matched.length > 0) return matched;
              // fallback: if worker offers the mapped job type, show that
              if (mapJob && wSN.includes(mapJob)) return [mapJob];
              return [];
            })();
            const salary  = w.salary_expectation || w.expected_salary;
            const langs   = Array.isArray(w.languages) ? w.languages.join(', ') : (w.languages||'Amharic');
            return (
              <TouchableOpacity key={w.party_id||w._id||i}
                style={[s.workerCard, sel && s.workerCardSel]}
                onPress={()=>toggleWorker(w)} activeOpacity={0.85}>

                {/* Top row: checkbox + match badge */}
                <View style={s.cardTopRow}>
                  <View style={{flex:1}}>
                    {/* Match percentage + breakdown */}
                    <View style={[s.matchBadge,{backgroundColor:hits>0?'#E8F5E9':'#F3F4F6', marginBottom:4}]}>
                      <MaterialCommunityIcons name={hits>0?'check-all':'minus'} size={11} color={hits>0?color.green:color.textGray}/>
                      <Text style={[s.matchText,{color:hits>0?color.green:color.textGray, fontFamily:'Nunito-Bold'}]}>
                        {Math.round(w._score != null ? w._score : (local.matchScore || 0))}% Match
                      </Text>
                      {local.matchDetails?.isTopMatch && (
                        <Text style={{fontSize:scale(9),color:'#D97706',fontFamily:'Nunito-Bold',marginLeft:4}}>★ Top</Text>
                      )}
                    </View>
                    {/* Score breakdown pills */}
                    <View style={{flexDirection:'row', flexWrap:'wrap', gap:4}}>
                      {(() => {
                        const d = local.matchDetails || {};
                        const items = [
                          {label:'Service', score: d.serviceScore, max:40, color:'#16A34A'},
                          {label:'Job Type', score: d.employmentScore, max:20, color:'#3680E1'},
                          {label:'Location', score: d.locationScore, max:20, color:'#9C27B0'},
                          {label:'Trust', score: d.trustScore, max:20, color:'#FF9800'},
                        ];
                        return items.map((it, ii) => (
                          <View key={ii} style={{
                            flexDirection:'row', alignItems:'center', gap:2,
                            backgroundColor: it.score > 0 ? it.color+'18' : '#F3F4F6',
                            borderRadius:5, paddingHorizontal:5, paddingVertical:2,
                          }}>
                            <Text style={{fontSize:scale(8), color: it.score > 0 ? it.color : '#9CA3AF', fontFamily:'Nunito-Bold'}}>
                              {it.label}
                            </Text>
                            <Text style={{fontSize:scale(8), color: it.score > 0 ? it.color : '#9CA3AF', fontFamily:'Kanit-Regular'}}>
                              {it.score ?? '—'}/{it.max}
                            </Text>
                          </View>
                        ));
                      })()}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={s.expandToggle}
                    onPress={e => toggleExpand(w.party_id||w._id||w.id, e)}
                    activeOpacity={0.7}>
                    <MaterialCommunityIcons
                      name={expandedRows[w.party_id||w._id||w.id] ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={color.textGray}
                    />
                  </TouchableOpacity>
                  <View style={[s.checkbox, sel && s.checkboxOn]}>
                    {sel && <AntDesign name="check" size={12} color="#fff"/>}
                  </View>
                </View>

                {/* Worker info */}
                <View style={s.cardBody}>
                  <View style={[s.avatar,{borderColor:tier.border}]}>
                    <MaterialCommunityIcons name="account" size={26} color={tier.color}/>
                  </View>
                  <View style={{flex:1,marginLeft:10}}>
                    <Text style={s.workerName}>
                      {w.full_name||w.name||'Worker'}{w.age ? `  ·  ${w.age} yrs` : ''}
                    </Text>
                    <Text style={s.workerMeta}>{w.experience_years||0} yrs exp · {langs}</Text>
                    <Text style={s.workerMeta}>📍 {w.preferred_location||'—'}</Text>
                    {salary > 0 && <Text style={s.workerSalary}>Expects: {Number(salary).toLocaleString()} ETB/mo</Text>}
                    {expandedRows[w.party_id||w._id||w.id] && (w.offered_services||[]).length > 0 && (
                      <View style={s.servRow}>
                        {(w.offered_services||[]).slice(0,4).map((sv,j)=>(
                          <View key={j} style={[s.servChip, reqSN.includes(sv.toLowerCase())&&{backgroundColor:'#E8F5E9'}]}>
                            <Text style={[s.servText, reqSN.includes(sv.toLowerCase())&&{color:color.green}]}>{sv}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    {expandedRows[w.party_id||w._id||w.id] && (
                      <View style={s.verRow}>
                        <View style={[s.verBadge,{backgroundColor:w.id_verified?'#E8F5E9':'#F3F4F6'}]}>
                          <MaterialCommunityIcons name="card-account-details-outline" size={10} color={w.id_verified?color.green:'#9CA3AF'}/>
                          <Text style={[s.verText,{color:w.id_verified?color.green:'#9CA3AF'}]}>ID</Text>
                        </View>
                        <View style={[s.verBadge,{backgroundColor:w.health_verified?'#E8F5E9':'#F3F4F6'}]}>
                          <MaterialCommunityIcons name="heart-pulse" size={10} color={w.health_verified?color.green:'#9CA3AF'}/>
                          <Text style={[s.verText,{color:w.health_verified?color.green:'#9CA3AF'}]}>Health</Text>
                        </View>
                      </View>
                    )}
                  </View>
                  {/* Trust badge */}
                  <View style={[s.scoreBadge,{backgroundColor:tier.bg,borderColor:tier.border}]}>
                    <Text style={[s.scoreNum,{color:tier.color}]}>{score}</Text>
                    <Text style={[s.scoreLbl,{color:tier.color}]}>{tier.label}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Sticky review button */}
      <View style={s.stickyBtn}>
        <Button
          theme="primary"
          label={selectedWorkers.length > 0
            ? `Review ${selectedWorkers.length} Proposal${selectedWorkers.length>1?'s':''} →`
            : 'Tap workers above to select'}
          height={52}
          onPress={() => {
            if (selectedWorkers.length === 0) return;
            // Attach unified score to each worker before navigating
            const workersWithScore = selectedWorkers.map(w => ({
              ...w,
              _unifiedScore: getUnifiedTrustScore(w, getScoreData(w.party_id||w._id||'')),
              _tier: (() => {
                const sc = getUnifiedTrustScore(w, getScoreData(w.party_id||w._id||''));
                return sc>=85?'gold':sc>=70?'silver':sc>=55?'bronze':'probation';
              })(),
            }));
            navigation.navigate('proposal-review', {request, workers: workersWithScore});
          }}
          disabled={selectedWorkers.length === 0}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  reqCard:       {backgroundColor:'#fff',borderRadius:14,padding:14,marginBottom:10,elevation:2,borderWidth:1,borderColor:color.light_primary},
  reqTitle:      {fontFamily:'Nunito-Bold',fontSize:scale(15),color:'#111827',marginBottom:4},
  reqSub:        {fontFamily:'Kanit-Regular',fontSize:scale(12),color:color.textGray,marginTop:2},
  chipsRow:      {flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:8},
  chip:          {backgroundColor:color.light_primary,borderRadius:8,paddingHorizontal:8,paddingVertical:3},
  chipText:      {fontFamily:'Kanit-Regular',fontSize:scale(10),color:color.primary,textTransform:'capitalize'},
  hint:          {flexDirection:'row',alignItems:'flex-start',gap:6,backgroundColor:'#EEF2FF',borderRadius:10,padding:10,marginBottom:8},
  hintText:      {fontFamily:'Kanit-Regular',fontSize:scale(11),color:color.textGray,flex:1},
  selectedBar:   {flexDirection:'row',alignItems:'center',gap:8,backgroundColor:color.primary,borderRadius:10,padding:10,marginBottom:8},
  selectedBarText:{fontFamily:'Nunito-Bold',fontSize:scale(13),color:'#fff'},
  searchRow:     {flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'#fff',borderRadius:10,borderWidth:1,borderColor:color.light_primary,paddingHorizontal:12,paddingVertical:8,marginBottom:10},
  searchInput:   {flex:1,fontFamily:'Kanit-Regular',fontSize:scale(13),color:'#111827',paddingVertical:0},
  sectionTitle:  {fontFamily:'Nunito-Bold',fontSize:scale(13),color:'#374151',marginBottom:8},
  empty:         {alignItems:'center',padding:30},
  emptyTitle:    {fontFamily:'Nunito-Bold',fontSize:scale(14),color:'#111827',marginTop:10},
  registerBtn:   {marginTop:12,paddingVertical:9,paddingHorizontal:18,borderWidth:1,borderColor:color.primary,borderRadius:20},
  workerCard:    {backgroundColor:'#fff',borderRadius:14,padding:12,marginBottom:10,elevation:2,borderWidth:2,borderColor:'transparent'},
  workerCardSel: {borderColor:color.primary,backgroundColor:'#EEF2FF'},
  cardTopRow:    {flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8},
  matchBadge:    {flexDirection:'row',alignItems:'center',gap:4,borderRadius:6,paddingHorizontal:8,paddingVertical:3},
  matchText:     {fontFamily:'Kanit-Regular',fontSize:scale(10)},
  serverScore:   {fontFamily:'Kanit-Regular',fontSize:scale(9),color:'#6B7280'},
  checkbox:      {width:24,height:24,borderRadius:12,borderWidth:2,borderColor:color.outline,alignItems:'center',justifyContent:'center'},
  checkboxOn:    {backgroundColor:color.primary,borderColor:color.primary},
  cardBody:      {flexDirection:'row',alignItems:'flex-start'},
  avatar:        {width:48,height:48,borderRadius:24,borderWidth:2,alignItems:'center',justifyContent:'center',backgroundColor:'#F9FAFB'},
  workerName:    {fontFamily:'Nunito-Bold',fontSize:scale(14),color:'#111827'},
  workerMeta:    {fontFamily:'Kanit-Regular',fontSize:scale(11),color:color.textGray,marginTop:2},
  workerSalary:  {fontFamily:'Kanit-Regular',fontSize:scale(11),color:'#16A34A',marginTop:2},
  servRow:       {flexDirection:'row',flexWrap:'wrap',gap:4,marginTop:5},
  servChip:      {backgroundColor:color.light_primary,borderRadius:6,paddingHorizontal:6,paddingVertical:2},
  servText:      {fontFamily:'Kanit-Regular',fontSize:scale(9),color:color.primary,textTransform:'capitalize'},
  verRow:        {flexDirection:'row',gap:5,marginTop:5},
  expandToggle:  {width:32,height:32,alignItems:'center',justifyContent:'center',marginRight:8},
  verBadge:      {flexDirection:'row',alignItems:'center',gap:3,borderRadius:5,paddingHorizontal:6,paddingVertical:2},
  verText:       {fontFamily:'Kanit-Regular',fontSize:scale(9)},
  scoreBadge:    {alignItems:'center',borderRadius:10,borderWidth:1.5,paddingHorizontal:10,paddingVertical:6,minWidth:52,marginLeft:8},
  scoreNum:      {fontFamily:'Nunito-Bold',fontSize:scale(18)},
  scoreLbl:      {fontFamily:'Kanit-Regular',fontSize:scale(8),textTransform:'capitalize'},
  stickyBtn:     {position:'absolute',bottom:0,left:0,right:0,backgroundColor:'#fff',padding:14,borderTopWidth:1,borderColor:color.light_primary,elevation:8},
});
