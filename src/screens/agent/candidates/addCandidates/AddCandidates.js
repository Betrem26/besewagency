/**
 * AddCandidates — Full Domestic Worker Onboarding
 * Per proposal: 6 steps covering personal info, ID verification,
 * health docs, references, skills, and trust score assignment.
 * Registers to Party /employer/candidates/manual for broker matching.
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform} from 'react-native';
import {color, textStyles} from '../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';
import {
  TrustScoreContext,
  calculateTrustScore,
} from '../../../../Hooks/useContext/TrustScoreContext';
import {PartyContext} from '../../../../Hooks/useContext/PartyContext';
import {navigateBroker} from '../../../../navigation/brokerNavigate';
import {
  saveCandidateTrustMeta,
  tierFromScore,
} from '../../../../utils/brokerCandidateTrust';
import Step1Personal from './steps/Step1Personal';
import Step2Identity from './steps/Step2Identity';
import Step3Health from './steps/Step3Health';
import Step4References from './steps/Step4References';
import Step5Skills from './steps/Step5Skills';
import Step6Review from './steps/Step6Review';
import {CANDIDATE_URL} from '../../../../config/api';

const STEPS = [
  {label: 'Personal', icon: 'account-outline'},
  {label: 'ID Verify', icon: 'card-account-details-outline'},
  {label: 'Health', icon: 'heart-pulse'},
  {label: 'References', icon: 'account-multiple-check'},
  {label: 'Skills', icon: 'star-circle-outline'},
  {label: 'Review', icon: 'check-circle-outline'},
];

function AddCandidates({navigation}) {
  const {updateScoreData} = useContext(TrustScoreContext);
  const {registerCandidateManual} = useContext(PartyContext);
  const [step, setStep] = useState(0);
  const [modal, setModal] = useState({
    visible: false,
    fail: false,
    title: '',
    message: '',
    id: '',
  });
  const [isLoading, setLoading] = useState(false);

  const [candidate, setCandidate] = useState({
    first_name: '',
    last_name: '',
    phone_number: '+251',
    gender: {id: 1, name: 'male'},
    dob: '',
    region: '',
    city: '',
    woreda: '',
    kebele: '',
    education_level: {id: 1, name: 'any'},
    photo: '',
    id_type: {id: 3, name: 'National ID'},
    id_num: '',
    id_front_photo: '',
    id_back_photo: '',
    id_expiry: '',
    criminal_record_clean: false,
    address_verified: false,
    medical_cert_photo: '',
    medical_cert_date: '',
    medical_cert_expiry: '',
    health_status: null,
    clinic_name: '',
    tb_result: null,
    tb_test_date: '',
    tb_test_photo: '',
    hiv_tested: null,
    first_aid_cert_photo: '',
    family_refs: [],
    employer_refs: [],
    community_ref: null,
    peer_refs: [],
    job_category: null,
    job_title: '',
    experience_level: {id: 1, name: '0-2 years'},
    domestic_skills: [],
    languages: [],
    personal_skills: '',
    salary_expectation: '',
    cv: '',
  });

  const set = (key, val) => setCandidate(p => ({...p, [key]: val}));

  const next = () => setStep(p => Math.min(p + 1, STEPS.length - 1));
  const back = () => setStep(p => Math.max(p - 1, 0));

  const finishNav = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    navigateBroker(navigation, 'broker-candidates');
  };

  const handleSubmit = async () => {
    const fullName = `${candidate.first_name || ''} ${candidate.last_name || ''}`.trim();
    if (!fullName) {
      setModal({
        visible: true,
        fail: true,
        title: 'Missing name',
        message: 'Enter first and last name on Personal step.',
        id: '',
      });
      return;
    }
    const phone = String(candidate.phone_number || '').trim();
    if (phone.length < 10) {
      setModal({
        visible: true,
        fail: true,
        title: 'Missing phone',
        message: 'Enter a valid phone number on Personal step.',
        id: '',
      });
      return;
    }

    setLoading(true);
    try {
      const candidateId = `CAND-${Date.now().toString(36).toUpperCase()}`;
      const scoreData = {
        national_id_verified:
          candidate.national_id_api_valid === true ||
          (!!candidate.id_num && !!candidate.id_front_photo),
        address_verified: !!candidate.woreda && !!candidate.kebele,
        criminal_record_clean: candidate.criminal_record_clean,
        biometric_matched: !!candidate.id_front_photo && !!candidate.photo,
        medical_cert_valid:
          !!candidate.medical_cert_photo &&
          candidate.health_status?.name === 'Fit for Work',
        tb_test_negative: candidate.tb_result?.name === 'Negative',
        additional_tests_done: candidate.hiv_tested?.name === 'Yes',
        first_aid_certified: !!candidate.first_aid_cert_photo,
        family_refs_verified:
          candidate.family_refs.filter(r => r.full_name).length >= 1,
        employer_refs_positive:
          candidate.employer_refs.filter(r => r.would_rehire?.name === 'Yes')
            .length >= 2,
        community_ref_verified: !!candidate.community_ref?.ref_name,
        peer_refs_verified:
          candidate.peer_refs.filter(r => r.full_name).length >= 2,
        avg_rating: 0,
        completion_rate: 0,
        punctuality_score: 0,
        reliability_score: 0,
        no_disputes: true,
        positive_feedback_ratio: 0,
        training_completed: false,
        platform_engagement: 1,
      };
      await updateScoreData(candidateId, scoreData);
      const {total} = calculateTrustScore(scoreData);
      const tier = tierFromScore(total);
      const position =
        candidate.job_title ||
        candidate.job_category?.name ||
        'Domestic worker';

      // Live roster for Requests matching (Party)
      const partyRes = await registerCandidateManual({
        full_name: fullName,
        phone,
        position,
        department: candidate.job_category?.name || undefined,
        notes: [
          candidate.experience_level?.name
            ? `Experience: ${candidate.experience_level.name}`
            : '',
          candidate.region || candidate.city
            ? `Location: ${[candidate.city, candidate.region]
                .filter(Boolean)
                .join(', ')}`
            : '',
          candidate.languages?.length
            ? `Languages: ${candidate.languages
                .map(l => l?.name || l)
                .filter(Boolean)
                .join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join(' · '),
      });

      await saveCandidateTrustMeta(phone, {
        trust_score: total,
        trust_tier: tier,
        id_verified: scoreData.national_id_verified,
        health_verified: scoreData.medical_cert_valid,
        tb_tested: scoreData.tb_test_negative,
        reference_code: candidateId,
        full_name: fullName,
        position,
      });

      // Best-effort legacy candidate service
      try {
        const formData = new FormData();
        formData.append('first_name', candidate.first_name);
        formData.append('last_name', candidate.last_name);
        formData.append('phone_number', candidate.phone_number);
        formData.append('gender', candidate.gender?.name || 'male');
        formData.append('region', candidate.region);
        formData.append('city', candidate.city);
        formData.append(
          'education_level',
          candidate.education_level?.name || 'any',
        );
        formData.append('id_type', candidate.id_type?.name || 'National ID');
        formData.append('id_num', candidate.id_num);
        formData.append('job_category', candidate.job_category?.name || '');
        formData.append('job_title', candidate.job_title);
        formData.append(
          'experience',
          candidate.experience_level?.name || '0-2 years',
        );
        formData.append('trust_score', total.toString());
        if (candidate.photo) {
          const ext = candidate.photo.split('.').pop().toLowerCase();
          formData.append('photo', {
            uri: candidate.photo,
            type: `image/${ext}`,
            name: `photo.${ext}`,
          });
        }
        await fetch(CANDIDATE_URL + '/candidate-profiles', {
          method: 'POST',
          headers: {Accept: 'application/json'},
          body: formData,
        });
      } catch (_) {}

      if (!partyRes?.success) {
        setModal({
          visible: true,
          fail: true,
          title: 'Party register failed',
          message:
            partyRes?.message ||
            'Could not add candidate to your live roster. Check network and try again.',
          id: '',
        });
        return;
      }

      setModal({
        visible: true,
        fail: false,
        title: 'Candidate Added!',
        message: `${fullName} registered successfully.\nTrust Score: ${total}/100 (${tier})\nReference: ${candidateId}`,
        id: candidateId,
      });
    } catch (err) {
      setModal({
        visible: true,
        fail: true,
        title: 'Registration failed',
        message: err?.message || 'Could not register candidate.',
        id: '',
      });
    } finally {
      setLoading(false);
    }
  };

  const STEP_VIEWS = [
    <Step1Personal key={0} candidate={candidate} set={set} />,
    <Step2Identity key={1} candidate={candidate} set={set} />,
    <Step3Health key={2} candidate={candidate} set={set} />,
    <Step4References key={3} candidate={candidate} set={set} />,
    <Step5Skills key={4} candidate={candidate} set={set} />,
    <Step6Review key={5} candidate={candidate} />,
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <TransparentNav back backLabel="Register Domestic Worker" />

      <View style={styles.infoCard}>
        <MaterialCommunityIcons name="clipboard-check-outline" size={18} color={color.primary} />
        <View style={{flex:1, marginLeft:8}}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(12), color:color.primary}]}>Registration includes</Text>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>Verify ID, Health Documents, and Worker References.</Text>
        </View>
      </View>

      <View style={styles.stepBar}>
        {STEPS.map((s, i) => (
          <TouchableOpacity
            key={i}
            style={styles.stepItem}
            onPress={() => i < step && setStep(i)}>
            <View
              style={[
                styles.stepDot,
                {
                  backgroundColor:
                    i < step
                      ? color.green
                      : i === step
                        ? color.primary
                        : color.outline,
                },
              ]}>
              {i < step ? (
                <AntDesign name="check" size={10} color={color.white} />
              ) : (
                <MaterialCommunityIcons
                  name={s.icon}
                  size={12}
                  color={color.white}
                />
              )}
            </View>
            <Text
              style={{
                fontSize: scale(8),
                marginTop: 2,
                textAlign: 'center',
                color:
                  i === step
                    ? color.primary
                    : i < step
                      ? color.green
                      : color.textGray,
                fontFamily: 'Kanit-Regular',
              }}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        nestedScrollEnabled>
        {STEP_VIEWS[step]}

        <View style={styles.navRow}>
          {step > 0 && (
            <View style={{flex: 1, marginRight: 6}}>
              <Button theme="secondary" label="back" onPress={back} />
            </View>
          )}
          <View style={{flex: 1}}>
            {step < STEPS.length - 1 ? (
              <Button theme="primary" label="next" onPress={next} />
            ) : (
              <Button
                theme="primary"
                label={isLoading ? 'saving...' : 'register_candidate'}
                onPress={handleSubmit}
                disabled={isLoading}
              />
            )}
          </View>
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        id={modal.id}
        handleClose={() => {
          setModal(p => ({...p, visible: false}));
          if (!modal.fail) finishNav();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F0FE',
    borderRadius: 8,
    margin: 12,
    padding: 10,
  },
  stepBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: color.white,
    borderBottomWidth: 1,
    borderColor: color.light_primary,
  },
  stepItem: {alignItems: 'center', flex: 1},
  stepDot: {
    width: scale(22),
    height: scale(22),
    borderRadius: scale(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {padding: 16, paddingBottom: 50, backgroundColor: '#F4F6FB'},
  navRow: {flexDirection: 'row', marginTop: 20},
});

export default AddCandidates;
