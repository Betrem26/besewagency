/**
 * HouseholdProfile â€” full profile setup
 * Photo â†’ Party Service multipart `photo`
 * Name/phone/email â†’ Account + Party APIs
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
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {hh, hhShadow} from '../../styles/householdTheme';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import PhoneOtpVerify from '../../components/auth/PhoneOtpVerify';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {
  PartyContext,
  resolvePartyPhotoUrl,
} from '../../Hooks/useContext/PartyContext';
import {ContractContext} from '../../Hooks/useContext/ContractContext';
import {ADDIS_SUBCITIES, ETHIOPIA_REGIONS} from '../../Hooks/useContext/JobRequestContext';
import CustomDropDown from '../../components/Input/CustomDropDown';
import {getAssignmentsByHousehold} from '../../services/BrokerApiService';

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
  const {contracts} = useContext(ContractContext);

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

  const hydrate = useCallback(async () => {
    setLoading(true);
    const localPhoto = await AsyncStorage.getItem(LOCAL_PHOTO_KEY).catch(() => null);
    if (localPhoto) setPhotoUri(localPhoto);

    let pending = null;
    try {
      const raw = await AsyncStorage.getItem('pendingRegistration');
      pending = raw ? JSON.parse(raw) : null;
    } catch {
      pending = null;
    }

    let party = partyProfile;
    if (userToken) {
      const res = await getMyPartyProfile();
      if (res.success) party = res.data;
    }

    // Account registration phone first, then party / pending signup payload
    const accountPhone =
      userInfo?.phonenumber ||
      userInfo?.phone_number ||
      pending?.phonenumber ||
      pending?.user?.phonenumber ||
      pending?.account?.phonenumber ||
      '';
    const phone =
      accountPhone ||
      party?.phone_number ||
      party?.phonenumber ||
      '';

    setForm({
      name:
        party?.name ||
        userInfo?.profile_name ||
        userInfo?.agency_name ||
        pending?.profile_name ||
        'Demo Household',
      last_name: party?.last_name || userInfo?.last_name || '',
      phone,
      email: party?.email || userInfo?.email || pending?.email || '',
      region: party?.region || userInfo?.region || '',
      city: party?.city || userInfo?.city || '',
      subcity: party?.subcity || userInfo?.subcity || '',
      woreda: party?.woreda || userInfo?.woreda || '',
      country: party?.country || pending?.country || 'Ethiopia',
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

    // A phone number or local ID is not a Party Service party_id. Only send a
    // value that already matches the server ID contract.
    const rawPartyId = partyProfile?.party_id || userInfo?.party_id || '';
    const validPartyId = /^[A-Z]{2,}\d{2}-\d+-[A-Z]+-\d+$/.test(String(rawPartyId).trim().toUpperCase())
      ? String(rawPartyId).trim().toUpperCase()
      : null;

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
      // Account may have a valid party_id while Party Service has no profile yet.
      // Create that profile first; PUT /party-profiles/:partyId only updates an
      // existing Party Service record.
      const profileNeedsCreation = validPartyId
        ? partyProfile?.party_id !== validPartyId
        : !partyProfile?.party_id;
      if (profileNeedsCreation) {
        const created = await simpleRegister({
          name: form.name.trim(),
          last_name: form.last_name.trim() || undefined,
          email: form.email.trim() || undefined,
          phone_number: form.phone.trim() || undefined,
          party_type: {id: 1, name: 'Individual'},
          country: 'Ethiopia',
          created_by: '_self',
          ...(validPartyId ? {party_id: validPartyId} : {}),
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
            ...(validPartyId ? {party_id: validPartyId} : {}),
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
        // both failed â€” still persist local for demo UX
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
    {icon: 'clipboard-list-outline', label: 'My Job Requests', color: '#3680E1', soft: '#E3EFFB', route: 'request-tracker'},
    {icon: 'file-document-outline', label: 'My Contracts', color: '#00A36C', soft: '#E6F7F0', route: 'hh-contracts', tab: true},
    {icon: 'cash-multiple', label: 'Payments', color: '#D97706', soft: '#FFF7E6', route: 'hh-payments', tab: true},
    {icon: 'star-circle-outline', label: 'Rate a Worker', color: '#5B6CFF', soft: '#EEF0FF', route: 'household-rating'},
    {icon: 'alert-circle-outline', label: 'Report a Dispute', color: color.red, soft: '#FEECEC', route: 'dispute'},
  ];

  const canGoBack = navigation.canGoBack?.() === true;
  const headerPhone = form.phone?.trim() || '';
  const displayName = form.name || 'Household';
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
            <TouchableOpacity
              style={styles.hBack}
              onPress={() => navigation.goBack()}>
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
                  <Text style={styles.headerInitials}>{initials || 'H'}</Text>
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
              {headerPhone || 'Household account'}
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
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Form */}
          <View style={styles.card}>
            <Text style={styles.section}>Household details</Text>
            {[
              {key: 'name', label: 'Household / display name', keyboard: 'default'},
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
                    autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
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
                currentSelected={
                  form.region ? {name: form.region} : null
                }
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

          {/* Quick access */}
          <View style={styles.card}>
            <Text style={styles.section}>Quick access</Text>
            {MENU_ITEMS.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.menuRow, i < MENU_ITEMS.length - 1 && styles.menuBorder]}
                onPress={() => {
                  if (item.tab) navigation.getParent()?.navigate?.(item.route);
                  else if (item.route === 'household-rating') {
                    const hhId =
                      userInfo?.party_id ||
                      userInfo?.account_id ||
                      userInfo?._id ||
                      '';
                    // Fetch real active assignments from jobs-service
                    getAssignmentsByHousehold(hhId)
                      .then(data => {
                        const assignments = Array.isArray(data)
                          ? data
                          : data?.assignments || data?.data || [];
                        const active = assignments.filter(
                          a => a.status === 'active' || a.status === 'completed',
                        );
                        if (active.length === 0) {
                          Alert.alert(
                            'No Worker to Rate',
                            'You can only rate a worker after an active or completed assignment.',
                          );
                          return;
                        }
                        if (active.length === 1) {
                          // Navigate directly
                          const a = active[0];
                          navigation.navigate('household-rating', {
                            workerId:     a.worker_party_id || a.worker_id,
                            workerName:   a.worker_name || 'Worker',
                            householdId:  hhId,
                            householdName: form.name || 'Household',
                            assignmentId: a._id || a.id,
                          });
                        } else {
                          // Show picker — multiple workers
                          Alert.alert(
                            'Rate a Worker',
                            'Select the worker you want to rate:',
                            active.map(a => ({
                              text: a.worker_name || a.worker_party_id || 'Worker',
                              onPress: () =>
                                navigation.navigate('household-rating', {
                                  workerId:     a.worker_party_id || a.worker_id,
                                  workerName:   a.worker_name || 'Worker',
                                  householdId:  hhId,
                                  householdName: form.name || 'Household',
                                  assignmentId: a._id || a.id,
                                }),
                            })),
                          );
                        }
                      })
                      .catch(() => {
                        Alert.alert(
                          'No Active Assignments',
                          'Could not load assignments. Make sure you have an active placement.',
                        );
                      });
                  } else if (item.route) navigation.navigate(item.route);
                }}>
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
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: hh.cardMuted,
    marginRight: 8,
    borderWidth: 1.5,
    borderColor: hh.line,
  },
  chipOn: {backgroundColor: hh.primarySoft, borderColor: hh.primary},
  chipText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: hh.inkSoft},
  chipTextOn: {color: hh.primary, fontFamily: 'Nunito-Bold'},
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
    width: '48.5%',
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: hh.cardMuted,
    borderWidth: 1.5,
    borderColor: hh.line,
  },
  subcityTileOn: {
    backgroundColor: hh.primarySoft,
    borderColor: hh.primary,
  },
  subcityDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: hh.line,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subcityDotOn: {
    backgroundColor: hh.primary,
    borderColor: hh.primary,
  },
  subcityText: {
    flex: 1,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: hh.inkSoft,
    lineHeight: 15,
  },
  subcityTextOn: {
    color: hh.primaryDeep,
    fontFamily: 'Nunito-Bold',
  },
  saveBtn: {
    marginTop: 10,
    backgroundColor: hh.primary,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    ...hhShadow.glow,
  },
  saveBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#fff',
  },
  menuRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 13},
  menuBorder: {borderBottomWidth: 1, borderColor: hh.lineSoft},
  menuIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    marginLeft: 12,
    fontFamily: 'Kanit-Regular',
    fontSize: scale(14),
    color: hh.ink,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hh.dangerSoft,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: hh.danger,
    gap: 8,
  },
  logoutText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: hh.danger,
  },
});

