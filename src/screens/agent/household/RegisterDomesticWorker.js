/**
 * RegisterDomesticWorker
 * Broker registers a new domestic worker into their roster.
 * 3-step form: Personal → Services & Skills → Submit
 * POST /employer/employees (party-service)
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Alert, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {PARTY_URL} from '../../../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SERVICES = [
  'cleaning', 'cooking', 'childcare', 'eldercare',
  'laundry', 'gardening', 'driving', 'security',
];

const STEPS = ['Personal', 'Services', 'Review'];

export default function RegisterDomesticWorker({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Step 0 — personal info
  const [fullName, setFullName]   = useState('');
  const [phone, setPhone]         = useState('+251');
  const [location, setLocation]   = useState('');
  const [gender, setGender]       = useState('');
  const [age, setAge]             = useState('');

  // Step 1 — services & skills
  const [services, setServices] = useState([]);
  const [experience, setExperience] = useState('');
  const [languages, setLanguages]   = useState('Amharic');

  const toggleService = (s) =>
    setServices(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s],
    );

  const validateStep = () => {
    if (step === 0) {
      if (!fullName.trim() || fullName.trim().length < 2) {
        Alert.alert('Required', 'Enter full name (at least 2 characters).'); return false;
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 11) {
        Alert.alert('Required', 'Enter a valid phone number (+251XXXXXXXXX).'); return false;
      }
      if (!location.trim()) {
        Alert.alert('Required', 'Enter preferred work location.'); return false;
      }
    }
    if (step === 1) {
      if (services.length === 0) {
        Alert.alert('Required', 'Select at least one service.'); return false;
      }
    }
    return true;
  };

  const next = () => { if (validateStep()) setStep(s => s + 1); };
  const back = () => { if (step > 0) setStep(s => s - 1); else navigation.goBack(); };

  const submit = async () => {
    if (!validateStep()) return;
    setIsLoading(true);
    try {
      const token = userInfo?.token || userInfo?.access_token ||
        await AsyncStorage.getItem('userToken');

      const payload = {
        full_name:           fullName.trim(),
        phone_number:        phone.trim(),
        preferred_location:  location.trim(),
        gender:              gender || 'not_specified',
        age:                 age ? Number(age) : undefined,
        offered_services:    services,
        experience_years:    experience ? Number(experience) : 0,
        languages:           languages.split(',').map(l => l.trim()).filter(Boolean),
        availability_status: 'available',
        trust_score:         0,
        trust_tier:          'probation',
        broker_party_id:     userInfo?.party_id || userInfo?._id,
      };

      const res = await fetch(`${PARTY_URL}/employer/employees`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'Registration failed');

      Alert.alert(
        'Worker Registered',
        `${fullName} has been added to your roster. You can now assign them to household requests.`,
        [{text: 'View My Workers', onPress: () => navigation.goBack()}],
      );
    } catch (e) {
      Alert.alert('Error', e.message || 'Could not register worker. Check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={back}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={s.headerTitle}>Register Domestic Worker</Text>
          <Text style={s.headerSub}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Text>
        </View>
      </View>

      {/* Step indicator */}
      <View style={s.stepBar}>
        {STEPS.map((label, i) => (
          <View key={i} style={s.stepItem}>
            <View style={[
              s.stepDot,
              i < step  && {backgroundColor: color.green},
              i === step && {backgroundColor: '#fff'},
              i > step  && {backgroundColor: 'rgba(255,255,255,0.3)'},
            ]}>
              {i < step
                ? <AntDesign name="check" size={12} color="#fff" />
                : <Text style={[s.stepNum, {color: i <= step ? color.primary : '#fff'}]}>{i + 1}</Text>}
            </View>
            <Text style={[s.stepLabel, {opacity: i <= step ? 1 : 0.5}]}>{label}</Text>
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.card}>

          {/* ── Step 0: Personal ── */}
          {step === 0 && (
            <>
              <Text style={s.title}>Personal Information</Text>
              <Text style={s.sub}>Basic details of the domestic worker</Text>

              <Text style={s.label}>Full Name *</Text>
              <View style={s.inputWrap}>
                <MaterialCommunityIcons name="account-outline" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.input}
                  placeholder="e.g. Tigist Bekele"
                  placeholderTextColor="#9CA3AF"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>

              <Text style={s.label}>Phone Number *</Text>
              <View style={s.inputWrap}>
                <MaterialCommunityIcons name="phone-outline" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.input}
                  placeholder="+251XXXXXXXXX"
                  placeholderTextColor="#9CA3AF"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <Text style={s.label}>Preferred Work Location *</Text>
              <View style={s.inputWrap}>
                <MaterialCommunityIcons name="map-marker-outline" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.input}
                  placeholder="e.g. Bole, Addis Ababa"
                  placeholderTextColor="#9CA3AF"
                  value={location}
                  onChangeText={setLocation}
                />
              </View>

              <Text style={s.label}>Gender</Text>
              <View style={s.chipRow}>
                {['female', 'male', 'other'].map(g => (
                  <TouchableOpacity
                    key={g}
                    style={[s.chip, gender === g && s.chipOn]}
                    onPress={() => setGender(g)}>
                    <Text style={[s.chipText, gender === g && {color: '#fff'}]}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.label}>Age</Text>
              <View style={s.inputWrap}>
                <MaterialCommunityIcons name="calendar-account-outline" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.input}
                  placeholder="e.g. 28"
                  placeholderTextColor="#9CA3AF"
                  value={age}
                  onChangeText={setAge}
                  keyboardType="number-pad"
                  maxLength={3}
                />
              </View>
            </>
          )}

          {/* ── Step 1: Services ── */}
          {step === 1 && (
            <>
              <Text style={s.title}>Services & Experience</Text>
              <Text style={s.sub}>Select all services this worker can provide</Text>

              <Text style={s.label}>Services Offered *</Text>
              <View style={s.chipRow}>
                {SERVICES.map(sv => (
                  <TouchableOpacity
                    key={sv}
                    style={[s.chip, services.includes(sv) && s.chipOn]}
                    onPress={() => toggleService(sv)}>
                    <Text style={[s.chipText, services.includes(sv) && {color: '#fff'}]}>
                      {sv.charAt(0).toUpperCase() + sv.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.label}>Years of Experience</Text>
              <View style={s.inputWrap}>
                <MaterialCommunityIcons name="briefcase-outline" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.input}
                  placeholder="e.g. 3"
                  placeholderTextColor="#9CA3AF"
                  value={experience}
                  onChangeText={setExperience}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>

              <Text style={s.label}>Languages (comma separated)</Text>
              <View style={s.inputWrap}>
                <MaterialCommunityIcons name="translate" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.input}
                  placeholder="Amharic, English"
                  placeholderTextColor="#9CA3AF"
                  value={languages}
                  onChangeText={setLanguages}
                />
              </View>
            </>
          )}

          {/* ── Step 2: Review ── */}
          {step === 2 && (
            <>
              <Text style={s.title}>Review & Submit</Text>
              <Text style={s.sub}>Confirm the details before registering</Text>

              {[
                ['Full Name',   fullName],
                ['Phone',       phone],
                ['Location',    location],
                ['Gender',      gender || 'Not specified'],
                ['Age',         age || 'Not specified'],
                ['Services',    services.join(', ') || '—'],
                ['Experience',  `${experience || 0} years`],
                ['Languages',   languages],
              ].map(([label, val]) => (
                <View key={label} style={s.reviewRow}>
                  <Text style={s.reviewLabel}>{label}</Text>
                  <Text style={s.reviewVal}>{val}</Text>
                </View>
              ))}

              <View style={s.infoBox}>
                <MaterialCommunityIcons name="information-outline" size={16} color={color.primary} />
                <Text style={s.infoText}>
                  Worker starts on Probation tier (Trust Score: 0). Complete ID and health verification to increase their score.
                </Text>
              </View>
            </>
          )}

          {/* CTA */}
          <TouchableOpacity
            style={[s.cta, isLoading && {opacity: 0.7}]}
            onPress={step < 2 ? next : submit}
            disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={s.ctaText}>
                  {step < 2 ? 'Continue' : 'Register Worker'}
                </Text>
                <AntDesign name={step < 2 ? 'arrowright' : 'check'} size={18} color="#fff" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: color.primary},
  header: {
    paddingTop: 48, paddingBottom: 12, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {fontSize: scale(17), fontFamily: 'Nunito-Bold', color: '#fff'},
  headerSub:   {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: 'rgba(255,255,255,0.75)'},
  stepBar: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingHorizontal: 16, paddingBottom: 16,
  },
  stepItem:  {alignItems: 'center'},
  stepDot: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  stepNum:   {fontSize: scale(12), fontFamily: 'Nunito-Bold'},
  stepLabel: {fontSize: scale(9),  fontFamily: 'Kanit-Regular', color: '#fff'},
  scroll: {paddingHorizontal: 16, paddingBottom: 30},
  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 20, elevation: 6,
  },
  title: {fontSize: scale(20), fontFamily: 'Nunito-Bold', color: '#111827', marginBottom: 4},
  sub:   {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#6B7280', marginBottom: 18, lineHeight: 18},
  label: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#374151', marginBottom: 6, marginTop: 10},
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 12, marginBottom: 4,
  },
  input: {
    flex: 1, fontSize: scale(14), fontFamily: 'Kanit-Regular',
    color: '#111827', paddingVertical: 12,
  },
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4},
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB',
  },
  chipOn:   {backgroundColor: color.primary, borderColor: color.primary},
  chipText: {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#374151'},
  reviewRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  reviewLabel: {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#6B7280', flex: 1},
  reviewVal:   {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#111827', flex: 2, textAlign: 'right'},
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: color.white_primary, borderRadius: 12,
    padding: 12, marginTop: 14,
  },
  infoText: {flex: 1, fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#374151', lineHeight: 16},
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 14,
    paddingVertical: 15, marginTop: 20, elevation: 4,
  },
  ctaText: {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: '#fff'},
});
