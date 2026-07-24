/**
 * RegisterDomesticWorker — complete 5-step registration
 * Step 1: Personal Info
 * Step 2: Services & Preferences
 * Step 3: ID Verification (inline — no separate screen)
 * Step 4: Health Documents (inline — no separate screen)
 * Step 5: Review & Submit
 */
import React, {useContext, useState, useCallback} from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Alert, StatusBar, Image,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {launchImageLibrary} from 'react-native-image-picker';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {PARTY_URL} from '../../../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SERVICES = ['cleaning','cooking','childcare','eldercare','laundry','gardening','driving','security'];
const EMPLOY_TYPES = ['full-time','part-time','live-in','live-out'];
const ID_TYPES = ['National ID','Kebele ID','Passport','Driving Licence'];
const REGIONS = ['Addis Ababa','Amhara','Oromia','Tigray','SNNPR','Somali','Dire Dawa','Afar'];
const HEALTH_STATUS = ['Fit for Work','Fit with Conditions','Pending Review'];
const TB_RESULTS = ['Negative','Positive','Inconclusive'];
const STEPS = ['Personal','Services','ID Verify','Health Docs','Review'];

export default function RegisterDomesticWorker({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Step 1 — Personal
  const [fullName, setFullName]   = useState('');
  const [phone, setPhone]         = useState('+251');
  const [location, setLocation]   = useState('');
  const [gender, setGender]       = useState('');
  const [age, setAge]             = useState('');

  // Step 2 — Services
  const [services, setServices]         = useState([]);
  const [experience, setExperience]     = useState('');
  const [languages, setLanguages]       = useState('Amharic');
  const [employType, setEmployType]     = useState('');
  const [salaryExpect, setSalaryExpect] = useState('');

  // Step 3 — ID
  const [idType, setIdType]           = useState('');
  const [idNumber, setIdNumber]       = useState('');
  const [idDob, setIdDob]             = useState('');
  const [idRegion, setIdRegion]       = useState('');
  const [idWoreda, setIdWoreda]       = useState('');
  const [idFront, setIdFront]         = useState('');
  const [idBack, setIdBack]           = useState('');

  // Step 4 — Health
  const [medCertPhoto, setMedCertPhoto]   = useState('');
  const [medCertDate, setMedCertDate]     = useState('');
  const [medStatus, setMedStatus]         = useState('');
  const [clinicName, setClinicName]       = useState('');
  const [tbResult, setTbResult]           = useState('');
  const [tbDate, setTbDate]               = useState('');
  const [tbPhoto, setTbPhoto]             = useState('');
  const [firstAidPhoto, setFirstAidPhoto] = useState('');

  const toggleService = useCallback((service) =>
    setServices(prev => prev.includes(service) ? prev.filter(x => x !== service) : [...prev, service]), []);

  const pickImage = useCallback(async (setter) => {
    try {
      const res = await launchImageLibrary({mediaType:'photo', selectionLimit:1});
      if (res.assets?.[0]) {
        if (res.assets[0].fileSize > 5 * 1024 * 1024) {
          Alert.alert('File too large','Max 5 MB'); return;
        }
        setter(res.assets[0].uri);
      }
    } catch (_) {}
  }, []);

  const validate = useCallback(() => {
    if (step === 0) {
      if (!fullName.trim() || fullName.trim().length < 2) { Alert.alert('Required','Enter full name (min 2 chars)'); return false; }
      if (phone.replace(/\D/g,'').length < 11)            { Alert.alert('Required','Enter valid phone (+251...)'); return false; }
      if (!location.trim())                               { Alert.alert('Required','Enter preferred location'); return false; }
    }
    if (step === 1) {
      if (services.length === 0) { Alert.alert('Required','Select at least one service'); return false; }
    }
    if (step === 2) {
      if (!idType)   { Alert.alert('Required','Select ID type'); return false; }
      if (!idNumber) { Alert.alert('Required','Enter ID number'); return false; }
      if (!idFront)  { Alert.alert('Required','Upload front of ID'); return false; }
    }
    if (step === 3) {
      if (!medCertPhoto) { Alert.alert('Required','Upload medical certificate'); return false; }
      if (!tbResult)     { Alert.alert('Required','Select TB test result'); return false; }
    }
    return true;
  }, [step, fullName, phone, location, services, idType, idNumber, idFront, medCertPhoto, tbResult]);

  const next = useCallback(() => { if (validate()) setStep(s => s + 1); }, [validate]);
  const back = useCallback(() => { if (step > 0) setStep(s => s - 1); else navigation.goBack(); }, [step, navigation]);

  const submit = async () => {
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
        employment_type:     employType,
        salary_expectation:  salaryExpect ? Number(salaryExpect) : undefined,
        availability_status: 'available',
        trust_score:         0,
        trust_tier:          'probation',
        broker_party_id:     userInfo?.party_id || userInfo?._id,
        // ID verification
        id_type:             idType,
        id_number:           idNumber,
        date_of_birth:       idDob,
        id_region:           idRegion,
        id_woreda:           idWoreda,
        id_verified:         !!(idNumber && idFront),
        // Health
        health_status:       medStatus,
        clinic_name:         clinicName,
        tb_result:           tbResult,
        health_verified:     !!(medCertPhoto && tbResult === 'Negative'),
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
      if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
      Alert.alert('Worker Registered',
        `${fullName} added to your roster with ${services.length} service(s).`,
        [{text:'View My Workers', onPress:()=>navigation.goBack()}]);
    } catch (e) {
      Alert.alert('Error', e.message || 'Registration failed. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

    // ── Reusable components ───────────────────────────────────────────────────
  const Field = ({label, value, onChange, placeholder, keyboardType, half, autoCapitalize}) => (
    <View style={[s.fieldWrap, half && {flex:1}]}> 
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
          blurOnSubmit={false}
          returnKeyType="next"
        />
      </View>
    </View>
  );

  const ChipSelect = ({label, options, value, onSelect}) => (
    <View style={s.fieldWrap}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.chipRow}>
        {options.map(o => (
          <TouchableOpacity key={o}
            style={[s.chip, value === o && s.chipOn]}
            onPress={() => onSelect(value === o ? '' : o)}>
            <Text style={[s.chipText, value === o && {color:'#fff'}]}>
              {o.charAt(0).toUpperCase() + o.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const MultiChip = ({label, options, selected, onToggle}) => (
    <View style={s.fieldWrap}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.chipRow}>
        {options.map(o => (
          <TouchableOpacity key={o}
            style={[s.chip, selected.includes(o) && s.chipOn]}
            onPress={() => onToggle(o)}>
            <Text style={[s.chipText, selected.includes(o) && {color:'#fff'}]}>
              {o.charAt(0).toUpperCase() + o.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const PhotoBox = ({label, uri, onPick, required}) => (
    <View style={s.fieldWrap}>
      <Text style={s.label}>{label}{required ? ' *' : ' (optional)'}</Text>
      <TouchableOpacity style={s.photoBox} onPress={onPick}>
        {uri ? (
          <>
            <Image source={{uri}} style={s.photoImg} resizeMode="cover" />
            <View style={s.photoOverlay}><Text style={s.photoOverlayText}>Change</Text></View>
          </>
        ) : (
          <View style={s.photoPlaceholder}>
            <MaterialCommunityIcons name="camera-plus-outline" size={28} color={color.outline} />
            <Text style={s.photoHint}>Tap to upload</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={back}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{flex:1}}>
          <Text style={s.headerTitle}>Register Domestic Worker</Text>
          <Text style={s.headerSub}>Step {step+1}/{STEPS.length} · {STEPS[step]}</Text>
        </View>
      </View>

      {/* Step indicator */}
      <View style={s.stepBar}>
        {STEPS.map((lbl,i) => (
          <View key={i} style={s.stepItem}>
            <View style={[s.stepDot,
              i < step  && {backgroundColor:color.green},
              i === step && {backgroundColor:'#fff'},
              i > step  && {backgroundColor:'rgba(255,255,255,0.3)'}]}>
              {i < step
                ? <AntDesign name="check" size={11} color="#fff" />
                : <Text style={[s.stepNum,{color:i<=step?color.primary:'#fff'}]}>{i+1}</Text>}
            </View>
            <Text style={[s.stepLabel,{opacity:i<=step?1:0.5}]}>{lbl}</Text>
          </View>
        ))}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{flex: 1}}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}>
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
          bounces={false}>
          <View style={s.card}>

          {/* ── STEP 0: Personal ── */}
          {step === 0 && <>
            <Text style={s.title}>Personal Information</Text>
            <Text style={s.sub}>Basic details of the domestic worker</Text>
            <Field label="Full Name *" value={fullName} onChange={setFullName} placeholder="e.g. Tigist Bekele" autoCapitalize="words" />
            <Field label="Phone Number *" value={phone} onChange={setPhone} placeholder="+251XXXXXXXXX" keyboardType="phone-pad" />
            <Field label="Preferred Work Location *" value={location} onChange={setLocation} placeholder="e.g. Bole, Addis Ababa" autoCapitalize="words" />
            <ChipSelect label="Gender" options={['female','male','other']} value={gender} onSelect={setGender} />
            <Field label="Age" value={age} onChange={setAge} placeholder="e.g. 28" keyboardType="number-pad" />
          </>}

          {/* ── STEP 1: Services & Preferences ── */}
          {step === 1 && <>
            <Text style={s.title}>Services & Preferences</Text>
            <Text style={s.sub}>Select all services this worker can offer</Text>
            <MultiChip label="Services *" options={SERVICES} selected={services} onToggle={toggleService} />
            <Field label="Years of Experience" value={experience} onChange={setExperience} placeholder="e.g. 3" keyboardType="number-pad" />
            <Field label="Languages (comma separated)" value={languages} onChange={setLanguages} placeholder="Amharic, English" />
            <ChipSelect label="Preferred Employment Type" options={EMPLOY_TYPES} value={employType} onSelect={setEmployType} />
            <Field label="Salary Expectation (ETB/month)" value={salaryExpect} onChange={setSalaryExpect} placeholder="e.g. 3500" keyboardType="number-pad" />
          </>}

          {/* ── STEP 2: ID Verification ── */}
          {step === 2 && <>
            <Text style={s.title}>ID Verification</Text>
            <Text style={s.sub}>Worker's national identity documents</Text>
            <ChipSelect label="ID Type *" options={ID_TYPES} value={idType} onSelect={setIdType} />
            <Field label="ID Number *" value={idNumber} onChange={setIdNumber} placeholder="e.g. ETH123456789" />
            <Field label="Date of Birth" value={idDob} onChange={setIdDob} placeholder="DD/MM/YYYY" keyboardType="numbers-and-punctuation" />
            <ChipSelect label="Region" options={REGIONS} value={idRegion} onSelect={setIdRegion} />
            <Field label="Woreda / Area" value={idWoreda} onChange={setIdWoreda} placeholder="e.g. Woreda 08" />
            <View style={s.photoRow}>
              <PhotoBox label="Front of ID" uri={idFront} onPick={()=>pickImage(setIdFront)} required />
              <PhotoBox label="Back of ID" uri={idBack} onPick={()=>pickImage(setIdBack)} />
            </View>
          </>}

          {/* ── STEP 3: Health Documents ── */}
          {step === 3 && <>
            <Text style={s.title}>Health Documents</Text>
            <Text style={s.sub}>Required for household placement</Text>
            <PhotoBox label="Medical Certificate" uri={medCertPhoto} onPick={()=>pickImage(setMedCertPhoto)} required />
            <Field label="Certificate Date" value={medCertDate} onChange={setMedCertDate} placeholder="DD/MM/YYYY" keyboardType="numbers-and-punctuation" />
            <ChipSelect label="Health Status *" options={HEALTH_STATUS} value={medStatus} onSelect={setMedStatus} />
            <Field label="Clinic / Hospital Name" value={clinicName} onChange={setClinicName} placeholder="e.g. Black Lion Hospital" />
            <ChipSelect label="TB Test Result *" options={TB_RESULTS} value={tbResult} onSelect={setTbResult} />
            <Field label="TB Test Date" value={tbDate} onChange={setTbDate} placeholder="DD/MM/YYYY" keyboardType="numbers-and-punctuation" />
            <PhotoBox label="TB Test Document" uri={tbPhoto} onPick={()=>pickImage(setTbPhoto)} />
            <PhotoBox label="First Aid Certificate" uri={firstAidPhoto} onPick={()=>pickImage(setFirstAidPhoto)} />
          </>}

          {/* ── STEP 4: Review ── */}
          {step === 4 && <>
            <Text style={s.title}>Review & Submit</Text>
            <Text style={s.sub}>Confirm all details before registering</Text>
            {[
              ['Full Name',         fullName],
              ['Phone',             phone],
              ['Location',          location],
              ['Gender',            gender||'Not specified'],
              ['Age',               age||'Not specified'],
              ['Services',          services.join(', ')||'—'],
              ['Experience',        `${experience||0} years`],
              ['Languages',         languages],
              ['Employment Type',   employType||'—'],
              ['Salary Expectation',salaryExpect?`${salaryExpect} ETB/mo`:'Not specified'],
              ['ID Type',           idType||'—'],
              ['ID Number',         idNumber||'—'],
              ['ID Front Photo',    idFront?'✓ Uploaded':'Not uploaded'],
              ['Medical Cert',      medCertPhoto?'✓ Uploaded':'Not uploaded'],
              ['Health Status',     medStatus||'—'],
              ['TB Result',         tbResult||'—'],
            ].map(([lbl,val]) => (
              <View key={lbl} style={s.reviewRow}>
                <Text style={s.reviewLabel}>{lbl}</Text>
                <Text style={s.reviewVal}>{val}</Text>
              </View>
            ))}
            <View style={s.infoBox}>
              <MaterialCommunityIcons name="shield-check-outline" size={16} color={color.primary}/>
              <Text style={s.infoText}>
                Worker starts on Probation tier. Trust score increases as verification is confirmed by the platform.
              </Text>
            </View>
          </>}

          {/* CTA */}
          <TouchableOpacity style={[s.cta,isLoading&&{opacity:0.7}]}
            onPress={step < 4 ? next : submit} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#fff"/> : <>
              <Text style={s.ctaText}>{step < 4 ? 'Continue' : 'Register Worker'}</Text>
              <AntDesign name={step < 4 ? 'arrowright':'check'} size={18} color="#fff"/>
            </>}
          </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root:       {flex:1, backgroundColor:color.primary},
  header:     {paddingTop:48, paddingBottom:12, paddingHorizontal:16, flexDirection:'row', alignItems:'center', gap:12},
  backBtn:    {width:36, height:36, borderRadius:18, backgroundColor:'rgba(255,255,255,0.2)', alignItems:'center', justifyContent:'center'},
  headerTitle:{fontSize:scale(17), fontFamily:'Nunito-Bold', color:'#fff'},
  headerSub:  {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'rgba(255,255,255,0.75)'},
  stepBar:    {flexDirection:'row', justifyContent:'space-around', paddingHorizontal:16, paddingBottom:16},
  stepItem:   {alignItems:'center'},
  stepDot:    {width:26, height:26, borderRadius:13, alignItems:'center', justifyContent:'center', marginBottom:3},
  stepNum:    {fontSize:scale(11), fontFamily:'Nunito-Bold'},
  stepLabel:  {fontSize:scale(8), fontFamily:'Kanit-Regular', color:'#fff'},
  scroll:     {paddingHorizontal:16, paddingBottom:30},
  card:       {backgroundColor:'#fff', borderRadius:20, padding:20, elevation:6},
  title:      {fontSize:scale(19), fontFamily:'Nunito-Bold', color:'#111827', marginBottom:4},
  sub:        {fontSize:scale(12), fontFamily:'Kanit-Regular', color:'#6B7280', marginBottom:16, lineHeight:18},
  label:      {fontSize:scale(12), fontFamily:'Nunito-Bold', color:'#374151', marginBottom:5},
  fieldWrap:  {marginBottom:12},
  inputWrap:  {flexDirection:'row', alignItems:'center', backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, paddingHorizontal:12},
  input:      {flex:1, fontSize:scale(14), fontFamily:'Kanit-Regular', color:'#111827', paddingVertical:12},
  chipRow:    {flexDirection:'row', flexWrap:'wrap', gap:8},
  chip:       {paddingHorizontal:12, paddingVertical:8, borderRadius:20, backgroundColor:'#F3F4F6', borderWidth:1, borderColor:'#E5E7EB'},
  chipOn:     {backgroundColor:color.primary, borderColor:color.primary},
  chipText:   {fontSize:scale(12), fontFamily:'Kanit-Regular', color:'#374151'},
  photoRow:   {flexDirection:'row', gap:10},
  photoBox:   {flex:1, height:110, borderWidth:1.5, borderColor:color.outline, borderRadius:10, overflow:'hidden', borderStyle:'dashed'},
  photoImg:   {width:'100%', height:'100%'},
  photoOverlay:{position:'absolute', bottom:0, left:0, right:0, backgroundColor:'rgba(0,0,0,0.45)', alignItems:'center', paddingVertical:3},
  photoOverlayText:{color:'#fff', fontSize:scale(10), fontFamily:'Kanit-Regular'},
  photoPlaceholder:{flex:1, alignItems:'center', justifyContent:'center'},
  photoHint:  {fontSize:scale(10), color:color.textGray, marginTop:4, fontFamily:'Kanit-Regular'},
  reviewRow:  {flexDirection:'row', justifyContent:'space-between', paddingVertical:7, borderBottomWidth:1, borderColor:'#F3F4F6'},
  reviewLabel:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280', flex:1},
  reviewVal:  {fontSize:scale(11), fontFamily:'Nunito-Bold', color:'#111827', flex:2, textAlign:'right'},
  infoBox:    {flexDirection:'row', alignItems:'flex-start', gap:8, backgroundColor:color.white_primary, borderRadius:12, padding:12, marginTop:12},
  infoText:   {flex:1, fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#374151', lineHeight:16},
  cta:        {flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, backgroundColor:color.primary, borderRadius:14, paddingVertical:15, marginTop:20, elevation:4},
  ctaText:    {fontSize:scale(15), fontFamily:'Nunito-Bold', color:'#fff'},
});
