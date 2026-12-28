/**
 * RegisterDomesticWorker — 5-step registration form
 * Step 1: Personal Info
 * Step 2: Services & Preferences
 * Step 3: ID Verification
 * Step 4: Health Documents
 * Step 5: Review & Submit
 *
 * Sub-components are defined OUTSIDE the main component to prevent
 * re-mount on every keystroke (which causes focus loss).
 */
import React, {useContext, useState, useCallback, useRef} from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, FlatList,
  StyleSheet, ActivityIndicator, Alert, StatusBar, Image,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext, calculateTrustScore} from '../../../Hooks/useContext/TrustScoreContext';
import {WORKING_DAYS} from '../../../Hooks/useContext/JobRequestContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {registerDomesticWorker, getBrokerWorkers, registerWorkerPartyProfile, requestWorkerTransferOtp, verifyWorkerTransferOtp, uploadWorkerPhoto} from '../../../services/BrokerApiService';
import OTPVerification from '../../../components/OTPVerification';
import {PARTY_URL} from '../../../config/api';
import {parseDateParts, buildDateString, validateDateParts} from './dateUtils';

const SERVICES      = ['cleaning','cooking','childcare','eldercare','laundry','gardening','driving','security'];
const EMPLOY_TYPES  = ['full-time','live-in','live-out'];
const ID_TYPES      = ['National ID','Kebele ID','Passport','Driving Licence'];
const REGIONS       = ['Addis Ababa','Amhara','Oromia','Tigray','SNNPR','Somali','Dire Dawa','Afar'];
const WOREDA_LIST   = ['Woreda 01','Woreda 02','Woreda 03','Woreda 04','Woreda 05','Woreda 06','Woreda 07','Woreda 08','Woreda 09','Woreda 10','Woreda 11','Woreda 12','Woreda 13','Woreda 14','Woreda 15'];
const HEALTH_STATUS = ['Fit for Work','Fit with Conditions','Pending Review'];
const TB_RESULTS    = ['Negative','Positive','Inconclusive'];
const LANGUAGE_OPTIONS = ['Amharic','English','Oromo','Tigrinya','Somali','Afar','Arabic','French'];
const STEPS         = ['Personal','Services','Review'];

const DAYS_OF_WEEK = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const TIME_SLOTS   = [
  {id:'morning',   label:'Morning',   sub:'1:00–6:00 (Eth) / 7 AM–12 PM'},
  {id:'afternoon', label:'Afternoon', sub:'7:00–12:00 (Eth) / 1 PM–6 PM'},
  {id:'evening',   label:'Evening',   sub:'12:00–4:00 (Eth) / 6 PM–10 PM'},
  {id:'full_day',  label:'Full Day',  sub:'1:00–12:00 (Eth) / 7 AM–6 PM'},
];

