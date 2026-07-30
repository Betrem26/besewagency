import React, {useContext, useEffect, useMemo, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';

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
    city:             '',
    region:           '',
    country:          'Ethiopia',
    agency_name:      '',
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
      const [partyResult, companyResult] = await Promise.allSettled([
        getMyPartyProfile(),
        getMyCompany(),
      ]);
      const party   = partyResult.status === 'fulfilled'   && partyResult.value?.success   ? partyResult.value.data   : partyProfile;
      const company = companyResult.status === 'fulfilled' && companyResult.value?.success ? companyResult.value.data : companyProfile;

      setForm({
        name:           party?.name || company?.name || userInfo?.profile_name || userInfo?.agency_name || '',
        phone:          party?.phone_number || userInfo?.phonenumber || userInfo?.phone_number || '',
        email:          party?.email || company?.email || userInfo?.email || '',
        city:           party?.city  || company?.city  || userInfo?.city  || '',
        region:         party?.region || company?.region || userInfo?.region || '',
        country:        party?.country || 'Ethiopia',
        agency_name:    company?.name  || userInfo?.agency_name  || party?.name || '',
        license_number: company?.liscence_number || userInfo?.liscence_number || userInfo?.license_number || '',
        tin_number:     company?.tin_number  || userInfo?.tin_number  || '',
        commission_rate: String(userInfo?.commission_rate || company?.commission_rate || '10'),
      });
      setLoading(false);
    };
    hydrate();
  }, [getMyCompany, getMyPartyProfile]);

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
      // 1. Create party profile if doesn't exist
      if (!partyProfile?.party_id && !userInfo?.party_id) {
        await simpleRegister({
          name:         form.name.trim(),
          email:        form.email.trim() || undefined,
          phone_number: form.phone.trim() || undefined,
          party_type:   {id: 2, name: 'Agency'},
          country:      form.country || 'Ethiopia',
          created_by:   '_self',
        }).catch(() => {});
      }

      // 2. Update party profile — falls back to simple-registration if trust score too low
      await updatePartyProfile(
        {
          name:         form.name.trim(),
          phone_number: form.phone.trim() || undefined,
          country:      form.country || 'Ethiopia',
          city:         form.city.trim() || undefined,
          region:       form.region.trim() || undefined,
          party_id:     partyProfile?.party_id || userInfo?.party_id,
        },
        photoUri ? {photo: photoUri} : {},
      ).catch(() => {});

      // 3. Update account profile and persist to userInfo
      const accountId = userInfo?.account_id || userInfo?.id || userInfo?._id || userInfo?.party_id;
      const accountRes = await updateAccountProfile({
        account_id:      accountId,
        profile_name:    form.name.trim(),
        phonenumber:     form.phone.trim(),
        email:           form.email.trim(),
        liscence_number: form.license_number.trim() || undefined,
        tin_number:      form.tin_number.trim() || undefined,
        commission_rate: Number(form.commission_rate) || 10,
      }).catch(() => ({success: false}));

      // Persist broker-specific fields that updateAccountProfile doesn't handle
      // (license_number, tin_number, commission_rate) into local userInfo so they
      // appear immediately after save without needing a re-login.
      const brokerFields = {
        liscence_number:  form.license_number.trim() || userInfo?.liscence_number,
        license_number:   form.license_number.trim() || userInfo?.license_number,
        tin_number:       form.tin_number.trim() || userInfo?.tin_number,
        commission_rate:  Number(form.commission_rate) || userInfo?.commission_rate || 10,
        city:             form.city.trim() || userInfo?.city,
        region:           form.region.trim() || userInfo?.region,
        email:            form.email.trim() || userInfo?.email,
      };
      const mergedInfo = {...(userInfo || {}), ...brokerFields};
      setUserInfo(mergedInfo);
      try {
        await AsyncStorage.setItem('userInfo', JSON.stringify(mergedInfo));
      } catch (_) {}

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
            <Field label="Full Name *"  value={form.name}          onChange={v => set('name', v)}          placeholder="Your name" />
            <Field label="Phone"        value={form.phone}         onChange={v => set('phone', v)}         placeholder="+251XXXXXXXXX" keyboardType="phone-pad" autoCapitalize="none" />
            <Field label="Email"        value={form.email}         onChange={v => set('email', v)}         placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" />
            <Field label="City"         value={form.city}          onChange={v => set('city', v)}          placeholder="e.g. Addis Ababa" />
            <Field label="Region"       value={form.region}        onChange={v => set('region', v)}        placeholder="e.g. Amhara, Addis Ababa" />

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
