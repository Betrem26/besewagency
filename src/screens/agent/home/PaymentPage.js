/**
 * PaymentPage — TeleBirr / Chapa payment gateway placeholder
 * Used for broker commission payments and household salary transfers.
 * Real payment integration connects to Chapa/TeleBirr APIs.
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

const METHODS = [
  {id: 'telebirr', name: 'TeleBirr',      icon: 'cellphone',          color: '#EF4444', bg: '#FEF2F2',  desc: 'Ethio Telecom mobile money'},
  {id: 'chapa',    name: 'Chapa',          icon: 'credit-card-outline', color: '#3680E1', bg: '#EEF4FF', desc: 'Bank cards & mobile wallets'},
  {id: 'cbe',      name: 'CBE Birr',       icon: 'bank-outline',        color: '#0E9F6E', bg: '#E6F7F0',  desc: 'Commercial Bank of Ethiopia'},
  {id: 'cash',     name: 'Cash',           icon: 'cash',                color: '#D97706', bg: '#FFF7E6',  desc: 'Direct cash payment'},
];

export default function PaymentPage({navigation, route}) {
  const {amount: initAmount, description, type, onSuccess} = route?.params || {};
  const {userInfo} = useContext(AuthContext);

  const [amount,   setAmount]   = useState(initAmount ? String(initAmount) : '');
  const [method,   setMethod]   = useState(null);
  const [ref,      setRef]      = useState('');
  const [loading,  setLoading]  = useState(false);
  const [done,     setDone]     = useState(false);
  const [payRef,   setPayRef]   = useState('');

  const amountNum = Number(amount.replace(/[^\d.]/g, ''));
  const fee       = method?.id === 'chapa' ? Math.round(amountNum * 0.01) : 0;
  const total     = amountNum + fee;

  const handlePay = async () => {
    if (!amountNum || amountNum < 1) {
      Alert.alert('Amount required', 'Please enter a valid payment amount.');
      return;
    }
    if (!method) {
      Alert.alert('Select method', 'Choose a payment method to continue.');
      return;
    }
    setLoading(true);
    // Simulate payment processing — replace with real TeleBirr/Chapa API call
    await new Promise(r => setTimeout(r, 1800));
    const reference = `PAY-${Date.now().toString(36).toUpperCase()}`;
    setPayRef(reference);
    setDone(true);
    setLoading(false);
    onSuccess?.({reference, amount: amountNum, method: method.id});
  };

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };

  if (done) {
    return (
      <View style={s.root}>
        <StatusBar backgroundColor="#fff" barStyle="dark-content" />
        <View style={s.successScreen}>
          <View style={s.successIcon}>
            <MaterialCommunityIcons name="check-circle" size={72} color="#0E9F6E" />
          </View>
          <Text style={s.successTitle}>Payment Successful</Text>
          <Text style={s.successSub}>
            {amountNum.toLocaleString()} ETB via {method?.name}
          </Text>
          <View style={s.refBox}>
            <Text style={s.refLabel}>Reference number</Text>
            <Text style={s.refValue}>{payRef}</Text>
          </View>
          {!!description && (
            <View style={s.refBox}>
              <Text style={s.refLabel}>Payment for</Text>
              <Text style={s.refValue}>{description}</Text>
            </View>
          )}
          <TouchableOpacity style={s.doneBtn} onPress={goBack}>
            <Text style={s.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={goBack} hitSlop={12}>
          <AntDesign name="arrowleft" size={20} color="#111827" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={s.hTitle}>Make a payment</Text>
          <Text style={s.hSub}>Besew · Secure payment gateway</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Amount card */}
        <View style={s.amountCard}>
          <Text style={s.amountLabel}>Amount (ETB)</Text>
          <View style={s.amountRow}>
            <Text style={s.currency}>ETB</Text>
            <TextInput
              style={s.amountInput}
              value={amount}
              onChangeText={v => setAmount(v.replace(/[^\d.]/g, ''))}
              placeholder="0.00"
              placeholderTextColor="#9CA3AF"
              keyboardType="decimal-pad"
              editable={!initAmount}
            />
          </View>
          {!!description && (
            <Text style={s.amountFor}>For: {description}</Text>
          )}
          {!!fee && (
            <Text style={s.feeNote}>
              Processing fee: {fee.toLocaleString()} ETB · Total: {total.toLocaleString()} ETB
            </Text>
          )}
        </View>

        {/* Payment methods */}
        <Text style={s.sectionTitle}>Payment method</Text>
        <View style={s.methodGrid}>
          {METHODS.map(m => {
            const selected = method?.id === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[
                  s.methodCard,
                  {borderColor: selected ? m.color : '#E5E7EB'},
                  selected && {backgroundColor: m.bg},
                ]}
                onPress={() => setMethod(m)}
                activeOpacity={0.85}>
                <View style={[s.methodIcon, {backgroundColor: m.bg}]}>
                  <MaterialCommunityIcons name={m.icon} size={26} color={m.color} />
                </View>
                <Text style={[s.methodName, selected && {color: m.color}]}>{m.name}</Text>
                <Text style={s.methodDesc}>{m.desc}</Text>
                {selected && (
                  <View style={[s.methodCheck, {backgroundColor: m.color}]}>
                    <AntDesign name="check" size={10} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Reference number (optional) */}
        {method && method.id !== 'cash' && (
          <View style={s.refInputCard}>
            <Text style={s.sectionTitle}>Transaction reference (optional)</Text>
            <View style={s.refInput}>
              <MaterialCommunityIcons name="pound" size={18} color="#9CA3AF" />
              <TextInput
                style={s.refInputText}
                value={ref}
                onChangeText={setRef}
                placeholder="Enter reference from your app/bank"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>
        )}

        {/* Security note */}
        <View style={s.secNote}>
          <MaterialCommunityIcons name="shield-check-outline" size={16} color={color.primary} />
          <Text style={s.secText}>
            Payments are processed securely. This is a sandbox environment —
            connect TeleBirr/Chapa API keys in `.env` for production.
          </Text>
        </View>

        {/* Summary */}
        {!!amountNum && !!method && (
          <View style={s.summaryCard}>
            <Text style={s.sectionTitle}>Payment summary</Text>
            {[
              ['Amount',   `${amountNum.toLocaleString()} ETB`],
              fee ? ['Processing fee', `${fee.toLocaleString()} ETB`] : null,
              ['Total',    `${total.toLocaleString()} ETB`],
              ['Method',   method.name],
              ['Payer',    userInfo?.profile_name || userInfo?.agency_name || 'Account holder'],
            ].filter(Boolean).map(([k, v], i) => (
              <View key={i} style={s.summaryRow}>
                <Text style={s.summaryKey}>{k}</Text>
                <Text style={[s.summaryVal, k === 'Total' && {color: color.primary, fontFamily: 'Nunito-Bold'}]}>
                  {v}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={{height: 20}} />
      </ScrollView>

      {/* Pay button */}
      <View style={s.footer}>
        <TouchableOpacity
          style={[s.payBtn, (!amountNum || !method || loading) && {opacity: 0.5}]}
          onPress={handlePay}
          disabled={!amountNum || !method || loading}
          activeOpacity={0.9}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <MaterialCommunityIcons name="lock" size={18} color="#fff" />
              <Text style={s.payBtnText}>
                Pay {amountNum ? `${total.toLocaleString()} ETB` : ''} securely
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: '#F9FAFB'},
  header: {
    backgroundColor: '#fff', paddingTop: 48, paddingBottom: 14,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold',   fontSize: scale(16), color: '#111827'},
  hSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280', marginTop: 1},
  scroll: {padding: 16, paddingBottom: 120},

  amountCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 20,
    marginBottom: 20, elevation: 2,
    shadowColor: '#0B1F3A', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.07, shadowRadius: 12,
  },
  amountLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', marginBottom: 8},
  amountRow:   {flexDirection: 'row', alignItems: 'center', gap: 8},
  currency:    {fontFamily: 'Nunito-Bold', fontSize: scale(22), color: '#6B7280'},
  amountInput: {
    flex: 1, fontFamily: 'JosefinSans-Bold', fontSize: scale(36), color: '#111827',
  },
  amountFor: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', marginTop: 8},
  feeNote:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#D97706', marginTop: 6},

  sectionTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827', marginBottom: 12},

  methodGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20,
  },
  methodCard: {
    width: '47.5%', backgroundColor: '#fff', borderRadius: 16, padding: 14,
    borderWidth: 2, position: 'relative', elevation: 1,
  },
  methodIcon: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  methodName: {fontFamily: 'Nunito-Bold',   fontSize: scale(13), color: '#111827'},
  methodDesc: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#6B7280', marginTop: 2},
  methodCheck: {
    position: 'absolute', top: 10, right: 10,
    width: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },

  refInputCard: {backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 16, elevation: 1},
  refInput: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  refInputText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(13), color: '#111827'},

  secNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#EEF4FF', borderRadius: 12, padding: 12, marginBottom: 16,
  },
  secText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151', lineHeight: scale(16)},

  summaryCard: {backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 1},
  summaryRow:  {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F8F9FA'},
  summaryKey:  {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280'},
  summaryVal:  {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#111827'},

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff', padding: 16,
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
    shadowColor: '#000', shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 8,
  },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 16, paddingVertical: 16,
    shadowColor: color.primary, shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 6,
  },
  payBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#fff'},

  // Success screen
  successScreen: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32},
  successIcon:   {marginBottom: 20},
  successTitle:  {fontFamily: 'Nunito-Bold',   fontSize: scale(24), color: '#111827', marginBottom: 6},
  successSub:    {fontFamily: 'Kanit-Regular', fontSize: scale(14), color: '#6B7280', marginBottom: 24},
  refBox: {
    width: '100%', backgroundColor: '#F9FAFB', borderRadius: 12,
    padding: 14, marginBottom: 10,
  },
  refLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280'},
  refValue: {fontFamily: 'Nunito-Bold',   fontSize: scale(14), color: '#111827', marginTop: 3},
  doneBtn: {
    marginTop: 24, backgroundColor: color.primary, borderRadius: 14,
    paddingHorizontal: 48, paddingVertical: 14,
  },
  doneBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#fff'},
});
