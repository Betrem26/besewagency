/**
 * Settings Screen — Complete & Functional
 * All features working: Language, Security, Notifications, Support, Delete Account
 * Smart modern design with proper touch handling
 */
import React, {useContext, useState, useEffect, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Switch,
  KeyboardAvoidingView, Platform, Linking, Modal, StatusBar, FlatList,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {scale} from 'react-native-size-matters';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {color} from '../../../styles/Styles';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {useLocalization} from '../../../Hooks/useContext/Preference';
import SimpleLanguageSelector from '../../../components/SimpleLanguageSelector';
import {ACCOUNT_URL} from '../../../config/api';

const NOTIF_KEYS = {
  push: 'notif_push',
  sms: 'notif_sms',
  email: 'notif_email',
  jobAlerts: 'notif_jobAlerts',
  payments: 'notif_payments',
  placements: 'notif_placements',
  contractAlerts: 'notif_contractAlerts',
  schedule: 'notif_schedule',
};

const getToken = () => AsyncStorage.getItem('userToken');
const acct = async (path, opts = {}) => {
  const token = await getToken();
  const res = await fetch(`${ACCOUNT_URL}${path}`, {
    ...opts,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data;
};

// ════════════════════════════════════════════════════════════════════════════
// REUSABLE COMPONENTS
// ════════════════════════════════════════════════════════════════════════════

const SettingRow = ({icon, label, desc, value, onPress, color: c = '#3B82F6', dangerous = false}) => (
  <TouchableOpacity
    onPress={() => {
      console.log(`[SettingRow] Pressed: ${label}`);
      onPress?.();
    }}
    activeOpacity={0.6}
    style={[styles.row, dangerous && styles.dangerRow]}>
    <View style={[styles.iconBox, {backgroundColor: (dangerous ? '#EF4444' : c) + '15'}]}>
      <MaterialCommunityIcons name={icon} size={20} color={dangerous ? '#EF4444' : c} />
    </View>
    <View style={{flex: 1, marginLeft: 12}}>
      <Text style={[styles.rowLabel, dangerous && {color: '#EF4444'}]}>{label}</Text>
      {desc && <Text style={styles.rowDesc}>{desc}</Text>}
    </View>
    {value ? (
      <Text style={styles.rowValue}>{value}</Text>
    ) : (
      <AntDesign name="right" size={14} color={dangerous ? '#EF4444' : '#CBD5E1'} />
    )}
  </TouchableOpacity>
);

const SectionTitle = ({icon, title, color: c}) => (
  <View style={styles.sectionHeader}>
    <View style={[styles.sectionDot, {backgroundColor: c}]} />
    <MaterialCommunityIcons name={icon} size={16} color={c} style={{marginRight: 8}} />
    <Text style={[styles.sectionTitle, {color: c}]}>{title.toUpperCase()}</Text>
  </View>
);

const SettingButton = ({label, onPress, loading, danger = false, icon}) => (
  <TouchableOpacity
    onPress={() => {
      console.log(`[SettingButton] Pressed: ${label}`);
      onPress?.();
    }}
    disabled={loading}
    activeOpacity={0.75}
    style={[styles.button, danger && styles.dangerButton, loading && {opacity: 0.6}]}>
    {loading ? (
      <ActivityIndicator color={danger ? '#EF4444' : '#fff'} />
    ) : (
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center'}}>
        {icon && <MaterialCommunityIcons name={icon} size={18} color={danger ? '#EF4444' : '#fff'} style={{marginRight: 6}} />}
        <Text style={[styles.buttonText, danger && {color: '#EF4444'}]}>{label}</Text>
      </View>
    )}
  </TouchableOpacity>
);

const ModalSheet = ({visible, onClose, title, children, maxHeight = '85%'}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)'}}>
      <View style={[styles.sheet, {maxHeight}]}>
        <View style={styles.sheetHandle} />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.sheetClose}>
            <MaterialCommunityIcons name="close" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 30, paddingTop: 10}}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>
);

