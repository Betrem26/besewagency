/**
 * Health Verification Form
 * Captures: Medical certificate, TB test, optional tests, first aid cert
 * On submit → updates TrustScoreContext (health dimension)
 */
import React, {useContext, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';

const HEALTH_STATUS = [
  {id: 1, name: 'Fit for Work'},
  {id: 2, name: 'Fit with Conditions'},
  {id: 3, name: 'Pending Review'},
];

const TB_RESULTS = [
  {id: 1, name: 'Negative'},
  {id: 2, name: 'Positive'},
  {id: 3, name: 'Inconclusive'},
];

const YES_NO = [
  {id: 1, name: 'Yes'},
  {id: 2, name: 'No'},
];

const CLINIC_TYPES = [
  {id: 1, name: 'Government Hospital'},
  {id: 2, name: 'Private Clinic'},
  {id: 3, name: 'Health Center'},
];

export default function HealthVerificationForm({candidateId, candidateName}) {
  const {translate} = useContext(PreferenceContext);
  const {updateScoreData, getScoreData, getScore, loadScoreData} = useContext(TrustScoreContext);
  const {uploadDocument} = useContext(PartyContext);

  const existing = getScoreData(candidateId || 'demo');

  const initialHealthStatus = HEALTH_STATUS.find(
    h => h.name === existing.health_status
  ) || (existing.medical_cert_valid ? HEALTH_STATUS[0] : null);

  const initialTbResult = TB_RESULTS.find(
    t => t.name === existing.tb_result
  ) || (existing.tb_test_negative ? TB_RESULTS[0] : null);

  const initialClinicType = CLINIC_TYPES.find(
    c => c.name === existing.clinic_type
  ) || null;

  const initialAddTests = YES_NO.find(
    o => o.name === (existing.additional_tests_done ? 'Yes' : null)
  ) || null;

  const [form, setForm] = useState({
    // Medical certificate
    medical_cert_photo: existing.medical_cert_photo || '',
    medical_cert_date: existing.medical_cert_date || '',
    medical_cert_expiry: existing.medical_cert_expiry || '',
    health_status: initialHealthStatus,
    clinic_name: existing.clinic_name || '',
    clinic_type: initialClinicType,
    doctor_name: existing.doctor_name || '',
    // TB test
    tb_result: initialTbResult,
    tb_test_date: existing.tb_test_date || '',
    tb_test_photo: existing.tb_test_photo || '',
    // Optional tests
    hiv_tested: initialAddTests,
    hepatitis_tested: initialAddTests,
    // First aid
    first_aid_certified: existing.first_aid_certified || false,
    first_aid_cert_photo: existing.first_aid_cert_photo || '',
    first_aid_cert_date: existing.first_aid_cert_date || '',
  });

  // ── Long-term robust health data sync ─────────────────────────────────────
  React.useEffect(() => {
    if (candidateId) {
      loadScoreData(candidateId);
    }
  }, [candidateId]);

  React.useEffect(() => {
    const currentData = getScoreData(candidateId || 'demo');
    if (currentData) {
      const statusObj = HEALTH_STATUS.find(
        h => h.name === currentData.health_status
      ) || (currentData.medical_cert_valid ? HEALTH_STATUS[0] : null);

      const tbObj = TB_RESULTS.find(
        t => t.name === currentData.tb_result
      ) || (currentData.tb_test_negative ? TB_RESULTS[0] : null);

      const clinicObj = CLINIC_TYPES.find(
        c => c.name === currentData.clinic_type
      ) || null;

      const addTestsObj = YES_NO.find(
        o => o.name === (currentData.additional_tests_done ? 'Yes' : null)
      ) || null;

      setForm(prev => ({
        medical_cert_photo: prev.medical_cert_photo || currentData.medical_cert_photo || '',
        medical_cert_date: prev.medical_cert_date || currentData.medical_cert_date || '',
        medical_cert_expiry: prev.medical_cert_expiry || currentData.medical_cert_expiry || '',
        health_status: prev.health_status || statusObj,
        clinic_name: prev.clinic_name || currentData.clinic_name || '',
        clinic_type: prev.clinic_type || clinicObj,
        doctor_name: prev.doctor_name || currentData.doctor_name || '',
        tb_result: prev.tb_result || tbObj,
        tb_test_date: prev.tb_test_date || currentData.tb_test_date || '',
        tb_test_photo: prev.tb_test_photo || currentData.tb_test_photo || '',
        hiv_tested: prev.hiv_tested || addTestsObj,
        hepatitis_tested: prev.hepatitis_tested || addTestsObj,
        first_aid_certified: prev.first_aid_certified || currentData.first_aid_certified || false,
        first_aid_cert_photo: prev.first_aid_cert_photo || currentData.first_aid_cert_photo || '',
        first_aid_cert_date: prev.first_aid_cert_date || currentData.first_aid_cert_date || '',
      }));
    }
  }, [candidateId, loadScoreData, getScoreData]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const healthPts = getScore(candidateId || 'demo').breakdown.health;

  const set = (key, val) => {
    setForm(p => ({...p, [key]: val}));
    setErrors(p => ({...p, [key]: ''}));
  };

  const pickImage = async (field) => {
    Alert.alert(
      'Upload Document Photo',
      'Choose photo source:',
      [
        {
          text: '📷 Take Photo (Camera)',
          onPress: async () => {
            try {
              const res = await launchCamera({
                mediaType: 'photo',
                quality: 0.8,
                saveToPhotos: false,
              });
              if (res.assets && res.assets[0]) {
                if (res.assets[0].fileSize > 5 * 1024 * 1024) {
                  Alert.alert('File too large', 'Please select an image under 5 MB.');
                  return;
                }
                set(field, res.assets[0].uri);
              }
            } catch (e) {
              console.log('Camera error', e);
            }
          },
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: async () => {
            try {
              const res = await launchImageLibrary({
                mediaType: 'photo',
                selectionLimit: 1,
                includeBase64: false,
              });
              if (res.assets && res.assets[0]) {
                if (res.assets[0].fileSize > 5 * 1024 * 1024) {
                  Alert.alert('File too large', 'Please select an image under 5 MB.');
                  return;
                }
                set(field, res.assets[0].uri);
              }
            } catch (e) {
              console.log('Gallery error', e);
            }
          },
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  };

  const validate = () => {
    const e = {};
    const existingData = getScoreData(candidateId || 'demo');
    if (!form.medical_cert_photo && !existingData.medical_cert_photo && !existingData.medical_cert_valid) {
      e.medical_cert_photo = 'Please upload medical certificate';
    }
    if (!form.health_status && !existingData.health_status) {
      e.health_status = 'Please select health status';
    }
    if (form.medical_cert_expiry) {
      const parts = form.medical_cert_expiry.split('/');
      if (parts.length === 3) {
        const expDate = new Date(+parts[2], +parts[1] - 1, +parts[0]);
        if (isNaN(expDate.getTime())) {
          e.medical_cert_expiry = 'Invalid date format (use DD/MM/YYYY)';
        }
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      if (!candidateId) {
        throw new Error('Create the worker profile before submitting health documents.');
      }

      if (form.medical_cert_photo && !form.medical_cert_photo.startsWith('http')) {
        await uploadDocument(
          candidateId,
          'medical_certificate',
          form.medical_cert_photo,
          'medical-certificate.jpg',
        ).catch(e => console.log('Medical cert upload fallback:', e));
      }
      if (form.tb_test_photo && !form.tb_test_photo.startsWith('http')) {
        await uploadDocument(candidateId, 'tb_test', form.tb_test_photo, 'tb-test.jpg')
          .catch(e => console.log('TB test upload fallback:', e));
      }
      if (form.first_aid_cert_photo && !form.first_aid_cert_photo.startsWith('http')) {
        await uploadDocument(candidateId, 'first_aid_certificate', form.first_aid_cert_photo, 'first-aid.jpg')
          .catch(e => console.log('First aid cert upload fallback:', e));
      }

      const medValid = !!form.medical_cert_photo && (form.health_status?.name === 'Fit for Work' || !form.health_status);
      const tbNeg    = form.tb_result?.name === 'Negative';
      const addDone  = form.hiv_tested?.name === 'Yes' || form.hepatitis_tested?.name === 'Yes';
      const faCert   = !!(form.first_aid_cert_photo || form.first_aid_certified);

      await updateScoreData(candidateId, {
        medical_cert_valid:    medValid,
        tb_test_negative:      tbNeg,
        additional_tests_done: addDone,
        first_aid_certified:   faCert,
        medical_cert_date: form.medical_cert_date,
        medical_cert_expiry: form.medical_cert_expiry,
        health_status: form.health_status?.name,
        clinic_name: form.clinic_name,
        clinic_type: form.clinic_type?.name,
        doctor_name: form.doctor_name,
        tb_test_date: form.tb_test_date,
        first_aid_cert_date: form.first_aid_cert_date,
        health_documents_submitted: true,
      });

      setModal({
        visible: true,
        fail: false,
        title: 'Health Documents Saved ✓',
        message: `Health documents for ${candidateName || 'worker'} have been saved and trust score points updated.`,
      });
    } catch (err) {
      setModal({visible: true, fail: true, title: 'Error', message: err?.message || 'Could not save. Please try again.'});
    } finally {
      setIsLoading(false);
    }
  };

  // ── expiry status helper ──────────────────────────────────────────────────
  const expiryStatus = (dateStr) => {
    if (!dateStr) return null;
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;
    const d = new Date(+parts[2], +parts[1] - 1, +parts[0]);
    const daysLeft = Math.round((d - Date.now()) / 86400000);
    if (daysLeft < 0)  return {label: 'EXPIRED',     bg: color.light_red,   text: color.red};
    if (daysLeft < 30) return {label: `Expires in ${daysLeft} days`, bg: color.light_yellow, text: color.yellow};
    return                    {label: 'Valid',        bg: color.light_green, text: color.green};
  };

  const ExpiryChip = ({dateStr}) => {
    const s = expiryStatus(dateStr);
    if (!s) return null;
    return (
      <View style={[styles.expiryChip, {backgroundColor: s.bg}]}>
        <Text style={[{color: s.text, fontSize: scale(10), fontFamily: 'Kanit-Regular'}]}>
          {s.label}
        </Text>
      </View>
    );
  };

  const PhotoUploadBox = ({label, field, uri, required}) => (
    <View style={{marginBottom: 10}}>
      <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), textTransform: 'capitalize', marginBottom: 4}]}>
        {label}{required ? ' *' : ''}
      </Text>
      <TouchableOpacity
        style={[styles.photoBox, errors[field] && {borderColor: color.red}]}
        onPress={() => pickImage(field)}>
        {uri ? (
          <>
            <Image source={{uri}} style={styles.photoPreview} resizeMode="cover" />
            <View style={styles.changeOverlay}>
              <Text style={{color: color.white, fontSize: scale(10), fontFamily: 'Kanit-Regular'}}>Change</Text>
            </View>
          </>
        ) : (
          <View style={styles.photoPlaceholder}>
            <MaterialCommunityIcons name="file-document-plus-outline" size={26} color={color.outline} />
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginTop: 4}]}>Tap to upload</Text>
          </View>
        )}
      </TouchableOpacity>
      {errors[field] ? <Text style={styles.errorText}>{errors[field]}</Text> : null}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.scroll}>

      {/* ── Medical Certificate ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="file-certificate-outline" size={20} color="#E91E63" />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 8, color: '#E91E63'}]}>
            Medical Certificate
          </Text>
        </View>

        <PhotoUploadBox
          label="Upload Medical Certificate"
          field="medical_cert_photo"
          uri={form.medical_cert_photo}
          required
        />

        <View style={styles.rowHalf}>
          <View style={{flex: 1}}>
            <CustomTextInput
              label="issue_date"
              placeholder="DD/MM/YYYY"
              input={form.medical_cert_date}
              setInput={v => set('medical_cert_date', v)}
              keyboardType="numbers-and-punctuation"
              error={errors.medical_cert_date}
            />
          </View>
          <View style={{flex: 1}}>
            <CustomTextInput
              label="expiry_date"
              placeholder="DD/MM/YYYY"
              input={form.medical_cert_expiry}
              setInput={v => set('medical_cert_expiry', v)}
              keyboardType="numbers-and-punctuation"
            />
            <ExpiryChip dateStr={form.medical_cert_expiry} />
          </View>
        </View>

        <CustomDropDown
          label="health_status"
          data={HEALTH_STATUS}
          currentSelected={form.health_status}
          setSelected={val => set('health_status', val)}
          PlaceHolders="Select health status"
          error={errors.health_status}
        />

        <CustomTextInput
          label="clinic_hospital_name"
          placeholder="enter_here"
          input={form.clinic_name}
          setInput={v => set('clinic_name', v)}
          error={errors.clinic_name}
        />

        <CustomDropDown
          label="clinic_type"
          data={CLINIC_TYPES}
          currentSelected={form.clinic_type}
          setSelected={val => set('clinic_type', val)}
          PlaceHolders="Select clinic type"
        />

        <CustomTextInput
          label="doctor_name"
          placeholder="enter_here (optional)"
          input={form.doctor_name}
          setInput={v => set('doctor_name', v)}
          optional
          autoCapitalize="words"
        />
      </View>

      {/* ── TB Test ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="lungs" size={20} color="#9C27B0" />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 8, color: '#9C27B0'}]}>
            TB Test
          </Text>
          <View style={[styles.requiredChip, {backgroundColor: '#F3E5F5'}]}>
            <Text style={[{color: '#9C27B0', fontSize: scale(9), fontFamily: 'Kanit-Regular'}]}>
              Required for live-in
            </Text>
          </View>
        </View>

        <CustomDropDown
          label="tb_test_result"
          data={TB_RESULTS}
          currentSelected={form.tb_result}
          setSelected={val => set('tb_result', val)}
          PlaceHolders="Select result"
          error={errors.tb_result}
        />

        <CustomTextInput
          label="test_date"
          placeholder="DD/MM/YYYY"
          input={form.tb_test_date}
          setInput={v => set('tb_test_date', v)}
          keyboardType="numbers-and-punctuation"
          error={errors.tb_test_date}
        />

        <PhotoUploadBox
          label="Upload TB Test Document (optional)"
          field="tb_test_photo"
          uri={form.tb_test_photo}
        />
      </View>

      {/* ── Optional Tests ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="test-tube" size={20} color="#FF9800" />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 8, color: '#FF9800'}]}>
            Additional Tests
          </Text>
          <View style={[styles.requiredChip, {backgroundColor: '#FFF3E0'}]}>
            <Text style={[{color: '#FF9800', fontSize: scale(9), fontFamily: 'Kanit-Regular'}]}>
              Optional — with consent
            </Text>
          </View>
        </View>

        <CustomDropDown
          label="hiv_test_done"
          data={YES_NO}
          currentSelected={form.hiv_tested}
          setSelected={val => set('hiv_tested', val)}
          PlaceHolders="Has HIV/AIDS test been done?"
        />

        <CustomDropDown
          label="hepatitis_test_done"
          data={YES_NO}
          currentSelected={form.hepatitis_tested}
          setSelected={val => set('hepatitis_tested', val)}
          PlaceHolders="Has Hepatitis B/C test been done?"
        />
      </View>

      {/* ── First Aid ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="medical-bag" size={20} color="#4CAF50" />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 8, color: '#4CAF50'}]}>
            First Aid Certification
          </Text>
          <View style={[styles.requiredChip, {backgroundColor: '#E8F5E9'}]}>
            <Text style={[{color: '#4CAF50', fontSize: scale(9), fontFamily: 'Kanit-Regular'}]}>
              +2 pts
            </Text>
          </View>
        </View>

        <PhotoUploadBox
          label="Upload First Aid Certificate (optional)"
          field="first_aid_cert_photo"
          uri={form.first_aid_cert_photo}
        />

        <CustomTextInput
          label="cert_date"
          placeholder="DD/MM/YYYY (optional)"
          input={form.first_aid_cert_date}
          setInput={v => set('first_aid_cert_date', v)}
          keyboardType="numbers-and-punctuation"
          optional
        />
      </View>

      {/* Privacy note */}
      <View style={styles.infoBox}>
        <MaterialCommunityIcons name="lock-outline" size={18} color={color.primary} />
        <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 8, color: color.textGray}]}>
          Health information is stored with full encryption. Shared with households only with worker consent, in compliance with Ethiopian Data Protection Law.
        </Text>
      </View>

      <View style={{marginBottom: 40}}>
        <Button
          theme="primary"
          label={isLoading ? 'saving...' : 'save_health_documents'}
          onPress={handleSubmit}
          disabled={isLoading}
        />
      </View>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => setModal(p => ({...p, visible: false}))}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  scoreCard: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    elevation: 2,
  },
  checkRow: {flexDirection: 'row', alignItems: 'center'},
  section: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  rowHalf: {flexDirection: 'row', gap: 10},
  photoBox: {
    borderWidth: 1.5,
    borderColor: color.outline,
    borderRadius: 10,
    height: 100,
    overflow: 'hidden',
    position: 'relative',
    borderStyle: 'dashed',
  },
  photoPreview: {width: '100%', height: '100%'},
  photoPlaceholder: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  changeOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    paddingVertical: 3,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: color.white_primary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  expiryChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 2,
    marginBottom: 6,
  },
  requiredChip: {
    marginLeft: 'auto',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  errorText: {
    color: color.red,
    fontSize: scale(11),
    marginTop: 3,
    fontFamily: 'Kanit-Regular',
  },
});
