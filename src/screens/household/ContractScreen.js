/**
 * ContractScreen — digital employment contract + e-signature + broker commission escrow
 * Terms formatted for Ethiopian Labor Law; payment via Telebirr/Chapa placeholder.
 */
import React, {useContext, useMemo, useState} from 'react';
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
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  ContractContext,
  CONTRACT_STATUS,
  generateContractId,
} from '../../Hooks/useContext/ContractContext';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';

export default function ContractScreen({navigation, route}) {
  const {
    contractId,
    requestId,
    householdId: hhFromRoute,
    workerName,
    workerId,
  } = route.params || {};

  const {userInfo} = useContext(AuthContext);
  const {
    getContract,
    saveContract,
    submitContractSignature,
    payCommission,
    contracts,
  } = useContext(ContractContext);
  const {getRequestById, updateRequestStatus} = useContext(JobRequestContext);

  const householdId = hhFromRoute || userInfo?._id || userInfo?.party_id || 'demo_hh';
  const request = requestId ? getRequestById(householdId, requestId) : null;

  const existing =
    (contractId && getContract?.(contractId)) ||
    Object.values(contracts || {}).find(
      c => c.request_id === requestId || (c.household_id === householdId && requestId && c.request_id === requestId),
    ) ||
    null;

  const [localContract, setLocalContract] = useState(null);
  const [signing, setSigning] = useState(false);
  const [paying, setPaying] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const contract = localContract || existing;

  const terms = useMemo(() => {
    const salary =
      contract?.gross_salary ||
      request?.proposal?.proposed_salary_amount ||
      request?.offered_salary ||
      null;
    return {
      role: contract?.contract_type_name || request?.job_type || 'Domestic Worker',
      salary: salary ? `${Number(salary).toLocaleString()} ETB / month` : 'As agreed with broker',
      hours: contract?.working_hours || '8 hours / day (Proclamation 1156/2019)',
      leave: '14 annual leave days · 6 sick days · maternity 120 days',
      rest: contract?.rest_day || '1 rest day per week',
      arrangement: request?.arrangement || contract?.arrangement || 'As specified',
      start:
        contract?.start_date ||
        request?.proposal?.proposed_start_date ||
        new Date().toISOString().slice(0, 10),
      workerLabel: workerName || contract?.worker_name || request?.proposal?.reference_code || 'Matched worker',
      broker: request?.agency_name || contract?.agency_name || 'Licensed broker',
      commission: contract?.broker_commission_etb || Math.round((Number(salary) || 5000) * 0.1),
    };
  }, [contract, request, workerName]);

  const houseSigned = !!contract?.signatures?.household?.signed;
  const workerSigned = !!contract?.signatures?.worker?.signed;

  const ensureContract = async () => {
    if (contract?.id) return contract;
    const salary =
      request?.proposal?.proposed_salary_amount ||
      request?.offered_salary ||
      5000;
    const id = generateContractId();
    const draft = {
      id,
      household_id: householdId,
      household_name: userInfo?.agency_name || userInfo?.profile_name || 'Household',
      worker_id: workerId || request?.proposal?.reference_code || 'matched_worker',
      worker_name: terms.workerLabel,
      request_id: requestId || null,
      agency_name: terms.broker,
      contract_type_name: terms.role,
      gross_salary: Number(salary),
      working_hours: '8 hours / day',
      rest_day: '1 rest day / week',
      arrangement: request?.arrangement,
      start_date: terms.start,
      end_date: '',
      broker_commission_etb: Math.round(Number(salary) * 0.1),
      status: CONTRACT_STATUS.PENDING,
      signatures: {},
      created_at: new Date().toISOString(),
    };
    await saveContract(draft);
    if (requestId && updateRequestStatus) {
      await updateRequestStatus(requestId, REQUEST_STATUS.CONTRACT_PENDING, {
        contract_id: id,
      });
    }
    setLocalContract(draft);
    return draft;
  };

  const onSign = async () => {
    if (!agreed) {
      Alert.alert('Confirm terms', 'Please confirm you have read the employment terms.');
      return;
    }
    setSigning(true);
    try {
      const c = await ensureContract();
      await submitContractSignature(c.id, 'household');
      setLocalContract(prev => ({
        ...(prev || c),
        signatures: {
          ...((prev || c).signatures || {}),
          household: {signed: true, signed_at: new Date().toISOString()},
        },
      }));
      Alert.alert(
        'E-signature recorded',
        'Waiting for worker signature via broker. Pay broker commission when ready.',
      );
    } finally {
      setSigning(false);
    }
  };

  const onPayCommission = (provider) => {
    Alert.alert(
      `${provider} payment`,
      `Pay broker commission of ${Number(terms.commission).toLocaleString()} ETB via ${provider} sandbox.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Pay now',
          onPress: async () => {
            setPaying(true);
            try {
              const c = await ensureContract();
              const res = await payCommission(c.id, {
                provider,
                amount: Number(terms.commission) || c.broker_commission_etb,
              });
              if (res.success) {
                setLocalContract(prev => ({
                  ...(prev || c),
                  ...(res.data || {}),
                  broker_commission_paid: true,
                  broker_commission_provider: provider,
                  payment_ref: res.payment_ref,
                }));
                Alert.alert(
                  'Payment recorded',
                  res.payment_ref
                    ? `Ref: ${res.payment_ref}`
                    : `${provider} commission paid.`,
                );
              } else {
                Alert.alert('Payment failed', res.message || 'Try again.');
              }
            } finally {
              setPaying(false);
            }
          },
        },
      ],
    );
  };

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
          <Text style={s.hTitle}>Digital contract</Text>
          <Text style={s.hSub}>Ethiopian Labor Law · Broker mediated</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.lawBanner}>
          <MaterialCommunityIcons name="gavel" size={18} color={color.primary} />
          <Text style={s.lawText}>
            Terms align with Labor Proclamation No. 1156/2019 for domestic workers.
          </Text>
        </View>

        <Text style={s.section}>Employment terms</Text>
        <View style={s.card}>
          {[
            ['Role', terms.role],
            ['Worker ref.', terms.workerLabel],
            ['Broker', terms.broker],
            ['Monthly salary', terms.salary],
            ['Working hours', terms.hours],
            ['Leave', terms.leave],
            ['Rest day', terms.rest],
            ['Arrangement', terms.arrangement],
            ['Start date', terms.start],
            ['Status', (contract?.status || CONTRACT_STATUS.PENDING).replace(/_/g, ' ')],
          ].map(([k, v], i) => (
            <View key={i} style={s.row}>
              <Text style={s.k}>{k}</Text>
              <Text style={s.v}>{v}</Text>
            </View>
          ))}
        </View>

        <Text style={s.section}>E-signature</Text>
        <View style={s.card}>
          <View style={s.sigRow}>
            <MaterialCommunityIcons
              name={houseSigned ? 'check-circle' : 'checkbox-blank-circle-outline'}
              size={22}
              color={houseSigned ? color.green : color.outline}
            />
            <Text style={s.sigLabel}>Household</Text>
            <Text style={s.sigState}>{houseSigned ? 'Signed' : 'Pending'}</Text>
          </View>
          <View style={s.sigRow}>
            <MaterialCommunityIcons
              name={workerSigned ? 'check-circle' : 'checkbox-blank-circle-outline'}
              size={22}
              color={workerSigned ? color.green : color.outline}
            />
            <Text style={s.sigLabel}>Worker (via broker)</Text>
            <Text style={s.sigState}>{workerSigned ? 'Signed' : 'Pending'}</Text>
          </View>

          <TouchableOpacity
            style={s.agree}
            onPress={() => setAgreed(a => !a)}
            activeOpacity={0.8}>
            <MaterialCommunityIcons
              name={agreed ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={22}
              color={agreed ? color.primary : color.outline}
            />
            <Text style={s.agreeText}>
              I have read and agree to these employment terms
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.signBtn, (houseSigned || signing) && {opacity: 0.6}]}
            disabled={houseSigned || signing}
            onPress={onSign}>
            {signing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialCommunityIcons name="draw-pen" size={20} color="#fff" />
                <Text style={s.signText}>
                  {houseSigned ? 'Already signed' : 'Sign digitally'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={s.section}>Broker commission (escrow)</Text>
        <View style={s.card}>
          <Text style={s.commission}>
            {Number(terms.commission).toLocaleString()} ETB
          </Text>
          <Text style={s.commissionSub}>
            Payable to licensed broker · Telebirr / Chapa API placeholder
          </Text>
          {contract?.broker_commission_paid ? (
            <View style={s.paidBox}>
              <MaterialCommunityIcons name="check-decagram" size={20} color={color.green} />
              <Text style={s.paidText}>
                Paid via {contract.broker_commission_provider || 'escrow'}
              </Text>
            </View>
          ) : (
            <View style={s.payRow}>
              <TouchableOpacity
                style={s.payBtn}
                disabled={paying}
                onPress={() => onPayCommission('Telebirr')}>
                <MaterialCommunityIcons name="cellphone" size={18} color="#fff" />
                <Text style={s.payBtnText}>Telebirr</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.payBtn, s.payChapa]}
                disabled={paying}
                onPress={() => onPayCommission('Chapa')}>
                <MaterialCommunityIcons name="credit-card-outline" size={18} color={color.primary} />
                <Text style={[s.payBtnText, {color: color.primary}]}>Chapa</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {request?.status === REQUEST_STATUS.ACTIVE || contract?.status === CONTRACT_STATUS.ACTIVE ? (
          <TouchableOpacity
            style={s.activeLink}
            onPress={() =>
              navigation.navigate('active-contract', {
                contractId: contract?.id,
                householdId,
                workerId: contract?.worker_id,
                workerName: terms.workerLabel,
              })
            }>
            <Text style={s.activeLinkText}>Open active placement</Text>
            <AntDesign name="arrowright" size={16} color={color.primary} />
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: hh.bg},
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
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#fff', letterSpacing: 0.2},
  hSub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.82)', marginTop: 2},
  scroll: {padding: 16, paddingBottom: 40},
  lawBanner: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: hh.primarySoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: hh.primaryWash,
  },
  lawText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: hh.primaryDeep,
    lineHeight: 18,
  },
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: hh.ink,
    marginBottom: 10,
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 10,
  },
  k: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: hh.muted},
  v: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
  sigRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  sigLabel: {flex: 1, fontFamily: 'Nunito-Bold', fontSize: scale(13), color: hh.ink},
  sigState: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: hh.muted},
  agree: {flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 6, marginBottom: 14},
  agreeText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: hh.inkSoft,
    lineHeight: 18,
  },
  signBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: color.primary,
    borderRadius: 14,
    paddingVertical: 15,
    shadowColor: color.primary,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  signText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
  commission: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(22),
    color: color.primary,
    marginBottom: 4,
  },
  commissionSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#64748B',
    marginBottom: 14,
  },
  payRow: {flexDirection: 'row', gap: 10},
  payBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: color.primary,
    borderRadius: 14,
    paddingVertical: 12,
    shadowColor: color.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  payChapa: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: color.primary,
    shadowOpacity: 0,
    elevation: 0,
  },
  payBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},
  paidBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E6F7F0',
    borderRadius: 12,
    padding: 12,
  },
  paidText: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#00A36C'},
  activeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  activeLinkText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: color.primary},
});
