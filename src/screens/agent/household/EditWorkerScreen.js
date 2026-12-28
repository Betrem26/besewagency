/**
 * EditWorkerScreen
 * Broker edits a domestic worker's placement-related info:
 *   preferred_location, salary_expectation, employment_type,
 *   offered_services, languages, experience_years, accepts_live_in
 *
 * PUT /domestic-workers/:partyId  (production party-service)
 */
import React, {useState, useContext} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Switch, StatusBar, Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {updateDomesticWorkerProfile, getDomesticWorkerProfile, getWorkerExperience, updateWorkerAvailability} from '../../../services/BrokerApiService';
import {ContractContext} from '../../../Hooks/useContext/ContractContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {PARTY_URL} from '../../../config/api';

// ─── Defined outside to prevent re-mount on keystroke ────────────────────────
function Field({label, value, onChange, placeholder, keyboardType, autoCapitalize}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize || 'words'}
        autoCorrect={false}
        blurOnSubmit={false}
        returnKeyType="next"
        style={styles.input}
      />
    </View>
  );
}

const ALL_SERVICES = [
  'cleaning', 'cooking', 'childcare', 'eldercare',
  'laundry', 'gardening', 'driving', 'security',
];

const EMPLOYMENT_TYPES = ['full-time', 'live-in', 'live-out'];
const LANGUAGES = ['Amharic', 'Oromiffa', 'Tigrinya', 'Somali', 'English', 'Arabic'];
const DAYS_OF_WEEK = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const TIME_SLOTS = [
  {id:'morning',   label:'Morning',   sub:'1:00–6:00 (Eth) / 7 AM–12 PM'},
  {id:'afternoon', label:'Afternoon', sub:'7:00–12:00 (Eth) / 1 PM–6 PM'},
  {id:'evening',   label:'Evening',   sub:'12:00–4:00 (Eth) / 6 PM–10 PM'},
  {id:'full_day',  label:'Full Day',  sub:'1:00–12:00 (Eth) / 7 AM–6 PM'},
];

const parseLanguages = (raw) => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(/[,|/]/).map(s => s.trim()).filter(Boolean);
  }
  return [];
};

