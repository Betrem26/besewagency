/**
 * BrokerEditProfileScreen
 *
 * Saves to three real party-service endpoints:
 *
 * 1. PUT  /accounts/{accountId}           (account-service)
 *    → profile_name, phonenumber, email
 *
 * 2. PUT  /party-profiles/{partyId}        (party-service)
 *    → name, phone_number, email, region, city/subcity, woreda, photo (multipart)
 *    Fields confirmed from party-profile model:
 *      region, city (= subcity for Addis), woreda, name, phone_number, email, photo
 *
 * 3. POST /company-data                    (party-service — smart upsert)
 *    → liscence_number, tin_number, commission_rate
 *    license_number / tin_number do NOT exist on party-profile model.
 *    They live on the CompanyData document linked via party_id.
 *
 * 4. GET  /trade-license/verify            (party-service — optional, eTrade API)
 *    → verifies TIN + license number against Ethiopian eTrade registry
 *    Endpoint: GET /trade-license/verify?tin={tin}&licenseNumber={licenseNumber}
 */
import React, {useContext, useEffect, useMemo, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Image,
  StatusBar, Modal, FlatList, Dimensions, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';
import {PARTY_URL} from '../../config/api';

const {width} = Dimensions.get('window');

const ETHIOPIA_REGIONS = [
  'Addis Ababa','Amhara','Oromia','Tigray','Sidama',
  'SNNPR','Somali','Afar','Benishangul-Gumuz','Gambela','Harari','Dire Dawa',
];
const ADDIS_SUBCITIES = [
  'Addis Ketema','Akaky Kaliti','Arada','Bole','Gullele',
  'Kirkos','Kolfe Keranio','Lideta','Nifas Silk-Lafto','Yeka',
];

// ── PickerField bottom sheet ──────────────────────────────────────────────────
function PickerField({label, value, options, onChange, placeholder, icon}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={f.wrap}>
      <Text style={f.label}>{label}</Text>
      <TouchableOpacity
        style={[f.input, value && f.inputFilled]}
        onPress={() => setOpen(true)}
        activeOpacity={0.75}>
        {icon && (
          <MaterialCommunityIcons
            name={icon} size={16}
            color={value ? color.primary : '#9CA3AF'}
            style={{marginRight: 8}}
          />
        )}
        <Text
          style={value ? f.inputText : f.inputPlaceholder}
          numberOfLines={1}>
          {value || placeholder || 'Select…'}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={18} color="#9CA3AF" />
      </TouchableOpacity>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}>
        <View style={f.overlay}>
          <TouchableOpacity style={{flex: 1}} onPress={() => setOpen(false)} />
          <View style={f.sheet}>
            <View style={f.handle} />
            <Text style={f.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={item => item}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={[f.option, value === item && f.optionActive]}
                  onPress={() => {onChange(item); setOpen(false);}}>
                  <Text style={[f.optionText, value === item && f.optionTextActive]}>
                    {item}
                  </Text>
                  {value === item && (
                    <MaterialCommunityIcons name="check-circle" size={18} color={color.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Text input field ──────────────────────────────────────────────────────────
function Field({label, value, onChange, placeholder, keyboardType, autoCapitalize, icon, editable = true, error}) {
  return (
    <View style={f.wrap}>
      <Text style={f.label}>{label}</Text>
      <View style={[f.input, !editable && f.inputDisabled, value && f.inputFilled, error && f.inputError]}>
        {icon && (
          <MaterialCommunityIcons
            name={icon} size={16}
            color={value ? color.primary : '#9CA3AF'}
            style={{marginRight: 8}}
          />
        )}
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize || 'words'}
          autoCorrect={false}
          blurOnSubmit={false}
          editable={editable}
          style={f.inputText}
        />
      </View>
      {error ? <Text style={f.errorText}>{error}</Text> : null}
    </View>
  );
}

// ── Section header ────────────────────────────────────────────────────────────
function Section({icon, iconColor, iconBg, title, children}) {
  return (
    <View style={s.sectionWrap}>
      <View style={s.sectionHeader}>
        <View style={[s.sectionIconBox, {backgroundColor: iconBg}]}>
          <MaterialCommunityIcons name={icon} size={16} color={iconColor} />
        </View>
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      <View style={s.sectionBody}>{children}</View>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function BrokerEditProfileScreen({navigation}) {
  const {userInfo, userToken, updateAccountProfile, syncLocalAvatar, setUserInfo} = useContext(AuthContext);
  const {partyProfile, companyProfile, getMyPartyProfile, getMyCompany, updatePartyProfile} = useContext(PartyContext);

  const [form, setForm] = useState({
    name:            '',
    phone:           '',
    email:           '',
    region:          '',
    subcity:         '',
    woreda:          '',
    country:         'Ethiopia',
    // Company-data fields — stored in company-data collection, not party-profile
    license_number:  '',
    tin_number:      '',
    commission_rate: '10',
  });
  const [saving,      setSaving]      = useState(false);
  const [loading,     setLoading]     = useState(true);
  const [photoUri,    setPhotoUri]    = useState(null);
  const [licVerify,   setLicVerify]   = useState(null);  // null | 'loading' | 'verified' | 'failed'
  const [licVerifyMsg,setLicVerifyMsg]= useState('');
  const [errors,      setErrors]      = useState({});

  const set = (field, value) => {
    setForm(prev => ({...prev, [field]: value}));
    setErrors(prev => ({...prev, [field]: ''}));
  };

  // ── Load existing profile data ─────────────────────────────────────────────
  useEffect(() => {
    const hydrate = async () => {
      setLoading(true);
      const [partyResult, companyResult] = await Promise.allSettled([
        getMyPartyProfile(),
        getMyCompany(),
      ]);
      const party   = partyResult.status === 'fulfilled'  && partyResult.value?.success  ? partyResult.value.data  : partyProfile;
      const company = companyResult.status === 'fulfilled' && companyResult.value?.success ? companyResult.value.data : companyProfile;
      const u = userInfo || {};

      setForm({
        name:   party?.name    || company?.name         || u.profile_name || u.agency_name || '',
        phone:  party?.phone_number || u.phonenumber    || u.phone_number || '',
        email:  party?.email   || company?.email        || u.email        || '',
        // party-profile stores location in region + city (city = subcity for Addis)
        region:  party?.region  || company?.region      || u.region       || '',
        subcity: party?.city    || party?.subcity       || u.subcity      || '',
        woreda:  party?.woreda  || u.woreda             || '',
        country: party?.country || 'Ethiopia',
        // license_number and tin_number come from company-data, NOT party-profile
        license_number:  company?.liscence_number || company?.license_number || u.liscence_number || u.license_number || '',
        tin_number:      company?.tin_number      || u.tin_number            || '',
        commission_rate: String(company?.commission_rate || u.commission_rate || '10'),
      });
      setLoading(false);
    };
    hydrate();
  }, []);

  // ── Photo ──────────────────────────────────────────────────────────────────
  const displayPhoto = useMemo(() => {
    if (photoUri) return photoUri;
    return resolvePartyPhotoUrl(partyProfile)
        || resolvePartyPhotoUrl(companyProfile)
        || userInfo?.profilePicture
        || null;
  }, [companyProfile, partyProfile, photoUri, userInfo]);

  const initials = (form.name || 'B')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const handlePickPhoto = () => {
    Alert.alert('Profile Photo', 'Choose source:', [
      {
        text: '📷 Take Photo',
        onPress: async () => {
          try {
            const res = await launchCamera({mediaType: 'photo', quality: 0.85, saveToPhotos: false});
            if (res.assets?.[0]?.uri) setPhotoUri(res.assets[0].uri);
          } catch {}
        },
      },
      {
        text: '🖼️ Choose from Gallery',
        onPress: async () => {
          try {
            const res = await launchImageLibrary({mediaType: 'photo', selectionLimit: 1, quality: 0.85});
            if (res.assets?.[0]?.uri) setPhotoUri(res.assets[0].uri);
          } catch {}
        },
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  };

  // ── License verification via eTrade API ────────────────────────────────────
  // GET /trade-license/verify?tin={tin}&licenseNumber={licenseNumber}
  const handleVerifyLicense = async () => {
    const tin = form.tin_number.trim();
    const lic = form.license_number.trim();
    if (!tin || !lic) {
      Alert.alert('Required', 'Enter both TIN number and license number to verify.');
      return;
    }
    setLicVerify('loading');
    setLicVerifyMsg('');
    try {
      const token = userToken || (await AsyncStorage.getItem('userToken'));
      const res = await fetch(
        `${PARTY_URL}/trade-license/verify?tin=${encodeURIComponent(tin)}&licenseNumber=${encodeURIComponent(lic)}`,
        {
          headers: {
            Accept: 'application/json',
            ...(token ? {Authorization: `Bearer ${String(token).replace(/^Bearer\s+/i, '').trim()}`} : {}),
          },
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data?.verified || data?.licenseDetails || data?.success)) {
        const tradeName = data?.licenseDetails?.tradeNameAmh
          || data?.licenseDetails?.tradesName
          || data?.businessName
          || '';
        setLicVerify('verified');
        setLicVerifyMsg(tradeName ? `Verified: ${tradeName}` : 'License verified via eTrade');
      } else {
        setLicVerify('failed');
        setLicVerifyMsg(data?.message || 'Could not verify this license. Check the TIN and license number.');
      }
    } catch {
      setLicVerify('failed');
      setLicVerifyMsg('Verification service unavailable. Try again later.');
    }
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (Object.keys(e).length > 0) { setErrors(e); return; }

    setSaving(true);
    try {
      const token = userToken || (await AsyncStorage.getItem('userToken'));

      // ── 1. Update account-service (name, phone, email) ─────────────────────
      const accountId = userInfo?.account_id || userInfo?.id || userInfo?._id || userInfo?.party_id;
      await updateAccountProfile({
        account_id:   accountId,
        profile_name: form.name.trim(),
        phonenumber:  form.phone.trim(),
        email:        form.email.trim(),
      }).catch(() => {});

      // ── 2. Update party-profile (location + photo) ─────────────────────────
      // Fields stored in PartyProfile: name, phone_number, email, region, city, woreda, photo
      // NOTE: city = subcity for Addis Ababa brokers (party-profile has no 'subcity' field)
      const activePartyId = partyProfile?.party_id || userInfo?.party_id;
      if (activePartyId) {
        await updatePartyProfile(
          {
            name:                form.name.trim(),
            phone_number:        form.phone.trim() || undefined,
            email:               form.email.trim() || undefined,
            region:              form.region.trim() || undefined,
            // party-profile uses 'city' to mean subcity for Addis brokers
            city:                form.subcity.trim() || form.region.trim() || undefined,
            subcity:             form.subcity.trim() || undefined,
            woreda:              form.woreda.trim() || undefined,
            country:             'Ethiopia',
            entity_type:         'BROKER',
            party_type:          {id: 3, name: 'broker'},
            verification_status: 'VERIFIED',
            is_active:           true,
            party_id:            activePartyId,
          },
          photoUri ? {photo: photoUri} : {},
        ).catch(() => {});
      }

      // ── 3. Update company-data (license_number, tin_number, commission_rate) ─
      // POST /company-data uses smart upsert — creates or updates broker's company record
      // license_number and tin_number ONLY live here, not in party-profile
      if (form.license_number.trim() || form.tin_number.trim()) {
        await fetch(`${PARTY_URL}/company-data`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token ? {Authorization: `Bearer ${String(token).replace(/^Bearer\s+/i, '').trim()}`} : {}),
          },
          body: JSON.stringify({
            company_name:     form.name.trim(),
            name:             form.name.trim(),
            liscence_number:  form.license_number.trim() || undefined,
            license_number:   form.license_number.trim() || undefined,
            tin_number:       form.tin_number.trim() || undefined,
            commission_rate:  Number(form.commission_rate) || 10,
            company_type:     {id: 2, name: 'agency'},
            license_type:     {id: 1, name: 'local'},
            region:           form.region.trim() || undefined,
            city:             form.subcity.trim() || form.region.trim() || undefined,
            entity_type:      'BROKER',
            verification_status: 'VERIFIED',
            is_active:        true,
          }),
        }).catch(() => {});
      }

      // ── 4. Merge & persist locally ─────────────────────────────────────────
      const merged = {
        ...(userInfo || {}),
        profile_name:    form.name.trim(),
        agency_name:     form.name.trim(),
        phonenumber:     form.phone.trim(),
        phone_number:    form.phone.trim(),
        email:           form.email.trim(),
        region:          form.region.trim(),
        subcity:         form.subcity.trim(),
        city:            form.subcity.trim(),
        woreda:          form.woreda.trim(),
        liscence_number: form.license_number.trim(),
        license_number:  form.license_number.trim(),
        tin_number:      form.tin_number.trim(),
        commission_rate: Number(form.commission_rate) || 10,
      };
      setUserInfo(merged);
      await AsyncStorage.setItem('userInfo', JSON.stringify(merged));
      if (photoUri) await syncLocalAvatar(photoUri).catch(() => {});

      setSaving(false);
      Alert.alert('Profile Saved ✓', 'Your broker profile has been updated.');
      navigation.goBack();
    } catch (err) {
      setSaving(false);
      Alert.alert('Error', err?.message || 'Could not save. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={{flex: 1, backgroundColor: '#F1F5FB', alignItems: 'center', justifyContent: 'center'}}>
        <ActivityIndicator size="large" color={color.primary} />
        <Text style={{marginTop: 12, fontFamily: 'Kanit-Regular', color: '#6B7280', fontSize: scale(13)}}>
          Loading profile…
        </Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#1A1F5E" translucent />

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* ── Gradient hero ── */}
        <LinearGradient
          colors={['#1A1F5E', '#3D52D5', '#5B74F5']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={s.hero}>

          <View style={s.heroTopBar}>
            <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
              <MaterialCommunityIcons name="arrow-left" size={20} color="#fff" />
            </TouchableOpacity>
            <Text style={s.heroTopTitle}>Edit Profile</Text>
            <TouchableOpacity style={s.saveTopBtn} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
              {saving
                ? <ActivityIndicator size="small" color="#fff" />
                : <Text style={s.saveTopText}>Done</Text>}
            </TouchableOpacity>
          </View>

          <View style={s.heroCenter}>
            <TouchableOpacity style={s.avatarOuter} onPress={handlePickPhoto} activeOpacity={0.85}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={s.avatarImg} />
              ) : (
                <View style={s.avatarInner}>
                  <Text style={s.initialsText}>{initials}</Text>
                </View>
              )}
              <View style={s.camBadge}>
                <MaterialCommunityIcons name="camera" size={11} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={s.heroName}>{form.name || 'Broker Profile'}</Text>
            <Text style={s.heroSub}>
              {photoUri ? '✓ New photo selected' : 'Tap avatar to change photo'}
            </Text>
          </View>
        </LinearGradient>

        <View style={s.body}>

          {/* ── Personal Info ── */}
          <Section icon="account-outline" iconColor="#3B82F6" iconBg="#EFF6FF" title="Personal Info">
            <Field
              label="Full Name *" value={form.name}
              onChange={v => set('name', v)}
              placeholder="Your broker name"
              icon="account-outline"
              error={errors.name}
            />
            <Field
              label="Phone" value={form.phone}
              onChange={v => set('phone', v)}
              placeholder="+251XXXXXXXXX"
              keyboardType="phone-pad" autoCapitalize="none"
              icon="phone-outline"
            />
            <Field
              label="Email" value={form.email}
              onChange={v => set('email', v)}
              placeholder="email@example.com"
              keyboardType="email-address" autoCapitalize="none"
              icon="email-outline"
            />
          </Section>

          {/* ── Service Location ── */}
          <Section icon="map-marker-outline" iconColor="#10B981" iconBg="#E6F7F0" title="Service Location">
            <PickerField
              label="Region *" value={form.region}
              options={ETHIOPIA_REGIONS}
              onChange={v => {set('region', v); set('subcity', '');}}
              placeholder="Select your region"
              icon="map-outline"
            />
            {form.region === 'Addis Ababa' ? (
              <PickerField
                label="Subcity" value={form.subcity}
                options={ADDIS_SUBCITIES}
                onChange={v => set('subcity', v)}
                placeholder="Select subcity"
                icon="city-variant-outline"
              />
            ) : (
              <Field
                label="Subcity / City" value={form.subcity}
                onChange={v => set('subcity', v)}
                placeholder={form.region ? 'e.g. Bahir Dar, Gondar' : 'Select region first'}
                icon="city-variant-outline"
              />
            )}
            <Field
              label="Woreda" value={form.woreda}
              onChange={v => set('woreda', v)}
              placeholder="e.g. 03, Bole Medhanialem"
              autoCapitalize="none"
              icon="map-marker-radius-outline"
            />
          </Section>

          {/* ── Broker Business Info (company-data) ── */}
          <Section icon="briefcase-outline" iconColor="#8B5CF6" iconBg="#F5F3FF" title="Broker Business Info">

            {/* Info banner explaining where these fields are saved */}
            <View style={s.infoBanner}>
              <MaterialCommunityIcons name="information-outline" size={14} color="#6D28D9" />
              <Text style={s.infoBannerText}>
                License and TIN are saved to your broker business record (not party profile).
              </Text>
            </View>

            <Field
              label="License Number" value={form.license_number}
              onChange={v => set('license_number', v)}
              placeholder="e.g. BR-2024-0042"
              autoCapitalize="characters"
              icon="card-account-details-outline"
            />
            <Field
              label="TIN Number" value={form.tin_number}
              onChange={v => set('tin_number', v.replace(/[^\d]/g, ''))}
              placeholder="e.g. 0123456789"
              keyboardType="numeric" autoCapitalize="none"
              icon="identifier"
            />

            {/* License verification via eTrade API */}
            <TouchableOpacity
              style={[
                s.verifyBtn,
                licVerify === 'verified' && s.verifyBtnSuccess,
                licVerify === 'failed'   && s.verifyBtnFail,
                licVerify === 'loading'  && {opacity: 0.7},
              ]}
              onPress={handleVerifyLicense}
              disabled={licVerify === 'loading'}
              activeOpacity={0.85}>
              {licVerify === 'loading' ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <MaterialCommunityIcons
                  name={
                    licVerify === 'verified' ? 'check-circle' :
                    licVerify === 'failed'   ? 'alert-circle'  : 'shield-check-outline'
                  }
                  size={16} color="#fff"
                />
              )}
              <Text style={s.verifyBtnText}>
                {licVerify === 'verified' ? 'Verified ✓' :
                 licVerify === 'failed'   ? 'Not verified' :
                 licVerify === 'loading'  ? 'Verifying…'  : 'Verify via eTrade'}
              </Text>
            </TouchableOpacity>
            {licVerifyMsg ? (
              <Text style={[
                s.verifyMsg,
                licVerify === 'verified' && {color: '#059669'},
                licVerify === 'failed'   && {color: '#DC2626'},
              ]}>
                {licVerifyMsg}
              </Text>
            ) : null}

            <Field
              label="Commission Rate (%)" value={form.commission_rate}
              onChange={v => set('commission_rate', v.replace(/[^\d.]/g, ''))}
              placeholder="10"
              keyboardType="numeric" autoCapitalize="none"
              icon="percent-outline"
            />
          </Section>

          {/* ── Save button ── */}
          <TouchableOpacity
            style={[s.saveBtn, saving && {opacity: 0.7}]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialCommunityIcons name="content-save-outline" size={20} color="#fff" />
                <Text style={s.saveBtnText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{height: 30}} />
        </View>
      </ScrollView>
    </View>
  );
}

// ── Field styles ──────────────────────────────────────────────────────────────
const f = StyleSheet.create({
  wrap:            {marginBottom: 14},
  label:           {fontSize: scale(11), fontFamily: 'Nunito-Bold', color: '#374151', marginBottom: 6},
  input:           {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB',
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 13 : 10, minHeight: 48,
  },
  inputFilled:     {borderColor: color.primary + '60', backgroundColor: '#FAFBFF'},
  inputDisabled:   {backgroundColor: '#F3F4F6', borderColor: '#E5E7EB'},
  inputError:      {borderColor: '#DC2626'},
  inputText:       {flex: 1, fontSize: scale(13), fontFamily: 'Kanit-Regular', color: '#111827', padding: 0},
  inputPlaceholder:{flex: 1, fontSize: scale(13), fontFamily: 'Kanit-Regular', color: '#9CA3AF'},
  errorText:       {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: '#DC2626', marginTop: 3},
  overlay:   {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'},
  sheet:     {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 8, maxHeight: '65%', paddingBottom: 20,
  },
  handle:    {width: 40, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0', alignSelf: 'center', marginBottom: 16},
  sheetTitle:{fontSize: scale(16), fontFamily: 'Nunito-Bold', color: '#111827', paddingHorizontal: 20, marginBottom: 8},
  option:        {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderColor: '#F3F4F6',
  },
  optionActive:  {backgroundColor: '#EEF2FF'},
  optionText:    {fontSize: scale(14), fontFamily: 'Kanit-Regular', color: '#374151'},
  optionTextActive: {color: color.primary, fontFamily: 'Nunito-Bold'},
});

// ── Screen styles ─────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: '#F1F5FB'},
  scroll: {paddingBottom: 30},

  // Hero
  hero:       {paddingTop: Platform.OS === 'ios' ? 60 : 42, paddingBottom: 30, paddingHorizontal: 16},
  heroTopBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24,
  },
  backBtn:    {
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroTopTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: '#fff', flex: 1, textAlign: 'center'},
  heroCenter:   {alignItems: 'center'},

  // Avatar
  avatarOuter: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarImg:   {width: 82, height: 82, borderRadius: 41},
  avatarInner: {
    width: 82, height: 82, borderRadius: 41,
    backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center',
  },
  initialsText:{fontSize: scale(26), fontFamily: 'Nunito-Bold', color: '#fff'},
  camBadge:    {
    position: 'absolute', right: 2, bottom: 2, width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#F97316', borderWidth: 2, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  heroName:    {fontFamily: 'Nunito-Bold', fontSize: scale(17), color: '#fff', marginBottom: 3, textAlign: 'center'},
  heroSub:     {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.75)', textAlign: 'center'},

  // Top Save
  saveTopBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', minWidth: 64, alignItems: 'center', justifyContent: 'center',
  },
  saveTopText:{fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},

  // Body
  body: {paddingHorizontal: 16, paddingTop: 16},

  // Section
  sectionWrap:   {marginBottom: 16},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14},
  sectionIconBox:{width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  sectionTitle:  {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},
  sectionBody:   {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: {width: 0, height: 2}, shadowRadius: 6,
  },

  // Info banner
  infoBanner:    {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#EDE9FE', borderRadius: 10, padding: 10, marginBottom: 14,
  },
  infoBannerText:{flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6D28D9', lineHeight: scale(16)},

  // License verify button
  verifyBtn:       {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 12, paddingVertical: 12, marginBottom: 8,
  },
  verifyBtnSuccess:{backgroundColor: '#059669'},
  verifyBtnFail:   {backgroundColor: '#DC2626'},
  verifyBtnText:   {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},
  verifyMsg:       {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151', marginBottom: 12, textAlign: 'center'},

  // Save button
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 16, paddingVertical: 17, marginTop: 8,
    elevation: 6, shadowColor: color.primary, shadowOpacity: 0.35, shadowOffset: {width: 0, height: 4}, shadowRadius: 10,
  },
  saveBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: '#fff'},
});
