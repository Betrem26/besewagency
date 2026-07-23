/**
 * Layer 1: Family References
 * Primary contact (parent/sibling/spouse) + secondary (extended family)
 * Updates: family_refs_verified → +5 pts
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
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

const RELATIONSHIPS = [
  {id: 1, name: 'Father'},
  {id: 2, name: 'Mother'},
  {id: 3, name: 'Sibling'},
  {id: 4, name: 'Spouse'},
  {id: 5, name: 'Uncle/Aunt'},
  {id: 6, name: 'Cousin'},
  {id: 7, name: 'Grandparent'},
  {id: 8, name: 'Other'},
];

const emptyRef = () => ({
  full_name: '',
  relationship: null,
  phone: '+251',
  address: '',
  kebele: '',
  verified: false,
  verification_method: null,
});

const VERIFICATION_METHODS = [
  {id: 1, name: 'Phone Call'},
  {id: 2, name: 'Video Call'},
  {id: 3, name: 'SMS Verification'},
];

export default function FamilyReferenceForm({candidateId, candidateName, onBack}) {
  const {translate} = useContext(PreferenceContext);
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);

  const existing = getScoreData(candidateId || 'demo');
  const savedRefs = existing.family_references || [emptyRef(), emptyRef()];

  const [refs, setRefs] = useState(savedRefs.length >= 1 ? savedRefs : [emptyRef(), emptyRef()]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const setRefField = (index, key, val) => {
    setRefs(prev => {
      const updated = [...prev];
      updated[index] = {...updated[index], [key]: val};
      return updated;
    });
    setErrors(p => ({...p, [`${index}_${key}`]: ''}));
  };

  const validate = () => {
    const e = {};
    // Primary reference (index 0) is required
    if (!refs[0].full_name)    e['0_full_name']    = 'Please enter full name';
    if (!refs[0].relationship) e['0_relationship'] = 'Please select relationship';
    if (!refs[0].phone || refs[0].phone === '+251')
                               e['0_phone']        = 'Please enter phone number';
    if (refs[0].phone && refs[0].phone.replace(/\s/g, '').length < 10)
                               e['0_phone']        = 'Invalid phone number';
    if (!refs[0].address)      e['0_address']      = 'Please enter address';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const simulateVerification = async (index) => {
    // Simulate SMS or call verification
    await new Promise(r => setTimeout(r, 800));
    setRefField(index, 'verified', true);
    setRefField(index, 'verification_method', {id: 1, name: 'Phone Call'});
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      // Verify at least primary ref
      await simulateVerification(0);

      const verified = refs.filter(r => r.full_name && r.phone).length >= 1;

      await updateScoreData(candidateId || 'demo', {
        family_refs_verified: verified,
        family_references: refs,
      });

      setModal({
        visible: true,
        fail: false,
        title: 'Family References Saved',
        message: `${refs.filter(r => r.full_name).length} family reference(s) saved. +5 trust points added.`,
      });
    } catch {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not save references.'});
    } finally {
      setIsLoading(false);
    }
  };

  const ReferenceCard = ({ref: r, index}) => (
    <View style={[styles.refCard, index === 0 && {borderTopWidth: 3, borderTopColor: '#E91E63'}]}>
      <View style={styles.refCardHeader}>
        <View style={[styles.refNumBadge, {backgroundColor: index === 0 ? '#E91E63' : color.outline}]}>
          <Text style={[{color: color.white, fontFamily: 'Kanit-Regular', fontSize: scale(11)}]}>
            {index === 0 ? 'Primary' : `Contact ${index + 1}`}
          </Text>
        </View>
        {index === 0 && (
          <View style={styles.requiredBadge}>
            <Text style={[{color: color.red, fontSize: scale(10), fontFamily: 'Kanit-Regular'}]}>Required</Text>
          </View>
        )}
        {r.verified && (
          <View style={styles.verifiedBadge}>
            <AntDesign name="checkcircle" size={12} color={color.green} />
            <Text style={[{color: color.green, fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular'}]}>
              Verified
            </Text>
          </View>
        )}
      </View>

      <CustomTextInput
        label="full_name"
        placeholder="enter_here"
        input={r.full_name}
        setInput={v => setRefField(index, 'full_name', v)}
        autoCapitalize="words"
        error={errors[`${index}_full_name`]}
      />

      <CustomDropDown
        label="relationship"
        data={RELATIONSHIPS}
        currentSelected={r.relationship}
        setSelected={val => setRefField(index, 'relationship', val)}
        PlaceHolders="Select relationship"
        error={errors[`${index}_relationship`]}
      />

      <CustomTextInput
        label="phone_number"
        placeholder="+251XXXXXXXXX"
        input={r.phone}
        setInput={v => setRefField(index, 'phone', v)}
        keyboardType="phone-pad"
        error={errors[`${index}_phone`]}
      />

      <CustomTextInput
        label="home_address"
        placeholder="Kebele / Woreda / City"
        input={r.address}
        setInput={v => setRefField(index, 'address', v)}
        error={errors[`${index}_address`]}
      />

      <CustomTextInput
        label="kebele"
        placeholder="enter_here (optional)"
        input={r.kebele}
        setInput={v => setRefField(index, 'kebele', v)}
        optional
      />

      {/* Verification method row */}
      <View style={styles.verifyRow}>
        <MaterialCommunityIcons name="phone-check" size={16} color={color.primary} />
        <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginLeft: 5, flex: 1}]}>
          Verification: {r.verified ? r.verification_method?.name || 'Phone Call' : 'Pending'}
        </Text>
        {!r.verified && r.full_name && r.phone.length > 7 && (
          <TouchableOpacity
            style={styles.verifyBtn}
            onPress={() => simulateVerification(index)}>
            <Text style={[{color: color.primary, fontSize: scale(11), fontFamily: 'Kanit-Regular'}]}>
              Verify Now
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Entypo name="chevron-left" size={26} color={color.textBlack} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>References</Text>
        </TouchableOpacity>
        <View style={styles.layerBadge}>
          <MaterialCommunityIcons name="home-heart" size={16} color="#E91E63" />
          <Text style={[{color: '#E91E63', fontSize: scale(11), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
            Family · +5 pts
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.descCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 4}]}>
            Family References
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            Provide at least one family contact who can verify the worker's identity and character. A secondary contact is recommended for emergencies.
          </Text>
        </View>

        {refs.map((r, i) => (
          <ReferenceCard key={i} ref={r} index={i} />
        ))}

        {refs.length < 3 && (
          <TouchableOpacity
            style={styles.addMoreBtn}
            onPress={() => setRefs(p => [...p, emptyRef()])}>
            <AntDesign name="pluscircleo" size={18} color={color.primary} />
            <Text style={[textStyles.text_regular, {color: color.primary, marginLeft: 6, fontSize: scale(13)}]}>
              Add another contact
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.infoBox}>
          <MaterialCommunityIcons name="shield-check-outline" size={16} color={color.primary} />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 6, color: color.textGray}]}>
            Family contacts will be verified via phone call or SMS. Their information is kept confidential.
          </Text>
        </View>

        <View style={styles.btnWrap}>
          <Button
            theme="primary"
            label={isLoading ? 'saving...' : 'save_family_references'}
            onPress={handleSave}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => { setModal(p => ({...p, visible: false})); if (!modal.fail) onBack(); }}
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
  backBtn: {flexDirection: 'row', alignItems: 'center'},
  layerBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FCE4EC', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  descCard: {
    backgroundColor: color.white, borderRadius: 12, padding: 14, marginBottom: 14, elevation: 2,
  },
  refCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2,
  },
  refCardHeader: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  refNumBadge: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  requiredBadge: {
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
    backgroundColor: color.light_red,
  },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.light_green, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  verifyRow: {
    flexDirection: 'row', alignItems: 'center', marginTop: 8,
    backgroundColor: color.white_primary, borderRadius: 8, padding: 8,
  },
  verifyBtn: {
    paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: color.light_primary, borderRadius: 8,
  },
  addMoreBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 12, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: color.primary, borderRadius: 12, marginBottom: 14,
  },
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.white_primary, borderRadius: 10, padding: 12, marginBottom: 14,
  },
  btnWrap: {marginTop: 4},
});
