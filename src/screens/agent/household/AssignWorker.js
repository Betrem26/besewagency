/**
 * AssignWorker — broker selects one OR more workers and sends proposals to household
 * Household receives anonymized proposals and picks the best fit
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {JobRequestContext} from '../../../Hooks/useContext/JobRequestContext';
import {getBrokerWorkers, rankWorkersForRequest} from '../../../services/BrokerApiService';

const TIER_COLORS = {gold:'#FFD700', silver:'#C0C0C0', bronze:'#CD7F32', probation:color.outline};

export default function AssignWorker({route, navigation}) {
  const {request} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {sendProposal} = useContext(JobRequestContext);

  const [workers, setWorkers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  // Multi-select: array of selected workers
  const [selectedWorkers, setSelectedWorkers] = useState([]);
  const [proposedSalary, setProposedSalary] = useState(
    request?.salary_budget != null ? String(request.salary_budget) : '',
  );
  const [isAssigning, setIsAssigning] = useState(false);
  const [modal, setModal] = useState({visibility: false, message: '', fail: false, title: ''});

  useEffect(() => { fetchWorkers(); }, []);

  const fetchWorkers = async () => {
    setIsLoading(true);
    try {
      const data = await getBrokerWorkers();
      const all = Array.isArray(data) ? data : data?.workers || data?.data || [];
      const available = all.filter(w => !w.availability_status || w.availability_status === 'available');

      if (available.length === 0) { setWorkers([]); setIsLoading(false); return; }

      // Try matching service first for server-side ranking
      const partyIds = available.map(w => w.party_id || w._id).filter(Boolean);
      const matchResult = await rankWorkersForRequest(request, partyIds);

      if (matchResult.success && matchResult.data.length > 0) {
        // Merge ranked order with full worker objects
        const workerMap = {};
        available.forEach(w => { workerMap[w.party_id || w._id] = w; });
        const ranked = matchResult.data
          .map(r => workerMap[r.party_id] ? {...workerMap[r.party_id], _score: r.score, _service_matched: r.service_matched} : null)
          .filter(Boolean);
        // Add any workers not returned by matching service at the end
        const rankedIds = new Set(ranked.map(w => w.party_id || w._id));
        const rest = available.filter(w => !rankedIds.has(w.party_id || w._id));
        setWorkers([...ranked, ...rest]);
        setIsLoading(false);
        return;
      }

      // Fallback: local scoring
      // Fallback: local scoring
      const reqServices  = request?.required_services || [];
      const reqDays      = Array.isArray(request?.working_days)
        ? request.working_days
        : (request?.schedule || '').split(',').map(d=>d.trim()).filter(Boolean);
      const reqRegion    = (request?.region || request?.location_summary || '').toLowerCase();
      const reqSubcity   = (request?.subcity || '').toLowerCase();
      const reqEmpType   = request?.employment_type || request?.arrangement || '';

      // Normalize job_type labels → service enum keys
      const JOB_TO_SERVICE = {
        'driver': 'driving', 'driving': 'driving',
        'cook': 'cooking', 'cooking': 'cooking',
        'housemaid': 'cleaning', 'cleaner': 'cleaning', 'cleaning': 'cleaning',
        'nanny': 'childcare', 'childcare': 'childcare',
        'elderly care': 'eldercare', 'eldercare': 'eldercare',
        'gardener': 'gardening', 'gardening': 'gardening',
        'security guard': 'security', 'security': 'security',
        'laundry': 'laundry',
      };
      const jobTypeNorm    = (request?.job_type || '').toLowerCase().trim();
      const mappedJobType  = JOB_TO_SERVICE[jobTypeNorm] || jobTypeNorm;
      const reqServicesNorm = reqServices.map(sv => sv.toLowerCase().trim());

      const score = (w) => {
        let s = 0;
        const wServicesNorm = (w.offered_services||[]).map(sv => sv.toLowerCase().trim());

        // 1. Service match — most important (0–30 pts)
        let serviceHits = reqServicesNorm.filter(sv => {
          const mapped = JOB_TO_SERVICE[sv] || sv;
          return wServicesNorm.includes(mapped) || wServicesNorm.includes(sv);
        }).length;
        if (serviceHits === 0 && mappedJobType && wServicesNorm.includes(mappedJobType)) serviceHits = 1;
        s += serviceHits * 10;

        // 2. Employment type match (0 or 15 pts)
        if (reqEmpType && w.employment_type === reqEmpType) s += 15;

        // 3. Location match — region/subcity (0–10 pts)
        const wLoc = (w.preferred_location || '').toLowerCase();
        if (reqSubcity && wLoc.includes(reqSubcity)) s += 10;
        else if (reqRegion && wLoc.includes(reqRegion.split(' ')[0])) s += 5;

        // 4. Trust score tiebreaker (0–10 pts)
        s += Math.round((w.trust_score || 0) / 10);

        return s;
      };

      // Sort: service match is MANDATORY gate
      // Workers with 0 service hits always go below workers with any service match
      const getServiceHits = (w) => {
        const wServ = (w.offered_services||[]).map(s=>s.toLowerCase());
        const hits = reqServicesNorm.filter(sv => {
          const mapped = JOB_TO_SERVICE[sv] || sv;
          return wServ.includes(mapped) || wServ.includes(sv);
        }).length;
        return hits + (wServ.includes(mappedJobType) ? 1 : 0);
      };

      const sorted = [...available]
        .sort((a, b) => {
          const aHits = getServiceHits(a);
          const bHits = getServiceHits(b);
          // Hard gate: service match beats no match regardless of other scores
          if (aHits > 0 && bHits === 0) return -1;
          if (bHits > 0 && aHits === 0) return 1;
          // Both matched or both didn't — use full score
          return score(b) - score(a);
        });

      setWorkers(sorted);
    } catch (_) { setWorkers([]); }
    finally { setIsLoading(false); }
  };

  const toggleWorker = (w) => {
    const id = w.party_id || w._id || w.id;
    setSelectedWorkers(prev =>
      prev.some(s => (s.party_id || s._id || s.id) === id)
        ? prev.filter(s => (s.party_id || s._id || s.id) !== id)
        : [...prev, w],
    );
  };

  const isSelected = (w) => {
    const id = w.party_id || w._id || w.id;
    return selectedWorkers.some(s => (s.party_id || s._id || s.id) === id);
  };

  const filteredWorkers = workers.filter(w => {
    const q = filterText.toLowerCase().trim();
    if (!q) return true;
    return (
      (w.full_name || w.name || '').toLowerCase().includes(q) ||
      (w.offered_services || []).join(' ').toLowerCase().includes(q) ||
      (w.preferred_location || '').toLowerCase().includes(q) ||
      (w.employment_type || '').toLowerCase().includes(q)
    );
  });

  const sendProposals = async () => {
    if (selectedWorkers.length === 0) {
      setModal({visibility:true, message:'Select at least one worker', title:'Error', fail:true});
      return;
    }
    const salary = Number(proposedSalary);
    if (!Number.isFinite(salary) || salary <= 0) {
      setModal({visibility:true, message:'Enter a valid proposed salary', title:'Error', fail:true});
      return;
    }
    const requestId = request?._id || request?.id;
    if (!requestId) {
      setModal({visibility:true, message:'Request not found', title:'Error', fail:true});
      return;
    }

    setIsAssigning(true);
    const results = [];
    for (const w of selectedWorkers) {
      try {
        const workerPartyId = w.party_id || w._id || w.id || '';
        const services = w.offered_services || request?.required_services || [];
        const res = await sendProposal(requestId, {
          candidate_party_id:     workerPartyId,
          reference_code:         workerPartyId,
          job_type:               request?.job_type || services.join(', ') || 'Household services',
          experience_summary:     `${w.experience_years || 0} years · ${services.join(', ')}`,
          trust_score:            w.trust_score || 0,
          trust_tier:             w.trust_tier || 'probation',
          id_verified:            w.id_verified || false,
          health_verified:        w.health_verified || false,
          tb_tested:              w.health_verified || false,
          languages:              Array.isArray(w.languages) ? w.languages.join(', ') : (w.languages || 'Amharic'),
          employer_rating:        w.average_rating,
          proposed_salary:        `${salary.toLocaleString()} ${request?.salary_currency || 'ETB'}/month`,
          proposed_salary_amount: salary,
          proposed_start_date:    request?.start_date || 'To be agreed',
        });
        results.push({name: w.full_name || w.name || workerPartyId, success: !!res?.success, message: res?.message});
      } catch (e) {
        results.push({name: w.full_name || w.name || 'Worker', success: false, message: e?.message});
      }
    }
    setIsAssigning(false);

    const sent    = results.filter(r => r.success).length;
    const failed  = results.filter(r => !r.success).length;
    const message = sent > 0
      ? `${sent} proposal${sent > 1 ? 's' : ''} sent to household.${failed > 0 ? ` ${failed} failed.` : ''}\n\nHousehold will review and choose the best fit.`
      : `Could not send proposals. ${results[0]?.message || 'Please try again.'}`;

    setModal({
      visibility: true,
      fail: sent === 0,
      title: sent > 0 ? `${sent} Proposal${sent > 1 ? 's' : ''} Sent` : 'Failed',
      message,
    });
  };

  if (!request) {
    return (
      <View style={{flex:1, alignItems:'center', justifyContent:'center', padding:32}}>
        <MaterialCommunityIcons name="home-search-outline" size={56} color={color.outline}/>
        <Text style={{fontFamily:'Nunito-Bold', fontSize:scale(16), color:'#111827', marginTop:16, textAlign:'center'}}>
          Select a request first
        </Text>
        <Text style={{fontFamily:'Kanit-Regular', fontSize:scale(13), color:color.textGray, textAlign:'center', marginTop:8, marginBottom:24}}>
          Go to HH Requests tab, claim a request, then select a worker to send a proposal.
        </Text>
        <TouchableOpacity
          style={{backgroundColor:color.primary, borderRadius:12, paddingVertical:13, paddingHorizontal:24}}
          onPress={() => navigation.navigate('broker-requests')}>
          <Text style={{color:'#fff', fontFamily:'Nunito-Bold', fontSize:scale(14)}}>Go to HH Requests</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{flex:1, backgroundColor:color.white}}>
      <SuccessFailModal
        modalVisibility={modal.visibility}
        setModalVisibility={v => setModal(p => ({...p, visibility: v}))}
        title={modal.title} message={modal.message} fail={modal.fail}
        handleClose={() => { setModal(p => ({...p, visibility:false})); if (!modal.fail) navigation.goBack(); }}
      />
      <TransparentNav back backLabel="Back" />

      <ScrollView contentContainerStyle={{padding:scale(15)}} showsVerticalScrollIndicator={false}>

        {/* Request summary */}
        <View style={styles.requestCard}>
          <Text style={[textStyles.text_Bold,{fontSize:scale(15),marginBottom:6}]}>Household Request</Text>
          <Text style={[textStyles.text_regular,{textTransform:'capitalize'}]}>
            Services: {(request.required_services||[]).join(', ')}
          </Text>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(12)}]}>
            📍 {request.region || request.location || '—'} · {request.employment_type || '—'}
          </Text>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(12)}]}>
            Budget: {request.salary_budget} {request.salary_currency||'ETB'}/month
          </Text>
        </View>

        {/* Multi-select hint */}
        <View style={styles.hintBox}>
          <MaterialCommunityIcons name="information-outline" size={14} color={color.primary}/>
          <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),flex:1,marginLeft:6}]}>
            You can select multiple workers. Household will receive all proposals and choose the best fit.
          </Text>
        </View>

        {/* Selected count badge */}
        {selectedWorkers.length > 0 && (
          <View style={styles.selectedBadge}>
            <MaterialCommunityIcons name="check-circle" size={16} color={color.white}/>
            <Text style={{color:color.white, fontFamily:'Nunito-Bold', fontSize:scale(13), marginLeft:6}}>
              {selectedWorkers.length} worker{selectedWorkers.length>1?'s':''} selected
            </Text>
          </View>
        )}

        {/* Worker list */}
        <Text style={styles.sectionTitle}>Select Workers (tap to select multiple)</Text>

        {request.required_services?.length > 0 && (
          <View style={styles.matchHint}>
            <MaterialCommunityIcons name="filter-check" size={14} color={color.green}/>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(11),marginLeft:5,flex:1}]}>
              Sorted by: service match · schedule fit · trust score
            </Text>
          </View>
        )}

        <View style={styles.searchRow}>
          <MaterialCommunityIcons name="magnify" size={16} color={color.textGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Filter workers by name, service, location, or employment"
            placeholderTextColor="#9CA3AF"
            value={filterText}
            onChangeText={setFilterText}
          />
          {filterText ? (
            <TouchableOpacity onPress={() => setFilterText('')}>
              <AntDesign name="close" size={14} color={color.textGray} />
            </TouchableOpacity>
          ) : null}
        </View>

        {isLoading ? (
          <ActivityIndicator color={color.primary} style={{margin:20}}/>
        ) : workers.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="account-off-outline" size={50} color={color.outline}/>
            <Text style={[textStyles.text_regular_gray,{marginTop:8,textAlign:'center'}]}>
              No available workers in your roster
            </Text>
            <TouchableOpacity style={styles.registerBtn}
              onPress={() => navigation.navigate('register-domestic-worker')}>
              <Text style={[textStyles.text_regular,{color:color.primary}]}>+ Register a new worker</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredWorkers.length === 0 ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="account-search-outline" size={50} color={color.outline}/>
              <Text style={[textStyles.text_regular_gray,{marginTop:8,textAlign:'center'}]}>
                No workers match your filter.
              </Text>
            </View>
          ) : (
            filteredWorkers.map((w, i) => {
              const selected = isSelected(w);
              // Use server match result if available, otherwise calculate locally
              const serverMatched = w._service_matched;
              const reqServNorm = (request.required_services||[]).map(s=>s.toLowerCase());
              const wServNorm   = (w.offered_services||[]).map(s=>s.toLowerCase());
              const jobTypeKey  = (request?.job_type||'').toLowerCase();
              const JOB_MAP = {'driver':'driving','cook':'cooking','housemaid':'cleaning',
                'nanny':'childcare','elderly care':'eldercare','gardener':'gardening',
                'security guard':'security','cleaner':'cleaning'};
              const allReqNorm = [...reqServNorm, JOB_MAP[jobTypeKey]||jobTypeKey].filter(Boolean);
              const matchCount = allReqNorm.filter(sv => wServNorm.includes(JOB_MAP[sv]||sv)).length;
              const totalNeeded = Math.max(allReqNorm.length, 1);
              // If server says not matched, override local calculation
              const isFullMatch = serverMatched === false ? false : matchCount >= totalNeeded;
              const hasPartialMatch = serverMatched === false ? false : matchCount > 0;
              const tier = (w.trust_tier || 'probation').toLowerCase();

            return (
              <TouchableOpacity key={i}
                style={[styles.workerCard, selected && styles.workerCardSelected]}
                onPress={() => toggleWorker(w)}>

                {/* Selection indicator */}
                <View style={styles.selectRow}>
                  <View style={[styles.matchBadge, {
                    backgroundColor: isFullMatch ? color.light_green : hasPartialMatch ? '#FFF3E0' : color.white_primary,
                  }]}>
                    <MaterialCommunityIcons
                      name={isFullMatch ? 'check-all' : hasPartialMatch ? 'check' : 'minus'}
                      size={12}
                      color={isFullMatch ? color.green : hasPartialMatch ? '#FF9800' : color.textGray}
                    />
                    <Text style={{fontSize:scale(10),marginLeft:3,
                      color:isFullMatch?color.green:hasPartialMatch?'#FF9800':color.textGray}}>
                      {isFullMatch ? 'Full match' : hasPartialMatch ? `${matchCount}/${totalNeeded} services` : 'No service match'}
                    </Text>
                    {w._score !== undefined && (
                      <Text style={{fontSize:scale(9),marginLeft:6,color:'#6B7280',fontFamily:'Kanit-Regular'}}>
                        Score: {w._score}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.checkBox, selected && styles.checkBoxOn]}>
                    {selected && <AntDesign name="check" size={12} color="#fff"/>}
                  </View>
                </View>

                <View style={{flexDirection:'row', alignItems:'flex-start', marginTop:8}}>
                  <View style={[styles.avatar, {backgroundColor: TIER_COLORS[tier]+'20'}]}>
                    <MaterialCommunityIcons name="account-outline" size={26} color={TIER_COLORS[tier]||color.outline}/>
                  </View>
                  <View style={{flex:1, marginLeft:10}}>
                    <Text style={[textStyles.text_Bold,{fontSize:scale(14)}]}>
                      {w.full_name || w.name || w.party_id || 'Worker'}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                      Trust: {w.trust_score??0}/100 · {(w.trust_tier||'probation')}
                    </Text>
                    <Text style={[textStyles.text_regular_gray,{fontSize:scale(11)}]}>
                      📍 {w.preferred_location||'Location not set'} · ⭐ {w.average_rating?.toFixed(1)??'0.0'}
                    </Text>
                    <View style={{flexDirection:'row',flexWrap:'wrap',gap:4,marginTop:4}}>
                      {(w.offered_services||[]).map((sv,j) => {
                        const needed = (request.required_services||[]).includes(sv);
                        return (
                          <View key={j} style={[styles.serviceTag, needed&&{backgroundColor:color.light_green}]}>
                            <Text style={{fontSize:scale(10),color:needed?color.green:color.primary,textTransform:'capitalize'}}>{sv}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                  <View style={{gap:4,alignItems:'center',paddingLeft:6}}>
                    <MaterialCommunityIcons name="card-account-details-outline" size={14} color={w.id_verified?color.green:color.outline}/>
                    <MaterialCommunityIcons name="heart-pulse" size={14} color={w.health_verified?color.green:color.outline}/>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
          )
        )}

        {/* Proposal details */}
        {workers.length > 0 && (
          <View style={{marginTop:scale(20),marginBottom:scale(40)}}>
            <Text style={styles.sectionTitle}>Proposed Monthly Salary</Text>
            <TextInput
              value={proposedSalary}
              onChangeText={setProposedSalary}
              placeholder={`Amount in ${request.salary_currency||'ETB'}`}
              keyboardType="numeric"
              style={styles.salaryInput}
            />

            {/* Proposal preview — what household sees */}
            {selectedWorkers.length > 0 && proposedSalary && !isNaN(Number(proposedSalary)) && Number(proposedSalary) > 0 && (
              <View style={styles.previewCard}>
                <View style={styles.previewHeader}>
                  <MaterialCommunityIcons name="eye-outline" size={16} color="#3730A3"/>
                  <Text style={styles.previewTitle}>What household sees per proposal:</Text>
                </View>
                {[
                  ['Job type',        request.job_type || '—'],
                  ['Experience',      `${selectedWorkers[0]?.experience_years||0} yrs · ${(selectedWorkers[0]?.offered_services||[]).join(', ')||'—'}`],
                  ['Trust score',     `${selectedWorkers[0]?.trust_score||0}/100 · ${selectedWorkers[0]?.trust_tier||'probation'}`],
                  ['ID verified',     selectedWorkers[0]?.id_verified ? '✓ Yes' : '✗ No'],
                  ['Health verified', selectedWorkers[0]?.health_verified ? '✓ Yes' : '✗ No'],
                  ['Languages',       Array.isArray(selectedWorkers[0]?.languages) ? selectedWorkers[0].languages.join(', ') : (selectedWorkers[0]?.languages||'Amharic')],
                  ['Proposed salary', `${Number(proposedSalary).toLocaleString()} ${request.salary_currency||'ETB'}/month`],
                  ['Start date',      'Within 7 days'],
                ].map(([l,v],i)=>(
                  <View key={i} style={styles.previewRow}>
                    <Text style={styles.previewLabel}>{l}</Text>
                    <Text style={styles.previewValue}>{v}</Text>
                  </View>
                ))}
                <View style={styles.previewPrivacy}>
                  <MaterialCommunityIcons name="shield-lock-outline" size={13} color="#9C27B0"/>
                  <Text style={styles.previewPrivacyText}>
                    Worker name, phone and personal info are hidden until contract is signed
                  </Text>
                </View>
                {selectedWorkers.length > 1 && (
                  <Text style={styles.previewMulti}>
                    + {selectedWorkers.length - 1} more proposal{selectedWorkers.length > 2 ? 's' : ''} with different workers
                  </Text>
                )}
              </View>
            )}

            <Text style={styles.proposalHint}>
              Each selected worker sends a separate anonymized proposal. Household sees all and picks the best.
            </Text>
            <Button
              theme="primary"
              label={isAssigning ? 'Sending...' : selectedWorkers.length > 0
                ? `Send ${selectedWorkers.length} Proposal${selectedWorkers.length>1?'s':''}`
                : 'Select Workers First'}
              height={50}
              onPress={sendProposals}
              disabled={isAssigning}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  requestCard: {
    backgroundColor:color.light_primary, borderRadius:scale(12),
    padding:scale(14), marginBottom:scale(12), gap:4,
  },
  hintBox: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:'#EEF2FF', borderRadius:10, padding:10, marginBottom:10,
  },
  selectedBadge: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.primary, borderRadius:10,
    padding:10, marginBottom:10,
  },
  sectionTitle: {...textStyles.text_Bold, fontSize:scale(15), marginBottom:scale(6)},
  matchHint: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.light_green, borderRadius:scale(8),
    padding:scale(8), marginBottom:scale(10),
  },
  matchBadge: {
    flexDirection:'row', alignItems:'center',
    borderRadius:scale(8), paddingHorizontal:scale(8), paddingVertical:scale(3),
    flex:1,
  },
  workerCard: {
    backgroundColor:color.white_primary, borderRadius:scale(12),
    padding:scale(12), marginBottom:scale(10),
    borderWidth:2, borderColor:'transparent',
  },
  workerCardSelected: {borderColor:color.primary, backgroundColor:color.light_primary},
  selectRow: {flexDirection:'row', alignItems:'center', justifyContent:'space-between'},
  checkBox: {
    width:24, height:24, borderRadius:12, borderWidth:2,
    borderColor:color.outline, alignItems:'center', justifyContent:'center',
  },
  checkBoxOn: {backgroundColor:color.primary, borderColor:color.primary},
  avatar: {width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center'},
  serviceTag: {
    backgroundColor:color.light_primary, borderRadius:10,
    paddingHorizontal:6, paddingVertical:2,
  },
  salaryInput: {
    borderWidth:1, borderColor:color.outline, borderRadius:scale(8),
    paddingHorizontal:scale(12), paddingVertical:scale(10),
    color:color.textBlack, marginBottom:scale(8),
  },
  searchRow: {
    flexDirection:'row',
    alignItems:'center',
    backgroundColor:'#F3F4F6',
    borderRadius:scale(10),
    borderWidth:1,
    borderColor:color.outline,
    paddingHorizontal:scale(10),
    paddingVertical:scale(8),
    marginBottom:scale(10),
    gap:8,
  },
  searchInput: {
    flex:1,
    fontSize:scale(13),
    color:color.textBlack,
    paddingVertical:0,
  },
  proposalHint: {
    ...textStyles.text_regular_gray, fontSize:scale(11), marginBottom:scale(12),
  },
  previewCard: {
    backgroundColor:'#F8F7FF', borderRadius:12, padding:12,
    borderWidth:1, borderColor:'#C7D2FE', marginBottom:12,
  },
  previewHeader: {flexDirection:'row', alignItems:'center', gap:6, marginBottom:10},
  previewTitle:  {fontFamily:'Nunito-Bold', fontSize:scale(12), color:'#3730A3'},
  previewRow:    {flexDirection:'row', justifyContent:'space-between', paddingVertical:4,
                  borderBottomWidth:1, borderColor:'#E0E7FF'},
  previewLabel:  {fontFamily:'Kanit-Regular', fontSize:scale(11), color:'#6B7280', flex:1},
  previewValue:  {fontFamily:'Nunito-Bold', fontSize:scale(11), color:'#111827', flex:1, textAlign:'right'},
  previewPrivacy:{flexDirection:'row', alignItems:'flex-start', gap:5, marginTop:8,
                  backgroundColor:'#F3E5F5', borderRadius:8, padding:7},
  previewPrivacyText:{fontFamily:'Kanit-Regular', fontSize:scale(10), color:'#9C27B0', flex:1},
  previewMulti:  {fontFamily:'Kanit-Regular', fontSize:scale(11), color:'#3730A3',
                  textAlign:'center', marginTop:6},
  empty: {alignItems:'center', padding:scale(30)},
  registerBtn: {
    marginTop:12, paddingVertical:8, paddingHorizontal:16,
    borderWidth:1, borderColor:color.primary, borderRadius:scale(20),
  },
});
