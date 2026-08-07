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
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {WORKING_DAYS} from '../../../Hooks/useContext/JobRequestContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {registerDomesticWorker, getBrokerWorkers, registerWorkerPartyProfile} from '../../../services/BrokerApiService';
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
const STEPS         = ['Personal','Services','ID Verify','Health Docs','Review'];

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
          <FlatList
            data={filtered}
            scrollEnabled={true}
            keyExtractor={(item, idx) => `${item}-${idx}`}
            renderItem={({item: option}) => {
              const active = selected.includes(option);
              return (
                <TouchableOpacity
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
            }}
          />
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
          <FlatList
            data={filtered}
            scrollEnabled={true}
            keyExtractor={(item, idx) => `${item}-${idx}`}
            renderItem={({item: opt}) => (
              <TouchableOpacity style={s.dropdownItem} onPress={() => { onSelect(opt); setOpen(false); setQ(''); }}>
                <Text style={s.dropdownText}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</Text>
              </TouchableOpacity>
            )}
          />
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
  // Each entry: { employer, position, years }
  const [workHistory, setWorkHistory]     = useState([]);
  const [whEmployer, setWhEmployer]       = useState('');
  const [whPosition, setWhPosition]       = useState('');
  const [whYears, setWhYears]             = useState('');
  // Part-time schedule
  const [availableDays, setAvailableDays]   = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);

  // Step 3 — ID
  const [idType, setIdType]     = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [idDob, setIdDob]       = useState('');
  const [idRegion, setIdRegion] = useState('');
  const [idWoreda, setIdWoreda] = useState('');
  const [idFront, setIdFront]   = useState('');
  const [idBack, setIdBack]     = useState('');

  // Step 4 — Health
  const [medCertPhoto, setMedCertPhoto]   = useState('');
  const [medCertDate, setMedCertDate]     = useState('');
  const [medStatus, setMedStatus]         = useState('');
  const [clinicName, setClinicName]       = useState('');
  const [tbResult, setTbResult]           = useState('');
  const [tbDate, setTbDate]               = useState('');
  const [tbPhoto, setTbPhoto]             = useState('');
  const [firstAidPhoto, setFirstAidPhoto] = useState('');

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
    setFullName(''); setPhone('+251'); setLocation(''); setGender(''); setAge('');
    setServices([]); setCustomService(''); setServicesOpen(false); setExperience('');
    setLanguages(['Amharic']); setLanguagesOpen(false); setEmployType(''); setSalaryExpect('');
    setWorkHistory([]); setWhEmployer(''); setWhPosition(''); setWhYears('');
    setAvailableDays([]); setAvailableSlots([]);
    setIdType(''); setIdNumber(''); setIdDob(''); setIdRegion(''); setIdWoreda('');
    setIdFront(''); setIdBack('');
    setMedCertPhoto(''); setMedCertDate(''); setMedStatus(''); setClinicName('');
    setTbResult(''); setTbDate(''); setTbPhoto(''); setFirstAidPhoto('');
    setStep(0);
    scrollTop();
  }, []);


  const addCustomService = useCallback(() => {
    const custom = customService.trim().toLowerCase();
    if (!custom) {
      Alert.alert('Enter a custom service', 'Type a service name and tap Add.');
      return;
    }
    if (!SERVICES.includes(custom)) {
      Alert.alert(
        'Invalid service',
        `Allowed services are: ${SERVICES.join(', ')}.`
      );
      return;
    }
    if (services.includes(custom)) {
      Alert.alert('Already added', `${custom} is already selected.`);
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
      const invalidServices = services.filter(sv => !SERVICES.includes(sv));
      if (invalidServices.length > 0) {
        Alert.alert(
          'Invalid service selected',
          `The following services are not allowed: ${invalidServices.join(', ')}. Allowed values are: ${SERVICES.join(', ')}.`
        );
        return false;
      }
      // Part-time removed — brokers only register full-time/live-in/live-out workers
    }
    if (step === 2) {
      if (!idType)   { Alert.alert('Required', 'Select ID type'); return false; }
      if (!idNumber) { Alert.alert('Required', 'Enter ID number'); return false; }
      if (idType === 'National ID') {
        const cleanId = idNumber.trim();
        if (!/^[0-9]{10}$/.test(cleanId)) {
          Alert.alert('Invalid National ID', 'Enter a valid 10-digit national ID number.');
          return false;
        }
      }
      if (idType === 'Kebele ID') {
        const cleanId = idNumber.trim();
        if (!/^[0-9]{5,12}$/.test(cleanId)) {
          Alert.alert('Invalid Kebele ID', 'Enter a valid Kebele ID using only digits.');
          return false;
        }
      }
      if (idType === 'Passport' || idType === 'Driving Licence') {
        const cleanId = idNumber.trim();
        if (!/^[A-Za-z0-9\-\s]{5,20}$/.test(cleanId)) {
          Alert.alert('Invalid ID Number', 'Enter a valid passport or driving licence number.');
          return false;
        }
      }
      if (!idFront)  { Alert.alert('Required', 'Upload front of ID'); return false; }
    }
    if (step === 3) {
      if (!medCertPhoto) { Alert.alert('Required', 'Upload medical certificate'); return false; }
      if (!tbResult)     { Alert.alert('Required', 'Select TB test result'); return false; }
    }
    return true;
  }, [step, fullName, phone, location, services, idType, idNumber, idFront, medCertPhoto, tbResult]);

  const scrollTop = () =>
    requestAnimationFrame(() => scrollRef.current?.scrollTo({y: 0, animated: false}));

  const next = useCallback(() => {
    if (validate()) { setStep(s => s + 1); scrollTop(); }
  }, [validate]);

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

      // ── Duplicate check — same broker + same full name or same phone ──────
      const existing = await getBrokerWorkers().catch(() => []);
      const existingList = Array.isArray(existing) ? existing : existing?.workers || [];
      const duplicate = existingList.find(w => {
        const sameName = (w.full_name || w.name || '').toLowerCase().trim() === fullName.toLowerCase().trim();
        const samePhone = (w.phone_number || '').replace(/\D/g,'') === phone.replace(/\D/g,'');
        return sameName || samePhone;
      });
      if (duplicate) {
        Alert.alert(
          'Already Registered',
          `A worker named "${duplicate.full_name || duplicate.name || fullName}" is already in your roster. Do you want to register again?`,
          [
            {text: 'Cancel', style: 'cancel', onPress: () => setIsLoading(false)},
            {text: 'Register Anyway', style: 'destructive', onPress: () => doSubmit(brokerPartyId, sanitizedBrokerId)},
          ],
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
      try {
        const partyResult = await registerWorkerPartyProfile({
          name:         fullName.trim(),
          phone_number: phone.trim(),
          id_number:    idNumber || undefined,
          id_type:      idType   || undefined,
        });
        workerPartyId = partyResult?.party_id || partyResult?._id || partyResult?.data?.party_id;
      } catch (partyErr) {
        // Party profile creation failed — cannot proceed without a real party_id
        console.error('Party profile creation error:', partyErr);
        const errMsg = partyErr?.message || String(partyErr);
        throw new Error(`Could not create worker profile: ${errMsg}`);
      }

      if (!workerPartyId) {
        throw new Error('Server did not return a party ID for the worker. Please try again.');
      }

      // Step 2 — Register the domestic worker profile linked to that party_id
      // Normalize all services to lowercase for API compliance
      const normalizedServices = services.map(s => typeof s === 'string' ? s.toLowerCase().trim() : s);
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
        special_skills:      [],
        broker_party_id:     brokerPartyId,
        full_name:           fullName.trim(),
        phone_number:        phone.trim(),
        gender:              gender || 'not_specified',
        age:                 age ? Number(age) : undefined,
        languages:           languages.length ? languages : ['Amharic'],
        id_type:             idType,
        id_number:           idNumber,
        date_of_birth:       idDob,
        id_region:           idRegion,
        id_woreda:           idWoreda,
        id_verified:         !!(idNumber && idFront),
        health_status:       medStatus,
        clinic_name:         clinicName,
        tb_result:           tbResult,
        health_verified:     !!(medCertPhoto && tbResult === 'Negative'),
        trust_score:         0,
        trust_tier:          'probation',
      };

      await registerDomesticWorker(payload);

      // Step 2b — Save work history to party-service /experience (best-effort)
      if (workHistory.length > 0 && workerPartyId) {
        const token = await AsyncStorage.getItem('userToken');
        const h = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
        };
        for (let i = 0; i < workHistory.length; i++) {
          const wh = workHistory[i];
          fetch(`${PARTY_URL}/experience`, {
            method: 'POST',
            headers: h,
            body: JSON.stringify({
              sn:          i + 1,
              company:     wh.employer,
              level:       'Worker',
              position:    wh.position || 'Domestic Worker',
              salary:      0,
              no_of_years: Number(wh.years) || 1,
              start_date:  new Date(Date.now() - Number(wh.years || 1) * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
              end_date:    new Date().toISOString().slice(0, 10),
              party_id:    workerPartyId,
            }),
          }).catch(() => {}); // best-effort — never block registration
        }
      }

      // Update TrustScoreContext with verified flags based on what was collected
      // This makes the trust score reflect real data immediately
      const idDone      = !!(idNumber && idFront);
      const healthDone  = !!(medCertPhoto && tbResult === 'Negative');
      await updateScoreData(workerPartyId, {
        national_id_verified:  idDone,
        address_verified:      !!(idRegion && idWoreda),
        medical_cert_valid:    !!(medCertPhoto && medStatus === 'Fit for Work'),
        tb_test_negative:      tbResult === 'Negative',
        additional_tests_done: false,
        first_aid_certified:   !!firstAidPhoto,
        no_disputes:           true,
        // keep refs/performance at 0 — added separately
      });

      // Step 3 — Upload ID and health documents to party-service staging
      // This sets the worker as proposal-ready without a separate "Verify" step
      const token = await AsyncStorage.getItem('userToken');
      const uploadHeaders = {
        Accept: 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
      };

      const uploadDoc = async (fileUri, docType, fileName) => {
        if (!fileUri || !workerPartyId) return;
        try {
          const formData = new FormData();
          formData.append('documentType', docType);
          formData.append('file', {
            uri: fileUri,
            type: 'image/jpeg',
            name: fileName,
          });
          await fetch(
            `${PARTY_URL}/parties/${encodeURIComponent(workerPartyId)}/documents`,
            {method: 'POST', headers: uploadHeaders, body: formData},
          );
        } catch (_) {} // best-effort — never block registration
      };

      // Upload all collected documents in parallel (best-effort)
      await Promise.allSettled([
        idFront    && uploadDoc(idFront,      'identity-front',           'id-front.jpg'),
        idBack     && uploadDoc(idBack,       'identity-back',            'id-back.jpg'),
        medCertPhoto && uploadDoc(medCertPhoto, 'medical_certificate',    'medical-cert.jpg'),
        tbPhoto    && uploadDoc(tbPhoto,      'tb_test',                  'tb-test.jpg'),
        firstAidPhoto && uploadDoc(firstAidPhoto, 'first_aid_certificate','first-aid.jpg'),
      ].filter(Boolean));

      Alert.alert(
        'Worker Registered ✓',
        `${fullName} has been added to your roster.\n\nServices: ${services.join(', ')}.\n\nNext: Add references and complete training to increase their trust score.`,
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
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={back}>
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
              i < step  && {backgroundColor: color.green},
              i === step && {backgroundColor: '#fff'},
              i > step  && {backgroundColor: 'rgba(255,255,255,0.3)'},
            ]}>
              {i < step
                ? <AntDesign name="check" size={11} color="#fff" />
                : <Text style={[s.stepNum, {color: i <= step ? color.primary : '#fff'}]}>{i + 1}</Text>}
            </View>
            <Text style={[s.stepLabel, {opacity: i <= step ? 1 : 0.5}]}>{lbl}</Text>
          </View>
        ))}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{flex: 1}}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          scrollEnabled={!servicesOpen && !languagesOpen}
          nestedScrollEnabled={false}>

          <View style={s.card}>

            {/* ── STEP 0: Personal ── */}
            {step === 0 && (
              <>
                <Text style={s.title}>Personal Information</Text>
                <Text style={s.sub}>Basic details of the domestic worker</Text>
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
                <TouchableOpacity style={s.addBtn} onPress={addCustomService}>
                  <Text style={s.addBtnText}>+ Add Custom Service</Text>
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
                          {wh.position || 'Domestic Worker'}{wh.years ? ` · ${wh.years} yr${wh.years > 1 ? 's' : ''}` : ''}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => setWorkHistory(prev => prev.filter((_,i)=>i!==idx))}
                        hitSlop={{top:8,bottom:8,left:8,right:8}}>
                        <AntDesign name="close" size={14} color={color.outline}/>
                      </TouchableOpacity>
                    </View>
                  ))}

                  {/* Add entry form */}
                  <Field label="Employer / Household Name" value={whEmployer}
                    onChange={setWhEmployer} placeholder="e.g. Almaz Bekele, Meseret Family"
                    autoCapitalize="words" />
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
                  <TouchableOpacity
                    style={s.addBtn}
                    onPress={() => {
                      if (!whEmployer.trim()) {
                        Alert.alert('Required', 'Enter employer or household name.');
                        return;
                      }
                      setWorkHistory(prev => [...prev, {
                        employer: whEmployer.trim(),
                        position: whPosition.trim(),
                        years:    whYears ? Number(whYears) : 1,
                      }]);
                      setWhEmployer('');
                      setWhPosition('');
                      setWhYears('');
                    }}>
                    <View style={{flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6}}>
                      <AntDesign name="plus" size={14} color={color.primary}/>
                      <Text style={s.addBtnText}>Add Work History Entry</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* ── STEP 2: ID Verification ── */}
            {step === 2 && (
              <>
                <Text style={s.title}>ID Verification</Text>
                <Text style={s.sub}>Worker's national identity documents</Text>
                <ChipSelect label="ID Type *" options={ID_TYPES} value={idType} onSelect={setIdType} />
                <Field label="ID Number *" value={idNumber} onChange={setIdNumber}
                  placeholder="e.g. ETH123456789" />
                <DateField label="Date of Birth" value={idDob} onChange={setIdDob} />
                <SimpleDropdown label="Region" options={REGIONS}
                  value={idRegion} onSelect={setIdRegion} placeholder="Select region" />
                <SimpleDropdown label="Woreda / Area" options={WOREDA_LIST}
                  value={idWoreda} onSelect={setIdWoreda} placeholder="Select woreda" />
                <View style={s.photoRow}>
                  <PhotoBox label="Front of ID" uri={idFront}
                    onPick={() => pickImage(setIdFront)} required />
                  <PhotoBox label="Back of ID" uri={idBack}
                    onPick={() => pickImage(setIdBack)} />
                </View>
              </>
            )}

            {/* ── STEP 3: Health Docs ── */}
            {step === 3 && (
              <>
                <Text style={s.title}>Health Documents</Text>
                <Text style={s.sub}>Required for household placement</Text>
                <PhotoBox label="Medical Certificate" uri={medCertPhoto}
                  onPick={() => pickImage(setMedCertPhoto)} required />
                <DateField label="Certificate Date" value={medCertDate} onChange={setMedCertDate} />
                <SimpleDropdown label="Health Status *" options={HEALTH_STATUS}
                  value={medStatus} onSelect={setMedStatus} placeholder="Select health status" />
                <Field label="Clinic / Hospital Name" value={clinicName} onChange={setClinicName}
                  placeholder="e.g. Black Lion Hospital" />
                <SimpleDropdown label="TB Test Result *" options={TB_RESULTS}
                  value={tbResult} onSelect={setTbResult} placeholder="Select TB result" />
                <DateField label="TB Test Date" value={tbDate} onChange={setTbDate} />
                <PhotoBox label="TB Test Document" uri={tbPhoto}
                  onPick={() => pickImage(setTbPhoto)} />
                <PhotoBox label="First Aid Certificate" uri={firstAidPhoto}
                  onPick={() => pickImage(setFirstAidPhoto)} />
              </>
            )}

            {/* ── STEP 4: Review ── */}
            {step === 4 && (
              <>
                <Text style={s.title}>Review & Submit</Text>
                <Text style={s.sub}>Confirm all details before registering</Text>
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
                  ['Previous Work',      workHistory.length ? workHistory.map(w => `${w.employer}${w.position ? ' ('+w.position+')' : ''}${w.years ? ' '+w.years+'yr' : ''}`).join(', ') : 'None recorded'],
                  ['ID Type',            idType || '—'],
                  ['ID Number',          idNumber || '—'],
                  ['ID Front Photo',     idFront ? '✓ Uploaded' : 'Not uploaded'],
                  ['Medical Cert',       medCertPhoto ? '✓ Uploaded' : 'Not uploaded'],
                  ['Health Status',      medStatus || '—'],
                  ['TB Result',          tbResult || '—'],
                ].map(([lbl, val]) => (
                  <View key={lbl} style={s.reviewRow}>
                    <Text style={s.reviewLabel}>{lbl}</Text>
                    <Text style={s.reviewVal}>{val}</Text>
                  </View>
                ))}
                <View style={s.infoBox}>
                  <MaterialCommunityIcons name="shield-check-outline" size={16} color={color.primary} />
                  <Text style={s.infoText}>
                    Worker starts on Probation tier. Trust score increases as verification is confirmed.
                  </Text>
                </View>
              </>
            )}

            {/* CTA */}
            <TouchableOpacity
              style={[s.cta, isLoading && {opacity: 0.7}]}
              onPress={step < 4 ? next : submit}
              disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={s.ctaText}>{step < 4 ? 'Continue' : 'Register Worker'}</Text>
                  <AntDesign name={step < 4 ? 'arrowright' : 'check'} size={18} color="#fff" />
                </>
              )}
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root:        {flex: 1, backgroundColor: color.primary},
  header:      {paddingTop: 48, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12},
  backBtn:     {width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center'},
  headerTitle: {fontSize: scale(17), fontFamily: 'Nunito-Bold', color: '#fff'},
  headerSub:   {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: 'rgba(255,255,255,0.75)'},
  stepBar:     {flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 16, paddingBottom: 16},
  stepItem:    {alignItems: 'center'},
  stepDot:     {width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 3},
  stepNum:     {fontSize: scale(11), fontFamily: 'Nunito-Bold'},
  stepLabel:   {fontSize: scale(8), fontFamily: 'Kanit-Regular', color: '#fff'},
  scroll:      {paddingHorizontal: 16, paddingBottom: 30},
  card:        {backgroundColor: '#fff', borderRadius: 20, padding: 20, elevation: 6, overflow: 'visible'},
  title:       {fontSize: scale(19), fontFamily: 'Nunito-Bold', color: '#111827', marginBottom: 4},
  sub:         {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#6B7280', marginBottom: 16, lineHeight: 18},
  label:       {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#374151', marginBottom: 5},
  fieldWrap:   {marginBottom: 12, overflow: 'visible'},
  inputWrap:   {flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12, paddingHorizontal: 12},
  input:       {flex: 1, fontSize: scale(14), fontFamily: 'Kanit-Regular', color: '#111827', paddingVertical: 12},
  chipRow:     {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip:        {paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB'},
  chipOn:      {backgroundColor: color.primary, borderColor: color.primary},
  chipText:    {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: '#374151'},
  serviceChip:    {flexDirection:'row', alignItems:'center', gap:6, paddingHorizontal:12, paddingVertical:10, borderRadius:10, backgroundColor:'#F0F4FF', borderWidth:1.5, borderColor:color.primary+'40'},
  serviceChipOn:  {backgroundColor:color.primary, borderColor:color.primary},
  // Part-time schedule
  dayChip:     {width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center', backgroundColor:'#F3F4F6', borderWidth:1.5, borderColor:'#E5E7EB'},
  dayChipOn:   {backgroundColor:color.primary, borderColor:color.primary},
  slotRow:     {flexDirection:'row', alignItems:'center', borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, padding:12, marginBottom:8, backgroundColor:'#F9FAFB'},
  slotRowOn:   {backgroundColor:color.primary, borderColor:color.primary},
  slotCheck:   {width:24, height:24, borderRadius:12, borderWidth:2, borderColor:'#CBD5E1', alignItems:'center', justifyContent:'center'},
  slotCheckOn: {backgroundColor:'rgba(255,255,255,0.3)', borderColor:'#fff'},
  partTimeNote:{flexDirection:'row', alignItems:'flex-start', backgroundColor:'#EEF2FF', borderRadius:10, padding:10, marginTop:10},
  photoRow:    {flexDirection: 'row', gap: 10},
  photoBox:    {flex: 1, height: 110, borderWidth: 1.5, borderColor: color.outline, borderRadius: 10, overflow: 'hidden', borderStyle: 'dashed'},
  photoBoxInner: {flex: 1},
  photoImg:    {width: '100%', height: '100%'},
  photoOverlay:{position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', paddingVertical: 3},
  photoOverlayText: {color: '#fff', fontSize: scale(10), fontFamily: 'Kanit-Regular'},
  photoPlaceholder: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  photoHint:   {fontSize: scale(10), color: color.textGray, marginTop: 4, fontFamily: 'Kanit-Regular'},
  reviewRow:   {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderColor: '#F3F4F6'},
  reviewLabel: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#6B7280', flex: 1},
  reviewVal:   {fontSize: scale(11), fontFamily: 'Nunito-Bold', color: '#111827', flex: 2, textAlign: 'right'},
  infoBox:     {flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: color.white_primary, borderRadius: 12, padding: 12, marginTop: 12},
  infoText:    {flex: 1, fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#374151', lineHeight: 16},
  cta:         {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: color.primary, borderRadius: 14, paddingVertical: 15, marginTop: 20, elevation: 4},
  ctaText:     {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: '#fff'},
  // DateField
  dateRow:     {flexDirection: 'row', alignItems: 'center', gap: 6},
  datePart:    {flex: 1, alignItems: 'center'},
  dateInput:   {width: '100%', backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 10, paddingVertical: 10, fontSize: scale(16), fontFamily: 'Nunito-Bold', color: '#111827', textAlign: 'center'},
  dateLabel:   {fontSize: scale(9), fontFamily: 'Kanit-Regular', color: '#9CA3AF', marginTop: 3, textAlign: 'center'},
  dateSep:     {fontSize: scale(20), fontFamily: 'Nunito-Bold', color: '#9CA3AF', marginBottom: 14},
  addBtn:      {backgroundColor: color.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent:'center', marginBottom: 12},
  addBtnText:  {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: '#fff'},
  whRow:       {flexDirection:'row', alignItems:'center', backgroundColor:'#F0F4FF', borderRadius:10, padding:10, marginBottom:8, borderWidth:1, borderColor:color.primary+'30'},
  selectedList: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12},
  selectedChip: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: color.primary},
  selectedChipText: {fontSize: scale(11), color: '#fff', fontFamily: 'Nunito-Bold'},
  dropdownList: {backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', marginTop: 8, maxHeight: 300},
  dropdownItem: {paddingVertical: 12, paddingHorizontal: 12, borderBottomWidth: 1, borderColor: '#F3F4F6'},
  dropdownText: {fontSize: scale(14), color: '#111827', fontFamily: 'Kanit-Regular'},
  dateError:   {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#F44336', marginTop: 4},
});
