/**
 * EditPersonal — Agent/Broker edit personal profile
 * Calls:
 *   PUT /accounts/{id}           via AuthContext.updateAccountProfile
 *   PUT /party-profiles/{partyId} via PartyContext.updatePartyProfile
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, StatusBar, Platform,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';
import {color} from '../../../styles/Styles';

const ETHIOPIA_REGIONS = [
  'Addis Ababa','Amhara','Oromia','Tigray','Sidama',
  'SNNPR','Somali','Afar','Benishangul-Gumuz','Gambela','Harari','Dire Dawa',
];

function Field({label, value, onChange, placeholder, keyboardType, autoCapitalize, editable = true}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[s.input, !editable && s.inputDisabled]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize || 'words'}
        autoCorrect={false}
        editable={editable}
      />
    </View>
  );
}

export default function EditPersonal({navigation}) {
  const {userInfo, updateAccountProfile, setUserInfo} = useContext(AuthContext);
  const {partyProfile, getMyPartyProfile, updatePartyProfile} = useContext(PartyContext);

  const [form, setForm] = useState({
    name:    '',
    phone:   '',
    email:   '',
    region:  '',
    subcity: '',
    woreda:  '',
  });
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  const set = (k, v) => setForm(p => ({...p, [k]: v}));

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const result = await getMyPartyProfile();
      const party  = result?.success ? result.data : partyProfile;
      const u = userInfo || {};
      setForm({
        name:    party?.name    || u.profile_name   || u.agency_name  || '',
        phone:   party?.phone_number || u.phonenumber || u.phone_number || '',
        email:   party?.email   || u.email           || '',
        region:  party?.region  || u.region          || '',
        subcity: party?.subcity || party?.city       || u.subcity      || '',
        woreda:  party?.woreda  || u.woreda          || '',
      });
      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }
    setSaving(true);
    try {
      // ── 1. Update account (name, phone, email) ──────────────────────────────
      const accountId = userInfo?.account_id || userInfo?.id || userInfo?._id || userInfo?.party_id;
      await updateAccountProfile({
        account_id:   accountId,
        profile_name: form.name.trim(),
        phonenumber:  form.phone.trim(),
        email:        form.email.trim(),
      }).catch(() => {});

      // ── 2. Update party profile (location fields) ───────────────────────────
      const activePartyId = partyProfile?.party_id || userInfo?.party_id;
      if (activePartyId) {
        await updatePartyProfile({
          name:         form.name.trim(),
          phone_number: form.phone.trim()   || undefined,
          region:       form.region.trim()  || undefined,
          subcity:      form.subcity.trim() || undefined,
          city:         form.subcity.trim() || form.region.trim() || undefined,
          woreda:       form.woreda.trim()  || undefined,
          party_id:     activePartyId,
        }).catch(() => {});
      }

      // ── 3. Update local state ───────────────────────────────────────────────
      setUserInfo(prev => ({
        ...(prev || {}),
        profile_name: form.name.trim(),
        agency_name:  form.name.trim(),
        phonenumber:  form.phone.trim(),
        phone_number: form.phone.trim(),
        email:        form.email.trim(),
        region:       form.region.trim(),
        subcity:      form.subcity.trim(),
        city:         form.subcity.trim(),
        woreda:       form.woreda.trim(),
      }));

      Alert.alert('Saved ✓', 'Your profile has been updated.', [
        {text: 'OK', onPress: () => navigation.goBack()},
      ]);
    } catch (e) {
      Alert.alert('Error', e?.message || 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator size="large" color={color.primary} />
        <Text style={s.loadingText}>Loading profile…</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={color.textBlack} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Edit Personal Info</Text>
        <TouchableOpacity style={s.doneBtn} onPress={handleSave} disabled={saving}>
          {saving
            ? <ActivityIndicator size="small" color={color.primary} />
            : <Text style={s.doneBtnText}>Save</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        <View style={s.card}>
          <Text style={s.cardTitle}>Personal Details</Text>
          <Field label="Full Name *"  value={form.name}    onChange={v => set('name', v)}    placeholder="Your full name" />
          <Field label="Phone"        value={form.phone}   onChange={v => set('phone', v)}   placeholder="+251XXXXXXXXX" keyboardType="phone-pad" autoCapitalize="none" />
          <Field label="Email"        value={form.email}   onChange={v => set('email', v)}   placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" />
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Location</Text>
          <Field label="Region"   value={form.region}  onChange={v => set('region', v)}  placeholder="e.g. Addis Ababa" />
          <Field label="Subcity / City" value={form.subcity} onChange={v => set('subcity', v)} placeholder="e.g. Bole" />
          <Field label="Woreda"   value={form.woreda}  onChange={v => set('woreda', v)}  placeholder="e.g. 03" autoCapitalize="none" />
        </View>

        <TouchableOpacity
          style={[s.saveBtn, saving && {opacity: 0.7}]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <>
                <MaterialCommunityIcons name="content-save-outline" size={18} color="#fff" />
                <Text style={s.saveBtnText}>Save Changes</Text>
              </>}
        </TouchableOpacity>

        <View style={{height: 32}} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:        {flex: 1, backgroundColor: '#F1F5FB'},
  centered:    {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5FB'},
  loadingText: {marginTop: 12, fontFamily: 'Kanit-Regular', color: color.textGray, fontSize: scale(13)},

  header:      {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingTop: Platform.OS === 'ios' ? 52 : 14, paddingBottom: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  backBtn:     {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},
  headerTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(16), color: color.textBlack, flex: 1, textAlign: 'center'},
  doneBtn:     {minWidth: 52, alignItems: 'flex-end', justifyContent: 'center'},
  doneBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: color.primary},

  scroll:      {padding: 16, paddingBottom: 40},

  card:        {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    marginBottom: 14, elevation: 2,
    shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: {width: 0, height: 2}, shadowRadius: 6,
  },
  cardTitle:   {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: color.textBlack, marginBottom: 14},

  field:       {marginBottom: 14},
  label:       {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#374151', marginBottom: 6},
  input:       {
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 13 : 10,
    fontFamily: 'Kanit-Regular', fontSize: scale(13), color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  inputDisabled: {backgroundColor: '#F3F4F6', borderColor: '#E5E7EB'},

  saveBtn:     {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: color.primary, borderRadius: 16, paddingVertical: 16, marginTop: 4,
    elevation: 6, shadowColor: color.primary, shadowOpacity: 0.3,
    shadowOffset: {width: 0, height: 4}, shadowRadius: 10,
  },
  saveBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#fff'},
});