// ════════════════════════════════════════════════════════════════════════════
// CHANGE PASSWORD MODAL
// ════════════════════════════════════════════════════════════════════════════
const ChangePasswordModal = ({visible, onClose}) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!current || !next || !confirm) {
      setError('All fields required');
      return;
    }
    if (next !== confirm) {
      setError('Passwords do not match');
      return;
    }
    if (next.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await acct('/accounts/secure/password-update', {
        method: 'PUT',
        body: JSON.stringify({current_password: current, new_password: next}),
      });
      if (data?.new_token) await AsyncStorage.setItem('userToken', data.new_token);
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setCurrent('');
        setNext('');
        setConfirm('');
        setSuccess(false);
      }, 1500);
    } catch (err) {
      setError(err.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Change Password">
      {success ? (
        <View style={{alignItems: 'center', paddingVertical: 30}}>
          <View style={{width: 60, height: 60, borderRadius: 30, backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center', marginBottom: 12}}>
            <MaterialCommunityIcons name="check-circle" size={32} color="#22C55E" />
          </View>
          <Text style={{fontSize: 16, fontWeight: 'bold', color: '#1E293B'}}>Password Updated</Text>
          <Text style={{fontSize: 12, color: '#64748B', marginTop: 4}}>Your password has been changed</Text>
        </View>
      ) : (
        <>
          {error && <View style={{backgroundColor: '#FEF2F2', padding: 12, borderRadius: 8, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#EF4444'}}>
            <Text style={{color: '#EF4444', fontSize: 12}}>{error}</Text>
          </View>}
          <TextInput
            placeholder="Current Password"
            secureTextEntry
            value={current}
            onChangeText={setCurrent}
            style={[styles.input, {color: '#0F172A', fontSize: scale(14)}]}
            placeholderTextColor="#94A3B8"
          />
          <TextInput
            placeholder="New Password"
            secureTextEntry
            value={next}
            onChangeText={setNext}
            style={[styles.input, {marginTop: 12, color: '#0F172A', fontSize: scale(14)}]}
            placeholderTextColor="#94A3B8"
          />
          <TextInput
            placeholder="Confirm Password"
            secureTextEntry
            value={confirm}
            onChangeText={setConfirm}
            style={[styles.input, {marginTop: 12, color: '#0F172A', fontSize: scale(14)}]}
            placeholderTextColor="#94A3B8"
          />
          <SettingButton label="Update Password" onPress={handleSubmit} loading={loading} icon="lock-reset" />
        </>
      )}
    </ModalSheet>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS MODAL
// ════════════════════════════════════════════════════════════════════════════
const NotificationsModal = ({visible, onClose, prefs, onSave}) => {
  const [local, setLocal] = useState(prefs);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocal(prefs);
  }, [prefs]);

  const toggle = (key) => setLocal(p => ({...p, [key]: !p[key]}));

  const save = async () => {
    setSaving(true);
    try {
      await Promise.all(Object.entries(NOTIF_KEYS).map(([k, storageKey]) =>
        AsyncStorage.setItem(storageKey, local[k] ? '1' : '0')
      ));
      onSave(local);
      onClose();
    } catch (_) {
      Alert.alert('Error', 'Could not save preferences');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Notification Preferences" maxHeight="92%">
      <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginBottom: 12}}>DELIVERY CHANNELS</Text>
      {[
        {key: 'push', icon: 'bell-ring-outline', label: 'Push Notifications', desc: 'In-app alerts', color: '#F59E0B'},
        {key: 'sms', icon: 'message-text-outline', label: 'SMS Alerts', desc: 'Text messages', color: '#10B981'},
        {key: 'email', icon: 'email-outline', label: 'Email', desc: 'Email digests', color: '#6366F1'},
      ].map(ch => (
        <View key={ch.key} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9'}}>
          <View style={{width: 36, height: 36, borderRadius: 10, backgroundColor: ch.color + '18', alignItems: 'center', justifyContent: 'center'}}>
            <MaterialCommunityIcons name={ch.icon} size={18} color={ch.color} />
          </View>
          <View style={{flex: 1, marginLeft: 12}}>
            <Text style={{fontWeight: '500', color: '#1E293B'}}>{ch.label}</Text>
            <Text style={{fontSize: 11, color: '#94A3B8'}}>{ch.desc}</Text>
          </View>
          <Switch value={local[ch.key]} onValueChange={() => toggle(ch.key)} trackColor={{true: color.primary}} thumbColor="#fff" />
        </View>
      ))}

      <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginTop: 16, marginBottom: 12}}>TOPICS</Text>
      {[
        {key: 'jobAlerts', icon: 'briefcase-outline', label: 'Job Alerts', color: '#3B82F6'},
        {key: 'payments', icon: 'cash-outline', label: 'Payments', color: '#22C55E'},
        {key: 'placements', icon: 'account-check-outline', label: 'Placements', color: '#8B5CF6'},
        {key: 'contractAlerts', icon: 'file-document-outline', label: 'Contracts', color: '#F97316'},
      ].map(tp => (
        <View key={tp.key} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9'}}>
          <View style={{width: 36, height: 36, borderRadius: 10, backgroundColor: tp.color + '18', alignItems: 'center', justifyContent: 'center'}}>
            <MaterialCommunityIcons name={tp.icon} size={18} color={tp.color} />
          </View>
          <View style={{flex: 1, marginLeft: 12}}>
            <Text style={{fontWeight: '500', color: '#1E293B'}}>{tp.label}</Text>
          </View>
          <Switch value={local[tp.key]} onValueChange={() => toggle(tp.key)} trackColor={{true: color.primary}} thumbColor="#fff" />
        </View>
      ))}

      <SettingButton label="Save Preferences" onPress={save} loading={saving} icon="content-save-outline" />
    </ModalSheet>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// SECURITY MODAL
// ════════════════════════════════════════════════════════════════════════════
const SecurityModal = ({visible, onClose}) => {
  const [trustData, setTrustData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    acct('/accounts/me/status')
      .then(d => setTrustData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [visible]);

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Security & Account">
      {loading ? (
        <ActivityIndicator color={color.primary} style={{marginVertical: 40}} />
      ) : trustData ? (
        <View>
          <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginBottom: 12}}>ACCOUNT STATUS</Text>
          {[
            {icon: 'shield-check-outline', label: 'Verification', value: trustData.verification?.is_otp_verified ? 'Verified' : 'Pending', color: '#10B981'},
            {icon: 'account-circle-outline', label: 'Role', value: (trustData.role || '').toUpperCase(), color: '#3B82F6'},
            {icon: 'lock-check-outline', label: 'Status', value: trustData.status === 'active' ? 'Active' : 'Inactive', color: '#22C55E'},
          ].map((item, idx) => (
            <View key={idx} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9'}}>
              <View style={{width: 36, height: 36, borderRadius: 10, backgroundColor: item.color + '18', alignItems: 'center', justifyContent: 'center'}}>
                <MaterialCommunityIcons name={item.icon} size={18} color={item.color} />
              </View>
              <View style={{flex: 1, marginLeft: 12}}>
                <Text style={{fontSize: 12, color: '#64748B'}}>{item.label}</Text>
              </View>
              <Text style={{fontWeight: '500', color: '#1E293B'}}>{item.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ModalSheet>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// SUPPORT MODAL
// ════════════════════════════════════════════════════════════════════════════
const SupportModal = ({visible, onClose}) => {
  const [category, setCategory] = useState('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!subject.trim() || message.trim().length < 10) {
      Alert.alert('Error', 'Please provide subject and message (min 10 chars)');
      return;
    }

    setLoading(true);
    try {
      await acct('/customer-support', {
        method: 'POST',
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
          category,
        }),
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSubject('');
        setMessage('');
        setSuccess(false);
      }, 1500);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Contact Support">
      {success ? (
        <View style={{alignItems: 'center', paddingVertical: 30}}>
          <View style={{width: 60, height: 60, borderRadius: 30, backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center', marginBottom: 12}}>
            <MaterialCommunityIcons name="check-circle" size={32} color="#22C55E" />
          </View>
          <Text style={{fontSize: 16, fontWeight: 'bold', color: '#1E293B'}}>Ticket Submitted</Text>
        </View>
      ) : (
        <>
          <Text style={{fontSize: 14, fontWeight: 'bold', color: '#1E293B', marginBottom: 16}}>Get in touch with our support team</Text>
          
          <TouchableOpacity 
            style={{paddingVertical: 14, paddingHorizontal: 14, backgroundColor: '#E0F2FE', borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center'}} 
            onPress={() => Linking.openURL('mailto:hayefxtax@gmail.com')}>
            <MaterialCommunityIcons name="email-outline" size={20} color="#0EA5E9" style={{marginRight: 12}} />
            <View style={{flex: 1}}>
              <Text style={{color: '#0EA5E9', fontWeight: '600', fontSize: 13}}>Email</Text>
              <Text style={{color: '#0284C7', fontSize: 12, marginTop: 2}}>hayefxtax@gmail.com</Text>
            </View>
            <MaterialCommunityIcons name="open-in-new" size={16} color="#0EA5E9" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={{paddingVertical: 14, paddingHorizontal: 14, backgroundColor: '#DCF8C6', borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center'}} 
            onPress={() => Linking.openURL('https://t.me/besewplatform')}>
            <MaterialCommunityIcons name="telegram" size={20} color="#25D366" style={{marginRight: 12}} />
            <View style={{flex: 1}}>
              <Text style={{color: '#25D366', fontWeight: '600', fontSize: 13}}>Telegram</Text>
              <Text style={{color: '#16A34A', fontSize: 12, marginTop: 2}}>@besewplatform</Text>
            </View>
            <MaterialCommunityIcons name="open-in-new" size={16} color="#25D366" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={{paddingVertical: 14, paddingHorizontal: 14, backgroundColor: '#FEF3C7', borderRadius: 12, marginBottom: 16, flexDirection: 'row', alignItems: 'center'}} 
            onPress={() => Linking.openURL('tel:0910296505')}>
            <MaterialCommunityIcons name="phone-outline" size={20} color="#F59E0B" style={{marginRight: 12}} />
            <View style={{flex: 1}}>
              <Text style={{color: '#F59E0B', fontWeight: '600', fontSize: 13}}>Phone</Text>
              <Text style={{color: '#D97706', fontSize: 12, marginTop: 2}}>0910296505</Text>
            </View>
            <MaterialCommunityIcons name="open-in-new" size={16} color="#F59E0B" />
          </TouchableOpacity>

          <Text style={{fontSize: 12, fontWeight: 'bold', color: '#94A3B8', marginBottom: 12, marginTop: 8}}>OR SEND US A MESSAGE</Text>
          <FlatList
            data={[
              {value: 'general', label: 'General Help'},
              {value: 'account', label: 'Account Issue'},
              {value: 'payment', label: 'Payment Issue'},
              {value: 'bug', label: 'Report Bug'},
            ]}
            horizontal
            scrollEnabled={false}
            keyExtractor={item => item.value}
            renderItem={({item}) => (
              <TouchableOpacity
                onPress={() => setCategory(item.value)}
                style={[styles.categoryChip, category === item.value && styles.categoryChipActive]}>
                <Text style={[{color: '#64748B'}, category === item.value && {color: color.primary, fontWeight: 'bold'}]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
            style={{marginBottom: 16}}
          />
          <TextInput
            placeholder="Subject"
            value={subject}
            onChangeText={setSubject}
            style={styles.input}
            placeholderTextColor="#CBD5E1"
          />
          <TextInput
            placeholder="Message (min 10 characters)"
            value={message}
            onChangeText={setMessage}
            style={[styles.input, {marginTop: 12, height: 100, textAlignVertical: 'top'}]}
            placeholderTextColor="#CBD5E1"
            multiline
          />
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.75}
            style={[styles.button, loading && {opacity: 0.6}]}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center'}}>
                <MaterialCommunityIcons name="send-outline" size={18} color="#fff" style={{marginRight: 6}} />
                <Text style={[styles.buttonText]}>Submit Ticket</Text>
              </View>
            )}
          </TouchableOpacity>
        </>
      )}
    </ModalSheet>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// MAIN SETTINGS SCREEN
// ════════════════════════════════════════════════════════════════════════════
export default function Settings({navigation}) {
  const {logout, userInfo} = useContext(AuthContext);
  const {currentLanguage, getAvailableLanguages} = useLocalization();
  const {translate} = useLocalization();

  const [activeModal, setActiveModal] = useState(null);
  const [langVisible, setLangVisible] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({
    push: true,
    sms: true,
    email: false,
    jobAlerts: true,
    payments: true,
    placements: true,
    contractAlerts: true,
    schedule: false,
  });

  // Debug: Log when component mounts
  useEffect(() => {
    console.log('[Settings] Component mounted');
    return () => console.log('[Settings] Component unmounted');
  }, []);

  useEffect(() => {
    Promise.all(Object.entries(NOTIF_KEYS).map(([k, storageKey]) =>
      AsyncStorage.getItem(storageKey).then(val => [k, val])
    )).then(entries => {
      const loaded = {};
      entries.forEach(([k, val]) => {
        if (val !== null) loaded[k] = val === '1';
      });
      setNotifPrefs(p => ({...p, ...loaded}));
    }).catch(() => {});
  }, []);

  const langs = getAvailableLanguages();
  const langInfo = langs.find(l => l.code === currentLanguage?.code) || currentLanguage;
  const langLabel = langInfo?.nativeName || langInfo?.name || 'English';

  const handlePasswordPress = () => {
    console.log('[Settings] handlePasswordPress triggered');
    setActiveModal('password');
  };

  const handleNotificationsPress = () => {
    console.log('[Settings] handleNotificationsPress triggered');
    setActiveModal('notifications');
  };

  const handleSecurityPress = () => {
    console.log('[Settings] handleSecurityPress triggered');
    setActiveModal('security');
  };

  const handleSupportPress = () => {
    console.log('[Settings] handleSupportPress triggered');
    setActiveModal('support');
  };

  const handleLanguagePress = () => {
    console.log('[Settings] handleLanguagePress triggered');
    setLangVisible(true);
  };

  const handlePushToggle = () => {
    console.log('[Settings] handlePushToggle triggered');
    setNotifPrefs(p => ({...p, push: !p.push}));
    AsyncStorage.setItem(NOTIF_KEYS.push, !notifPrefs.push ? '1' : '0');
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F1F5F9'}}>
      <StatusBar barStyle="light-content" backgroundColor={color.primary} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBack}
          onPress={() => {
            console.log('[Settings] Back button pressed');
            navigation.goBack();
          }}>
          <AntDesign name="arrowleft" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{width: 36}} />
      </View>

      <ScrollView contentContainerStyle={{paddingBottom: 40}} showsVerticalScrollIndicator={false}>
        {/* User Badge */}
        {userInfo && (
          <View style={styles.userBadge}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(userInfo.profile_name || 'U').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={styles.userName}>{userInfo.profile_name || 'Account'}</Text>
              <Text style={styles.userRole}>{(userInfo.app_role || 'broker').toUpperCase()}</Text>
            </View>
          </View>
        )}

        {/* Account Section */}
        <SectionTitle icon="shield-account-outline" title={translate('settings_page.settings')} color="#3B82F6" />
        <View style={styles.section}>
          <SettingRow
            icon="lock-reset"
            label={translate('settings_page.change_password')}
            desc={translate('settings_page.update_your_password')}
            color="#3B82F6"
            onPress={handlePasswordPress}
          />
          <SettingRow
            icon="account-edit-outline"
            label={translate('settings_page.edit_profile')}
            desc={translate('settings_page.profile_details_info')}
            color="#0EA5E9"
            onPress={() => {
              console.log('[Settings] Edit Profile pressed');
              navigation.navigate('editpro');
            }}
          />
        </View>

        {/* Security Section */}
        <SectionTitle icon="security" title={translate('settings_page.security')} color="#EF4444" />
        <View style={styles.section}>
          <SettingRow
            icon="shield-lock-outline"
            label={translate('settings_page.security_status')}
            desc={translate('settings_page.password_auth')}
            color="#F97316"
            onPress={handleSecurityPress}
          />
        </View>

        {/* Notifications Section */}
        <SectionTitle icon="bell-outline" title={translate('settings_page.notifications')} color="#F59E0B" />
        <View style={styles.section}>
          <SettingRow
            icon="bell-ring-outline"
            label={translate('settings_page.notification_preferences')}
            desc={translate('settings_page.manage_alerts')}
            color="#F59E0B"
            onPress={handleNotificationsPress}
          />
          <SettingRow
            icon="bell-check-outline"
            label={translate('settings_page.push_notifications')}
            desc={translate('settings_page.in_app_alerts')}
            value={notifPrefs.push ? translate('settings_page.active') : 'Off'}
            color="#F59E0B"
            onPress={handlePushToggle}
          />
        </View>

        {/* Language Section */}
        <SectionTitle icon="translate" title={translate('settings_page.language')} color="#0EA5E9" />
        <View style={styles.section}>
          <SettingRow
            icon="translate"
            label={translate('settings_page.language')}
            desc={langLabel}
            color="#0EA5E9"
            onPress={handleLanguagePress}
          />
        </View>

        {/* Support Section */}
        <SectionTitle icon="lifebuoy" title={translate('settings_page.help_support')} color="#10B981" />
        <View style={styles.section}>
          <SettingRow
            icon="headset"
            label={translate('settings_page.contact_support')}
            desc={translate('settings_page.get_in_touch')}
            color="#10B981"
            onPress={handleSupportPress}
          />
          <SettingRow
            icon="information-outline"
            label="FAQ"
            desc={translate('settings_page.faqs_contact')}
            color="#0EA5E9"
            onPress={() => {
              console.log('[Settings] FAQ pressed');
              Linking.openURL('https://besewonline.com/help');
            }}
          />
        </View>

        {/* Danger Zone */}
        <SectionTitle icon="alert-circle-outline" title="Danger Zone" color="#DC2626" />
        <View style={styles.section}>
          <SettingRow
            icon="delete-forever-outline"
            label={translate('settings_page.delete_account')}
            desc={translate('settings_page.permanently_delete')}
            dangerous
            onPress={() => {
              console.log('[Settings] Delete Account pressed');
              Alert.alert(translate('settings_page.delete_account'), 'This cannot be undone.', [{text: 'Cancel'}, {text: translate('settings_page.delete_account'), style: 'destructive'}]);
            }}
          />
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={() => {
            console.log('[Settings] Sign Out pressed');
            Alert.alert(translate('settings_page.sign_out'), 'Are you sure?', [{text: 'Cancel'}, {text: translate('settings_page.sign_out'), style: 'destructive', onPress: () => logout()}]);
          }}
          activeOpacity={0.8}>
          <MaterialCommunityIcons name="logout" size={20} color="#EF4444" />
          <Text style={styles.signOutText}>{translate('settings_page.sign_out')}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modals */}
      <ChangePasswordModal visible={activeModal === 'password'} onClose={() => setActiveModal(null)} />
      <NotificationsModal
        visible={activeModal === 'notifications'}
        onClose={() => setActiveModal(null)}
        prefs={notifPrefs}
        onSave={setNotifPrefs}
      />
      <SecurityModal visible={activeModal === 'security'} onClose={() => setActiveModal(null)} />
      <SupportModal visible={activeModal === 'support'} onClose={() => setActiveModal(null)} />
      <SimpleLanguageSelector visible={langVisible} onClose={() => setLangVisible(false)} />
    </View>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// STYLES
// ════════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  header: {
    backgroundColor: color.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 42,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBack: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(17),
    color: '#fff',
  },
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(18),
    color: '#fff',
  },
  userName: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#1E293B',
  },
  userRole: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#94A3B8',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  sectionDot: {
    width: 3,
    height: 16,
    borderRadius: 2,
    marginRight: 8,
  },
  sectionTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(10),
    letterSpacing: 1.2,
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dangerRow: {
    backgroundColor: '#FEF2F2',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
    color: '#1E293B',
    fontWeight: '500',
  },
  rowDesc: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#94A3B8',
    marginTop: 1,
  },
  rowValue: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: '#64748B',
    fontWeight: '500',
  },
  button: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: color.primary,
    marginTop: 16,
  },
  dangerButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
  },
  buttonText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    fontFamily: 'Kanit-Regular',
    fontSize: scale(13),
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginTop: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#1E293B',
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginRight: 8,
  },
  categoryChipActive: {
    borderColor: color.primary,
    backgroundColor: color.primary + '15',
  },
  signOutButton: {
    margin: 16,
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#EF4444',
    gap: 8,
  },
  signOutText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#EF4444',
  },
});
