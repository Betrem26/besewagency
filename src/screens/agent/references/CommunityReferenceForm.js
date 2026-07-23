/**
 * Layer 3: Community References
 * Kebele Chairman / Administrator + Training Institution
 * Updates: community_ref_verified → +3 pts
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Entypo from 'react-native-vector-icons/Entypo';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';

const COMMUNITY_ROLES = [
  {id: 1, name: 'Kebele Chairman'},
  {id: 2, name: 'Kebele Administrator'},
  {id: 3, name: 'Community Leader'},
  {id: 4, name: 'Religious Leader'},
  {id: 5, name: 'Village Elder'},
];

const TRAINING_TYPES = [
  {id: 1, name: 'Domestic Work Training'},
  {id: 2, name: 'Childcare Training'},
  {id: 3, name: 'Elderly Care Training'},
  {id: 4, name: 'Cooking/Catering Course'},
  {id: 5, name: 'First Aid Course'},
  {id: 6, name: 'Language Training'},
  {id: 7, name: 'Other'},
];

export default function CommunityReferenceForm({candidateId, candidateName, onBack}) {
  const {translate} = useContext(PreferenceContext);
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);

  const existing = getScoreData(candidateId || 'demo');
  const saved = existing.community_reference || {};
  const savedTraining = existing.training_reference || {};

  const [communityRef, setCommunityRef] = useState({
    ref_name:     saved.ref_name     || '',
    role:         saved.role         || null,
    phone:        saved.phone        || '+251',
    kebele:       saved.kebele       || '',
    woreda:       saved.woreda       || '',
    no_criminal:  saved.no_criminal  ?? null,
    address_confirmed: saved.address_confirmed ?? null,
    verified:     saved.verified     || false,
  });

  const [trainingRef, setTrainingRef] = useState({
    institution_name: savedTraining.institution_name || '',
    training_type:    savedTraining.training_type    || null,
    trainer_name:     savedTraining.trainer_name     || '',
    phone:            savedTraining.phone            || '+251',
    completion_date:  savedTraining.completion_date  || '',
    behavior_rating:  savedTraining.behavior_rating  || 0,
    has_cert:         savedTraining.has_cert         ?? null,
    verified:         savedTraining.verified         || false,
  });

  const [hasCommunityRef, setHasCommunityRef] = useState(!!saved.ref_name);
  const [hasTrainingRef, setHasTrainingRef] = useState(!!savedTraining.institution_name);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const setCF = (k, v) => { setCommunityRef(p => ({...p, [k]: v})); setErrors(p => ({...p, [`c_${k}`]: ''})); };
  const setTF = (k, v) => { setTrainingRef(p => ({...p, [k]: v})); setErrors(p => ({...p, [`t_${k}`]: ''})); };

  const validate = () => {
    const e = {};
    if (hasCommunityRef) {
      if (!communityRef.ref_name) e.c_ref_name = 'Please enter name';
      if (!communityRef.role)     e.c_role     = 'Please select role';
      if (!communityRef.phone || communityRef.phone === '+251')
                                  e.c_phone    = 'Please enter phone number';
      if (!communityRef.kebele)   e.c_kebele   = 'Please enter kebele';
    }
    if (hasTrainingRef) {
      if (!trainingRef.institution_name) e.t_institution_name = 'Please enter institution name';
      if (!trainingRef.training_type)    e.t_training_type    = 'Please select training type';
    }
    if (!hasCommunityRef && !hasTrainingRef) {
      e.general = 'Please add at least one community reference';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const YES_NO = [{id: 1, name: 'Yes'}, {id: 2, name: 'No'}];

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      await new Promise(r => setTimeout(r, 900));

      const verified =
        (hasCommunityRef && communityRef.ref_name && communityRef.phone.length > 7) ||
        (hasTrainingRef && trainingRef.institution_name);

      await updateScoreData(candidateId || 'demo', {
        community_ref_verified: verified,
        community_reference: hasCommunityRef ? {...communityRef, verified: true} : null,
        training_reference: hasTrainingRef ? {...trainingRef, verified: true} : null,
      });

      setModal({
        visible: true, fail: false,
        title: 'Community References Saved',
        message: 'Community reference saved successfully. +3 trust points added.',
      });
    } catch {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not save references.'});
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backRow}>
          <Entypo name="chevron-left" size={26} color={color.textBlack} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>References</Text>
        </TouchableOpacity>
        <View style={[styles.layerBadge, {backgroundColor: '#F3E5F5'}]}>
          <MaterialCommunityIcons name="account-group" size={16} color="#9C27B0" />
          <Text style={[{color: '#9C27B0', fontSize: scale(11), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
            Community · +3 pts
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.descCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 4}]}>
            Community References
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            A kebele administrator or community leader can confirm the worker's address and character. Training institutions can verify skills and behavior.
          </Text>
        </View>

        {errors.general && (
          <View style={styles.errorBox}>
            <AntDesign name="exclamationcircle" size={14} color={color.red} />
            <Text style={[textStyles.text_regular, {color: color.red, fontSize: scale(12), marginLeft: 6}]}>
              {errors.general}
            </Text>
          </View>
        )}

        {/* ── Section 1: Kebele / Community Leader ── */}
        <TouchableOpacity
          style={[styles.sectionToggle, hasCommunityRef && {borderColor: '#9C27B0'}]}
          onPress={() => setHasCommunityRef(p => !p)}>
          <MaterialCommunityIcons
            name={hasCommunityRef ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={22} color={hasCommunityRef ? '#9C27B0' : color.outline}
          />
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginLeft: 8}]}>
            Kebele / Community Leader Reference
          </Text>
          <View style={[styles.ptsBadge, {backgroundColor: '#F3E5F5'}]}>
            <Text style={[{color: '#9C27B0', fontSize: scale(10), fontFamily: 'Kanit-Regular'}]}>+3 pts</Text>
          </View>
        </TouchableOpacity>

        {hasCommunityRef && (
          <View style={styles.card}>
            <CustomTextInput
              label="leader_name"
              placeholder="enter_here"
              input={communityRef.ref_name}
              setInput={v => setCF('ref_name', v)}
              autoCapitalize="words"
              error={errors.c_ref_name}
            />
            <CustomDropDown
              label="role_title"
              data={COMMUNITY_ROLES}
              currentSelected={communityRef.role}
              setSelected={val => setCF('role', val)}
              PlaceHolders="Select role"
              error={errors.c_role}
            />
            <CustomTextInput
              label="phone_number"
              placeholder="+251XXXXXXXXX"
              input={communityRef.phone}
              setInput={v => setCF('phone', v)}
              keyboardType="phone-pad"
              error={errors.c_phone}
            />
            <View style={styles.rowHalf}>
              <View style={{flex: 1}}>
                <CustomTextInput
                  label="kebele"
                  placeholder="enter_here"
                  input={communityRef.kebele}
                  setInput={v => setCF('kebele', v)}
                  error={errors.c_kebele}
                />
              </View>
              <View style={{flex: 1}}>
                <CustomTextInput
                  label="woreda"
                  placeholder="enter_here (optional)"
                  input={communityRef.woreda}
                  setInput={v => setCF('woreda', v)}
                  optional
                />
              </View>
            </View>
            <CustomDropDown
              label="confirms_no_criminal_record"
              data={YES_NO}
              currentSelected={communityRef.no_criminal}
              setSelected={val => setCF('no_criminal', val)}
              PlaceHolders="Select"
            />
            <CustomDropDown
              label="confirms_worker_address"
              data={YES_NO}
              currentSelected={communityRef.address_confirmed}
              setSelected={val => setCF('address_confirmed', val)}
              PlaceHolders="Select"
            />
            <View style={styles.verifyNote}>
              <MaterialCommunityIcons name="phone-check" size={14} color={color.primary} />
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginLeft: 5}]}>
                This reference will be verified via phone call
              </Text>
            </View>
          </View>
        )}

        {/* ── Section 2: Training Institution ── */}
        <TouchableOpacity
          style={[styles.sectionToggle, hasTrainingRef && {borderColor: '#9C27B0'}]}
          onPress={() => setHasTrainingRef(p => !p)}>
          <MaterialCommunityIcons
            name={hasTrainingRef ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={22} color={hasTrainingRef ? '#9C27B0' : color.outline}
          />
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginLeft: 8}]}>
            Training Institution Reference
          </Text>
        </TouchableOpacity>

        {hasTrainingRef && (
          <View style={styles.card}>
            <CustomTextInput
              label="institution_name"
              placeholder="enter_here"
              input={trainingRef.institution_name}
              setInput={v => setTF('institution_name', v)}
              autoCapitalize="words"
              error={errors.t_institution_name}
            />
            <CustomDropDown
              label="training_type"
              data={TRAINING_TYPES}
              currentSelected={trainingRef.training_type}
              setSelected={val => setTF('training_type', val)}
              PlaceHolders="Select training type"
              error={errors.t_training_type}
            />
            <CustomTextInput
              label="trainer_name"
              placeholder="enter_here (optional)"
              input={trainingRef.trainer_name}
              setInput={v => setTF('trainer_name', v)}
              optional
              autoCapitalize="words"
            />
            <CustomTextInput
              label="trainer_phone"
              placeholder="+251XXXXXXXXX (optional)"
              input={trainingRef.phone}
              setInput={v => setTF('phone', v)}
              keyboardType="phone-pad"
              optional
            />
            <CustomTextInput
              label="completion_date"
              placeholder="DD/MM/YYYY"
              input={trainingRef.completion_date}
              setInput={v => setTF('completion_date', v)}
              keyboardType="numbers-and-punctuation"
            />
            <CustomDropDown
              label="has_completion_certificate"
              data={YES_NO}
              currentSelected={trainingRef.has_cert}
              setSelected={val => setTF('has_cert', val)}
              PlaceHolders="Select"
            />
          </View>
        )}

        <View style={styles.infoBox}>
          <MaterialCommunityIcons name="shield-lock-outline" size={16} color={color.primary} />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 6, color: color.textGray}]}>
            Community leaders are contacted directly. Their feedback is cross-referenced with other verification data.
          </Text>
        </View>

        <View style={{marginBottom: 40}}>
          <Button
            theme="primary"
            label={isLoading ? 'saving...' : 'save_community_references'}
            onPress={handleSave}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => {setModal(p => ({...p, visible: false})); if (!modal.fail) onBack();}}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: color.light_primary,
  },
  backRow: {flexDirection: 'row', alignItems: 'center'},
  layerBadge: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  descCard: {backgroundColor: color.white, borderRadius: 12, padding: 14, marginBottom: 14, elevation: 2},
  errorBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.light_red, borderRadius: 10, padding: 10, marginBottom: 12,
  },
  sectionToggle: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.white, borderRadius: 12, padding: 14,
    marginBottom: 10, elevation: 2, borderWidth: 1.5, borderColor: color.outline,
    gap: 4,
  },
  ptsBadge: {marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8},
  card: {backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2},
  rowHalf: {flexDirection: 'row', gap: 10},
  verifyNote: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.white_primary, borderRadius: 8, padding: 8, marginTop: 4,
  },
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.white_primary, borderRadius: 10, padding: 12, marginBottom: 14,
  },
});
