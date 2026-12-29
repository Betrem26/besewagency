/**
 * SelectRequestForWorker
 * Broker taps "Assign" on a worker card → lands here → picks a claimed request
 * → navigates to AssignWorker with request + pre-selected worker
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {JobRequestContext, REQUEST_STATUS} from '../../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

export default function SelectRequestForWorker({route, navigation}) {
  const {worker} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {availableRequests, fetchBrokerRequests, loadRequests, STATUS_META} = useContext(JobRequestContext);
  const [loading, setLoading] = useState(true);

  const brokerId = userInfo?.party_id || userInfo?._id || '';

  useEffect(() => {
    const brokerCity = userInfo?.city || userInfo?.region || '';
    fetchBrokerRequests(brokerCity ? {location: brokerCity} : {})
      .catch(() => loadRequests(brokerId))
      .finally(() => setLoading(false));
  }, [brokerId]);

  // Show open + claimed requests — broker can send proposal to either
  const isMine = r => String(r.agency_id ?? '') === String(brokerId) && brokerId !== '';
  const eligible = availableRequests.filter(r =>
    r.status === REQUEST_STATUS.PENDING ||
    (isMine(r) && [REQUEST_STATUS.ASSIGNED, 'claimed', 'assigned_to_agency'].includes(r.status)),
  );

  const workerName = worker?.full_name || worker?.name || 'Worker';

  return (
    <View style={{flex: 1, backgroundColor: '#F4F6FB'}}>
      <TransparentNav back title="Select a Request" backLabel="Workers" />

      {/* Worker banner */}
      <View style={s.workerBanner}>
        <View style={s.workerAvatar}>
          <MaterialCommunityIcons name="account-circle" size={36} color={color.primary} />
        </View>
        <View style={{flex: 1, marginLeft: 10}}>
          <Text style={s.bannerName}>{workerName}</Text>
          <Text style={s.bannerSub}>
            {(worker?.offered_services || []).join(', ') || 'No services listed'}
          </Text>
        </View>
        <View style={[s.tierBadge, {backgroundColor: '#EEF2FF'}]}>
          <Text style={[s.tierText, {color: color.primary}]}>
            {worker?.trust_score ?? 0}/100
          </Text>
        </View>
      </View>

      <Text style={s.hint}>
        Select a household request to send {workerName.split(' ')[0]} as a proposal:
      </Text>

      {loading ? (
        <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
      ) : eligible.length === 0 ? (
        <View style={s.empty}>
          <MaterialCommunityIcons name="inbox-outline" size={52} color={color.outline} />
          <Text style={s.emptyTitle}>No open requests</Text>
          <Text style={s.emptySub}>
            Claim a household request from the HH Requests tab first, then assign a worker.
          </Text>
          <TouchableOpacity
            style={s.goBtn}
            onPress={() => navigation.navigate('broker-req-home')}>
            <Text style={s.goBtnText}>Go to HH Requests</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{padding: 14, paddingBottom: 40}}>
          {eligible.map((req, i) => {
            const meta = STATUS_META[req.status] || {label: req.status, color: color.textGray, bg: '#F5F5F5'};
            return (
              <TouchableOpacity
                key={req._id || req.id || i}
                style={s.reqCard}
                onPress={() => navigation.navigate('assign-worker', {
                  request: req,
                  preSelectedWorker: worker,
                })}
                activeOpacity={0.85}>
                <View style={s.reqTop}>
                  <View style={[s.reqIcon, {backgroundColor: meta.bg}]}>
                    <MaterialCommunityIcons name="home-outline" size={22} color={meta.color} />
                  </View>
                  <View style={{flex: 1, marginLeft: 10}}>
                    <Text style={s.reqTitle}>{req.job_type || 'Worker Request'}</Text>
                    <Text style={s.reqSub}>
                      {req.employment_type || req.arrangement || '—'} · {req.salary_range || (req.salary_budget ? `${req.salary_budget} ETB/mo` : '—')}
                    </Text>
                    <Text style={s.reqSub}>
                      📍 {req.region || '—'}{req.woreda ? ` · ${req.woreda}` : ''}
                    </Text>
                  </View>
                  <View style={[s.statusChip, {backgroundColor: meta.bg}]}>
                    <Text style={[s.statusText, {color: meta.color}]}>{meta.label}</Text>
                  </View>
                </View>
                <View style={s.reqFooter}>
                  <Text style={s.reqDate}>
                    {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}
                  </Text>
                  <View style={s.assignBtn}>
                    <MaterialCommunityIcons name="account-arrow-right-outline" size={14} color="#fff" />
                    <Text style={s.assignBtnText}>Assign {workerName.split(' ')[0]}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  workerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 14,
    marginBottom: 4,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    borderWidth: 1,
    borderColor: color.light_primary,
  },
  workerAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: color.light_primary,
    alignItems: 'center', justifyContent: 'center',
  },
  bannerName: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  bannerSub:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 2},
  tierBadge:  {borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6},
  tierText:   {fontFamily: 'Nunito-Bold', fontSize: scale(12)},
  hint: {
    fontFamily: 'Kanit-Regular', fontSize: scale(12),
    color: color.textGray, paddingHorizontal: 14,
    marginBottom: 6, marginTop: 6,
  },
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40},
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#111827', marginTop: 12},
  emptySub:   {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, textAlign: 'center', marginTop: 6},
  goBtn: {
    marginTop: 16, backgroundColor: color.primary,
    borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24,
  },
  goBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(13)},
  reqCard: {
    backgroundColor: '#fff', borderRadius: 14,
    padding: 14, marginBottom: 10, elevation: 2,
    borderWidth: 1, borderColor: color.light_primary,
  },
  reqTop:    {flexDirection: 'row', alignItems: 'flex-start'},
  reqIcon:   {width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  reqTitle:  {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  reqSub:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 2},
  statusChip:{paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  statusText:{fontFamily: 'Kanit-Regular', fontSize: scale(9)},
  reqFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderColor: color.light_primary,
  },
  reqDate:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: color.textGray},
  assignBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.primary, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 6, gap: 5,
  },
  assignBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(11)},
});
