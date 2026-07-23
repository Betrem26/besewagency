import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {PARTY_URL} from '../../../config/api';

const SERVICES = ['cleaning','cooking','childcare','eldercare','driving','gardening','laundry','security'];
const EMPLOYMENT_TYPES = ['full-time','part-time','live-in','live-out'];
const GENDERS = ['female','male','other'];
const LANGUAGES = ['Amharic','Oromo','English','Tigrinya'];
const TB_OPTIONS = ['negative','pending','not_done'];

export default function RegisterDomesticWorker({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const token = userInfo?.token || userInfo?.access_token;
  const brokerPartyId = userInfo?.party_id || userInfo?.sub;

  const [step, setStep] = useState(0);
  const [modal, setModal] = useState({visibility: false, message: '', fail: false, title: ''});
  const [isLoading, setIsLoading] = useState(false);

  // flat state — no nested objects so no re-render cascade
  const [full_name, setFullName] = useState('');
  const [phone_number, setPhone] = useState('+251');
  const [gender, setGender] = useState('');
  const [age, setAge] = useState('');
  const [preferred_location, setLocation] = useState('');
  const [languages, setLanguages] = useState([]);
  const [offered_services, setServices] = useState([]);
  const [employment_type, setEmploymentType] = useState('');
  const [accepts_live_in, setLiveIn] = useState(false);
  const [salary_expectation, setSalary] = useState('');
  const [experience_years, setExperience] = useState('');
  const [national_id_number, setNationalId] = useState('');
  const [region, setRegion] = useState('');
  const [woreda, setWoreda] = useState('');
  const [kebele, setKebele] = useState('');
  const [medical_certificate_clinic, setClinic] = useState('');
  const [tb_test_result, setTbTest] = useState('');
  const [family_ref_name, setFamilyName] = useState('');
  const [family_ref_phone, setFamilyPhone] = useState('');
  const [family_ref_relationship, setFamilyRel] = useState('');
  const [employer1_name, setEmp1Name] = useState('');
  const [employer1_phone, setEmp1Phone] = useState('');
  const [employer1_duration, setEmp1Duration] = useState('');
  const [employer2_name, setEmp2Name] = useState('');
  const [employer2_phone, setEmp2Phone] = useState('');
  const [employer2_duration, setEmp2Duration] = useState('');

  const toggleService = s => setServices(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  const toggleLang = l => setLanguages(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l]);

  const showErr = msg => setModal({visibility: true, message: msg, title: 'error', fail: true});

  const validateStep0 = () => {
    if (!full_name) return 'Enter worker full name';
    if (!phone_number || phone_number === '+251') return 'Enter worker phone number';
    if (!gender) return 'Select gender';
    if (offered_services.length === 0) return 'Select at least one service';
    if (!employment_type) return 'Select employment type';
    if (!preferred_location) return 'Enter work location';
    return null;
  };
  const validateStep1 = () => {
    if (!national_id_number) return 'Enter National ID number';
    if (!region) return 'Enter region';
    return null;
  };
  const validateStep2 = () => {
    if (!family_ref_name) return 'Enter family reference name';
    if (!family_ref_phone) return 'Enter family reference phone';
    return null;
  };

  const nextStep = () => {
    const err = step === 0 ? validateStep0() : validateStep1();
    if (err) { showErr(err); return; }
    setStep(step + 1);
  };

  const submit = async () => {
    const err = validateStep2();
    if (err) { showErr(err); return; }
    if (userInfo?.isDemo) {
      setModal({visibility: true, message: `${full_name} registered successfully (demo)!`, title: 'success', fail: false});
      return;
    }
    setIsLoading(true);
    const body = {
      broker_party_id: brokerPartyId,
      full_name, phone_number, gender,
      age: age ? parseInt(age) : undefined,
      preferred_location, languages, offered_services, employment_type,
      accepts_live_in,
      salary_expectation: salary_expectation ? parseFloat(salary_expectation) : undefined,
      experience_years: experience_years ? parseInt(experience_years) : undefined,
      availability_status: 'available',
      national_id: {id_number: national_id_number, region, woreda, kebele},
      health: {medical_certificate_clinic, tb_test_result},
      references: [
        {type: 'family', name: family_ref_name, phone: family_ref_phone, relationship: family_ref_relationship},
        employer1_name ? {type: 'employer', name: employer1_name, phone: employer1_phone, duration: employer1_duration} : null,
        employer2_name ? {type: 'employer', name: employer2_name, phone: employer2_phone, duration: employer2_duration} : null,
      ].filter(Boolean),
    };
    try {
      // Use /employer/employees — broker is the employer, worker is the employee
      const res = await fetch(`${PARTY_URL}/employer/employees`, {
        method: 'POST',
        headers: {Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? {Authorization: `Bearer ${token}`} : {})},
        body: JSON.stringify({
          first_name: full_name.split(' ')[0] || full_name,
          last_name: full_name.split(' ').slice(1).join(' ') || '',
          phone_number,
          gender,
          age: age ? parseInt(age) : undefined,
          address: preferred_location,
          employment_type,
          salary: salary_expectation ? parseFloat(salary_expectation) : undefined,
          salary_currency: 'ETB',
          experience_years: experience_years ? parseInt(experience_years) : undefined,
          skills: offered_services,
          languages,
          accepts_live_in,
          worker_type: 'domestic_worker',
          availability_status: 'available',
          national_id_number,
          region, woreda, kebele,
          medical_certificate_clinic,
          tb_test_result,
          references: [
            {type: 'family', name: family_ref_name, phone: family_ref_phone, relationship: family_ref_relationship},
            employer1_name ? {type: 'employer', name: employer1_name, phone: employer1_phone, duration: employer1_duration} : null,
            employer2_name ? {type: 'employer', name: employer2_name, phone: employer2_phone, duration: employer2_duration} : null,
          ].filter(Boolean),
        }),
      });
      const data = await res.json();
      setIsLoading(false);
      if (res.ok) {
        setModal({visibility: true, message: `${full_name} registered successfully!`, title: 'success', fail: false});
      } else {
        setModal({visibility: true, message: data.message || 'Registration failed', title: 'error', fail: true});
      }
    } catch (e) {
      setIsLoading(false);
      setModal({visibility: true, message: 'Network error. Please try again.', title: 'error', fail: true});
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <SuccessFailModal
        modalVisibility={modal.visibility}
        setModalVisibility={v => setModal(m => ({...m, visibility: v}))}
        title={modal.title} message={modal.message} fail={modal.fail}
        handleClose={() => { setModal(m => ({...m, visibility: false})); if (!modal.fail) navigation.goBack(); }}
      />
      <TransparentNav back={true} backLabel="Register Domestic Worker" />

      {/* Step bar — static, not a component */}
      <View style={styles.stepBar}>
        {['Personal & Services', 'Verification', 'References'].map((label, i) => (
          <View key={i} style={styles.stepItem}>
            <View style={[styles.stepDot, i <= step && {backgroundColor: color.primary}]}>
              <Text style={{color: 'white', fontSize: scale(11), fontFamily: 'Nunito-Bold'}}>{i + 1}</Text>
            </View>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(9), textAlign: 'center', marginTop: 2}]}>{label}</Text>
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={{padding: scale(20)}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), marginBottom: scale(10)}]}>
          Workers have no app account — you manage their profile as their licensed broker.
        </Text>

        {/* ── STEP 0: Personal + Services ── */}
        {step === 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="account-outline" size={20} color={color.primary} />
              <Text style={styles.sectionTitleText}>Personal Information</Text>
            </View>

            <Text style={styles.label}>Full Name *</Text>
            <CustomTextInput placeholder="e.g. Almaz Tadesse" input={full_name} setInput={setFullName} />

            <Text style={styles.label}>Phone Number *</Text>
            <CustomTextInput placeholder="+251912345678" keyboardType="phone-pad" input={phone_number} setInput={setPhone} />

            <View style={{flexDirection: 'row', gap: 10}}>
              <View style={{flex: 1}}>
                <Text style={styles.label}>Age</Text>
                <CustomTextInput placeholder="e.g. 28" keyboardType="numeric" input={age} setInput={setAge} />
              </View>
              <View style={{flex: 1}}>
                <Text style={styles.label}>Years Experience</Text>
                <CustomTextInput placeholder="e.g. 3" keyboardType="numeric" input={experience_years} setInput={setExperience} />
              </View>
            </View>

            <Text style={styles.label}>Gender *</Text>
            <View style={styles.chipsRow}>
              {GENDERS.map(g => (
                <TouchableOpacity key={g} onPress={() => setGender(g)}
                  style={[styles.chip, gender === g && styles.chipActive]}>
                  <Text style={[textStyles.text_regular, {fontSize: scale(12), textTransform: 'capitalize',
                    color: gender === g ? 'white' : color.textGray}]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Work Location *</Text>
            <CustomTextInput placeholder="e.g. Bole, Addis Ababa" input={preferred_location} setInput={setLocation} />

            <Text style={styles.label}>Languages Spoken</Text>
            <View style={styles.chipsRow}>
              {LANGUAGES.map(l => (
                <TouchableOpacity key={l} onPress={() => toggleLang(l)}
                  style={[styles.chip, languages.includes(l) && styles.chipActive]}>
                  <Text style={[textStyles.text_regular, {fontSize: scale(12),
                    color: languages.includes(l) ? 'white' : color.textGray}]}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="briefcase-outline" size={20} color={color.primary} />
              <Text style={styles.sectionTitleText}>Services & Employment</Text>
            </View>

            <Text style={styles.label}>Services the Worker Can Provide *</Text>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginBottom: 6}]}>
              Select all that apply
            </Text>
            <View style={styles.chipsRow}>
              {SERVICES.map(s => (
                <TouchableOpacity key={s} onPress={() => toggleService(s)}
                  style={[styles.chip, offered_services.includes(s) && styles.chipActive]}>
                  <Text style={[textStyles.text_regular, {fontSize: scale(12), textTransform: 'capitalize',
                    color: offered_services.includes(s) ? 'white' : color.textGray}]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Employment Type *</Text>
            <View style={styles.chipsRow}>
              {EMPLOYMENT_TYPES.map(t => (
                <TouchableOpacity key={t} onPress={() => setEmploymentType(t)}
                  style={[styles.chip, employment_type === t && styles.chipActive]}>
                  <Text style={[textStyles.text_regular, {fontSize: scale(12), textTransform: 'capitalize',
                    color: employment_type === t ? 'white' : color.textGray}]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.switchRow}>
              <Text style={textStyles.text_regular}>Accepts live-in arrangement</Text>
              <Switch value={accepts_live_in} onValueChange={setLiveIn} trackColor={{true: color.primary}} />
            </View>

            <Text style={styles.label}>Monthly Salary Expectation (ETB)</Text>
            <CustomTextInput placeholder="e.g. 4500" keyboardType="numeric" input={salary_expectation} setInput={setSalary} />
          </View>
        )}

        {/* ── STEP 1: National ID + Health ── */}
        {step === 1 && (
          <View>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="card-account-details-outline" size={20} color={color.primary} />
              <Text style={styles.sectionTitleText}>National ID Verification</Text>
            </View>

            <Text style={styles.label}>National ID Number *</Text>
            <CustomTextInput placeholder="e.g. ETC-123456789" input={national_id_number} setInput={setNationalId} />

            <View style={{flexDirection: 'row', gap: 10}}>
              <View style={{flex: 1}}>
                <Text style={styles.label}>Region *</Text>
                <CustomTextInput placeholder="e.g. Addis Ababa" input={region} setInput={setRegion} />
              </View>
              <View style={{flex: 1}}>
                <Text style={styles.label}>Woreda</Text>
                <CustomTextInput placeholder="e.g. Bole" input={woreda} setInput={setWoreda} />
              </View>
            </View>

            <Text style={styles.label}>Kebele</Text>
            <CustomTextInput placeholder="e.g. 03" input={kebele} setInput={setKebele} />

            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="medical-bag" size={20} color={color.primary} />
              <Text style={styles.sectionTitleText}>Health Verification</Text>
            </View>

            <Text style={styles.label}>Medical Certificate — Clinic Name</Text>
            <CustomTextInput placeholder="e.g. St. Paul's Hospital" input={medical_certificate_clinic} setInput={setClinic} />

            <Text style={styles.label}>TB Test Result</Text>
            <View style={styles.chipsRow}>
              {TB_OPTIONS.map(r => (
                <TouchableOpacity key={r} onPress={() => setTbTest(r)}
                  style={[styles.chip, tb_test_result === r && styles.chipActive,
                    r === 'negative' && tb_test_result === r && {backgroundColor: color.green, borderColor: color.green}]}>
                  <Text style={[textStyles.text_regular, {fontSize: scale(12), textTransform: 'capitalize',
                    color: tb_test_result === r ? 'white' : color.textGray}]}>
                    {r.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.infoBox, {borderLeftColor: medical_certificate_clinic ? color.green : color.yellow}]}>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                Clinic: {medical_certificate_clinic || 'Not entered'}{'\n'}
                TB Test: {tb_test_result || 'Not recorded'}{'\n'}
                Physical documents collected by broker at registration
              </Text>
            </View>
          </View>
        )}

        {/* ── STEP 2: References ── */}
        {step === 2 && (
          <View>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="account-multiple-outline" size={20} color={color.primary} />
              <Text style={styles.sectionTitleText}>Family Reference</Text>
            </View>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), marginBottom: 6}]}>
              Parent, sibling, or spouse — required
            </Text>

            <Text style={styles.label}>Reference Full Name *</Text>
            <CustomTextInput placeholder="e.g. Tesfaye Alemu" input={family_ref_name} setInput={setFamilyName} />

            <Text style={styles.label}>Relationship</Text>
            <CustomTextInput placeholder="e.g. Brother" input={family_ref_relationship} setInput={setFamilyRel} />

            <Text style={styles.label}>Phone Number *</Text>
            <CustomTextInput placeholder="+251..." keyboardType="phone-pad" input={family_ref_phone} setInput={setFamilyPhone} />

            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="briefcase-account-outline" size={20} color={color.primary} />
              <Text style={styles.sectionTitleText}>Previous Employer References</Text>
            </View>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), marginBottom: 6}]}>
              Minimum 2 recommended
            </Text>

            <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginTop: 8}]}>Employer 1</Text>
            <Text style={styles.label}>Employer Name</Text>
            <CustomTextInput placeholder="e.g. Almaz Household" input={employer1_name} setInput={setEmp1Name} />
            <Text style={styles.label}>Phone</Text>
            <CustomTextInput placeholder="+251..." keyboardType="phone-pad" input={employer1_phone} setInput={setEmp1Phone} />
            <Text style={styles.label}>Duration Worked</Text>
            <CustomTextInput placeholder="e.g. 2 years" input={employer1_duration} setInput={setEmp1Duration} />

            <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginTop: 12}]}>Employer 2 (Optional)</Text>
            <Text style={styles.label}>Employer Name</Text>
            <CustomTextInput placeholder="e.g. Tigist Household" input={employer2_name} setInput={setEmp2Name} />
            <Text style={styles.label}>Phone</Text>
            <CustomTextInput placeholder="+251..." keyboardType="phone-pad" input={employer2_phone} setInput={setEmp2Phone} />
            <Text style={styles.label}>Duration Worked</Text>
            <CustomTextInput placeholder="e.g. 1 year" input={employer2_duration} setInput={setEmp2Duration} />
          </View>
        )}

        {/* Navigation buttons */}
        <View style={{flexDirection: 'row', gap: 10, marginTop: scale(25), marginBottom: scale(40)}}>
          {step > 0 && (
            <View style={{flex: 1}}>
              <Button theme="secondary" label="Back" height={50} onPress={() => setStep(s => s - 1)} />
            </View>
          )}
          <View style={{flex: 2}}>
            <Button
              theme="primary"
              label={step < 2 ? 'Next' : isLoading ? 'Registering...' : 'Register Worker'}
              height={50}
              onPress={step < 2 ? nextStep : submit}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stepBar: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingHorizontal: scale(20), paddingVertical: scale(10),
    backgroundColor: color.white_primary,
    borderBottomWidth: 1, borderBottomColor: color.outline,
  },
  stepItem: {alignItems: 'center', flex: 1},
  stepDot: {
    width: scale(24), height: scale(24), borderRadius: scale(12),
    backgroundColor: color.outline, alignItems: 'center', justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: scale(20), marginBottom: scale(4),
    paddingBottom: scale(6), borderBottomWidth: 1, borderBottomColor: color.outline,
  },
  sectionTitleText: {
    fontFamily: 'Nunito-Bold', fontSize: scale(14), color: color.textBlack, marginLeft: 8,
  },
  label: {
    fontFamily: 'Nunito-Bold', fontSize: scale(13), color: color.textBlack,
    marginTop: scale(12), marginBottom: scale(4),
  },
  chipsRow: {flexDirection: 'row', flexWrap: 'wrap', gap: scale(8)},
  chip: {
    paddingHorizontal: scale(12), paddingVertical: scale(7),
    borderRadius: scale(20), backgroundColor: color.white_primary,
    borderWidth: 1, borderColor: color.outline,
  },
  chipActive: {backgroundColor: color.primary, borderColor: color.primary},
  switchRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: scale(12), marginBottom: scale(4),
  },
  infoBox: {
    backgroundColor: color.white_primary, borderRadius: scale(10),
    borderLeftWidth: 4, padding: scale(12), marginTop: scale(10),
  },
});
