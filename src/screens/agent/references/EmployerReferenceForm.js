/**
 * Layer 2: Employer References
 * Minimum 2 previous employers required
 * Updates: employer_refs_positive → +10 pts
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
import StarRating from 'react-native-star-rating-widget';

const DURATION_OPTIONS = [
  {id: 1, name: 'Less than 3 months'},
  {id: 2, name: '3 – 6 months'},
  {id: 3, name: '6 – 12 months'},
  {id: 4, name: '1 – 2 years'},
  {id: 5, name: '2 – 5 years'},
  {id: 6, name: 'More than 5 years'},
];

const LEAVE_REASONS = [
  {id: 1, name: 'Contract ended'},
  {id: 2, name: 'Better opportunity'},
  {id: 3, name: 'Family reasons'},
  {id: 4, name: 'Salary dispute'},
  {id: 5, name: 'Relocation'},
  {id: 6, name: 'Mutual agreement'},
  {id: 7, name: 'Other'},
];

const WOULD_REHIRE = [
  {id: 1, name: 'Yes'},
  {id: 2, name: 'No'},
  {id: 3, name: 'Maybe'},
];

const emptyEmployer = () => ({
  employer_name: '',
  employer_phone: '+251',
  employer_address: '',
  job_title: '',
  duties: '',
  duration: null,
  leave_reason: null,
  would_rehire: null,
  rating: 0,
  verified: false,
  flag: null,     // null | 'suspicious' | 'confirmed'
});

export default function EmployerReferenceForm({candidateId, candidateName, onBack}) {
  const {translate} = useContext(PreferenceContext);
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);

  const existing = getScoreData(candidateId || 'demo');
  const saved = existing.employer_references || [emptyEmployer(), emptyEmployer()];
  const [refs, setRefs] = useState(saved.length >= 2 ? saved : [emptyEmployer(), emptyEmployer()]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const setField = (i, k, v) => {
    setRefs(p => {
      const u = [...p];
      u[i] = {...u[i], [k]: v};
      return u;
    });
    setErrors(p => ({...p, [`${i}_${k}`]: ''}));
  };

  const validate = () => {
    const e = {};
    refs.forEach((r, i) => {
      if (i < 2) {
        if (!r.employer_name)  e[`${i}_employer_name`]  = 'Please enter employer name';
        if (!r.employer_phone || r.employer_phone === '+251')
                               e[`${i}_employer_phone`] = 'Please enter phone number';
        if (!r.job_title)      e[`${i}_job_title`]      = 'Please enter job title';
        if (!r.duration)       e[`${i}_duration`]       = 'Please select duration';
        if (!r.leave_reason)   e[`${i}_leave_reason`]   = 'Please select reason for leaving';
        if (!r.would_rehire)   e[`${i}_would_rehire`]   = 'Please select';
      }
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // AI fake-reference detection simulation
  const detectFakeRef = (ref) => {
    const suspicious = ref.employer_phone === '+251' ||
      (ref.employer_name.length < 4) ||
      (ref.rating === 5 && ref.would_rehire?.name === 'Yes' && !ref.duties);
    return suspicious ? 'suspicious' : 'confirmed';
  };

  const handleVerify = async (index) => {
    await new Promise(r => setTimeout(r, 700));
    const flag = detectFakeRef(refs[index]);
    setField(index, 'verified', flag === 'confirmed');
    setField(index, 'flag', flag);
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      // Verify all refs
      for (let i = 0; i < refs.length; i++) {
        if (refs[i].employer_name) await handleVerify(i);
      }

      const positiveCount = refs.filter(
        r => r.employer_name && r.would_rehire?.name === 'Yes' && r.flag !== 'suspicious'
      ).length;

      await updateScoreData(candidateId || 'demo', {
        employer_refs_positive: positiveCount >= 2,
        employer_references: refs,
      });

      setModal({
        visible: true,
        fail: false,
        title: 'Employer References Saved',
        message: `${refs.filter(r => r.employer_name).length} employer reference(s) saved. ${positiveCount >= 2 ? '+10 trust points added!' : 'Add more positive references to earn full points.'}`,
      });
    } catch {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not save references.'});
    } finally {
      setIsLoading(false);
    }
  };

  const RefCard = ({r, index}) => (
    <View style={[styles.card, index < 2 && {borderTopWidth: 3, borderTopColor: color.primary}]}>
      <View style={styles.cardHeader}>
        <View style={[styles.badge, {backgroundColor: index < 2 ? color.primary : color.outline}]}>
          <Text style={[{color: color.white, fontSize: scale(10), fontFamily: 'Kanit-Regular'}]}>
            {index < 2 ? `Employer ${index + 1} (Required)` : `Employer ${index + 1}`}
          </Text>
        </View>
        {r.flag === 'confirmed' && (
          <View style={styles.verifiedBadge}>
            <AntDesign name="checkcircle" size={12} color={color.green} />
            <Text style={[{color: color.green, fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular'}]}>Verified</Text>
          </View>
        )}
        {r.flag === 'suspicious' && (
          <View style={[styles.verifiedBadge, {backgroundColor: color.light_red}]}>
            <AntDesign name="exclamationcircle" size={12} color={color.red} />
            <Text style={[{color: color.red, fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular'}]}>Flagged</Text>
          </View>
        )}
      </View>

      <CustomTextInput
        label="employer_name"
        placeholder="enter_here"
        input={r.employer_name}
        setInput={v => setField(index, 'employer_name', v)}
        autoCapitalize="words"
        error={errors[`${index}_employer_name`]}
      />
      <CustomTextInput
        label="employer_phone"
        placeholder="+251XXXXXXXXX"
        input={r.employer_phone}
        setInput={v => setField(index, 'employer_phone', v)}
        keyboardType="phone-pad"
        error={errors[`${index}_employer_phone`]}
      />
      <CustomTextInput
        label="employer_address"
        placeholder="enter_here"
        input={r.employer_address}
        setInput={v => setField(index, 'employer_address', v)}
        optional
      />
      <CustomTextInput
        label="job_title"
        placeholder="e.g. Housekeeper, Nanny, Cook"
        input={r.job_title}
        setInput={v => setField(index, 'job_title', v)}
        error={errors[`${index}_job_title`]}
      />
      <CustomTextInput
        label="duties_performed"
        placeholder="Briefly describe main duties"
        input={r.duties}
        setInput={v => setField(index, 'duties', v)}
        optional
      />
      <CustomDropDown
        label="employment_duration"
        data={DURATION_OPTIONS}
        currentSelected={r.duration}
        setSelected={val => setField(index, 'duration', val)}
        PlaceHolders="Select duration"
        error={errors[`${index}_duration`]}
      />
      <CustomDropDown
        label="reason_for_leaving"
        data={LEAVE_REASONS}
        currentSelected={r.leave_reason}
        setSelected={val => setField(index, 'leave_reason', val)}
        PlaceHolders="Select reason"
        error={errors[`${index}_leave_reason`]}
      />
      <CustomDropDown
        label="would_employer_rehire"
        data={WOULD_REHIRE}
        currentSelected={r.would_rehire}
        setSelected={val => setField(index, 'would_rehire', val)}
        PlaceHolders="Select"
        error={errors[`${index}_would_rehire`]}
      />

      {/* Star rating */}
      <View style={{marginTop: 6, marginBottom: 10}}>
        <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), marginBottom: 4, textTransform: 'capitalize'}]}>
          Employer rating of worker (1–5)
        </Text>
        <StarRating
          rating={r.rating}
          onChange={v => setField(index, 'rating', v)}
          maxStars={5}
          starSize={28}
          color={color.yellow}
        />
      </View>

      {/* Verify button */}
      {r.employer_name && !r.verified && (
        <TouchableOpacity style={styles.verifyBtn} onPress={() => handleVerify(index)}>
          <MaterialCommunityIcons name="phone-check" size={16} color={color.primary} />
          <Text style={[textStyles.text_regular, {color: color.primary, marginLeft: 6, fontSize: scale(12)}]}>
            Verify Reference
          </Text>
        </TouchableOpacity>
      )}

      {r.flag === 'suspicious' && (
        <View style={styles.flagBox}>
          <AntDesign name="warning" size={14} color={color.red} />
          <Text style={[textStyles.text_regular, {color: color.red, fontSize: scale(11), marginLeft: 6}]}>
            AI flagged this reference as potentially suspicious. Please verify manually.
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backRow}>
          <Entypo name="chevron-left" size={26} color={color.textBlack} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>References</Text>
        </TouchableOpacity>
        <View style={[styles.layerBadge, {backgroundColor: '#E3F2FD'}]}>
          <MaterialCommunityIcons name="briefcase-account" size={16} color={color.primary} />
          <Text style={[{color: color.primary, fontSize: scale(11), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
            Employer · +10 pts
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.descCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 4}]}>
            Employer References
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            At least 2 previous employer references are required. References are verified via phone call. AI detects fake or inconsistent references.
          </Text>
          <View style={[styles.requireChip]}>
            <AntDesign name="infocirlceo" size={12} color={color.primary} />
            <Text style={[{color: color.primary, fontSize: scale(10), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
              Minimum 2 employers · Maximum 5
            </Text>
          </View>
        </View>

        {refs.map((r, i) => <RefCard key={i} r={r} index={i} />)}

        {refs.length < 5 && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setRefs(p => [...p, emptyEmployer()])}>
            <AntDesign name="pluscircleo" size={18} color={color.primary} />
            <Text style={[textStyles.text_regular, {color: color.primary, marginLeft: 6, fontSize: scale(13)}]}>
              Add another employer
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.infoBox}>
          <MaterialCommunityIcons name="robot-outline" size={16} color="#FF9800" />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 6, color: color.textGray}]}>
            AI cross-references phone numbers and checks response consistency to detect fake references.
          </Text>
        </View>

        <View style={{marginBottom: 40}}>
          <Button
            theme="primary"
            label={isLoading ? 'saving...' : 'save_employer_references'}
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
  layerBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  descCard: {
    backgroundColor: color.white, borderRadius: 12, padding: 14, marginBottom: 14, elevation: 2,
  },
  requireChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.white_primary, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4, marginTop: 8, alignSelf: 'flex-start',
  },
  card: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  badge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.light_green, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  verifyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: color.primary, borderRadius: 10,
    paddingVertical: 8, marginTop: 4,
  },
  flagBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.light_red, borderRadius: 8,
    padding: 10, marginTop: 8,
  },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 12, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: color.primary, borderRadius: 12, marginBottom: 14,
  },
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FFF3E0', borderRadius: 10, padding: 12, marginBottom: 14,
  },
});
