/**
 * EditWorkerScreen
 * Broker edits a domestic worker's placement-related info:
 *   preferred_location, salary_expectation, employment_type,
 *   offered_services, languages, experience_years, accepts_live_in
 *
 * PUT /domestic-workers/:partyId  (staging party-service)
 */
import React, {useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Switch,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {updateDomesticWorkerProfile} from '../../../services/BrokerApiService';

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

const EMPLOYMENT_TYPES = ['full-time', 'part-time', 'live-in', 'live-out'];
const LANGUAGES = ['Amharic', 'Oromiffa', 'Tigrinya', 'Somali', 'English', 'Arabic'];
const DAYS_OF_WEEK = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const TIME_SLOTS = [
  {id:'morning',   label:'Morning',   sub:'1:00–6:00 (Eth) / 7 AM–12 PM'},
  {id:'afternoon', label:'Afternoon', sub:'7:00–12:00 (Eth) / 1 PM–6 PM'},
  {id:'evening',   label:'Evening',   sub:'12:00–4:00 (Eth) / 6 PM–10 PM'},
  {id:'full_day',  label:'Full Day',  sub:'1:00–12:00 (Eth) / 7 AM–6 PM'},
];

export default function EditWorkerScreen({navigation, route}) {
  const {worker} = route.params || {};
  const partyId = worker?.party_id || worker?._id;

  const [form, setForm] = useState({
    preferred_location:  worker?.preferred_location || '',
    salary_expectation:  worker?.salary_expectation != null ? String(worker.salary_expectation) : '',
    experience_years:    worker?.experience_years   != null ? String(worker.experience_years)   : '',
    offered_services:    worker?.offered_services   || [],
    employment_type:     worker?.employment_type    || 'full-time',
    languages:           Array.isArray(worker?.languages) ? worker.languages : [],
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

  const handleSave = async () => {
    if (!partyId) {
      Alert.alert('Error', 'Worker ID not found. Cannot save.');
      return;
    }
    setSaving(true);
    try {
      const dto = {
        preferred_location:  form.preferred_location.trim() || undefined,
        salary_expectation:  form.salary_expectation ? Number(form.salary_expectation) : undefined,
        experience_years:    form.experience_years   ? Number(form.experience_years)   : undefined,
        offered_services:    form.offered_services.length ? form.offered_services : undefined,
        employment_type:     form.employment_type    || undefined,
        languages:           form.languages.length   ? form.languages : undefined,
        accepts_live_in:     form.accepts_live_in,
        availability_status: form.availability_status,
        // Part-time schedule
        available_days:      form.employment_type === 'part-time' && form.available_days.length ? form.available_days : undefined,
        available_slots:     form.employment_type === 'part-time' && form.available_slots.length ? form.available_slots : undefined,
        multi_household:     form.employment_type === 'part-time',
      };
      // Remove undefined keys
      Object.keys(dto).forEach(k => dto[k] === undefined && delete dto[k]);

      await updateDomesticWorkerProfile(partyId, dto);
      setSaving(false);
      Alert.alert('Saved', 'Worker profile updated successfully.', [
        {text: 'OK', onPress: () => navigation.goBack()},
      ]);
    } catch (e) {
      setSaving(false);
      Alert.alert('Save Failed', e?.message || 'Could not update worker profile. Try again.');
    }
  };

  return (
    <View style={styles.root}>
      <TransparentNav back title="Edit Worker Info" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.workerName}>{worker?.full_name || worker?.name || 'Worker'}</Text>
          <Text style={styles.subtitle}>Update placement preferences</Text>

          {/* Location & Pay */}
          <SectionHeader icon="map-marker-outline" color="#3680E1" label="Location & Salary" />
          <Field
            label="Preferred Location"
            value={form.preferred_location}
            onChange={v => set('preferred_location', v)}
            placeholder="e.g. Addis Ababa, Bole"
          />
          <Field
            label="Expected Monthly Salary (ETB)"
            value={form.salary_expectation}
            onChange={v => set('salary_expectation', v)}
            placeholder="e.g. 4000"
            keyboardType="numeric"
            autoCapitalize="none"
          />
          <Field
            label="Years of Experience"
            value={form.experience_years}
            onChange={v => set('experience_years', v)}
            placeholder="e.g. 2"
            keyboardType="numeric"
            autoCapitalize="none"
          />

          {/* Employment Type */}
          <SectionHeader icon="briefcase-outline" color="#9C27B0" label="Employment Type" />
          <View style={styles.chipRow}>
            {EMPLOYMENT_TYPES.map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.chip, form.employment_type === t && styles.chipSelected]}
                onPress={() => set('employment_type', t)}>
                <Text style={[styles.chipText, form.employment_type === t && styles.chipTextSelected]}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Employment Type */}
          <SectionHeader icon="briefcase-outline" color="#9C27B0" label="Employment Type" />
          <View style={styles.chipRow}>
            {EMPLOYMENT_TYPES.map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.chip, form.employment_type === t && styles.chipSelected]}
                onPress={() => set('employment_type', t)}>
                <Text style={[styles.chipText, form.employment_type === t && styles.chipTextSelected]}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Part-time schedule — only shown when part-time */}
          {form.employment_type === 'part-time' && (
            <>
              <SectionHeader icon="calendar-clock" color="#3730A3" label="Part-Time Schedule" />

              <Text style={styles.scheduleLabel}>Available Days</Text>
              <View style={[styles.chipRow, {marginBottom:12}]}>
                {DAYS_OF_WEEK.map(d => {
                  const on = form.available_days.includes(d);
                  return (
                    <TouchableOpacity
                      key={d}
                      style={[styles.dayChip, on && styles.dayChipOn]}
                      onPress={() => set('available_days',
                        on ? form.available_days.filter(x=>x!==d) : [...form.available_days, d])}>
                      <Text style={{fontSize:scale(11),fontFamily:'Nunito-Bold',color:on?'#fff':'#374151'}}>{d}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.scheduleLabel}>Working Hours</Text>
              {TIME_SLOTS.map(slot => {
                const on = form.available_slots.includes(slot.id);
                return (
                  <TouchableOpacity
                    key={slot.id}
                    style={[styles.slotRow, on && styles.slotRowOn]}
                    onPress={() => set('available_slots',
                      on ? form.available_slots.filter(x=>x!==slot.id) : [...form.available_slots, slot.id])}>
                    <View style={{flex:1}}>
                      <Text style={{fontSize:scale(13),fontFamily:'Nunito-Bold',color:on?'#fff':'#111827'}}>{slot.label}</Text>
                      <Text style={{fontSize:scale(11),fontFamily:'Kanit-Regular',color:on?'rgba(255,255,255,0.8)':'#6B7280'}}>{slot.sub}</Text>
                    </View>
                    <View style={[styles.slotCheck, on && styles.slotCheckOn]}>
                      {on && <AntDesign name="check" size={12} color="#fff"/>}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.partTimeNote}>
                <MaterialCommunityIcons name="information-outline" size={14} color="#3730A3"/>
                <Text style={{fontSize:scale(10),color:'#3730A3',fontFamily:'Kanit-Regular',flex:1,marginLeft:6}}>
                  Part-time workers can serve multiple households. Broker must ensure no schedule overlap when assigning.
                </Text>
              </View>
            </>
          )}

          {/* Accepts Live-in */}
          <View style={styles.switchRow}>
            <Text style={styles.label}>Accepts Live-in</Text>
            <Switch
              value={form.accepts_live_in}
              onValueChange={v => set('accepts_live_in', v)}
              trackColor={{false: '#E5E7EB', true: color.primary}}
              thumbColor="#fff"
            />
          </View>

          {/* Services */}
          <SectionHeader icon="tools" color="#FF9800" label="Services Offered" />
          <View style={styles.chipRow}>
            {ALL_SERVICES.map(sv => {
              const on = form.offered_services.includes(sv);
              return (
                <TouchableOpacity key={sv}
                  style={[styles.chip, on && styles.chipSelected]}
                  onPress={() => toggleService(sv)}>
                  <Text style={[styles.chipText, on && styles.chipTextSelected]}>
                    {sv}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Languages */}
          <SectionHeader icon="translate" color="#4CAF50" label="Languages Spoken" />
          <View style={styles.chipRow}>
            {LANGUAGES.map(lang => (
              <TouchableOpacity
                key={lang}
                style={[styles.chip, form.languages.includes(lang) && styles.chipSelected]}
                onPress={() => toggleLanguage(lang)}>
                <Text style={[styles.chipText, form.languages.includes(lang) && styles.chipTextSelected]}>
                  {lang}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Availability */}
          <SectionHeader icon="account-check-outline" color="#E91E63" label="Availability" />
          <View style={styles.chipRow}>
            {['available', 'unavailable', 'placed'].map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.chip, form.availability_status === s && styles.chipSelected]}
                onPress={() => set('availability_status', s)}>
                <Text style={[styles.chipText, form.availability_status === s && styles.chipTextSelected]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialCommunityIcons name="content-save-outline" size={18} color="#fff" />
                <Text style={styles.saveText}>Save Changes</Text>
              </>
            )}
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
  scroll:        {padding: 16, paddingBottom: 40},
  card:          {backgroundColor: '#fff', borderRadius: 16, padding: 18, elevation: 2},
  workerName:    {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#111827', textAlign: 'center'},
  subtitle:      {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', textAlign: 'center', marginBottom: 16},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#E5E7EB', paddingBottom: 6, marginTop: 16, marginBottom: 10},
  fieldGroup:    {marginBottom: 12},
  label:         {fontSize: scale(12), color: '#374151', marginBottom: 6, fontFamily: 'Nunito-Bold'},
  input:         {borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: scale(13), backgroundColor: '#F9FAFB', color: '#111827'},
  chipRow:       {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8},
  chip:          {borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#F9FAFB'},
  chipSelected:  {backgroundColor: color.primary, borderColor: color.primary},
  chipText:      {fontSize: scale(11), color: '#374151', fontFamily: 'Kanit-Regular', textTransform: 'capitalize'},
  chipTextSelected: {color: '#fff', fontFamily: 'Nunito-Bold'},
  switchRow:     {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  saveBtn:       {marginTop: 20, backgroundColor: color.primary, borderRadius: 12, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  saveText:      {color: '#fff', fontSize: scale(14), fontFamily: 'Nunito-Bold'},
  // Part-time schedule
  scheduleLabel: {fontSize: scale(12), color: '#374151', fontFamily: 'Nunito-Bold', marginBottom: 8, marginTop: 4},
  dayChip:       {width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center', backgroundColor:'#F3F4F6', borderWidth:1.5, borderColor:'#E5E7EB'},
  dayChipOn:     {backgroundColor: color.primary, borderColor: color.primary},
  slotRow:       {flexDirection:'row', alignItems:'center', borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, padding:12, marginBottom:8, backgroundColor:'#F9FAFB'},
  slotRowOn:     {backgroundColor: color.primary, borderColor: color.primary},
  slotCheck:     {width:24, height:24, borderRadius:12, borderWidth:2, borderColor:'#CBD5E1', alignItems:'center', justifyContent:'center'},
  slotCheckOn:   {backgroundColor:'rgba(255,255,255,0.3)', borderColor:'#fff'},
  partTimeNote:  {flexDirection:'row', alignItems:'flex-start', backgroundColor:'#EEF2FF', borderRadius:10, padding:10, marginTop:4, marginBottom:8},
});
