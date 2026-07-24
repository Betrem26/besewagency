import React, {useContext, useEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext, resolvePartyPhotoUrl} from '../../Hooks/useContext/PartyContext';

export default function BrokerEditProfileScreen({navigation}) {
  const {userInfo, userToken, updateAccountProfile, syncLocalAvatar} = useContext(AuthContext);
  const {
    partyProfile,
    companyProfile,
    getMyPartyProfile,
    getMyCompany,
    updatePartyProfile,
    simpleRegister,
  } = useContext(PartyContext);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    region: '',
    country: 'Ethiopia',
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [photoUri, setPhotoUri] = useState(null);

  useEffect(() => {
    const hydrate = async () => {
      setLoading(true);
      await Promise.allSettled([getMyPartyProfile(), getMyCompany()]);
      setForm({
        name: partyProfile?.name || companyProfile?.name || userInfo?.profile_name || userInfo?.agency_name || 'Broker',
        phone: partyProfile?.phone_number || userInfo?.phonenumber || userInfo?.phone_number || '',
        email: partyProfile?.email || companyProfile?.email || userInfo?.email || '',
        city: partyProfile?.city || companyProfile?.city || '',
        region: partyProfile?.region || companyProfile?.region || '',
        country: partyProfile?.country || 'Ethiopia',
      });
      setLoading(false);
    };

    hydrate();
  }, [companyProfile, getMyCompany, getMyPartyProfile, partyProfile, userInfo]);

  const displayPhoto = useMemo(() => {
    if (photoUri) return photoUri;
    if (partyProfile?._localPhoto) return partyProfile._localPhoto;
    return resolvePartyPhotoUrl(partyProfile) || resolvePartyPhotoUrl(companyProfile) || userInfo?.profilePicture || userInfo?.avatar || null;
  }, [companyProfile, partyProfile, photoUri, userInfo]);

  const handleChange = (field, value) => {
    setForm(prev => ({...prev, [field]: value}));
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Please enter your broker name.');
      return;
    }

    setSaving(true);
    let partyOk = true;
    let partyMsg = '';

    if (userToken) {
      if (!partyProfile?.party_id && !userInfo?.party_id) {
        const created = await simpleRegister({
          name: form.name.trim(),
          email: form.email.trim() || undefined,
          phone_number: form.phone.trim() || undefined,
          party_type: {id: 2, name: 'Broker'},
          country: form.country || 'Ethiopia',
          created_by: '_self',
        });
        if (!created.success) {
          partyOk = false;
          partyMsg = created.message || 'Could not create broker profile';
        }
      }

      if (partyOk) {
        const updated = await updatePartyProfile(
          {
            name: form.name.trim(),
            phone_number: form.phone.trim() || undefined,
            country: form.country || 'Ethiopia',
            city: form.city.trim() || undefined,
            region: form.region.trim() || undefined,
            party_id: partyProfile?.party_id || userInfo?.party_id,
          },
          photoUri ? {photo: photoUri} : {},
        );
        if (!updated.success) {
          partyOk = false;
          partyMsg = updated.message || 'Broker profile update failed';
        } else {
          const url = updated.data?.photo_url || resolvePartyPhotoUrl(updated.data) || photoUri || null;
          if (url) await syncLocalAvatar(url);
        }
      }

      const accountId = userInfo?.account_id || userInfo?.id || userInfo?._id || userInfo?.party_id;
      const accountRes = await updateAccountProfile({
        account_id: accountId,
        profile_name: form.name.trim(),
        phonenumber: form.phone.trim(),
        email: form.email.trim(),
      });
      if (!accountRes.success) {
        partyOk = false;
        partyMsg = accountRes.message || partyMsg || 'Account update failed';
      }
    } else {
      const next = {
        ...(userInfo || {}),
        profile_name: form.name.trim(),
        agency_name: form.name.trim(),
        phone_number: form.phone.trim(),
        phonenumber: form.phone.trim(),
        email: form.email.trim(),
        region: form.region,
        city: form.city,
        profilePicture: photoUri || userInfo?.profilePicture,
        avatar: photoUri || userInfo?.avatar,
      };
      if (photoUri) await syncLocalAvatar(photoUri);
      setPhotoUri(null);
    }

    setSaving(false);
    Alert.alert(
      partyOk ? 'Profile saved' : 'Profile update issue',
      partyOk
        ? 'Your broker profile has been updated.'
        : partyMsg || 'Please try again in a moment.',
    );
    if (partyOk) navigation.goBack();
  };

  return (
    <View style={styles.root}>
      <TransparentNav back title="edit_profile" />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={color.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.avatarWrap}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <MaterialCommunityIcons name="briefcase-account" size={48} color={color.primary} />
                </View>
              )}
            </View>
            <Text style={[textStyles.text_Bold, styles.title]}>Broker profile</Text>
            <Text style={[textStyles.text_regular_gray, styles.subtitle]}>Update your display details</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Broker name</Text>
              <TextInput
                value={form.name}
                onChangeText={value => handleChange('name', value)}
                placeholder="Broker name"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Phone</Text>
              <TextInput
                value={form.phone}
                onChangeText={value => handleChange('phone', value)}
                placeholder="Phone number"
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={form.email}
                onChangeText={value => handleChange('email', value)}
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>City</Text>
              <TextInput
                value={form.city}
                onChangeText={value => handleChange('city', value)}
                placeholder="City"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Region</Text>
              <TextInput
                value={form.region}
                onChangeText={value => handleChange('region', value)}
                placeholder="Region"
                style={styles.input}
              />
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialCommunityIcons name="content-save-outline" size={18} color="#fff" />
                  <Text style={styles.saveText}>Save profile</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F4F6FB'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  scroll: {padding: 16, paddingBottom: 40},
  card: {backgroundColor: '#fff', borderRadius: 16, padding: 18, elevation: 2},
  avatarWrap: {alignItems: 'center', marginBottom: 10},
  avatar: {width: 90, height: 90, borderRadius: 45},
  avatarFallback: {width: 90, height: 90, borderRadius: 45, backgroundColor: '#EAF2FF', alignItems: 'center', justifyContent: 'center'},
  title: {fontSize: scale(18), textAlign: 'center'},
  subtitle: {fontSize: scale(12), textAlign: 'center', marginBottom: 16},
  fieldGroup: {marginBottom: 12},
  label: {fontSize: scale(12), color: '#374151', marginBottom: 6, fontFamily: 'Nunito-Bold'},
  input: {borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: scale(13), backgroundColor: '#F9FAFB'},
  saveBtn: {marginTop: 10, backgroundColor: color.primary, borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  saveText: {color: '#fff', fontSize: scale(14), fontFamily: 'Nunito-Bold'},
});