export default function EditWorkerScreen({navigation, route}) {
  const {worker} = route.params || {};
  const partyId = worker?.party_id || worker?._id || worker?.id || worker?.candidate_id;
  const {contracts, updateContractStatus} = useContext(ContractContext);

  const [form, setForm] = useState({
    full_name:           worker?.full_name || worker?.name || '',
    preferred_location:  worker?.preferred_location || '',
    salary_expectation:  worker?.salary_expectation != null ? String(worker.salary_expectation) : '',
    experience_years:    worker?.experience_years   != null ? String(worker.experience_years)   : '',
    offered_services:    worker?.offered_services   || [],
    employment_type:     worker?.employment_type    || 'full-time',
    languages:           parseLanguages(worker?.languages),
    accepts_live_in:     worker?.accepts_live_in    ?? false,
    availability_status: worker?.availability_status || 'available',
    available_days:      worker?.available_days || [],
    available_slots:     worker?.available_slots || [],
    multi_household:     worker?.multi_household ?? false,
  });

  const set = (field, value) => setForm(prev => ({...prev, [field]: value}));

  const toggleService = (s) => {
    set('offered_services',
      form.offered_services.includes(s)
        ? form.offered_services.filter(x => x !== s)
        : [...form.offered_services, s],
    );
  };

  const toggleLanguage = (lang) => {
    set('languages',
      form.languages.includes(lang)
        ? form.languages.filter(x => x !== lang)
        : [...form.languages, lang],
    );
  };

  const [saving, setSaving] = useState(false);
  const [photoUri, setPhotoUri] = useState(
    worker?.photo_url || worker?.profile_photo_url || worker?.photo || null
  );

  const handlePickPhoto = () => {
    const {launchCamera, launchImageLibrary} = require('react-native-image-picker');
    Alert.alert('Update Worker Photo', 'Choose photo source:', [
      {text: '📷 Take Photo', onPress: () =>
        launchCamera({mediaType:'photo', quality:0.8}, res => {
          if (res?.assets?.[0]?.uri) setPhotoUri(res.assets[0].uri);
        })},
      {text: '🖼️ Choose from Gallery', onPress: () =>
        launchImageLibrary({mediaType:'photo', quality:0.8}, res => {
          if (res?.assets?.[0]?.uri) setPhotoUri(res.assets[0].uri);
        })},
      {text:'Cancel', style:'cancel'},
    ]);
  };
  React.useEffect(() => {
    if (!partyId) return;
    Promise.all([
      getDomesticWorkerProfile(partyId).catch(() => null),
    ]).then(([profile]) => {
      if (profile) {
        // Work history unified in BackgroundCheckScreen - removed from here
        if (profile.languages) {
          const fetchedLangs = parseLanguages(profile.languages);
          if (fetchedLangs.length > 0) {
            setForm(prev => ({
              ...prev,
              languages: prev.languages.length > 0 ? prev.languages : fetchedLangs,
            }));
          }
        }
      }
    }).catch(() => {});
  }, [partyId]);

  // Work history unified in BackgroundCheckScreen - functions removed from here
  // const addWorkEntry = () => { ... };

  const handleRemoveWorker = async () => {
    try {
      setSaving(true);
      
      // First terminate any active contracts
      const activeContracts = Object.values(contracts || {}).filter(c => {
        const wid = c.worker_id || c.worker_party_id;
        const isWorker = String(wid) === String(partyId);
        const isActive = ['active', 'contract_pending', 'pending_signature', 'pending'].includes((c.status || '').toLowerCase());
        return isWorker && isActive;
      });
      
      for (const c of activeContracts) {
        const cid = c.id || c._id || c.contract_id;
        if (cid) {
          await updateContractStatus(cid, 'terminated', {
            reason: 'worker_removed_from_roster',
            terminated_at: new Date().toISOString(),
          });
        }
      }

      // Remove from local cache
      const storedPartyId = await AsyncStorage.getItem('partyId');
      const cacheKey = storedPartyId
        ? `broker_local_workers_${storedPartyId}`
        : 'broker_local_workers_unknown';
      const raw = await AsyncStorage.getItem(cacheKey);
      if (raw) {
        const workers = JSON.parse(raw);
        const filtered = workers.filter(w => (w.party_id || w._id || w.id) !== partyId);
        await AsyncStorage.setItem(cacheKey, JSON.stringify(filtered));
      }

      // Clean up status overrides
      const overrideKey = `${cacheKey}_status_overrides`;
      const overrideRaw = await AsyncStorage.getItem(overrideKey).catch(() => null);
      if (overrideRaw) {
        const overrides = JSON.parse(overrideRaw);
        delete overrides[partyId];
        await AsyncStorage.setItem(overrideKey, JSON.stringify(overrides));
      }

      // Clean up trust score data
      try {
        await AsyncStorage.removeItem(`trustScore_${partyId}`);
      } catch (_) {}

      setSaving(false);
      Alert.alert('Worker Removed ✓', 
        'Worker has been removed from your roster and any active contracts have been terminated.',
        [
          {text: 'OK', onPress: () => navigation.goBack()}
        ]
      );
    } catch (error) {
      setSaving(false);
      Alert.alert('Error', error?.message || 'Could not remove worker. Please try again.');
    }
  };

  const handleSave = async () => {
    if (!partyId) {
      Alert.alert('Error', 'Worker ID not found. Cannot save.');
      return;
    }
    setSaving(true);
    try {
      const dto = {
        full_name:           form.full_name.trim() || undefined,
        preferred_location:  form.preferred_location.trim() || undefined,
        salary_expectation:  form.salary_expectation ? Number(form.salary_expectation) : undefined,
        experience_years:    form.experience_years   ? Number(form.experience_years)   : undefined,
        offered_services:    form.offered_services,
        employment_type:     form.employment_type    || undefined,
        languages:           form.languages,
        // work_history unified in BackgroundCheckScreen - removed from here
        availability_status: form.availability_status || 'available',
        id_verified:             worker?.id_verified             || undefined,
        fayda_id_verified:       worker?.fayda_id_verified       || undefined,
        health_verified:         worker?.health_verified         || undefined,
        full_medical_cert:       worker?.full_medical_cert       || undefined,
        guarantor_verified:      worker?.guarantor_verified      || undefined,
        background_checked:      worker?.background_checked      || undefined,
        police_clearance:        worker?.police_clearance        || undefined,
        work_reference_verified: worker?.work_reference_verified || undefined,
        training_certified:      worker?.training_certified      || undefined,
      };
      // Remove undefined keys (keep empty arrays like languages & work_history)
      Object.keys(dto).forEach(k => dto[k] === undefined && delete dto[k]);

      // Update domestic worker profile — use upsert: try update first, create if not found
      try {
        await updateDomesticWorkerProfile(partyId, dto);
      } catch (updateErr) {
        // If not found, the profile may not exist yet — try to create it
        if (updateErr?.message?.includes('not found') || updateErr?.message?.includes('404')) {
          const {registerDomesticWorker} = require('../../../services/BrokerApiService');
          const brokerPartyId = await AsyncStorage.getItem('partyId');
          await registerDomesticWorker({...dto, party_id: partyId, broker_party_id: brokerPartyId || ''});
        } else {
          throw updateErr;
        }
      }

      // Upload photo if changed
      if (photoUri && photoUri !== (worker?.photo_url || worker?.profile_photo_url || worker?.photo)) {
        try {
          const {uploadWorkerPhoto} = require('../../../services/BrokerApiService');
          const serverUrl = await uploadWorkerPhoto(partyId, photoUri);
          if (serverUrl) {
            await updateDomesticWorkerProfile(partyId, {photo_url: serverUrl});
            setPhotoUri(serverUrl);
          }
        } catch (_) { /* best-effort */ }
      }

      // Also update party profile name (canonical source for worker display name)
      if (form.full_name.trim()) {
        const token = await AsyncStorage.getItem('userToken');
        fetch(`${PARTY_URL}/party-profiles/${encodeURIComponent(partyId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json', Accept: 'application/json',
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
          },
          body: JSON.stringify({name: form.full_name.trim()}),
        }).catch(() => {});
      }

      // Update local worker cache with all changed fields including languages and work_history
      try {
        const storedPartyId = await AsyncStorage.getItem('partyId');
        const cacheKey = storedPartyId
          ? `broker_local_workers_${storedPartyId}`
          : 'broker_local_workers_unknown';
        const raw = await AsyncStorage.getItem(cacheKey);
        if (raw) {
          const newName = form.full_name.trim();
          const workers = JSON.parse(raw);
          const updated = workers.map(w =>
            (w.party_id || w._id || w.id) === partyId
              ? {
                  ...w, ...dto,
                  full_name: newName || w.full_name,
                  name:      newName || w.name,
                  languages: form.languages,
                  // work_history unified in BackgroundCheckScreen - removed from local cache
                  availability_status: form.availability_status,
                  _liveStatus: form.availability_status,
                }
              : w
          );
          await AsyncStorage.setItem(cacheKey, JSON.stringify(updated));
        }
      } catch (_) {}

      // Sync status override to local cache & backend for all status selections
      const newStatus = form.availability_status;
      updateWorkerAvailability(partyId, newStatus).catch(() => {});

      let terminatedNotice = false;
      // Only terminate contracts when worker becomes 'available' (ready for new placements)
      if (newStatus === 'available') {
        const activeContracts = Object.values(contracts || {}).filter(c => {
          const wid = c.worker_id || c.worker_party_id;
          const isWorker = String(wid) === String(partyId);
          const isActive = ['active', 'contract_pending', 'pending_signature', 'pending'].includes((c.status || '').toLowerCase());
          return isWorker && isActive;
        });
        activeContracts.forEach(c => {
          const cid = c.id || c._id || c.contract_id;
          if (cid) {
            updateContractStatus(cid, 'terminated', {
              reason: 'worker_left_household',
              terminated_at: new Date().toISOString(),
            });
            terminatedNotice = true;
          }
        });
      }

      setSaving(false);
      Alert.alert(
        'Saved ✓',
        terminatedNotice
          ? 'Worker status updated. Active contract terminated.'
          : `Worker status updated to ${newStatus === 'assigned' ? 'Placed' : 
             newStatus === 'available' ? 'Available' : 
             newStatus === 'on_hold' ? 'On Hold' : 'Unavailable'}.`,
      );
    } catch (e) {
      setSaving(false);
      Alert.alert('Save Failed', e?.message || 'Could not update worker profile. Try again.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={color.primary}/>
      <LinearGradient colors={[color.primary, color.primary_mid || '#4C6EF5', color.primary_light || '#748FFC']} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.gradHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff"/>
        </TouchableOpacity>
        <View style={{flex:1, marginLeft:12}}>
          <Text style={styles.gradTitle} numberOfLines={1}>{form.full_name || worker?.full_name || worker?.name || 'Worker'}</Text>
          <Text style={styles.gradSub}>Edit worker profile</Text>
        </View>
        {saving && <ActivityIndicator color="#fff" size="small"/>}
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* ── Photo Section ── */}
        <View style={styles.photoSection}>
          <TouchableOpacity style={styles.avatarWrap} onPress={handlePickPhoto} activeOpacity={0.8}>
            {photoUri ? (
              <View style={styles.avatarImg}>
                <Image source={{uri: photoUri}} style={{width:80,height:80,borderRadius:40}} />
              </View>
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>
                  {(form.full_name || worker?.full_name || worker?.name || '?').slice(0,2).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <MaterialCommunityIcons name="camera" size={14} color="#fff"/>
            </View>
          </TouchableOpacity>
          <Text style={styles.photoHint}>Tap to update photo</Text>
        </View>

        <View style={styles.card}>

          {/* Name */}
          <SectionHeader icon="account-edit-outline" color="#3680E1" label="Worker Name" />
          <Field label="Full Name" value={form.full_name} onChange={v => set('full_name', v)} placeholder="e.g. Tigist Bekele" autoCapitalize="words"/>

          {/* Location & Pay */}
          <SectionHeader icon="map-marker-outline" color="#3680E1" label="Location & Salary" />
          <Field label="Preferred Location" value={form.preferred_location} onChange={v => set('preferred_location', v)} placeholder="e.g. Addis Ababa, Bole"/>
          <Field label="Expected Monthly Salary (ETB)" value={form.salary_expectation} onChange={v => set('salary_expectation', v)} placeholder="e.g. 4000" keyboardType="numeric" autoCapitalize="none"/>
          <Field label="Years of Experience" value={form.experience_years} onChange={v => set('experience_years', v)} placeholder="e.g. 2" keyboardType="numeric" autoCapitalize="none"/>

          {/* Employment Type */}
          <SectionHeader icon="briefcase-outline" color="#9C27B0" label="Employment Type" />
          <View style={styles.chipRow}>
            {EMPLOYMENT_TYPES.map(t => (
              <TouchableOpacity key={t} style={[styles.chip, form.employment_type === t && styles.chipSelected]} onPress={() => set('employment_type', t)}>
                <Text style={[styles.chipText, form.employment_type === t && styles.chipTextSelected]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Accepts Live-in */}
          <View style={styles.switchRow}>
            <Text style={styles.label}>Accepts Live-in</Text>
            <Switch value={form.accepts_live_in} onValueChange={v => set('accepts_live_in', v)} trackColor={{false: '#E5E7EB', true: color.primary}} thumbColor="#fff"/>
          </View>

          {/* Services */}
          <SectionHeader icon="wrench-outline" color="#FF9800" label="Services Offered" />
          <View style={styles.chipRow}>
            {ALL_SERVICES.map(sv => {
              const on = form.offered_services.includes(sv);
              return (
                <TouchableOpacity key={sv} style={[styles.chip, on && styles.chipSelected]} onPress={() => toggleService(sv)}>
                  <Text style={[styles.chipText, on && styles.chipTextSelected]}>{sv}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Languages */}
          <SectionHeader icon="translate" color="#4CAF50" label="Languages Spoken" />
          <View style={styles.chipRow}>
            {LANGUAGES.map(lang => (
              <TouchableOpacity key={lang} style={[styles.chip, form.languages.includes(lang) && styles.chipSelected]} onPress={() => toggleLanguage(lang)}>
                <Text style={[styles.chipText, form.languages.includes(lang) && styles.chipTextSelected]}>{lang}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Availability */}
          <SectionHeader icon="account-check-outline" color="#E91E63" label="Availability Status" />
          <View style={styles.chipRow}>
            {[
              {id:'available',   label:'Available',   icon:'check-circle-outline'},
              {id:'assigned',    label:'Placed',      icon:'home-outline'},
              {id:'on_hold',     label:'On Hold',     icon:'pause-circle-outline'},
              {id:'unavailable', label:'Unavailable', icon:'close-circle-outline'},
            ].map(item => {
              const isSelected = form.availability_status === item.id;
              return (
                <TouchableOpacity key={item.id} style={[styles.statusChip, isSelected && styles.statusChipSelected]} onPress={() => set('availability_status', item.id)}>
                  <MaterialCommunityIcons name={item.icon} size={14} color={isSelected ? '#fff' : '#6B7280'} />
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected, {marginLeft:4}]}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Save */}
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff"/> : (
              <>
                <MaterialCommunityIcons name="content-save-check-outline" size={20} color="#fff"/>
                <Text style={styles.saveText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Remove worker — danger zone */}
          <TouchableOpacity
            style={styles.dangerBtn}
            onPress={() => Alert.alert('Remove Worker', `Remove ${form.full_name || 'this worker'} from your roster? Active contracts will be terminated.`, [
              {text:'Cancel', style:'cancel'},
              {text:'Remove', style:'destructive', onPress: handleRemoveWorker},
            ])}>
            <MaterialCommunityIcons name="account-remove-outline" size={18} color="#DC2626"/>
            <Text style={styles.dangerBtnText}>Remove from Roster</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function SectionHeader({icon, color: c, label}) {
  return (
    <View style={styles.sectionHeader}>
      <MaterialCommunityIcons name={icon} size={16} color={c} />
      <Text style={[styles.label, {color: c, marginBottom: 0, marginLeft: 6}]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root:          {flex: 1, backgroundColor: '#F4F6FB'},
  gradHeader:    {flexDirection:'row', alignItems:'center', paddingTop:48, paddingBottom:20, paddingHorizontal:20},
  backBtn:       {width:40, height:40, borderRadius:20, backgroundColor:'rgba(255,255,255,0.2)', alignItems:'center', justifyContent:'center'},
  gradTitle:     {fontFamily:'Nunito-Bold', fontSize:scale(17), color:'#fff'},
  gradSub:       {fontFamily:'Kanit-Regular', fontSize:scale(11), color:'rgba(255,255,255,0.75)', marginTop:2},

  // Photo section
  photoSection:  {alignItems:'center', paddingVertical:20, backgroundColor:'#fff', borderBottomWidth:1, borderColor:'#F1F5F9'},
  avatarWrap:    {position:'relative', marginBottom:8},
  avatarPlaceholder: {width:80, height:80, borderRadius:40, backgroundColor:color.primary, alignItems:'center', justifyContent:'center', elevation:4, shadowColor:color.primary, shadowOpacity:0.3, shadowOffset:{width:0,height:4}, shadowRadius:8},
  avatarImg:     {width:80, height:80, borderRadius:40, overflow:'hidden', elevation:4},
  avatarInitials:{fontFamily:'Nunito-Bold', fontSize:scale(26), color:'#fff'},
  cameraBadge:   {position:'absolute', right:-2, bottom:-2, width:26, height:26, borderRadius:13, backgroundColor:'#F97316', borderWidth:2, borderColor:'#fff', alignItems:'center', justifyContent:'center'},
  photoHint:     {fontFamily:'Kanit-Regular', fontSize:scale(11), color:'#9CA3AF'},

  scroll:        {padding: 16, paddingBottom: 40},
  card:          {backgroundColor:'#fff', borderRadius:20, padding:20, elevation:2, shadowColor:'#000', shadowOpacity:0.06, shadowOffset:{width:0,height:4}, shadowRadius:12},
  sectionHeader: {flexDirection:'row', alignItems:'center', borderBottomWidth:1, borderColor:'#F1F5F9', paddingBottom:10, marginTop:20, marginBottom:14},
  fieldGroup:    {marginBottom:14},
  label:         {fontSize:scale(12), color:'#374151', marginBottom:6, fontFamily:'Nunito-Bold'},
  input:         {borderWidth:1.5, borderColor:'#E2E8F0', borderRadius:12, paddingHorizontal:14, paddingVertical:12, fontSize:scale(13), backgroundColor:'#F9FAFB', color:'#111827', fontFamily:'Kanit-Regular'},
  chipRow:       {flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:8},
  chip:          {borderWidth:1.5, borderColor:'#E2E8F0', borderRadius:20, paddingHorizontal:14, paddingVertical:8, backgroundColor:'#F9FAFB'},
  chipSelected:  {backgroundColor:color.primary, borderColor:color.primary},
  chipText:      {fontSize:scale(11), color:'#64748B', fontFamily:'Kanit-Regular', textTransform:'capitalize'},
  chipTextSelected: {color:'#fff', fontFamily:'Nunito-Bold'},
  statusChip:    {flexDirection:'row', alignItems:'center', borderWidth:1.5, borderColor:'#E2E8F0', borderRadius:20, paddingHorizontal:12, paddingVertical:8, backgroundColor:'#F9FAFB'},
  statusChipSelected: {backgroundColor:color.primary, borderColor:color.primary},
  switchRow:     {flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingVertical:12, borderBottomWidth:1, borderColor:'#F1F5F9', marginBottom:8},
  saveBtn:       {marginTop:24, backgroundColor:color.primary, borderRadius:14, paddingVertical:16, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, elevation:4, shadowColor:color.primary, shadowOpacity:0.35, shadowOffset:{width:0,height:4}, shadowRadius:10},
  saveText:      {color:'#fff', fontSize:scale(15), fontFamily:'Nunito-Bold'},
  dangerBtn:     {marginTop:12, borderWidth:1.5, borderColor:'#DC2626', borderRadius:14, paddingVertical:13, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, backgroundColor:'#FFF5F5'},
  dangerBtnText: {color:'#DC2626', fontSize:scale(13), fontFamily:'Nunito-Bold'},
  // Part-time schedule (kept for future use)
  scheduleLabel: {fontSize:scale(12), color:'#374151', fontFamily:'Nunito-Bold', marginBottom:8, marginTop:4},
  dayChip:       {width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center', backgroundColor:'#F3F4F6', borderWidth:1.5, borderColor:'#E5E7EB'},
  dayChipOn:     {backgroundColor:color.primary, borderColor:color.primary},
  slotRow:       {flexDirection:'row', alignItems:'center', borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, padding:12, marginBottom:8, backgroundColor:'#F9FAFB'},
  slotRowOn:     {backgroundColor:color.primary, borderColor:color.primary},
  slotCheck:     {width:24, height:24, borderRadius:12, borderWidth:2, borderColor:'#CBD5E1', alignItems:'center', justifyContent:'center'},
  slotCheckOn:   {backgroundColor:'rgba(255,255,255,0.3)', borderColor:'#fff'},
  partTimeNote:  {flexDirection:'row', alignItems:'flex-start', backgroundColor:'#EEF2FF', borderRadius:10, padding:10, marginTop:4, marginBottom:8},
});
