/**
 * ActiveContractDetails — post-placement contract + monthly rating + dispute
 */
import React, {useContext, useMemo, useState} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, Modal, Alert,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {ContractContext} from '../../Hooks/useContext/ContractContext';
import {FeedbackContext} from '../../Hooks/useContext/FeedbackContext';

function StarPicker({value, onChange}) {
  return (
    <View style={{flexDirection: 'row', gap: 6}}>
      {[1, 2, 3, 4, 5].map(n => (
        <TouchableOpacity key={n} onPress={() => onChange(n)}>
          <MaterialCommunityIcons
            name={n <= value ? 'star' : 'star-outline'}
            size={28}
            color={n <= value ? '#FFC107' : '#D1D5DB'}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function ActiveContractDetails({navigation, route}) {
  const {contractId, workerId, workerName, householdId} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {getContract, submitContractSignature, submitContractRating, contracts} =
    useContext(ContractContext);
  const {submitHouseholdFeedback} = useContext(FeedbackContext);

  const hhId = householdId || userInfo?.party_id || userInfo?.account_id || userInfo?._id || 'demo_hh';
  const contract =
    (contractId && getContract?.(contractId)) ||
    Object.values(contracts || {}).find(c => c.household_id === hhId && c.status === 'active') ||
    Object.values(contracts || {}).find(c => c.household_id === hhId) ||
    null;

  const [rateOpen, setRateOpen] = useState(false);
  const [ratings, setRatings] = useState({
    punctuality: 0,
    honesty: 0,
    work_quality: 0,
  });
  const [saving, setSaving] = useState(false);

  const terms = useMemo(() => {
    if (!contract) {
      return {
        salary: '—',
        hours: '8 hours / day (Ethiopian Labor Law)',
        leave: '14 annual · 6 sick · maternity per law',
        rest: '1 rest day / week',
      };
    }
    return {
      salary: contract.gross_salary
        ? `${Number(contract.gross_salary).toLocaleString()} ETB / month`
        : '—',
      hours: contract.working_hours || '8 hours / day',
      leave: '14 annual · 6 sick · maternity 120 days (Labor Law)',
      rest: contract.rest_day || 'Sunday / agreed rest day',
    };
  }, [contract]);

  const handleSign = async () => {
    if (!contract?.id) {
      Alert.alert('No contract', 'Contract will appear after your broker generates it.');
      return;
    }
    const result = await submitContractSignature(contract.id, 'household');
    if (!result?.success) {
      Alert.alert('Signature not recorded', result?.message || 'Please try again.');
      return;
    }
    Alert.alert('Signed', 'Your e-signature was recorded.');
  };

  const openFullContract = () => {
    navigation.navigate('contract-screen', {
      contractId: contract?.id,
      householdId: hhId,
      workerId: workerId || contract?.worker_id,
      workerName: workerName || contract?.worker_name,
    });
  };

  const submitRating = async () => {
    if (!ratings.punctuality || !ratings.honesty || !ratings.work_quality) {
      Alert.alert('Incomplete', 'Please rate all categories.');
      return;
    }
    setSaving(true);
    const avg = (ratings.punctuality + ratings.honesty + ratings.work_quality) / 3;
    const payload = {
      punctuality: ratings.punctuality,
      honesty: ratings.honesty,
      work_quality: ratings.work_quality,
      overall: avg,
      month: new Date().toLocaleString('en', {month: 'short'}),
    };
    if (!contract?.id) {
      setSaving(false);
      Alert.alert('No contract', 'A server-created contract is required to submit a rating.');
      return;
    }
    const contractRating = await submitContractRating(contract.id, payload);
    if (!contractRating?.success) {
      setSaving(false);
      Alert.alert('Rating not submitted', contractRating?.message || 'Please try again.');
      return;
    }
    const result = await submitHouseholdFeedback(
      workerId || contract?.worker_id || 'matched_worker',
      {
        ...payload,
        overall_rating: avg,
        household_id: hhId,
        party_id: hhId,
        household_name:
          userInfo?.agency_name || userInfo?.profile_name || 'Household',
        worker_name: workerName || contract?.worker_name || 'Worker',
        broker_id: contract?.agency_id || contract?.broker_id || null,
        agency_id: contract?.agency_id || contract?.broker_id || null,
        broker_account_id:
          contract?.agency_account_id ||
          contract?.broker_account_id ||
          contract?.agency_id ||
          contract?.broker_id ||
          null,
        agency_name: contract?.agency_name || contract?.broker_name || null,
        contract_id: contract?.id || null,
        request_id: contract?.request_id || null,
        feedbackType: 'review',
      },
    );
    setSaving(false);
    if (!result?.success) {
      Alert.alert('Contract rating recorded', result?.message || 'The broker feedback could not be submitted.');
      return;
    }
    setRateOpen(false);
    Alert.alert('Feedback sent', 'Your monthly rating was sent to the broker via Account API.');
  };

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
          <Text style={s.hTitle}>Active placement</Text>
          <Text style={s.hSub}>
            {workerName || contract?.worker_name || 'Matched worker'} · Ethiopian Labor Law
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.card}>
          <Text style={s.section}>Employment terms</Text>
          {[
            ['Salary', terms.salary],
            ['Working hours', terms.hours],
            ['Leave', terms.leave],
            ['Rest day', terms.rest],
            ['Status', contract?.status?.replace(/_/g, ' ') || 'pending'],
          ].map(([k, v], i) => (
            <View key={i} style={s.row}>
              <Text style={s.k}>{k}</Text>
              <Text style={s.v}>{v}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={s.signBtn} onPress={handleSign}>
          <MaterialCommunityIcons name="draw-pen" size={20} color="#fff" />
          <Text style={s.signText}>E-sign contract</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.payBtn} onPress={openFullContract}>
          <MaterialCommunityIcons name="file-sign" size={20} color={color.primary} />
          <View style={{flex: 1, marginLeft: 10}}>
            <Text style={s.payTitle}>Full contract & escrow</Text>
            <Text style={s.paySub}>Terms, signature, Telebirr / Chapa</Text>
          </View>
          <AntDesign name="arrowright" size={16} color={color.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={s.payBtn}
          onPress={() => navigation.navigate('payment', {type: 'broker_commission'})}>
          <MaterialCommunityIcons name="cellphone" size={20} color={color.primary} />
          <View style={{flex: 1, marginLeft: 10}}>
            <Text style={s.payTitle}>Pay broker commission</Text>
            <Text style={s.paySub}>Telebirr / Chapa placeholder</Text>
          </View>
          <AntDesign name="arrowright" size={16} color={color.primary} />
        </TouchableOpacity>

        <Text style={s.section}>Post-placement</Text>
        <TouchableOpacity style={s.action} onPress={() => setRateOpen(true)}>
          <MaterialCommunityIcons name="star-outline" size={22} color="#D97706" />
          <Text style={s.actionText}>Monthly performance rating</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.action}
          onPress={() =>
            navigation.navigate('report-issue', {
              contractId: contract?.id,
              workerId: workerId || contract?.worker_id,
              workerName: workerName || contract?.worker_name,
            })
          }>
          <MaterialCommunityIcons name="alert-circle-outline" size={22} color={color.red} />
          <Text style={[s.actionText, {color: color.red}]}>Report an issue / dispute</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={rateOpen} transparent animationType="slide">
        <View style={s.modalBg}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>Monthly rating</Text>
            {[
              ['punctuality', 'Punctuality'],
              ['honesty', 'Honesty'],
              ['work_quality', 'Work quality'],
            ].map(([key, label]) => (
              <View key={key} style={{marginBottom: 14}}>
                <Text style={s.k}>{label}</Text>
                <StarPicker
                  value={ratings[key]}
                  onChange={n => setRatings(p => ({...p, [key]: n}))}
                />
              </View>
            ))}
            <View style={s.modalActions}>
              <TouchableOpacity style={s.cancel} onPress={() => setRateOpen(false)}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.save} onPress={submitRating} disabled={saving}>
                <Text style={s.saveText}>{saving ? 'Saving…' : 'Submit'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F0F4FA'},
  header: {
    backgroundColor: color.primary, paddingTop: 48, paddingBottom: 20,
    paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  hBack: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#fff', letterSpacing: 0.2},
  hSub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.82)', marginTop: 2},
  scroll: {padding: 16, paddingBottom: 40},
  card: {
    backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#1E3A5F', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  section: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#0F172A', marginBottom: 10, letterSpacing: 0.15},
  row: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, gap: 10},
  k: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#64748B', marginBottom: 4},
  v: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#0F172A', flexShrink: 1, textAlign: 'right'},
  signBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 14, paddingVertical: 15, marginBottom: 10,
    shadowColor: color.primary, shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  signText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
  payBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12,
    borderWidth: 1.5, borderColor: '#CDDFF7',
    shadowColor: '#1E3A5F', shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  payTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#0F172A'},
  paySub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#64748B'},
  action: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#1E3A5F', shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  actionText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#0F172A'},
  modalBg: {flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end'},
  modal: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20,
  },
  modalTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(18), marginBottom: 16, color: '#0F172A'},
  modalActions: {flexDirection: 'row', gap: 10, marginTop: 8},
  cancel: {
    flex: 1, borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 14,
    paddingVertical: 12, alignItems: 'center', backgroundColor: '#F8FAFC',
  },
  cancelText: {fontFamily: 'Nunito-Bold', color: '#64748B'},
  save: {
    flex: 1, backgroundColor: color.primary, borderRadius: 14,
    paddingVertical: 12, alignItems: 'center',
    shadowColor: color.primary, shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  saveText: {fontFamily: 'Nunito-Bold', color: '#fff'},
});
