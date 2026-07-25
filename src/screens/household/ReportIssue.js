/**
 * ReportIssue — household dispute / issue reporting (broker-mediated)
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {ContractContext} from '../../Hooks/useContext/ContractContext';

const CATEGORIES = [
  {id: 'payment', label: 'Payment / salary', icon: 'cash-remove'},
  {id: 'behavior', label: 'Misconduct', icon: 'account-alert-outline'},
  {id: 'absenteeism', label: 'Absence / punctuality', icon: 'clock-alert-outline'},
  {id: 'safety', label: 'Safety concern', icon: 'shield-alert-outline'},
  {id: 'contract', label: 'Contract terms', icon: 'file-alert-outline'},
  {id: 'other', label: 'Other', icon: 'help-circle-outline'},
];

export default function ReportIssue({navigation, route}) {
  const {contractId, workerId, workerName} = route.params || {};
  const {userInfo} = useContext(AuthContext);
  const {submitContractDispute} = useContext(ContractContext);
  const [category, setCategory] = useState(null);
  const [severity, setSeverity] = useState('medium');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!category) {
      Alert.alert('Select category', 'Choose an issue category.');
      return;
    }
    if (description.trim().length < 30) {
      Alert.alert('More detail needed', 'Please describe the issue (min 30 characters).');
      return;
    }
    setLoading(true);
    const dispute = {
      category,
      description: description.trim(),
      priority: severity,
      workerName,
      workerId,
    };
    try {
      if (contractId && submitContractDispute) {
        const res = await submitContractDispute(contractId, dispute);
        if (res.success) {
          Alert.alert(
            'Issue filed',
            'Your licensed broker will mediate first (≈70% of cases resolve at broker stage).',
            [{text: 'OK', onPress: () => {
              if (navigation.canGoBack()) navigation.goBack();
              else navigation.getParent()?.navigate?.('hh-home');
            }}],
          );
          setLoading(false);
          return;
        }
      }
      // Local fallback
      const issue = {
        id: `DSP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        contractId,
        ...dispute,
        householdId: userInfo?.party_id || userInfo?.account_id,
        status: 'filed',
        created_at: new Date().toISOString(),
      };
      const raw = await AsyncStorage.getItem('household_disputes');
      const list = raw ? JSON.parse(raw) : [];
      list.unshift(issue);
      await AsyncStorage.setItem('household_disputes', JSON.stringify(list));
      Alert.alert(
        'Issue filed',
        `Reference ${issue.id}. Your licensed broker will mediate.`,
        [{text: 'OK', onPress: () => {
          if (navigation.canGoBack()) navigation.goBack();
          else navigation.getParent()?.navigate?.('hh-home');
        }}],
      );
    } catch {
      Alert.alert('Error', 'Could not file the issue.');
    }
    setLoading(false);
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
          <Text style={s.hTitle}>Report an issue</Text>
          <Text style={s.hSub}>Broker mediation first · Fair process</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.info}>
          <MaterialCommunityIcons name="information-outline" size={18} color={color.primary} />
          <Text style={s.infoText}>
            Disputes follow: Broker (≈70%) → Arbitration (≈25%) → Legal (≈5%). Contact details stay broker-managed.
          </Text>
        </View>

        <Text style={s.label}>Category</Text>
        <View style={s.grid}>
          {CATEGORIES.map(c => (
            <TouchableOpacity
              key={c.id}
              style={[s.cat, category === c.id && s.catOn]}
              onPress={() => setCategory(c.id)}>
              <MaterialCommunityIcons
                name={c.icon}
                size={22}
                color={category === c.id ? color.primary : color.textGray}
              />
              <Text style={[s.catText, category === c.id && {color: color.primary}]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.label}>Severity</Text>
        <View style={s.sevRow}>
          {['low', 'medium', 'high', 'critical'].map(level => (
            <TouchableOpacity
              key={level}
              style={[s.sev, severity === level && s.sevOn]}
              onPress={() => setSeverity(level)}>
              <Text style={[s.sevText, severity === level && s.sevTextOn]}>
                {level}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.label}>Description</Text>
        <TextInput
          style={s.area}
          multiline
          placeholder="What happened? Include dates and what you already told your broker…"
          placeholderTextColor="#9CA3AF"
          value={description}
          onChangeText={setDescription}
        />
        <Text style={s.counter}>{description.length}/500</Text>

        <TouchableOpacity style={s.submit} onPress={submit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.submitText}>Submit issue</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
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
  info: {
    flexDirection: 'row', gap: 8, backgroundColor: '#E3EFFB',
    borderRadius: 14, padding: 14, marginBottom: 16,
    borderWidth: 1, borderColor: '#CDDFF7',
  },
  infoText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#1E5BB8', lineHeight: 16},
  label: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#0F172A', marginBottom: 8},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16},
  cat: {
    width: '47%', backgroundColor: '#fff', borderRadius: 16, padding: 12,
    borderWidth: 1.5, borderColor: '#E2E8F0', alignItems: 'center', gap: 6,
    shadowColor: '#1E3A5F', shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  catOn: {borderColor: color.primary, backgroundColor: '#E3EFFB'},
  catText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#334155', textAlign: 'center'},
  sevRow: {flexDirection: 'row', gap: 8, marginBottom: 16},
  sev: {
    flex: 1, paddingVertical: 10, borderRadius: 999, backgroundColor: '#F8FAFC',
    alignItems: 'center', borderWidth: 1.5, borderColor: '#E2E8F0',
  },
  sevOn: {backgroundColor: '#E3EFFB', borderColor: color.primary},
  sevText: {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#334155', textTransform: 'capitalize'},
  sevTextOn: {color: color.primary},
  area: {
    minHeight: 120, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1.5,
    borderColor: '#E2E8F0', padding: 14, fontFamily: 'Kanit-Regular', fontSize: scale(13),
    color: '#0F172A', textAlignVertical: 'top',
  },
  counter: {alignSelf: 'flex-end', fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#94A3B8', marginTop: 4},
  submit: {
    marginTop: 18, backgroundColor: color.primary, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
    shadowColor: color.primary, shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  submitText: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#fff'},
});
