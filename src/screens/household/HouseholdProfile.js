/**
 * HouseholdProfile — full profile setup
 * Photo → Party Service multipart `photo`
 * Name/phone/email → Account + Party APIs
 */
import React, {useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  TextInput, Image, ActivityIndicator, StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {launchImageLibrary} from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {color} from '../../styles/Styles';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import PhoneOtpVerify from '../../components/auth/PhoneOtpVerify';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../Hooks/useContext/PartyContext';
import {ADDIS_SUBCITIES} from '../../Hooks/useContext/JobRequestContext';

const LOCAL_PHOTO_KEY = 'household_local_photo';

export default function HouseholdProfile({navigation}) {
  const {
    userInfo,
    setUserInfo,
    logout,
    updateAccountProfile,
    syncLocalAvatar,
    userToken,
  } = useContext(AuthContext);
  const {
    partyProfile,
    getMyPartyProfile,
    updatePartyProfile,
    simpleRegister,
    isLoading: partyLoading,
  } = useContext(PartyContext);

  const [form, setForm] = useState({
    name: '',
    last_name: '',
    phone: '',
    email: '',
    region: 'Addis Ababa',
    city: '',
    subcity: '',
    woreda: '',
    country: 'Ethiopia',
  });
  const [photoUri, setPhotoUri] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({
    visible: false,
    fail: false,
    title: '',
    message: '',
  });

  const displayPhoto = useMemo(() => {
    if (photoUri) return photoUri;
    if (partyProfile?._localPhoto) return partyProfile._localPhoto;
    if (partyProfile?.photo_url) return partyProfile.photo_url;
    const fromParty = resolvePartyPhotoUrl(partyProfile);
    if (fromParty) return fromParty;
    return userInfo?.profilePicture || userInfo?.avatar || null;
  }, [photoUri, partyProfile, userInfo]);

  const hydrate = useCallback(async () => {
    setLoading(true);
    const localPhoto = await AsyncStorage.getItem(LOCAL_PHOTO_KEY).catch(() => null);
    if (localPhoto) setPhotoUri(localPhoto);

    let party = partyProfile;
    if (userToken) {
      const res = await getMyPartyProfile();
      if (res.success) party = res.data;
    }

    setForm({
      name:
        party?.name ||
        userInfo?.profile_name ||
        userInfo?.agency_name ||
        'Demo Household',
      last_name: party?.last_name || userInfo?.last_name || '',
      phone:
        party?.phone_number ||
        userInfo?.phone_number ||
        userInfo?.phonenumber ||
        '',
      email: party?.email || userInfo?.email || '',
      region: party?.region || userInfo?.region || 'Addis Ababa',
      city: party?.city || userInfo?.city || '',
      subcity: party?.subcity || userInfo?.subcity || '',
      woreda: party?.woreda || userInfo?.woreda || '',
      country: party?.country || 'Ethiopia',
    });
    setLoading(false);
  }, [getMyPartyProfile, partyProfile, userInfo, userToken]);

  useEffect(() => {
    hydrate();
  }, []);

  const pickPhoto = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.85,
      });
      if (result.didCancel || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
        Alert.alert('File too large', 'Please choose an image under 10MB.');
        return;
      }
      setPhotoUri(asset.uri);
      await AsyncStorage.setItem(LOCAL_PHOTO_KEY, asset.uri).catch(() => {});
      await syncLocalAvatar(asset.uri);
      setUserInfo?.(prev => ({
        ...(prev || userInfo || {}),
        profilePicture: asset.uri,
        avatar: asset.uri,
      }));
    } catch (e) {
      Alert.alert('Photo', 'Could not open gallery.');
    }
  };

  const setField = (key, value) => setForm(prev => ({...prev, [key]: value}));

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Please enter your household name.');
      return;
    }
    setSaving(true);

    const partyPayload = {
      name: form.name.trim(),
      last_name: form.last_name.trim() || undefined,
      phone_number: form.phone.trim() || undefined,
      country: form.country || 'Ethiopia',
      city: form.city.trim() || form.subcity.trim() || undefined,
      region: form.region.trim() || undefined,
      party_type: {id: 1, name: 'Individual'},
    };

    let partyOk = true;
    let partyMsg = '';

    if (userToken) {
      // Ensure party profile exists
      if (!partyProfile?.party_id && !userInfo?.party_id) {
        const created = await simpleRegister({
          name: form.name.trim(),
          last_name: form.last_name.trim() || undefined,
          email: form.email.trim() || undefined,
          phone_number: form.phone.trim() || undefined,
          party_type: {id: 1, name: 'Individual'},
          country: 'Ethiopia',
          created_by: '_self',
          ...(userInfo?.party_id ? {party_id: userInfo.party_id} : {}),
        });
        if (!created.success) {
          partyOk = false;
          partyMsg = created.message || 'Could not create party profile';
        }
      }

      if (partyOk) {
        const files = photoUri ? {photo: photoUri} : {};
        const updated = await updatePartyProfile(
          {
            ...partyPayload,
            party_id: partyProfile?.party_id || userInfo?.party_id,
          },
          files,
        );
        if (!updated.success) {
          partyOk = false;
          partyMsg = updated.message || 'Party update failed';
        } else {
          const url =
            updated.data?.photo_url ||
            resolvePartyPhotoUrl(updated.data) ||
            photoUri ||
            null;
          if (url) await syncLocalAvatar(url);
        }
      }

      // Account display name / contact (best-effort)
      const accountRes = await updateAccountProfile({
        account_id: userInfo?.account_id,
        profile_name: form.name.trim(),
        phonenumber: form.phone.trim(),
        email: form.email.trim(),
      });
      if (!accountRes.success && !partyOk) {
        // both failed — still persist local for demo UX
        await AsyncStorage.setItem(
          'household_profile_draft',
          JSON.stringify({...form, photoUri}),
        ).catch(() => {});
      }
    } else {
      // Demo / offline: local persist
      await AsyncStorage.setItem(
        'household_profile_draft',
        JSON.stringify({...form, photoUri}),
      ).catch(() => {});
      if (photoUri) await syncLocalAvatar(photoUri);
      const next = {
        ...(userInfo || {}),
        profile_name: form.name.trim(),
        agency_name: form.name.trim(),
        phone_number: form.phone.trim(),
        email: form.email.trim(),
        region: form.region,
        city: form.city || form.subcity,
        profilePicture: photoUri || userInfo?.profilePicture,
        avatar: photoUri || userInfo?.avatar,
      };
      setUserInfo?.(next);
      await AsyncStorage.setItem('userInfo', JSON.stringify(next)).catch(() => {});
    }

    setSaving(false);
    setModal({
      visible: true,
      fail: userToken && !partyOk,
      title: partyOk || !userToken ? 'Profile saved' : 'Partially saved',
      message:
        partyOk || !userToken
          ? 'Your household profile and photo are up to date.'
          : partyMsg ||
            'Account saved locally. Party service update needs a valid login session.',
    });
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Log Out', style: 'destructive', onPress: () => logout()},
    ]);
  };

  const MENU_ITEMS = [
    {icon: 'clipboard-list-outline', label: 'My Job Requests', color: '#9C27B0', route: 'request-tracker'},
    {icon: 'file-document-outline', label: 'My Contracts', color: '#4CAF50', route: 'hh-contracts', tab: true},
    {icon: 'cash-multiple', label: 'Payments', color: '#FF9800', route: 'hh-payments', tab: true},
    {icon: 'star-circle-outline', label: 'Rate a Worker', color: '#E91E63', route: 'household-rating'},
    {icon: 'alert-circle-outline', label: 'Report a Dispute', color: '#F44336', route: 'dispute'},
  ];

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity
            style={styles.hBack}
            onPress={() => navigation.goBack()}>
            <AntDesign name="arrowleft" size={20} color="#fff" />
          </TouchableOpacity>
        ) : (
          <View style={[styles.hBack, {backgroundColor: 'transparent'}]} />
        )}
        <View style={{flex: 1}}>
          <Text style={styles.hTitle}>Profile setup</Text>
          <Text style={styles.hSub}>Account · Party profile · Photo</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={color.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Avatar upload */}
          <View style={styles.avatarCard}>
            <TouchableOpacity style={styles.avatarWrap} onPress={pickPhoto} activeOpacity={0.85}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarFallback}>
                  <MaterialCommunityIcons name="home-heart" size={48} color={color.primary} />
                </View>
              )}
              <View style={styles.camBadge}>
                <MaterialCommunityIcons name="camera" size={16} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarName}>{form.name || 'Household'}</Text>
            <Text style={styles.avatarHint}>Tap to upload profile photo</Text>
            <View style={styles.typeBadge}>
              <MaterialCommunityIcons name="shield-check" size={13} color={color.primary} />
              <Text style={styles.typeBadgeText}>
                Household · Broker-mediated · Privacy protected
              </Text>
            </View>
            <TouchableOpacity style={styles.changePhotoBtn} onPress={pickPhoto}>
              <MaterialCommunityIcons name="image-edit-outline" size={16} color={color.primary} />
              <Text style={styles.changePhotoText}>
                {displayPhoto ? 'Change photo' : 'Upload photo'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Text style={styles.section}>Household details</Text>
            {[
              {key: 'name', label: 'Household / display name', keyboard: 'default'},
              {key: 'last_name', label: 'Last name (optional)', keyboard: 'default'},
              {key: 'phone', label: 'Phone (+251…)', keyboard: 'phone-pad'},
              {key: 'email', label: 'Email', keyboard: 'email-address'},
              {key: 'region', label: 'Region', keyboard: 'default'},
              {key: 'city', label: 'City', keyboard: 'default'},
              {key: 'woreda', label: 'Woreda', keyboard: 'default'},
            ].map(field => (
              <View key={field.key} style={styles.field}>
                <Text style={styles.label}>{field.label}</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.input}
                    value={form[field.key]}
                    onChangeText={v => setField(field.key, v)}
                    keyboardType={field.keyboard}
                    autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
                    placeholderTextColor={color.outline}
                    placeholder={`Enter ${field.label}`}
                  />
                </View>
              </View>
            ))}

            <Text style={[styles.label, {marginTop: 4}]}>Sub-city (Addis Ababa)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 10}}>
              {ADDIS_SUBCITIES.map(sc => {
                const active = form.subcity === sc;
                return (
                  <TouchableOpacity
                    key={sc}
                    style={[styles.chip, active && styles.chipOn]}
                    onPress={() => {
                      setField('subcity', sc);
                      if (!form.city) setField('city', sc);
                    }}>
                    <Text style={[styles.chipText, active && styles.chipTextOn]}>{sc}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={[styles.saveBtn, (saving || partyLoading) && {opacity: 0.7}]}
              onPress={handleSave}
              disabled={saving || partyLoading}>
              {saving || partyLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>Save profile</Text>
              )}
            </TouchableOpacity>
          </View>

          <PhoneOtpVerify
            phone={form.phone}
            title="Verify phone (OTP)"
            onVerified={() =>
              setModal({
                visible: true,
                fail: false,
                title: 'Verified',
                message: 'Phone number verified successfully.',
              })
            }
          />

          {/* Quick access */}
          <View style={styles.card}>
            <Text style={styles.section}>Quick access</Text>
            {MENU_ITEMS.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.menuRow, i < MENU_ITEMS.length - 1 && styles.menuBorder]}
                onPress={() => {
                  if (item.tab) navigation.getParent()?.navigate?.(item.route);
                  else if (item.route) navigation.navigate(item.route);
                }}>
                <View style={[styles.menuIcon, {backgroundColor: item.color + '18'}]}>
                  <MaterialCommunityIcons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <AntDesign name="right" size={13} color={color.textGray} />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <MaterialCommunityIcons name="logout" size={20} color={color.red} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <View style={{height: 28}} />
        </ScrollView>
      )}

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => setModal(p => ({...p, visible: false}))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F4F6FB'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  header: {
    backgroundColor: color.primary,
    paddingTop: 48,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hBack: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(17), color: '#fff'},
  hSub: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: 'rgba(255,255,255,0.8)'},
  scroll: {padding: 16, paddingBottom: 40},
  avatarCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
    elevation: 2,
  },
  avatarWrap: {position: 'relative', marginBottom: 10},
  avatarImg: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
    borderColor: color.light_primary,
  },
  avatarFallback: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: color.white_primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: color.light_primary,
  },
  camBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarName: {fontFamily: 'Nunito-Bold', fontSize: scale(18), color: '#111827'},
  avatarHint: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: color.textGray,
    marginTop: 2,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: color.white_primary,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  typeBadgeText: {
    color: color.primary,
    fontSize: scale(10),
    fontFamily: 'Kanit-Regular',
  },
  changePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: color.light_primary,
  },
  changePhotoText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: color.primary,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    elevation: 2,
  },
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#111827',
    marginBottom: 12,
  },
  field: {marginBottom: 10},
  label: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: color.textGray,
    marginBottom: 4,
  },
  inputBox: {
    borderWidth: 1.5,
    borderColor: color.outline,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  input: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: '#111827',
    padding: 0,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  chipOn: {backgroundColor: color.primary},
  chipText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#4B5563'},
  chipTextOn: {color: '#fff', fontFamily: 'Nunito-Bold'},
  saveBtn: {
    marginTop: 8,
    backgroundColor: color.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#fff',
  },
  menuRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12},
  menuBorder: {borderBottomWidth: 1, borderColor: '#F4F6FB'},
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    marginLeft: 12,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(14),
    color: '#111827',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    borderWidth: 1.5,
    borderColor: color.red,
    gap: 8,
  },
  logoutText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: color.red,
  },
});
