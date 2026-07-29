/**
 * BrokerProfile — Account tab styled like Household profile (hh theme)
 */
import React, {useContext, useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {launchImageLibrary} from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {hh, hhShadow} from '../../styles/householdTheme';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../Hooks/useContext/PartyContext';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import PhoneOtpVerify from '../../components/auth/PhoneOtpVerify';
import CustomDropDown from '../../components/Input/CustomDropDown';
import {ETHIOPIA_REGIONS, ADDIS_SUBCITIES} from '../../Hooks/useContext/JobRequestContext';
import {navigateBroker} from '../../navigation/brokerNavigate';

const LOCAL_PHOTO_KEY = 'broker_local_photo';

const MENU_ITEMS = [
  {icon: 'inbox-outline', label: 'Job Requests', color: '#3680E1', soft: '#E3EFFB', route: 'broker-requests'},
  {icon: 'account-group-outline', label: 'My Candidates', color: '#0E9F6E', soft: '#E6F7F0', route: 'broker-candidates'},
  {icon: 'cash-check', label: 'Commissions', color: '#D97706', soft: '#FFF7E6', route: 'broker-commissions'},
  {icon: 'file-document-outline', label: 'Contracts', color: '#5B6CFF', soft: '#EEF0FF', route: 'broker-contracts'},
  {icon: 'shield-star-outline', label: 'Trust Score', color: '#3680E1', soft: '#E3EFFB', route: 'trust-score'},
  {icon: 'star-circle-outline', label: 'Ratings', color: '#0E9F6E', soft: '#E6F7F0', route: 'feedback-history'},
];

export default function BrokerProfile({navigation}) {
  const {
    userInfo,
    logout,
    updateAccountProfile,
    syncLocalAvatar,
    userToken,
    setUserInfo,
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
    region: '',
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

  const setField = (k, v) => setForm(p => ({...p, [k]: v}));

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
        'Broker',
      last_name: party?.last_name || userInfo?.last_name || '',
      phone:
        party?.phone_number ||
        userInfo?.phone_number ||
        userInfo?.phonenumber ||
        '',
      email: party?.email || userInfo?.email || '',
      region: party?.region || userInfo?.region || '',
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
        Alert.alert('File too large', 'Choose an image under 10 MB.');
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
    } catch {
      Alert.alert('Photo', 'Could not open gallery.');
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }
    setSaving(true);
    let partyOk = true;
    let partyMsg = '';
    if (userToken) {
      if (!partyProfile?.party_id && !userInfo?.party_id) {
        const created = await simpleRegister({
          name: form.name.trim(),
          last_name: form.last_name.trim() || undefined,
          email: form.email.trim() || undefined,
          phone_number: form.phone.trim() || undefined,
          party_type: {id: 2, name: 'Agency'},
          country: 'Ethiopia',
          created_by: '_self',
        });
        if (!created.success) {
          partyOk = false;
          partyMsg = created.message;
        }
      }
      if (partyOk) {
        const files = photoUri ? {photo: photoUri} : {};
        const upd = await updatePartyProfile(
          {
            name: form.name.trim(),
            last_name: form.last_name.trim() || undefined,
            phone_number: form.phone.trim() || undefined,
            country: form.country || 'Ethiopia',
            city: form.city.trim() || form.subcity.trim() || undefined,
            region: form.region.trim() || undefined,
            party_id: partyProfile?.party_id || userInfo?.party_id,
          },
          files,
        );
        if (!upd.success) {
          partyOk = false;
          partyMsg = upd.message;
        } else {
          const url =
            upd.data?.photo_url || resolvePartyPhotoUrl(upd.data) || photoUri;
          if (url) await syncLocalAvatar(url);
        }
      }
      await updateAccountProfile({
        account_id: userInfo?.account_id,
        profile_name: form.name.trim(),
        phonenumber: form.phone.trim(),
        email: form.email.trim(),
      });
    } else {
      if (photoUri) await syncLocalAvatar(photoUri);
      const next = {
        ...(userInfo || {}),
        profile_name: form.name.trim(),
        agency_name: form.name.trim(),
        phone_number: form.phone.trim(),
        email: form.email.trim(),
        region: form.region,
        city: form.city,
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
          ? 'Your broker profile and photo are up to date.'
          : partyMsg || 'Party update failed.',
    });
  };

  const handleLogout = () =>
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Log Out', style: 'destructive', onPress: () => logout()},
    ]);

  const canGoBack = navigation.canGoBack?.() === true;
  const displayName = form.name || 'Broker';
  const initials = displayName
    .split(/\s+/)
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={hh.primaryDeep} barStyle="light-content" />
      <LinearGradient
        colors={hh.headerGradient}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.header}>
        <View style={styles.orbA} />
        <View style={styles.orbB} />
        <View style={styles.headerRow}>
          {canGoBack ? (
            <TouchableOpacity style={styles.hBack} onPress={() => navigation.goBack()}>
              <AntDesign name="arrowleft" size={20} color="#fff" />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={styles.headerAvatarWrap}
            onPress={pickPhoto}
            activeOpacity={0.88}>
            <View style={styles.headerRing}>
              {displayPhoto ? (
                <Image source={{uri: displayPhoto}} style={styles.headerAvatarImg} />
              ) : (
                <View style={styles.headerAvatarFallback}>
                  <Text style={styles.headerInitials}>{initials || 'B'}</Text>
                </View>
              )}
            </View>
            <View style={styles.headerCam}>
              <MaterialCommunityIcons name="camera" size={11} color="#fff" />
            </View>
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.hTitle} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.hSub} numberOfLines={1}>
              {form.phone?.trim() || 'Broker account'}
            </Text>
          </View>
          <TouchableOpacity style={styles.photoChip} onPress={pickPhoto} activeOpacity={0.85}>
            <MaterialCommunityIcons name="image-edit-outline" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={color.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.section}>Broker details</Text>
            {[
              {key: 'name', label: 'Full name / business name', keyboard: 'default'},
              {key: 'last_name', label: 'Last name (optional)', keyboard: 'default'},
              {key: 'phone', label: 'Phone (+251…)', keyboard: 'phone-pad'},
            ].map(field => (
              <View key={field.key} style={styles.field}>
                <Text style={styles.label}>{field.label}</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.input}
                    value={form[field.key]}
                    onChangeText={v => setField(field.key, v)}
                    keyboardType={field.keyboard}
                    autoCapitalize={
                      field.keyboard === 'email-address' ? 'none' : 'words'
                    }
                    placeholderTextColor={color.outline}
                    placeholder={`Enter ${field.label}`}
                  />
                </View>
              </View>
            ))}

            <PhoneOtpVerify
              compact
              phone={form.phone}
              title="Phone verification"
              onVerified={() =>
                setModal({
                  visible: true,
                  fail: false,
                  title: 'Verified',
                  message: 'Phone number verified successfully.',
                })
              }
            />

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.input}
                  value={form.email}
                  onChangeText={v => setField('email', v)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor={color.outline}
                  placeholder="Enter email"
                />
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Location</Text>
            <View style={styles.field}>
              <CustomDropDown
                label="region"
                PlaceHolders="Select region"
                data={ETHIOPIA_REGIONS.map((name, id) => ({id: id + 1, name}))}
                currentSelected={form.region ? {name: form.region} : null}
                setSelected={item => {
                  const next = item?.name || '';
                  setField('region', next);
                  if (next !== 'Addis Ababa') setField('subcity', '');
                }}
                maxHeight={220}
                borderColor={hh.line}
              />
            </View>

            {form.region === 'Addis Ababa' ? (
              <>
                <Text style={[styles.label, {marginTop: 6}]}>Sub-city</Text>
                <Text style={styles.helper}>Select your area in Addis Ababa</Text>
                <View style={styles.subcityGrid}>
                  {ADDIS_SUBCITIES.map(sc => {
                    const active = form.subcity === sc;
                    return (
                      <TouchableOpacity
                        key={sc}
                        style={[styles.subcityTile, active && styles.subcityTileOn]}
                        onPress={() => {
                          setField('subcity', sc);
                          if (!form.city) setField('city', sc);
                        }}
                        activeOpacity={0.88}>
                        <View style={[styles.subcityDot, active && styles.subcityDotOn]}>
                          {active ? (
                            <MaterialCommunityIcons name="check" size={12} color="#fff" />
                          ) : null}
                        </View>
                        <Text
                          style={[styles.subcityText, active && styles.subcityTextOn]}
                          numberOfLines={2}>
                          {sc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : null}

            {[
              {key: 'city', label: 'City / town', keyboard: 'default'},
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
                    autoCapitalize="words"
                    placeholderTextColor={color.outline}
                    placeholder={`Enter ${field.label}`}
                  />
                </View>
              </View>
            ))}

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

          <View style={[styles.card, {borderLeftWidth: 4, borderLeftColor: hh.primary}]}>
            <Text style={styles.section}>Broker license</Text>
            {[
              ['License type', 'Licensed Employment Broker'],
              ['Platform fee', '10% commission (first month)'],
              ['Placement speed', '3–7 days typical'],
            ].map(([l, v]) => (
              <View key={l} style={styles.row}>
                <Text style={styles.rowKey}>{l}</Text>
                <Text style={styles.rowVal}>{v}</Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Quick access</Text>
            {MENU_ITEMS.map((item, i) => (
              <TouchableOpacity
                key={item.label}
                style={[styles.menuRow, i < MENU_ITEMS.length - 1 && styles.menuBorder]}
                onPress={() => item.route && navigateBroker(navigation, item.route)}>
                <View style={[styles.menuIcon, {backgroundColor: item.soft}]}>
                  <MaterialCommunityIcons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <AntDesign name="right" size={13} color="#64748B" />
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
  root: {flex: 1, backgroundColor: hh.bg},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hh.bg,
  },
  header: {
    paddingTop: 52,
    paddingBottom: 18,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orbA: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -40,
    right: -30,
  },
  orbB: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: 4,
    left: -20,
  },
  hBack: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarWrap: {
    width: 52,
    height: 52,
  },
  headerRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  headerAvatarImg: {width: '100%', height: '100%'},
  headerAvatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInitials: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#fff',
  },
  headerCam: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: hh.primaryDeep,
    borderWidth: 1.5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {flex: 1, minWidth: 0},
  hTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(17),
    color: '#fff',
    letterSpacing: 0.2,
  },
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  photoChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {padding: 18, paddingBottom: 48},
  card: {
    backgroundColor: hh.card,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: hh.ink,
    marginBottom: 14,
    letterSpacing: 0.2,
  },
  field: {marginBottom: 12},
  label: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.inkSoft,
    marginBottom: 6,
  },
  inputBox: {
    borderWidth: 1.5,
    borderColor: hh.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: hh.cardMuted,
  },
  input: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(14),
    color: hh.ink,
    paddingVertical: 12,
  },
  helper: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.muted,
    marginBottom: 10,
    marginTop: -2,
  },
  subcityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  subcityTile: {
    width: '48%',
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: hh.line,
    backgroundColor: hh.cardMuted,
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subcityTileOn: {
    borderColor: hh.primary,
    backgroundColor: hh.primarySoft,
  },
  subcityDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: hh.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  subcityDotOn: {
    borderColor: hh.primary,
    backgroundColor: hh.primary,
  },
  subcityText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.inkSoft,
  },
  subcityTextOn: {
    color: hh.primary,
    fontFamily: 'Nunito-Bold',
  },
  saveBtn: {
    marginTop: 8,
    backgroundColor: hh.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    ...hhShadow.glow,
  },
  saveBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: hh.lineSoft,
  },
  rowKey: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: hh.muted,
    flex: 1,
  },
  rowVal: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.ink,
    flex: 1.2,
    textAlign: 'right',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  menuBorder: {borderBottomWidth: 1, borderBottomColor: hh.lineSoft},
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: hh.inkSoft,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: hh.dangerSoft,
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 4,
  },
  logoutText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: color.red,
  },
});
