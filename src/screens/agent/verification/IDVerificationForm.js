/**
 * National ID Verification Form
 * Captures: ID type, ID number, front & back photo, expiry date, address
 * On submit → updates TrustScoreContext (identity dimension)
 */
import React, {useContext, useEffect, useState} from 'react';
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
import {launchImageLibrary} from 'react-native-image-picker';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';

const ID_TYPES = [
  {id: 1, name: 'National ID'},
  {id: 2, name: 'Kebele ID'},
  {id: 3, name: 'Passport'},
  {id: 4, name: 'Driving Licence'},
];

const REGIONS = [
  {id: 1, name: 'Addis Ababa'},
  {id: 2, name: 'Amhara'},
  {id: 3, name: 'Oromia'},
  {id: 4, name: 'Tigray'},
  {id: 5, name: 'SNNPR'},
  {id: 6, name: 'Somali'},
  {id: 7, name: 'Dire Dawa'},
  {id: 8, name: 'Harari'},
  {id: 9, name: 'Afar'},
  {id: 10, name: 'Benishangul-Gumuz'},
  {id: 11, name: 'Gambela'},
  {id: 12, name: 'Sidama'},
];

export default function IDVerificationForm({candidateId, candidateName, navigation}) {
  const {translate} = useContext(PreferenceContext);
  const {updateScoreData, getScoreData, getScore} = useContext(TrustScoreContext);
  const {uploadDocument} = useContext(PartyContext);

  const existing = getScoreData(candidateId || 'demo');
  const [form, setForm] = useState({
    id_type: null,
    id_number: existing.id_number || '',
    full_name: existing.full_name || candidateName || '',
    date_of_birth: existing.date_of_birth || '',
    region: null,
    woreda: existing.woreda || '',
    kebele: existing.kebele || '',
    expiry_date: existing.id_expiry_date || '',
    id_front_photo: existing.id_front_photo || '',
    id_back_photo: existing.id_back_photo || '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const scoreResult = getScore(candidateId || 'demo');
  const identityPts = scoreResult.breakdown.identity;

  const set = (key, val) => {
    setForm(p => ({...p, [key]: val}));
    setErrors(p => ({...p, [key]: ''}));
  };

  const pickImage = async (field) => {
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
      console.log('Image pick error', e);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.id_type)       e.id_type    = 'Please select ID type';
    if (!form.id_number)     e.id_number  = 'Please enter ID number';
    if (form.id_number && form.id_number.length < 8)
                              e.id_number  = 'ID number must be at least 8 characters';
    if (!form.full_name)     e.full_name  = 'Please enter full name';
    if (!form.date_of_birth) e.date_of_birth = 'Please enter date of birth (DD/MM/YYYY)';
    if (!form.region)        e.region     = 'Please select region';
    if (!form.woreda)        e.woreda     = 'Please enter woreda';
    if (!form.id_front_photo) e.id_front_photo = 'Please upload front of ID';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      if (!candidateId) {
        throw new Error('Create the worker profile before submitting identity documents.');
      }

      const front = await uploadDocument(
        candidateId,
        form.id_type?.name || 'national_id',
        form.id_front_photo,
        'identity-front.jpg',
      );
      if (!front?.success) throw new Error(front?.message || 'Could not upload identity document.');
      if (form.id_back_photo) {
        const back = await uploadDocument(
          candidateId,
          `${form.id_type?.name || 'national_id'}_back`,
          form.id_back_photo,
          'identity-back.jpg',
        );
        if (!back?.success) throw new Error(back?.message || 'Could not upload identity document back.');
      }

      // Uploading evidence is not verification. Only a Fayda callback or an
      // authorized document reviewer may award identity trust points.
      await updateScoreData(candidateId, {
        national_id_verified: false,
        biometric_matched: false,
        address_verified: false,
        id_number: form.id_number,
        full_name: form.full_name,
        date_of_birth: form.date_of_birth,
        id_expiry_date: form.expiry_date,
        id_type: form.id_type?.name,
        id_region: form.region?.name,
        id_woreda: form.woreda,
        id_kebele: form.kebele,
        identity_documents_submitted: true,
      });

      setModal({
        visible: true,
        fail: false,
        title: 'ID Submitted for Review',
        message: `Identity documents for ${form.full_name} were uploaded. Trust points will be awarded only after an authorized verification is completed.`,
      });
    } catch (err) {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not save verification. Please try again.'});
    } finally {
      setIsLoading(false);
    }
  };

  const PhotoUploadBox = ({label, field, uri}) => (
    <View style={styles.photoBoxWrap}>
      <Text style={[textStyles.text_regular_gray, {textTransform: 'capitalize', marginBottom: 4, fontSize: scale(12)}]}>
        {label}
      </Text>
      <TouchableOpacity
        style={[styles.photoBox, errors[field] && {borderColor: color.red}]}
        onPress={() => pickImage(field)}>
        {uri ? (
          <Image source={{uri}} style={styles.photoPreview} resizeMode="cover" />
        ) : (
          <View style={styles.photoPlaceholder}>
            <MaterialCommunityIcons name="camera-plus-outline" size={28} color={color.outline} />
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginTop: 4}]}>
              Tap to upload
            </Text>
          </View>
        )}
        {uri ? (
          <View style={styles.changeOverlay}>
            <Text style={{color: color.white, fontSize: scale(10), fontFamily: 'Kanit-Regular'}}>
              Change
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
      {errors[field] ? (
        <Text style={styles.errorText}>{errors[field]}</Text>
      ) : null}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {/* Score progress bar */}
      <View style={styles.scoreCard}>
        <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginBottom: 8}]}>
          Identity Score Progress
        </Text>
        <TrustScoreBar label="Identity Verification" score={identityPts} maxScore={25} barColor="#3680E1" />
        <View style={styles.checkList}>
          {[
            {label: 'National ID verified (+10)',   done: existing.national_id_verified},
            {label: 'Biometric matched (+5)',        done: existing.biometric_matched},
            {label: 'Address verified (+5)',         done: existing.address_verified},
            {label: 'Criminal record clean (+5)',    done: existing.criminal_record_clean},
          ].map((item, i) => (
            <View key={i} style={styles.checkRow}>
              <AntDesign
                name={item.done ? 'checkcircle' : 'clockcircleo'}
                size={13}
                color={item.done ? color.green : color.outline}
              />
              <Text style={[textStyles.text_regular, {fontSize: scale(11), marginLeft: 5, color: item.done ? color.textBlack : color.textGray}]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginBottom: 12, color: color.primary}]}>
          National ID Details
        </Text>

        <CustomDropDown
          label="id_type"
          data={ID_TYPES}
          currentSelected={form.id_type}
          setSelected={val => set('id_type', val)}
          PlaceHolders="Select ID Type"
          error={errors.id_type}
        />

        <CustomTextInput
          label="id_number"
          placeholder="enter_here"
          input={form.id_number}
          setInput={v => set('id_number', v)}
          error={errors.id_number}
        />

        <CustomTextInput
          label="full_name"
          placeholder="enter_here"
          input={form.full_name}
          setInput={v => set('full_name', v)}
          autoCapitalize="words"
          error={errors.full_name}
        />

        <CustomTextInput
          label="date_of_birth"
          placeholder="DD/MM/YYYY"
          input={form.date_of_birth}
          setInput={v => set('date_of_birth', v)}
          keyboardType="numbers-and-punctuation"
          error={errors.date_of_birth}
        />

        <CustomTextInput
          label="id_expiry_date"
          placeholder="DD/MM/YYYY (optional)"
          input={form.expiry_date}
          setInput={v => set('expiry_date', v)}
          keyboardType="numbers-and-punctuation"
          optional
        />
      </View>

      <View style={styles.section}>
        <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginBottom: 12, color: color.primary}]}>
          Address (Kebele Verification)
        </Text>

        <CustomDropDown
          label="region"
          data={REGIONS}
          currentSelected={form.region}
          setSelected={val => set('region', val)}
          PlaceHolders="Select Region"
          error={errors.region}
        />

        <CustomTextInput
          label="woreda"
          placeholder="enter_here"
          input={form.woreda}
          setInput={v => set('woreda', v)}
          error={errors.woreda}
        />

        <CustomTextInput
          label="kebele"
          placeholder="enter_here (optional)"
          input={form.kebele}
          setInput={v => set('kebele', v)}
          optional
        />
      </View>

      <View style={styles.section}>
        <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginBottom: 12, color: color.primary}]}>
          ID Card Photos
        </Text>
        <View style={styles.photoRow}>
          <PhotoUploadBox
            label="Front of ID *"
            field="id_front_photo"
            uri={form.id_front_photo}
          />
          <PhotoUploadBox
            label="Back of ID (optional)"
            field="id_back_photo"
            uri={form.id_back_photo}
          />
        </View>
      </View>

      {/* Info note */}
      <View style={styles.infoBox}>
        <MaterialCommunityIcons name="shield-lock-outline" size={18} color={color.primary} />
        <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 8, color: color.textGray}]}>
          All ID data is encrypted and stored securely. It is only used for verification purposes and will not be shared without consent.
        </Text>
      </View>

      <View style={styles.btnWrap}>
        <Button
          theme="primary"
          label={isLoading ? 'saving...' : 'save_verification'}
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
  checkList: {marginTop: 8, gap: 6},
  checkRow: {flexDirection: 'row', alignItems: 'center'},
  section: {
    backgroundColor: color.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  photoRow: {flexDirection: 'row', gap: 10},
  photoBoxWrap: {flex: 1},
  photoBox: {
    borderWidth: 1.5,
    borderColor: color.outline,
    borderRadius: 10,
    overflow: 'hidden',
    height: 110,
    borderStyle: 'dashed',
    position: 'relative',
  },
  photoPreview: {width: '100%', height: '100%'},
  photoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  btnWrap: {marginTop: 4},
  errorText: {
    color: color.red,
    fontSize: scale(11),
    marginTop: 3,
    fontFamily: 'Kanit-Regular',
  },
});