// ─── SchedulePicker — shown only for part-time workers ─────────────────────
function SchedulePicker({availableDays, availableSlots, onDaysChange, onSlotsChange}) {
  return (
    <View style={s.fieldWrap}>
      <Text style={s.label}>Available Days *</Text>
      <Text style={{fontSize: scale(10), color: '#6B7280', fontFamily: 'Kanit-Regular', marginBottom: 6}}>
        Select all days this worker is available
      </Text>
      <View style={s.chipRow}>
        {DAYS_OF_WEEK.map(d => {
          const on = availableDays.includes(d);
          return (
            <TouchableOpacity
              key={d}
              style={[s.dayChip, on && s.dayChipOn]}
              onPress={() => onDaysChange(
                on ? availableDays.filter(x => x !== d) : [...availableDays, d],
              )}>
              <Text style={[{fontSize: scale(11), fontFamily: 'Nunito-Bold', color: on ? '#fff' : '#374151'}]}>
                {d}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[s.label, {marginTop: 12}]}>Working Hours *</Text>
      <Text style={{fontSize: scale(10), color: '#6B7280', fontFamily: 'Kanit-Regular', marginBottom: 6}}>
        Select available time slots (can work multiple slots on same day)
      </Text>
      {TIME_SLOTS.map(slot => {
        const on = availableSlots.includes(slot.id);
        return (
          <TouchableOpacity
            key={slot.id}
            style={[s.slotRow, on && s.slotRowOn]}
            onPress={() => onSlotsChange(
              on ? availableSlots.filter(x => x !== slot.id) : [...availableSlots, slot.id],
            )}>
            <View style={{flex: 1}}>
              <Text style={{fontSize: scale(13), fontFamily: 'Nunito-Bold', color: on ? '#fff' : '#111827'}}>
                {slot.label}
              </Text>
              <Text style={{fontSize: scale(11), fontFamily: 'Kanit-Regular', color: on ? 'rgba(255,255,255,0.8)' : '#6B7280'}}>
                {slot.sub}
              </Text>
            </View>
            <View style={[s.slotCheck, on && s.slotCheckOn]}>
              {on && <AntDesign name="check" size={12} color="#fff"/>}
            </View>
          </TouchableOpacity>
        );
      })}

      <View style={s.partTimeNote}>
        <MaterialCommunityIcons name="information-outline" size={14} color="#3730A3"/>
        <Text style={{fontSize: scale(10), color: '#3730A3', fontFamily: 'Kanit-Regular', flex: 1, marginLeft: 6}}>
          Part-time workers can serve multiple households on different days/times. Ensure no schedule conflicts before assigning.
        </Text>
      </View>
    </View>
  );
}

// ─── Field ─────────────────────────────────────────────────────────────────
// Defined outside so it is never re-created between renders
function Field({label, value, onChange, placeholder, keyboardType, half, autoCapitalize}) {
  return (
    <View style={[s.fieldWrap, half && {flex: 1}]}>
      <Text style={s.label}>{label}</Text>
      <View style={s.inputWrap}>
        <TextInput
          style={s.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize || 'none'}
          autoCorrect={false}
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>
    </View>
  );
}

// ─── DateField ─────────────────────────────────────────────────────────────
// Three separate inputs for Day / Month / Year — no auto-format tricks needed.
// value: "DD/MM/YYYY" string, onChange: called with updated string
function DateField({label, value, onChange}) {
  const {dd, mm, yyyy} = parseDateParts(value);
  const mmRef   = useRef(null);
  const yyyyRef = useRef(null);

  const error = validateDateParts(dd, mm, yyyy);

  const update = (newDd, newMm, newYyyy) => {
    onChange(buildDateString(newDd, newMm, newYyyy));
  };

  return (
    <View style={s.fieldWrap}>
      <Text style={s.label}>{label}</Text>
      <View style={s.dateRow}>
        <View style={s.datePart}>
          <TextInput
            style={s.dateInput}
            value={dd}
            onChangeText={v => {
              const clean = v.replace(/\D/g, '').slice(0, 2);
              update(clean, mm, yyyy);
              if (clean.length === 2) mmRef.current?.focus();
            }}
            placeholder="DD"
            placeholderTextColor="#9CA3AF"
            keyboardType="numeric"
            maxLength={2}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => mmRef.current?.focus()}
          />
          <Text style={s.dateLabel}>Day</Text>
        </View>
        <Text style={s.dateSep}>/</Text>
        <View style={s.datePart}>
          <TextInput
            ref={mmRef}
            style={s.dateInput}
            value={mm}
            onChangeText={v => {
              const clean = v.replace(/\D/g, '').slice(0, 2);
              update(dd, clean, yyyy);
              if (clean.length === 2) yyyyRef.current?.focus();
            }}
            placeholder="MM"
            placeholderTextColor="#9CA3AF"
            keyboardType="numeric"
            maxLength={2}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => yyyyRef.current?.focus()}
          />
          <Text style={s.dateLabel}>Month</Text>
        </View>
        <Text style={s.dateSep}>/</Text>
        <View style={[s.datePart, {flex: 2}]}>
          <TextInput
            ref={yyyyRef}
            style={s.dateInput}
            value={yyyy}
            onChangeText={v => {
              const clean = v.replace(/\D/g, '').slice(0, 4);
              update(dd, mm, clean);
            }}
            placeholder="YYYY"
            placeholderTextColor="#9CA3AF"
            keyboardType="numeric"
            maxLength={4}
            returnKeyType="done"
          />
          <Text style={s.dateLabel}>Year</Text>
        </View>
      </View>
      {error ? <Text style={s.dateError}>{error}</Text> : null}
    </View>
  );
}


function MultiSelectDropdown({label, options, selected = [], onChange, placeholder}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  const filtered = q.trim()
    ? options.filter(o => o.toLowerCase().includes(q.trim().toLowerCase()))
    : options;

  const toggle = useCallback(
    (opt) => {
      const next = selected.includes(opt) ? selected.filter(s => s !== opt) : [...selected, opt];
      onChange(next);
    },
    [selected, onChange],
  );

  return (
    <View style={s.fieldWrap}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TouchableOpacity
        style={[s.inputWrap, {justifyContent: 'space-between', paddingVertical: 12}]}
        onPress={() => setOpen(prev => !prev)}>
        <Text style={[s.input, {color: selected && selected.length ? '#111827' : '#9CA3AF'}]}>
          {selected && selected.length ? selected.join(', ') : (placeholder || 'Select services')}
        </Text>
        <MaterialCommunityIcons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="#6B7280"
        />
      </TouchableOpacity>

      {open && (
        <View style={s.dropdownList}>
          <View style={{padding: 8}}>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search services"
              placeholderTextColor="#9CA3AF"
              style={[s.input, {backgroundColor: '#fff', paddingVertical: 8, borderRadius: 8}]}
            />
          </View>
          <ScrollView nestedScrollEnabled style={{maxHeight: 220}} keyboardShouldPersistTaps="handled">
            {filtered.map((option, idx) => {
              const active = selected.includes(option);
              return (
                <TouchableOpacity
                  key={`${option}-${idx}`}
                  style={[s.dropdownItem, {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}]}
                  onPress={() => toggle(option)}>
                  <Text style={s.dropdownText}>{option}</Text>
                  <MaterialCommunityIcons
                    name={active ? 'checkbox-marked' : 'checkbox-blank-outline'}
                    size={20}
                    color={active ? color.primary : '#9CA3AF'}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function ChipSelect({label, options, value, onSelect}) {
  return (
    <View style={s.fieldWrap}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.chipRow}>
        {options.map(o => (
          <TouchableOpacity
            key={o}
            style={[s.chip, value === o && s.chipOn]}
            onPress={() => onSelect(value === o ? '' : o)}>
            <Text style={[s.chipText, value === o && {color: '#fff'}]}>
              {o.charAt(0).toUpperCase() + o.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ─── MultiChip ─────────────────────────────────────────────────────────────
function MultiChip({label, options, selected, onToggle}) {
  return (
    <View style={s.fieldWrap}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.chipRow}>
        {options.map(o => (
          <TouchableOpacity
            key={o}
            style={[s.chip, selected.includes(o) && s.chipOn]}
            onPress={() => onToggle(o)}>
            <Text style={[s.chipText, selected.includes(o) && {color: '#fff'}]}>
              {o.charAt(0).toUpperCase() + o.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function SimpleDropdown({label, options, value, onSelect, placeholder}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const filtered = q.trim() ? options.filter(o => o.toLowerCase().includes(q.trim().toLowerCase())) : options;
  return (
    <View style={s.fieldWrap}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TouchableOpacity
        style={[s.inputWrap, {justifyContent: 'space-between', paddingVertical: 12}]}
        onPress={() => setOpen(prev => !prev)}>
        <Text style={[s.input, {color: value ? '#111827' : '#9CA3AF'}]}>
          {value || placeholder || 'Select'}
        </Text>
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#6B7280" />
      </TouchableOpacity>
      {open && (
        <View style={s.dropdownList}>
          <View style={{padding: 8}}>
            <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor="#9CA3AF" style={[s.input, {backgroundColor: '#fff', paddingVertical: 8, borderRadius: 8}]} />
          </View>
          <ScrollView nestedScrollEnabled style={{maxHeight: 220}} keyboardShouldPersistTaps="handled">
            {filtered.map((opt, idx) => (
              <TouchableOpacity key={`${opt}-${idx}`} style={s.dropdownItem} onPress={() => { onSelect(opt); setOpen(false); setQ(''); }}>
                <Text style={s.dropdownText}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// ─── PhotoBox ──────────────────────────────────────────────────────────────
function PhotoBox({label, uri, onPick, required}) {
  return (
    <View style={s.fieldWrap}>
      <Text style={s.label}>{label}{required ? ' *' : ' (optional)'}</Text>
      <TouchableOpacity style={s.photoBox} onPress={onPick}>
        {uri ? (
          <View style={s.photoBoxInner}>
            <Image source={{uri}} style={s.photoImg} resizeMode="cover" />
            <View style={s.photoOverlay}>
              <Text style={s.photoOverlayText}>Change</Text>
            </View>
          </View>
        ) : (
          <View style={s.photoPlaceholder}>
            <MaterialCommunityIcons name="camera-plus-outline" size={28} color={color.outline} />
            <Text style={s.photoHint}>Tap to upload</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────
export default function RegisterDomesticWorker({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {updateScoreData} = useContext(TrustScoreContext);
  const [step, setStep]         = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef(null);

  // Step 1 — Personal
  const [fullName, setFullName] = useState('');
  const [phone, setPhone]       = useState('+251');
  const [location, setLocation] = useState('');
  const [gender, setGender]     = useState('');
  const [age, setAge]           = useState('');
  const [photoUri, setPhotoUri] = useState(null);

  const handlePickWorkerRegPhoto = useCallback(() => {
    const {launchCamera, launchImageLibrary} = require('react-native-image-picker');
    Alert.alert(
      'Worker Profile Photo',
      'Select photo source:',
      [
        {
          text: '📷 Take Photo',
          onPress: () => launchCamera({mediaType: 'photo', quality: 0.8}, res => {
            if (res?.assets?.[0]?.uri) setPhotoUri(res.assets[0].uri);
          }),
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: () => launchImageLibrary({mediaType: 'photo', quality: 0.8}, res => {
            if (res?.assets?.[0]?.uri) setPhotoUri(res.assets[0].uri);
          }),
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  }, []);

  // Step 2 — Services
  const [services, setServices]           = useState([]);
  const [customService, setCustomService] = useState('');
  const [servicesOpen, setServicesOpen]   = useState(false);
  const [experience, setExperience]       = useState('');
  const [languages, setLanguages]         = useState(['Amharic']);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const [employType, setEmployType]       = useState('');
  const [salaryExpect, setSalaryExpect]   = useState('');
  // Work history — where the worker previously worked
  // Each entry: { employer, phone, position, years }
  const [workHistory, setWorkHistory]     = useState([]);
  const [whEmployer, setWhEmployer]       = useState('');
  const [whPhone, setWhPhone]             = useState('');
  const [whPosition, setWhPosition]       = useState('');
  const [whYears, setWhYears]             = useState('');
  const [showAddWhForm, setShowAddWhForm] = useState(false);
  // Part-time schedule
  const [availableDays, setAvailableDays]   = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);

  const toggleService = useCallback(
    sv => setServices(prev => prev.includes(sv) ? prev.filter(x => x !== sv) : [...prev, sv]),
    [],
  );

  const toggleLanguage = useCallback(
    lang => setLanguages(prev => prev.includes(lang) ? prev.filter(x => x !== lang) : [...prev, lang]),
    [],
  );

  // Reset all form fields — used by "Add Another" on step 4
  const resetForm = useCallback(() => {
    setFullName(''); setPhone('+251'); setLocation(''); setGender(''); setAge(''); setPhotoUri(null);
    setServices([]); setCustomService(''); setServicesOpen(false); setExperience('');
    setLanguages(['Amharic']); setLanguagesOpen(false); setEmployType(''); setSalaryExpect('');
    setWorkHistory([]); setWhEmployer(''); setWhPhone(''); setWhPosition(''); setWhYears('');
    setShowAddWhForm(false);
    setAvailableDays([]); setAvailableSlots([]);
    setStep(0);
    scrollTop();
  }, []);


  const addCustomService = useCallback(() => {
    const custom = customService.trim();
    if (!custom) {
      Alert.alert('Enter a custom service', 'Type a service name and tap Add.');
      return;
    }
    const lower = custom.toLowerCase();
    if (services.some(s => typeof s === 'string' && s.toLowerCase() === lower)) {
      Alert.alert('Already added', `"${custom}" is already selected.`);
      return;
    }
    setServices(prev => [...prev, custom]);
    setCustomService('');
  }, [customService, services]);

  const removeService = useCallback(name => {
    setServices(prev => prev.filter(s => s !== name));
  }, []);

  const pickImage = useCallback(async setter => {
    Alert.alert(
      'Upload Document Photo',
      'Choose photo source:',
      [
        {
          text: '📷 Take Photo',
          onPress: async () => {
            try {
              const res = await launchCamera({
                mediaType: 'photo',
                quality: 0.8,
                saveToPhotos: false,
              });
              if (res.assets?.[0]) {
                if (res.assets[0].fileSize > 5 * 1024 * 1024) {
                  Alert.alert('File too large', 'Max 5 MB');
                  return;
                }
                setter(res.assets[0].uri);
              }
            } catch (_) {}
          },
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: async () => {
            try {
              const res = await launchImageLibrary({mediaType: 'photo', selectionLimit: 1});
              if (res.assets?.[0]) {
                if (res.assets[0].fileSize > 5 * 1024 * 1024) {
                  Alert.alert('File too large', 'Max 5 MB');
                  return;
                }
                setter(res.assets[0].uri);
              }
            } catch (_) {}
          },
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  }, []);

  const [showOtpModal, setShowOtpModal] = useState(false);

  const handleRequestTransferOtp = async () => {
    setIsLoading(true);
    try {
      const res = await requestWorkerTransferOtp(phone);
      setIsLoading(false);
      setShowOtpModal(true);
      Alert.alert(
        'OTP Sent to Worker 📲',
        `A 6-digit verification code was sent to ${phone.trim()}.\n\nAsk the worker for the code and enter it below to add this worker to your roster.`,
        [{ text: 'Enter Code', style: 'default' }],
      );
    } catch (err) {
      setIsLoading(false);
      const msg = err?.message || '';
      // Raw "Cannot POST ..." means endpoint not deployed yet
      const isNotDeployed =
        msg.includes('Cannot POST') ||
        msg.includes('404') ||
        msg.includes('not found') ||
        msg.includes('connect');
      if (isNotDeployed) {
        Alert.alert(
          'Worker Transfer Unavailable',
          `The worker transfer feature is not yet active on the server.\n\nTo add this worker to your roster, ask the worker to contact Besew support or re-register with a different phone number.`,
          [{ text: 'OK' }],
        );
      } else {
        Alert.alert(
          'Could Not Send OTP',
          msg || 'Unable to send the verification code. Please check your connection and try again.',
          [{ text: 'Retry', onPress: handleRequestTransferOtp }, { text: 'Cancel', style: 'cancel' }],
        );
      }
    }
  };

  const handleVerifyTransferOtp = async (otpCode) => {
    const brokerPartyId = userInfo?.party_id || userInfo?._id || 'BROKER';
    const result = await verifyWorkerTransferOtp(phone, otpCode, brokerPartyId);
    setShowOtpModal(false);
    setIsLoading(false);
    Alert.alert(
      'Worker Added to Roster! 🎉',
      `"${fullName || result?.worker?.full_name || 'Worker'}" is now registered under your roster.\n\nAll existing trust scores, Fayda ID verifications, and medical records have been preserved.`,
      [
        {
          text: 'View My Workers',
          onPress: () => navigation.navigate('My Workers'),
        },
      ]
    );
  };

  const promptWorkerTransfer = (phoneNum) => {
    setIsLoading(false);
    Alert.alert(
      'Worker Already Registered',
      `Phone number ${phoneNum.trim()} is already registered in the system.\n\nWould you like to register and manage this worker under your account?\n\n📲 How it works:\n1. Tap 'Send OTP to Worker'\n2. Worker receives a 6-digit verification code\n3. Enter the code to add worker to your roster`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send OTP to Worker', onPress: () => handleRequestTransferOtp() },
      ],
    );
  };

  const validate = useCallback(() => {
    if (step === 0) {
      if (!fullName.trim() || fullName.trim().length < 2) {
        Alert.alert('Required', 'Enter full name (min 2 chars)'); return false;
      }
      if (phone.replace(/\D/g, '').length < 11) {
        Alert.alert('Required', 'Enter valid phone (+251...)'); return false;
      }
      if (!location.trim()) {
        Alert.alert('Required', 'Enter preferred work location'); return false;
      }
    }
    if (step === 1) {
      if (services.length === 0) {
        Alert.alert('Required', 'Select at least one service'); return false;
      }
    }
    return true;
  }, [step, fullName, phone, location, services]);

  const scrollTop = () =>
    requestAnimationFrame(() => scrollRef.current?.scrollTo({y: 0, animated: false}));

  const next = useCallback(async () => {
    if (!validate()) return;

    if (step === 0) {
      // Pre-check phone uniqueness before moving to step 1
      try {
        const existing = await getBrokerWorkers().catch(() => []);
        const existingList = Array.isArray(existing) ? existing : existing?.workers || [];
        const duplicate = existingList.find(w => {
          const samePhone = (w.phone_number || '').replace(/\D/g, '') === phone.replace(/\D/g, '');
          return samePhone;
        });
        if (duplicate) {
          Alert.alert(
            'Phone Registered in Your Roster',
            `This phone number (${phone.trim()}) is already registered in your worker roster under "${duplicate.full_name || duplicate.name || 'Domestic Worker'}".`,
            [{text: 'OK', style: 'default'}],
          );
          return;
        }
      } catch (_) {}
    }

    setStep(s => s + 1);
    scrollTop();
  }, [step, validate, phone]);

  const back = useCallback(() => {
    if (step > 0) { setStep(s => s - 1); scrollTop(); }
    else navigation.goBack();
  }, [step, navigation]);

  // ── Submit ────────────────────────────────────────────────────────────────
  const submit = async () => {
    setIsLoading(true);
    try {
      const brokerPartyId = userInfo?.party_id || userInfo?._id || 'BROKER';

      // party_id must be uppercase letters, numbers and hyphens only
      const sanitizedBrokerId = String(brokerPartyId)
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '-')
        .slice(0, 20);

      // ── Duplicate check — check if worker phone is already registered ──────
      const existing = await getBrokerWorkers().catch(() => []);
      const existingList = Array.isArray(existing) ? existing : existing?.workers || [];
      const duplicate = existingList.find(w => {
        const samePhone = (w.phone_number || '').replace(/\D/g,'') === phone.replace(/\D/g,'');
        return samePhone;
      });
      if (duplicate) {
        Alert.alert(
          'Phone Registered in Your Roster',
          `This phone number (${phone.trim()}) is already registered in your worker roster under "${duplicate.full_name || duplicate.name || fullName}".`,
          [{text: 'OK', style: 'default', onPress: () => setIsLoading(false)}],
        );
        return;
      }

      await doSubmit(brokerPartyId, sanitizedBrokerId);
    } catch (e) {
      Alert.alert('Error', e.message || 'Registration failed. Check your connection and try again.');
      setIsLoading(false);
    }
  };

  const doSubmit = async (brokerPartyId, sanitizedBrokerId) => {
    try {
      // Step 1 — Create a PartyProfile for the worker → gets a real server-issued party_id
      let workerPartyId = null;
      let isExistingProfile = false;
      try {
        const partyResult = await registerWorkerPartyProfile({
          name:         fullName.trim(),
          phone_number: phone.trim(),
        });
        if (partyResult?._existing) {
          isExistingProfile = true;
        }
        workerPartyId = partyResult?.party_id || partyResult?._id || partyResult?.data?.party_id;
      } catch (partyErr) {
        console.error('Party profile creation error:', partyErr);
        const errMsg = partyErr?.message || String(partyErr);
        if (errMsg.toLowerCase().includes('already registered') || errMsg.toLowerCase().includes('conflict')) {
          promptWorkerTransfer(phone);
          return;
        }
        throw new Error(`Could not create worker profile: ${errMsg}`);
      }

      if (isExistingProfile) {
        promptWorkerTransfer(phone);
        return;
      }

      if (!workerPartyId) {
        throw new Error('Server did not return a party ID for the worker. Please try again.');
      }

      // Step 2 — Register the domestic worker profile linked to that party_id
      // Normalize all services to lowercase for API compliance
      const normalizedServices = services.map(s => typeof s === 'string' ? s.trim() : s);
      const customServices     = normalizedServices.filter(s => !SERVICES.includes(s.toLowerCase()));
      const payload = {
        party_id:            workerPartyId,
        offered_services:    normalizedServices,
        employment_type:     employType || undefined,
        availability_status: 'available',
        preferred_location:  location.trim(),
        experience_years:    experience ? Number(experience) : 0,
        salary_expectation:  salaryExpect ? Number(salaryExpect) : undefined,
        salary_currency:     'ETB',
        accepts_live_in:     employType === 'live-in',
        working_days:        availableDays.length ? availableDays : undefined,
        available_hours:     availableSlots.length ? availableSlots.map(s => TIME_SLOTS.find(t => t.id === s)?.label || s).join(', ') : undefined,
        special_skills:      customServices,
        broker_party_id:     brokerPartyId,
        full_name:           fullName.trim(),
        phone_number:        phone.trim(),
        profile_photo_url:   photoUri || undefined,
        photo_url:           photoUri || undefined,
        photo:               photoUri || undefined,
        gender:              gender || 'not_specified',
        age:                 age ? Number(age) : undefined,
        languages:           languages.length ? languages : ['Amharic'],
        work_history:        workHistory.length > 0 ? workHistory : undefined,
        health_status:       'Pending Verification',
      };

      // Calculate actual trust score based on provided information during registration
      const initialScoreData = {
        national_id_verified:  false,
        fayda_id_verified:     false,
        registration_work_history: workHistory,
        work_reference_verified: false,
        employer_refs_positive:  false,
        medical_cert_valid:    false,
        health_verified:       false,
        guarantor_verified:    false,
        police_clearance:      false,
        training_certified:    false,
        no_disputes:           true,
      };
      
      const {total: calculatedScore, tier} = calculateTrustScore(initialScoreData);
      
      payload.trust_score = calculatedScore;
      payload.trust_tier = tier.toLowerCase();

      const regResult = await registerDomesticWorker({
        ...payload,
        work_history: workHistory.length > 0
          ? workHistory.map(({employer, phone, position, years}) => ({employer, phone: phone || undefined, position, years}))
          : undefined,
      });

      if (regResult?._note === 'already_registered' || regResult?._existing) {
        promptWorkerTransfer(phone);
        return;
      }

      // Step 3 — Upload worker photo to their PartyProfile (best-effort, non-blocking)
      // This makes the photo visible on the web find-workers page.
      if (photoUri && workerPartyId) {
        uploadWorkerPhoto(workerPartyId, photoUri)
          .then(serverUrl => {
            if (serverUrl) {
              // Update local cache with the server photo URL
              saveWorkerLocally({
                ...payload,
                photo_url: serverUrl,
                profile_photo_url: serverUrl,
                _source: 'service',
              }).catch(() => {});
            }
          })
          .catch(() => {}); // never throw — photo upload is optional
      }

      // Update TrustScoreContext with the same verification flags
      await updateScoreData(workerPartyId, {
        ...initialScoreData,
        _hasLocalData: true,
      });

      Alert.alert(
        'Worker Registered ✓',
        `${fullName} has been added to your roster with ${calculatedScore} trust score points.\n\nServices: ${services.join(', ')}.\n\nNext: Complete ID verification, health checks, and training to increase their trust score.`,
        [
          {text: 'View My Workers', onPress: () => navigation.navigate('my-domestic-workers')},
          {text: 'Add Another', style: 'cancel', onPress: resetForm},
        ],
      );
    } catch (e) {
      Alert.alert('Error', e.message || 'Registration failed. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={s.root}>
      <StatusBar backgroundColor="#1E1B4B" barStyle="light-content" translucent={false} />

      {/* Modern Gradient Header */}
      <LinearGradient
        colors={['#1E1B4B', '#312E81', '#4338CA']}
        start={{x: 0, y: 0}} end={{x: 1, y: 1}}
        style={s.headerGradient}>

        {/* Header Bar */}
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={back} activeOpacity={0.8}>
            <AntDesign name="arrowleft" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={{flex: 1}}>
            <Text style={s.headerTitle}>Register Domestic Worker</Text>
            <Text style={s.headerSub}>Step {step + 1}/{STEPS.length} · {STEPS[step]}</Text>
          </View>
        </View>

        {/* Step indicator */}
        <View style={s.stepBar}>
          {STEPS.map((lbl, i) => (
            <View key={i} style={s.stepItem}>
              <View style={[
                s.stepDot,
                i < step  && {backgroundColor: '#10B981', borderColor: '#10B981'},
                i === step && {backgroundColor: '#fff', borderColor: '#fff'},
                i > step  && {backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.25)'},
              ]}>
                {i < step
                  ? <AntDesign name="check" size={12} color="#fff" />
                  : <Text style={[s.stepNum, {color: i === step ? '#4338CA' : '#fff'}]}>{i + 1}</Text>}
              </View>
              <Text style={[s.stepLabel, {color: i <= step ? '#fff' : 'rgba(255,255,255,0.6)'}]}>{lbl}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{flex: 1}}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
          nestedScrollEnabled={true}>

          <View style={s.card}>

            {/* ── STEP 0: Personal ── */}
            {step === 0 && (
              <>
                <Text style={s.title}>Personal Information</Text>
                <Text style={s.sub}>Basic details of the domestic worker</Text>
                <PhotoBox label="Profile Photo" uri={photoUri} onPick={handlePickWorkerRegPhoto} />
                <Field label="Full Name *" value={fullName} onChange={setFullName}
                  placeholder="e.g. Tigist Bekele" autoCapitalize="words" />
                <Field label="Phone Number *" value={phone} onChange={setPhone}
                  placeholder="+251XXXXXXXXX" keyboardType="phone-pad" />
                <Field label="Preferred Work Location *" value={location} onChange={setLocation}
                  placeholder="e.g. Bole, Addis Ababa" autoCapitalize="words" />
                <SimpleDropdown label="Gender" options={['female', 'male', 'other']}
                  value={gender} onSelect={setGender} placeholder="Select gender" />
                <Field label="Age" value={age} onChange={setAge}
                  placeholder="e.g. 28" keyboardType="number-pad" />
              </>
            )}

            {/* ── STEP 1: Services ── */}
            {step === 1 && (
              <>
                <Text style={s.title}>Services & Preferences</Text>
                <Text style={s.sub}>Select all services this worker can offer</Text>

                {/* Services — collapsible dropdown with checkboxes */}
                <View style={s.fieldWrap}>
                  <Text style={s.label}>Services * </Text>
                  <TouchableOpacity
                    style={[s.inputWrap, {justifyContent:'space-between', paddingVertical:12}]}
                    onPress={() => setServicesOpen(p => !p)}>
                    <Text style={[s.input, {color: services.length ? '#111827' : '#9CA3AF'}]}>
                      {services.length ? `${services.length} selected: ${services.join(', ')}` : 'Select services'}
                    </Text>
                    <MaterialCommunityIcons name={servicesOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#6B7280"/>
                  </TouchableOpacity>
                  {servicesOpen && (
                    <View style={s.dropdownList}>
                      <ScrollView nestedScrollEnabled style={{maxHeight: 220}} keyboardShouldPersistTaps="handled">
                        {SERVICES.map(sv => (
                          <TouchableOpacity
                            key={sv}
                            style={[s.dropdownItem, {flexDirection:'row', alignItems:'center', justifyContent:'space-between'}]}
                            onPress={() => toggleService(sv)}>
                            <Text style={s.dropdownText}>{sv.charAt(0).toUpperCase() + sv.slice(1)}</Text>
                            <MaterialCommunityIcons
                              name={services.includes(sv) ? 'checkbox-marked' : 'checkbox-blank-outline'}
                              size={20} color={services.includes(sv) ? color.primary : '#9CA3AF'}
                            />
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                  {services.length > 0 && (
                    <Text style={{fontSize:scale(11), color:color.green, marginTop:4, fontFamily:'Kanit-Regular'}}>
                      ✓ {services.length} service{services.length > 1 ? 's' : ''} selected
                    </Text>
                  )}
                </View>

                {/* Custom service */}
                <Field label="Add Custom Service" value={customService} onChange={setCustomService}
                  placeholder="e.g. pet care" autoCapitalize="words" />
                <TouchableOpacity style={[s.compactAddBtn, {marginBottom: 12}]} onPress={addCustomService}>
                  <AntDesign name="plus" size={14} color="#4338CA" />
                  <Text style={s.compactAddBtnText}>Add Custom Service</Text>
                </TouchableOpacity>
                {services.filter(sv => !SERVICES.includes(sv)).length > 0 && (
                  <View style={s.selectedList}>
                    {services.filter(sv => !SERVICES.includes(sv)).map(sv => (
                      <View key={sv} style={s.selectedChip}>
                        <Text style={s.selectedChipText}>{sv}</Text>
                        <TouchableOpacity onPress={() => removeService(sv)}>
                          <AntDesign name="close" size={12} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}

                {/* Experience — number pad */}
                <Field label="Years of Experience" value={experience} onChange={setExperience}
                  placeholder="e.g. 3" keyboardType="number-pad" />

                {/* Languages — collapsible multi-select dropdown */}
                <View style={s.fieldWrap}>
                  <Text style={s.label}>Languages</Text>
                  <TouchableOpacity
                    style={[s.inputWrap, {justifyContent:'space-between', paddingVertical:12}]}
                    onPress={() => setLanguagesOpen(p => !p)}>
                    <Text style={[s.input, {color: languages.length ? '#111827' : '#9CA3AF'}]}>
                      {languages.length ? languages.join(', ') : 'Select languages'}
                    </Text>
                    <MaterialCommunityIcons name={languagesOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#6B7280"/>
                  </TouchableOpacity>
                  {languagesOpen && (
                    <View style={s.dropdownList}>
                      <ScrollView nestedScrollEnabled style={{maxHeight: 220}} keyboardShouldPersistTaps="handled">
                        {LANGUAGE_OPTIONS.map(lang => (
                          <TouchableOpacity
                            key={lang}
                            style={[s.dropdownItem, {flexDirection:'row', alignItems:'center', justifyContent:'space-between'}]}
                            onPress={() => toggleLanguage(lang)}>
                            <Text style={s.dropdownText}>{lang}</Text>
                            <MaterialCommunityIcons
                              name={languages.includes(lang) ? 'checkbox-marked' : 'checkbox-blank-outline'}
                              size={20} color={languages.includes(lang) ? color.primary : '#9CA3AF'}
                            />
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </View>

                <SimpleDropdown label="Preferred Employment Type *" options={EMPLOY_TYPES}
                  value={employType} onSelect={setEmployType} placeholder="Select type" />
                <Field label="Salary Expectation (ETB/month)" value={salaryExpect}
                  onChange={setSalaryExpect} placeholder="e.g. 3500" keyboardType="number-pad" />

                {/* ── Work History ── */}
                <View style={s.fieldWrap}>
                  <Text style={s.label}>Previous Work History (optional)</Text>
                  <Text style={{fontSize:scale(11), color:'#6B7280', fontFamily:'Kanit-Regular', marginBottom:8}}>
                    Ask the worker where they previously worked. This will be shared with households in proposals.
                  </Text>

                  {/* Recorded entries */}
                  {workHistory.map((wh, idx) => (
                    <View key={idx} style={s.whRow}>
                      <MaterialCommunityIcons name="briefcase-outline" size={16} color={color.primary}/>
                      <View style={{flex:1, marginLeft:8}}>
                        <Text style={{fontSize:scale(12), fontFamily:'Nunito-Bold', color:'#111827'}}>{wh.employer}</Text>
                        <Text style={{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280'}}>
                          {wh.position || 'Domestic Worker'}{wh.phone ? ` · 📞 ${wh.phone}` : ''}{wh.years ? ` · ${wh.years} yr${wh.years > 1 ? 's' : ''}` : ''}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => setWorkHistory(prev => prev.filter((_,i)=>i!==idx))}
                        hitSlop={{top:8,bottom:8,left:8,right:8}}>
                        <AntDesign name="close" size={14} color={color.outline}/>
                      </TouchableOpacity>
                    </View>
                  ))}

                  {/* Add entry form toggle & fields */}
                  {!showAddWhForm ? (
                    <TouchableOpacity
                      style={s.compactAddBtn}
                      onPress={() => setShowAddWhForm(true)}>
                      <AntDesign name="plus" size={14} color="#4338CA" />
                      <Text style={s.compactAddBtnText}>Add Employer History</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={s.addWhFormWrap}>
                      <Field label="Employer / Household Name" value={whEmployer}
                        onChange={setWhEmployer} placeholder="e.g. Almaz Bekele, Meseret Family"
                        autoCapitalize="words" />
                      <Field label="Employer Phone Number (optional)" value={whPhone}
                        onChange={setWhPhone} placeholder="e.g. +251911223344"
                        keyboardType="phone-pad" />
                      <View style={{flexDirection:'row', gap:8}}>
                        <View style={{flex:1.5}}>
                          <Field label="Role / Position" value={whPosition}
                            onChange={setWhPosition} placeholder="e.g. Housemaid, Nanny"
                            autoCapitalize="words" />
                        </View>
                        <View style={{flex:1}}>
                          <Field label="Years" value={whYears}
                            onChange={setWhYears} placeholder="e.g. 2"
                            keyboardType="number-pad" />
                        </View>
                      </View>
                      <View style={{flexDirection: 'row', gap: 10, marginTop: 6}}>
                        <TouchableOpacity
                          style={s.smallAddBtn}
                          onPress={() => {
                            if (!whEmployer.trim()) {
                              Alert.alert('Required', 'Enter employer or household name.');
                              return;
                            }
                            setWorkHistory(prev => [...prev, {
                              employer: whEmployer.trim(),
                              phone:    whPhone.trim() || undefined,
                              position: whPosition.trim(),
                              years:    whYears ? Number(whYears) : 1,
                            }]);
                            setWhEmployer('');
                            setWhPhone('');
                            setWhPosition('');
                            setWhYears('');
                            setShowAddWhForm(false);
                          }}>
                          <AntDesign name="plus" size={12} color="#fff" />
                          <Text style={s.smallAddBtnText}>Save Entry</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={s.cancelWhBtn}
                          onPress={() => {
                            setWhEmployer('');
                            setWhPhone('');
                            setWhPosition('');
                            setWhYears('');
                            setShowAddWhForm(false);
                          }}>
                          <Text style={s.cancelWhBtnText}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              </>
            )}

            {/* ── STEP 2: Review ── */}
            {step === 2 && (
              <>
                <Text style={s.title}>Review & Submit</Text>
                <Text style={s.sub}>Confirm details. Add ID and health docs from the worker profile after registration.</Text>
                {[
                  ['Full Name',          fullName],
                  ['Phone',              phone],
                  ['Location',           location],
                  ['Gender',             gender || 'Not specified'],
                  ['Age',                age || 'Not specified'],
                  ['Services',           services.join(', ') || '—'],
                  ['Experience',         `${experience || 0} years`],
                  ['Languages',          (Array.isArray(languages) ? languages.join(', ') : String(languages || '')) || 'Not specified'],
                  ['Employment Type',    employType || '—'],
                  ['Salary Expectation', salaryExpect ? `${salaryExpect} ETB/mo` : 'Not specified'],
                  ['Previous Work',      workHistory.length ? workHistory.map(w => `${w.employer}${w.phone ? ' ('+w.phone+')' : ''}${w.position ? ' ('+w.position+')' : ''}${w.years ? ' '+w.years+'yr' : ''}`).join(', ') : 'None recorded'],
                ].map(([lbl, val]) => (
                  <View key={lbl} style={s.reviewRow}>
                    <Text style={s.reviewLabel}>{lbl}</Text>
                    <Text style={s.reviewVal}>{val}</Text>
                  </View>
                ))}
                <View style={s.infoBox}>
                  <MaterialCommunityIcons name="shield-check-outline" size={16} color={color.primary} />
                  <Text style={s.infoText}>
                    After registration, open the worker profile to add ID and health documents and improve the trust score.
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
                  <Text style={s.ctaText}>{step < 2 ? 'Continue' : 'Register Worker'}</Text>
                  <AntDesign name={step < 2 ? 'arrowright' : 'check'} size={18} color="#fff" />
                </>
              )}
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <OTPVerification
        visible={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        phoneNumber={phone}
        onVerify={handleVerifyTransferOtp}
        onResend={handleRequestTransferOtp}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root:        {flex: 1, backgroundColor: '#F8FAFC'},
  headerGradient: {paddingTop: Platform.OS === 'ios' ? 44 : 20, paddingBottom: 16},
  header:      {paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12},
  backBtn:     {width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center'},
  headerTitle: {fontSize: scale(17), fontFamily: 'Nunito-Bold', color: '#fff'},
  headerSub:   {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: 'rgba(255,255,255,0.8)'},
  stepBar:     {flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 16, paddingTop: 4},
  stepItem:    {alignItems: 'center'},
  stepDot:     {width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginBottom: 4},
  stepNum:     {fontSize: scale(11), fontFamily: 'Nunito-Bold'},
  stepLabel:   {fontSize: scale(10), fontFamily: 'Kanit-Regular'},
  scroll:      {paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40},
  card:        {
    backgroundColor: '#fff', borderRadius: 20, padding: 20,
    elevation: 4, shadowColor: '#0F172A', shadowOpacity: 0.05,
    shadowOffset: {width: 0, height: 4}, shadowRadius: 12,
    borderWidth: 1, borderColor: '#E2E8F0', overflow: 'visible',
  },
  title:       {fontSize: scale(18), fontFamily: 'Nunito-Bold', color: '#0F172A', marginBottom: 4},
  sub:         {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#64748B', marginBottom: 18, lineHeight: 18},
  label:       {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#334155', marginBottom: 6},
  fieldWrap:   {marginBottom: 14, overflow: 'visible'},
  inputWrap:   {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC',
    borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12,
  },
  input:       {flex: 1, fontSize: scale(13), fontFamily: 'Kanit-Regular', color: '#0F172A', paddingVertical: 12},
  chipRow:     {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip:        {paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#CBD5E1'},
  chipOn:      {backgroundColor: '#4338CA', borderColor: '#4338CA'},
  chipText:    {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#334155'},
  serviceChip:    {flexDirection:'row', alignItems:'center', gap:6, paddingHorizontal:12, paddingVertical:10, borderRadius:10, backgroundColor:'#EEF2FF', borderWidth:1.5, borderColor:'#C7D2FE'},
  serviceChipOn:  {backgroundColor:'#4338CA', borderColor:'#4338CA'},
  // Part-time schedule
  dayChip:     {width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center', backgroundColor:'#F1F5F9', borderWidth:1.5, borderColor:'#CBD5E1'},
  dayChipOn:   {backgroundColor:'#4338CA', borderColor:'#4338CA'},
  slotRow:     {flexDirection:'row', alignItems:'center', borderWidth:1.5, borderColor:'#E2E8F0', borderRadius:12, padding:12, marginBottom:8, backgroundColor:'#F8FAFC'},
  slotRowOn:   {backgroundColor:'#4338CA', borderColor:'#4338CA'},
  slotCheck:   {width:24, height:24, borderRadius:12, borderWidth:2, borderColor:'#CBD5E1', alignItems:'center', justifyContent:'center'},
  slotCheckOn: {backgroundColor:'rgba(255,255,255,0.3)', borderColor:'#fff'},
  partTimeNote:{flexDirection:'row', alignItems:'flex-start', backgroundColor:'#EEF2FF', borderRadius:10, padding:10, marginTop:10},
  photoRow:    {flexDirection: 'row', gap: 10},
  photoBox:    {flex: 1, height: 110, borderWidth: 1.5, borderColor: '#CBD5E1', borderRadius: 10, overflow: 'hidden', borderStyle: 'dashed'},
  photoBoxInner: {flex: 1},
  photoImg:    {width: '100%', height: '100%'},
  photoOverlay:{position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', paddingVertical: 3},
  photoOverlayText: {color: '#fff', fontSize: scale(10), fontFamily: 'Kanit-Regular'},
  photoPlaceholder: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  photoHint:   {fontSize: scale(10), color: '#64748B', marginTop: 4, fontFamily: 'Kanit-Regular'},
  reviewRow:   {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderColor: '#F1F5F9'},
  reviewLabel: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#64748B', flex: 1},
  reviewVal:   {fontSize: scale(11), fontFamily: 'Nunito-Bold', color: '#0F172A', flex: 2, textAlign: 'right'},
  infoBox:     {flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#EEF2FF', borderRadius: 12, padding: 12, marginTop: 12},
  infoText:    {flex: 1, fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#3730A3', lineHeight: 16},
  cta:         {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#4338CA', borderRadius: 14, paddingVertical: 15, marginTop: 22, elevation: 4, shadowColor: '#4338CA', shadowOpacity: 0.25, shadowOffset: {width: 0, height: 4}, shadowRadius: 8},
  ctaText:     {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: '#fff'},
  // DateField
  dateRow:     {flexDirection: 'row', alignItems: 'center', gap: 6},
  datePart:    {flex: 1, alignItems: 'center'},
  dateInput:   {width: '100%', backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#CBD5E1', borderRadius: 10, paddingVertical: 10, fontSize: scale(15), fontFamily: 'Nunito-Bold', color: '#0F172A', textAlign: 'center'},
  dateLabel:   {fontSize: scale(9), fontFamily: 'Kanit-Regular', color: '#64748B', marginTop: 3, textAlign: 'center'},
  dateSep:     {fontSize: scale(20), fontFamily: 'Nunito-Bold', color: '#94A3B8', marginBottom: 14},
  addBtn:      {backgroundColor: '#4338CA', borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent:'center', marginBottom: 12},
  addBtnText:  {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: '#fff'},
  whRow:       {flexDirection:'row', alignItems:'center', backgroundColor:'#EEF2FF', borderRadius:10, padding:10, marginBottom:8, borderWidth:1, borderColor:'#C7D2FE'},
  selectedList: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12},
  selectedChip: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#4338CA'},
  selectedChipText: {fontSize: scale(11), color: '#fff', fontFamily: 'Nunito-Bold'},
  dropdownList: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', marginTop: 8, maxHeight: 300},
  dropdownItem: {paddingVertical: 12, paddingHorizontal: 12, borderBottomWidth: 1, borderColor: '#F1F5F9'},
  dropdownText: {fontSize: scale(13), color: '#0F172A', fontFamily: 'Kanit-Regular'},
  dateError:   {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#EF4444', marginTop: 4},
  compactAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    marginTop: 4,
  },
  compactAddBtnText: {
    fontSize: scale(12),
    fontFamily: 'Nunito-Bold',
    color: '#4338CA',
  },
  addWhFormWrap: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 6,
  },
  smallAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#4338CA',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  smallAddBtnText: {
    fontSize: scale(12),
    fontFamily: 'Nunito-Bold',
    color: '#fff',
  },
  cancelWhBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  cancelWhBtnText: {
    fontSize: scale(12),
    fontFamily: 'Kanit-Regular',
    color: '#64748B',
  },
});
