import React, {useContext, useEffect, useMemo, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Image,
  StatusBar, Modal, FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';
import {PARTY_URL} from '../../config/api';

// ── Ethiopian location data ────────────────────────────────────────────────────
const ETHIOPIA_REGIONS = [
  'Addis Ababa','Amhara','Oromia','Tigray','Sidama',
  'SNNPR','Somali','Afar','Benishangul-Gumuz','Gambela','Harari','Dire Dawa',
];

const ADDIS_SUBCITIES = [
  'Addis Ketema','Akaky Kaliti','Arada','Bole','Gullele',
  'Kirkos','Kolfe Keranio','Lideta','Nifas Silk-Lafto','Yeka',
];

// ── Picker component ───────────────────────────────────────────────────────────
function PickerField({label, value, options, onChange, placeholder, disabled}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={pf.wrap}>
      <Text style={pf.label}>{label}</Text>
      <TouchableOpacity
        style={[pf.btn, disabled && pf.btnDisabled]}
        onPress={() => !disabled && setOpen(true)}
        activeOpacity={disabled ? 1 : 0.75}>
        <Text style={value ? pf.value : pf.placeholder}>
          {value || placeholder || 'Select…'}
        </Text>
        <MaterialCommunityIcons
          name="chevron-down"
          size={18}
          color={disabled ? '#D1D5DB' : '#6B7280'}/>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={pf.overlay}>
          <TouchableOpacity style={{flex:1}} onPress={() => setOpen(false)}/>
          <View style={pf.sheet}>
            <View style={pf.handle}/>
            <Text style={pf.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={item => item}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={[pf.option, value === item && pf.optionActive]}
                  onPress={() => {onChange(item); setOpen(false);}}>
                  <Text style={[pf.optionText, value === item && pf.optionTextActive]}>
                    {item}
                  </Text>
                  {value === item && (
                    <MaterialCommunityIcons name="check-circle" size={18} color={color.primary}/>
                  )}
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const pf = StyleSheet.create({
  wrap:      {marginBottom: 12},
  label:     {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#374151', marginBottom: 6},
  btn:       {flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#D1D5DB', borderRadius:10, paddingHorizontal:12, paddingVertical:13},
  btnDisabled:{borderColor:'#E5E7EB', backgroundColor:'#F3F4F6'},
  value:     {flex:1, fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#111827'},
  placeholder:{flex:1, fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#9CA3AF'},
  overlay:   {flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'flex-end'},
  sheet:     {backgroundColor:'#fff', borderTopLeftRadius:20, borderTopRightRadius:20, paddingTop:8, maxHeight:'65%'},
  handle:    {width:40, height:4, borderRadius:2, backgroundColor:'#E0E0E0', alignSelf:'center', marginBottom:12},
  sheetTitle:{fontSize:scale(15), fontFamily:'Nunito-Bold', color:'#111827', paddingHorizontal:20, marginBottom:8},
  option:    {flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:20, paddingVertical:14, borderBottomWidth:1, borderColor:'#F3F4F6'},
  optionActive:    {backgroundColor:'#EEF2FF'},
  optionText:      {fontSize:scale(14), fontFamily:'Kanit-Regular', color:'#374151'},
  optionTextActive:{color:color.primary, fontFamily:'Nunito-Bold'},
});

// ─── Defined outside component to prevent re-mount on every keystroke ─────────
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

export default function BrokerEditProfileScreen({navigation}) {
  const {userInfo, userToken, updateAccountProfile, syncLocalAvatar, setUserInfo} = useContext(AuthContext);
  const {
    partyProfile, companyProfile,
    getMyPartyProfile, getMyCompany,
    updatePartyProfile, simpleRegister,
  } = useContext(PartyContext);

  const [form, setForm] = useState({
    name:             '',
    phone:            '',
    email:            '',
    region:           '',
    subcity:          '',
    woreda:           '',
    country:          'Ethiopia',
    license_number:   '',
    tin_number:       '',
    commission_rate:  '10',
  });
  const [saving, setSaving]   = useState(false);
  const [loading, setLoading] = useState(true);
  const [photoUri, setPhotoUri] = useState(null);

  useEffect(() => {
    const hydrate = async () => {
      setLoading(true);
      // Always load from server first — server is source of truth for profile edit.
      // Only fall back to current session's userInfo (from this login), never from stale cache.
      const [partyResult, companyResult] = await Promise.allSettled([
        getMyPartyProfile(),
        getMyCompany(),
      ]);
      const party   = partyResult.status === 'fulfilled'  && partyResult.value?.success  ? partyResult.value.data  : null;
      const company = companyResult.status === 'fulfilled' && companyResult.value?.success ? companyResult.value.data : null;

      // Current session userInfo — fresh from this login, safe to use
      const u = userInfo || {};

      setForm({
        name:            party?.name            || company?.name           || u.profile_name || u.agency_name || '',
        phone:           party?.phone_number    || u.phonenumber           || u.phone_number || '',
        email:           party?.email           || company?.email          || u.email        || '',
        region:          party?.region          || company?.region         || u.region       || '',
        subcity:         party?.subcity         || party?.city             || company?.subcity || u.subcity  || '',
        woreda:          party?.woreda          || company?.woreda         || u.woreda       || '',
        country:         party?.country         || 'Ethiopia',
        license_number:  company?.liscence_number || u.liscence_number    || u.license_number || '',
        tin_number:      company?.tin_number    || u.tin_number            || '',
        commission_rate: String(company?.commission_rate || u.commission_rate || '10'),
      });

      // Auto-sync: if party profile has no location but userInfo does, push it silently
      const partyId = party?.party_id || userInfo?.party_id;
      const hasPartyLocation = !!(party?.region || party?.subcity || party?.city);
      const hasUserLocation  = !!(userInfo?.region || userInfo?.subcity || userInfo?.city);
      if (partyId && !hasPartyLocation && hasUserLocation) {
        const token = await AsyncStorage.getItem('userToken');
        if (token) {
          const regionVal  = userInfo?.region  || '';
          const subcityVal = userInfo?.subcity || userInfo?.city || '';
          const woredaVal  = userInfo?.woreda  || '';
          const PARTY_BASE = 'https://party.besewonline.com';
          fetch(`${PARTY_BASE}/party-profiles/${encodeURIComponent(partyId)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              ...(regionVal  ? {region: regionVal}               : {}),
              ...(subcityVal ? {subcity: subcityVal, city: subcityVal} : {}),
              ...(woredaVal  ? {woreda: woredaVal}               : {}),
            }),
          }).catch(() => {}); // fire and forget — non-blocking
        }
      }

      setLoading(false);
    };
    hydrate();
  }, []); // run once on mount

  const displayPhoto = useMemo(() => {
    if (photoUri) return photoUri;
    if (partyProfile?._localPhoto) return partyProfile._localPhoto;
    return resolvePartyPhotoUrl(partyProfile) || resolvePartyPhotoUrl(companyProfile) || userInfo?.profilePicture || userInfo?.avatar || null;
  }, [companyProfile, partyProfile, photoUri, userInfo]);

  const set = (field, value) => setForm(prev => ({...prev, [field]: value}));

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Please enter your broker name.');
      return;
    }
    setSaving(true);
    try {
      // 1. Update account-service (name, phone, email)
      const accountId = userInfo?.account_id || userInfo?.id || userInfo?._id || userInfo?.party_id;
      await updateAccountProfile({
        account_id:   accountId,
        profile_name: form.name.trim(),
        phonenumber:  form.phone.trim(),
        email:        form.email.trim(),
      }).catch(() => {});

      // 2. Try to update party profile & brokers collection
      const activePartyId = partyProfile?.party_id || userInfo?.party_id;
      if (activePartyId) {
        await updatePartyProfile(
          {
            name:                form.name.trim(),
            phone_number:        form.phone.trim() || undefined,
            country:             form.country || 'Ethiopia',
            region:              form.region.trim()  || undefined,
            subcity:             form.subcity.trim() || undefined,
            city:                form.subcity.trim() || form.region.trim() || undefined,
            woreda:              form.woreda.trim()  || undefined,
            entity_type:         'BROKER',
            party_type:          {id: 3, name: 'broker'},
            verification_status: 'VERIFIED',
            is_active:           true,
            service_areas:       [form.region.trim(), form.subcity.trim()].filter(Boolean),
            party_id:            activePartyId,
          },
          photoUri ? {photo: photoUri} : {},
        ).catch(() => {});

        // Always sync /brokers collection (used by Household Web directory)
        const token = userToken || (await AsyncStorage.getItem('userToken'));
        fetch(`${PARTY_URL}/brokers`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
          },
          body: JSON.stringify({
            party_id:            activePartyId,
            company_id:          activePartyId,
            name:                form.name.trim(),
            phone:               form.phone.trim() || undefined,
            region:              form.region.trim(),
            subcity:             form.subcity.trim(),
            city:                form.subcity.trim() || form.region.trim(),
            verification_status: 'VERIFIED',
            status:              'active',
            verified:            true,
            phone_verified:      true,
            is_active:           true,
            entity_type:         'BROKER',
            commission_rate:     Number(form.commission_rate) || 10,
          }),
        }).catch(() => {});
      } else {
        // No party profile yet — create one with correct broker type (id:3) & verified status
        const {registerBrokerProfile} = require('../../services/BrokerApiService');
        await registerBrokerProfile({
          name:            form.name.trim(),
          phone_number:    form.phone.trim() || undefined,
          email:           form.email.trim() || undefined,
          region:          form.region.trim()  || undefined,
          subcity:         form.subcity.trim() || undefined,
          woreda:          form.woreda.trim()  || undefined,
          commission_rate: Number(form.commission_rate) || 10,
          license_number:  form.license_number.trim() || undefined,
        }).then(result => {
          if (result?.party_id) {
            const updated = {...(userInfo || {}), party_id: result.party_id, verification_status: 'VERIFIED'};
            setUserInfo(updated);
            AsyncStorage.setItem('userInfo', JSON.stringify(updated)).catch(()=>{});
          }
        }).catch(() => {});
      }

      // 3. Persist ALL fields to local userInfo immediately
      //    This is the source of truth for the profile screen
      const merged = {
        ...(userInfo || {}),
        profile_name:     form.name.trim(),
        agency_name:      form.name.trim(),
        phonenumber:      form.phone.trim(),
        phone_number:     form.phone.trim(),
        email:            form.email.trim(),
        region:           form.region.trim(),
        subcity:          form.subcity.trim(),
        city:             form.subcity.trim(), // keep city in sync
        woreda:           form.woreda.trim(),
        liscence_number:  form.license_number.trim(),
        license_number:   form.license_number.trim(),
        tin_number:       form.tin_number.trim(),
        commission_rate:  Number(form.commission_rate) || 10,
      };
      setUserInfo(merged);
      await AsyncStorage.setItem('userInfo', JSON.stringify(merged));

      // 4. Save to persistent key that is NOT wiped on logout
      const profileKey = `savedBrokerProfile_${(form.email || form.phone || userInfo?.email || userInfo?.account_id || 'broker').trim().toLowerCase()}`;
      await AsyncStorage.setItem(profileKey, JSON.stringify(merged)).catch(() => {});
      await AsyncStorage.setItem('lastSavedBrokerProfile', JSON.stringify(merged)).catch(() => {});

      if (photoUri) await syncLocalAvatar(photoUri).catch(() => {});

      setSaving(false);
      Alert.alert('Profile Saved', 'Your broker profile has been updated.');
      navigation.goBack();
    } catch (e) {
      setSaving(false);
      Alert.alert('Error', e?.message || 'Could not save profile. Please try again.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F6FB"/>
      <TransparentNav back title="edit_profile" />
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={color.primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            {/* Avatar */}
            <View style={styles.avatarWrap}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <MaterialCommunityIcons name="briefcase-account" size={48} color={color.primary} />
                </View>
              )}
            </View>
            <Text style={[textStyles.text_Bold, styles.title]}>Broker Profile</Text>
            <Text style={[textStyles.text_regular_gray, styles.subtitle]}>Update your display details</Text>

            {/* Section: Personal */}
            <SectionHeader icon="account-outline" color="#3680E1" label="Personal Info" />
            <Field label="Full Name *"  value={form.name}  onChange={v => set('name', v)}  placeholder="Your name" />
            <Field label="Phone"        value={form.phone} onChange={v => set('phone', v)} placeholder="+251XXXXXXXXX" keyboardType="phone-pad" autoCapitalize="none" />
            <Field label="Email"        value={form.email} onChange={v => set('email', v)} placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" />

            {/* Section: Location — critical for household matching */}
            <SectionHeader icon="map-marker-outline" color="#3680E1" label="Service Location" />

            <PickerField
              label="Region *"
              value={form.region}
              options={ETHIOPIA_REGIONS}
              onChange={v => {set('region', v); set('subcity', '');}}
              placeholder="Select your region"
            />

            {form.region === 'Addis Ababa' ? (
              <PickerField
                label="Subcity"
                value={form.subcity}
                options={ADDIS_SUBCITIES}
                onChange={v => set('subcity', v)}
                placeholder="Select subcity"
              />
            ) : (
              <Field
                label="Subcity / City"
                value={form.subcity}
                onChange={v => set('subcity', v)}
                placeholder={form.region ? 'e.g. Bahir Dar, Gondar, Mekelle' : 'Select region first'}
                autoCapitalize="words"
              />
            )}

            <Field
              label="Woreda"
              value={form.woreda}
              onChange={v => set('woreda', v)}
              placeholder="e.g. 03, Bole Medhanialem"
              autoCapitalize="none"
            />

            {/* Section: Broker Info */}
            <SectionHeader icon="briefcase-outline" color="#9C27B0" label="Broker Info" />
            <Field label="License Number"      value={form.license_number}  onChange={v => set('license_number', v)}  placeholder="e.g. BR-2024-0042" autoCapitalize="characters" />
            <Field label="TIN Number"          value={form.tin_number}      onChange={v => set('tin_number', v)}      placeholder="e.g. 0123456789" keyboardType="numeric" autoCapitalize="none" />
            <Field label="Commission Rate (%)" value={form.commission_rate} onChange={v => set('commission_rate', v)} placeholder="10" keyboardType="numeric" autoCapitalize="none" />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialCommunityIcons name="content-save-outline" size={18} color="#fff" />
                  <Text style={styles.saveText}>Save Profile</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const SectionHeader = ({icon, color: c, label}) => (
  <View style={styles.sectionHeader}>
    <MaterialCommunityIcons name={icon} size={16} color={c} />
    <Text style={[styles.label, {color: c, marginBottom: 0, marginLeft: 6}]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  root:           {flex: 1, backgroundColor: '#F4F6FB'},
  center:         {flex: 1, alignItems: 'center', justifyContent: 'center'},
  scroll:         {padding: 16, paddingBottom: 40},
  card:           {backgroundColor: '#fff', borderRadius: 16, padding: 18, elevation: 2},
  avatarWrap:     {alignItems: 'center', marginBottom: 10},
  avatar:         {width: 90, height: 90, borderRadius: 45},
  avatarFallback: {width: 90, height: 90, borderRadius: 45, backgroundColor: '#EAF2FF', alignItems: 'center', justifyContent: 'center'},
  title:          {fontSize: scale(18), textAlign: 'center'},
  subtitle:       {fontSize: scale(12), textAlign: 'center', marginBottom: 16},
  sectionHeader:  {flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#E5E7EB', paddingBottom: 6, marginTop: 16, marginBottom: 10},
  fieldGroup:     {marginBottom: 12},
  label:          {fontSize: scale(12), color: '#374151', marginBottom: 6, fontFamily: 'Nunito-Bold'},
  input:          {borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: scale(13), backgroundColor: '#F9FAFB', color: '#111827'},
  saveBtn:        {marginTop: 16, backgroundColor: color.primary, borderRadius: 12, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  saveText:       {color: '#fff', fontSize: scale(14), fontFamily: 'Nunito-Bold'},
});
