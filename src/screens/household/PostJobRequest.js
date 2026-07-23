/**
 * Household: Post Job Request
 * Business Rule: Households CANNOT browse candidates directly.
 * They submit a job requirement and an Agency/Broker handles matching.
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import CustomTextInput from '../../components/Input/CustomTextInput';
import CustomDropDown from '../../components/Input/CustomDropDown';
import Button from '../../components/Button/Button';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {JobRequestContext} from '../../Hooks/useContext/JobRequestContext';
import {AuthContext} from '../../Hooks/useContext/AuthContext';

const REGIONS = [
  {id:1,name:'Addis Ababa'},{id:2,name:'Oromia'},{id:3,name:'Amhara'},
  {id:4,name:'Tigray'},{id:5,name:'SNNPR'},{id:6,name:'Dire Dawa'},
  {id:7,name:'Harari'},{id:8,name:'Somali'},{id:9,name:'Afar'},
];

const SALARY_RANGES = [
  {id:1,name:'2,000 – 3,000 ETB'},{id:2,name:'3,000 – 4,000 ETB'},
  {id:3,name:'4,000 – 5,000 ETB'},{id:4,name:'5,000 – 7,000 ETB'},
  {id:5,name:'7,000+ ETB (negotiable)'},
];

export default function PostJobRequest({navigation, route}) {
  const {householdId, householdName} = route?.params || {};
  const {userInfo} = useContext(AuthContext);
  const {postJobRequest, JOB_TYPES, ARRANGEMENT_TYPES,
         EXPERIENCE_LEVELS, LANGUAGE_OPTIONS} = useContext(JobRequestContext);

  const hhId   = householdId || userInfo?._id || 'demo_hh';
  const hhName = householdName || userInfo?.agency_name || 'Household';

  const [form, setForm] = useState({
    job_type:          null,
    arrangement:       null,
    salary_range:      null,
    experience_level:  null,
    language:          null,
    region:            null,
    address:           '',
    additional_notes:  '',
    // Working conditions
    working_hours:     '',
    rest_day:          '',
    children_count:    '',
    elderly_count:     '',
    has_pets:          null,
  });
  const [errors, setErrors]     = useState({});
  const [isLoading, setLoading] = useState(false);
  const [modal, setModal]       = useState({visible:false, fail:false, title:'', message:'', requestId:''});

  const HAS_PETS = [{id:1,name:'Yes'},{id:2,name:'No'}];

  const set = (k, v) => { setForm(p => ({...p, [k]: v})); setErrors(p => ({...p, [k]: ''})); };

  const validate = () => {
    const e = {};
    if (!form.job_type)         e.job_type        = 'Please select job type';
    if (!form.arrangement)      e.arrangement     = 'Please select arrangement';
    if (!form.salary_range)     e.salary_range    = 'Please select salary range';
    if (!form.experience_level) e.experience_level= 'Please select experience level';
    if (!form.region)           e.region          = 'Please select your region';
    if (!form.address)          e.address         = 'Please enter your address';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const request = await postJobRequest(hhId, {
        household_name:   hhName,
        job_type:         form.job_type?.name,
        arrangement:      form.arrangement?.name,
        salary_range:     form.salary_range?.name,
        experience_level: form.experience_level?.name,
        language:         form.language?.name,
        region:           form.region?.name,
        address:          form.address,
        working_hours:    form.working_hours,
        rest_day:         form.rest_day,
        children_count:   form.children_count,
        elderly_count:    form.elderly_count,
        has_pets:         form.has_pets?.name,
        additional_notes: form.additional_notes,
      });

      setModal({
        visible:true, fail:false,
        title:'Request Submitted!',
        message:`Your job request (${request.id}) has been submitted. A licensed agency in your area will review and match a verified worker for you. You will be notified of updates.`,
        requestId: request.id,
      });
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not submit request. Please try again.'});
    } finally {
      setLoading(false);
    }
  };

  const SectionHead = ({icon, c, label}) => (
    <View style={styles.sectionHead}>
      <MaterialCommunityIcons name={icon} size={18} color={c} />
      <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginLeft:7, color:c}]}>{label}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="post_job_request" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Business rule notice */}
        <View style={styles.noticeBox}>
          <MaterialCommunityIcons name="information-outline" size={20} color={color.primary} />
          <View style={{flex:1, marginLeft:10}}>
            <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:color.primary}]}>
              How it works
            </Text>
            <Text style={[textStyles.text_regular, {fontSize:scale(12), color:color.textGray, marginTop:3}]}>
              You describe what you need. A licensed agency will find and vet a qualified worker for you.
              Worker contact details are only shared after the agency facilitates a match and both parties agree.
            </Text>
          </View>
        </View>

        {/* ── Step indicator ── */}
        <View style={styles.steps}>
          {['Post Request','Agency Matches','Review Proposal','Hire'].map((s, i) => (
            <View key={i} style={styles.stepItem}>
              <View style={[styles.stepDot, {backgroundColor: i===0 ? color.primary : color.outline}]}>
                <Text style={[{color:color.white, fontSize:scale(9), fontFamily:'Kanit-Regular'}]}>{i+1}</Text>
              </View>
              <Text style={[{fontSize:scale(9), color:i===0?color.primary:color.textGray,
                fontFamily:'Kanit-Regular', marginTop:3, textAlign:'center'}]}>
                {s}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Job Details ── */}
        <View style={styles.card}>
          <SectionHead icon="briefcase-outline" c="#3680E1" label="Job Details" />
          <CustomDropDown
            label="job_type"
            data={JOB_TYPES}
            currentSelected={form.job_type}
            setSelected={v => set('job_type', v)}
            PlaceHolders="Select job type"
            error={errors.job_type}
          />
          <CustomDropDown
            label="arrangement"
            data={ARRANGEMENT_TYPES}
            currentSelected={form.arrangement}
            setSelected={v => set('arrangement', v)}
            PlaceHolders="Live-in / Live-out / Part-time"
            error={errors.arrangement}
          />
          <CustomDropDown
            label="salary_range_etb"
            data={SALARY_RANGES}
            currentSelected={form.salary_range}
            setSelected={v => set('salary_range', v)}
            PlaceHolders="Select salary range"
            error={errors.salary_range}
          />
        </View>

        {/* ── Requirements ── */}
        <View style={styles.card}>
          <SectionHead icon="account-check-outline" c="#9C27B0" label="Worker Requirements" />
          <CustomDropDown
            label="minimum_experience"
            data={EXPERIENCE_LEVELS}
            currentSelected={form.experience_level}
            setSelected={v => set('experience_level', v)}
            PlaceHolders="Select experience level"
            error={errors.experience_level}
          />
          <CustomDropDown
            label="preferred_language"
            data={LANGUAGE_OPTIONS}
            currentSelected={form.language}
            setSelected={v => set('language', v)}
            PlaceHolders="Select language (optional)"
          />
          <CustomTextInput
            label="working_hours_per_day"
            placeholder="e.g. 8 hours/day (optional)"
            input={form.working_hours}
            setInput={v => set('working_hours', v)}
            optional
          />
          <CustomTextInput
            label="rest_day"
            placeholder="e.g. Sunday (optional)"
            input={form.rest_day}
            setInput={v => set('rest_day', v)}
            optional
          />
        </View>

        {/* ── Household Situation ── */}
        <View style={styles.card}>
          <SectionHead icon="home-outline" c="#FF9800" label="Household Situation" />
          <View style={styles.rowHalf}>
            <View style={{flex:1}}>
              <CustomTextInput
                label="number_of_children"
                placeholder="0"
                input={form.children_count}
                setInput={v => set('children_count', v)}
                keyboardType="numeric"
                optional
              />
            </View>
            <View style={{flex:1}}>
              <CustomTextInput
                label="elderly_to_care_for"
                placeholder="0"
                input={form.elderly_count}
                setInput={v => set('elderly_count', v)}
                keyboardType="numeric"
                optional
              />
            </View>
          </View>
          <CustomDropDown
            label="has_pets"
            data={HAS_PETS}
            currentSelected={form.has_pets}
            setSelected={v => set('has_pets', v)}
            PlaceHolders="Do you have pets?"
          />
        </View>

        {/* ── Location ── */}
        <View style={styles.card}>
          <SectionHead icon="map-marker-outline" c="#4CAF50" label="Your Location" />
          <CustomDropDown
            label="region"
            data={REGIONS}
            currentSelected={form.region}
            setSelected={v => set('region', v)}
            PlaceHolders="Select region"
            error={errors.region}
          />
          <CustomTextInput
            label="address"
            placeholder="Sub-city, Woreda, specific area"
            input={form.address}
            setInput={v => set('address', v)}
            error={errors.address}
          />
        </View>

        {/* ── Additional Notes ── */}
        <View style={styles.card}>
          <SectionHead icon="note-text-outline" c="#607D8B" label="Additional Notes (Optional)" />
          <View style={[styles.textArea, {borderColor: color.outline}]}>
            <TextInput
              style={[textStyles.text_regular, {fontSize:scale(13), minHeight:80, textAlignVertical:'top'}]}
              placeholder="Any special requirements, allergies, house rules, etc."
              placeholderTextColor={color.outline}
              value={form.additional_notes}
              onChangeText={v => v.length <= 400 && set('additional_notes', v)}
              multiline
            />
          </View>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(10), textAlign:'right', marginTop:3}]}>
            {form.additional_notes.length}/400
          </Text>
        </View>

        {/* Privacy assurance */}
        <View style={styles.privacyBox}>
          <MaterialCommunityIcons name="shield-lock-outline" size={16} color={color.green} />
          <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:8, color:color.textGray}]}>
            Your address and personal details are only shared with the assigned licensed agency — not with workers directly.
          </Text>
        </View>

        <View style={{marginBottom:40}}>
          <Button
            theme="primary"
            label={isLoading ? 'submitting...' : 'submit_job_request'}
            onPress={handleSubmit}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message} id={modal.requestId}
        handleClose={() => {
          setModal(p => ({...p, visible:false}));
          if (!modal.fail) navigation.navigate('request-tracker');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  scroll:    {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  noticeBox: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:color.white_primary, borderRadius:12,
    padding:14, marginBottom:14, borderLeftWidth:4, borderLeftColor:color.primary,
  },
  steps: {
    flexDirection:'row', justifyContent:'space-between',
    backgroundColor:color.white, borderRadius:12, padding:12, marginBottom:14, elevation:1,
  },
  stepItem: {alignItems:'center', flex:1},
  stepDot: {
    width:scale(22), height:scale(22), borderRadius:scale(11),
    alignItems:'center', justifyContent:'center',
  },
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:12, elevation:2},
  sectionHead: {
    flexDirection:'row', alignItems:'center',
    marginBottom:12, paddingBottom:8, borderBottomWidth:1, borderColor:color.light_primary,
  },
  rowHalf: {flexDirection:'row', gap:10},
  textArea: {borderWidth:1.5, borderRadius:10, padding:10},
  privacyBox: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:'#E8F5E9', borderRadius:10, padding:12, marginBottom:14,
  },
});
