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
    await submitContractSignature(contract.id, 'household');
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
    if (contract?.id) {
      await submitContractRating(contract.id, payload);
    }
    await submitHouseholdFeedback(workerId || contract?.worker_id || 'matched_worker', {
      ...payload,
      household_id: hhId,
      household_name: userInfo?.agency_name || userInfo?.profile_name || 'Household',
      worker_name: workerName || contract?.worker_name || 'Worker',
    });
    setSaving(false);
    setRateOpen(false);
    Alert.alert('Thank you', 'Monthly performance rating submitted.');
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
          <MaterialCommunityIcons name="star-outline" size={22} color="#FF9800" />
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
  root: {flex: 1, backgroundColor: '#F4F6FB'},
  header: {
    backgroundColor: color.primary, paddingTop: 48, paddingBottom: 16,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  hBack: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(17), color: '#fff'},
  hSub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.8)'},
  scroll: {padding: 16, paddingBottom: 40},
  card: {backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2},
  section: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827', marginBottom: 10},
  row: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, gap: 10},
  k: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, marginBottom: 4},
  v: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#111827', flexShrink: 1, textAlign: 'right'},
  signBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 12, paddingVertical: 14, marginBottom: 10,
  },
  signText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
  payBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 18,
    borderWidth: 1.5, borderColor: color.light_primary,
  },
  payTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  paySub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray},
  action: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 1,
  },
  actionText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  modalBg: {flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end'},
  modal: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20,
  },
  modalTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(18), marginBottom: 16},
  modalActions: {flexDirection: 'row', gap: 10, marginTop: 8},
  cancel: {
    flex: 1, borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12,
    paddingVertical: 12, alignItems: 'center',
  },
  cancelText: {fontFamily: 'Nunito-Bold', color: '#6B7280'},
  save: {
    flex: 1, backgroundColor: color.primary, borderRadius: 12,
    paddingVertical: 12, alignItems: 'center',
  },
  saveText: {fontFamily: 'Nunito-Bold', color: '#fff'},
});
