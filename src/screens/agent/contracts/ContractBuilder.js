/**
 * Contract Builder — 3-step wizard
 * Step 1: Contract type + parties
 * Step 2: Terms (salary, hours, duties, leave)
 * Step 3: Review + submit
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {ContractContext, LABOR_LAW_DEFAULTS} from '../../../Hooks/useContext/ContractContext';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';

const REGIONS = ['Addis Ababa','Amhara','Oromia','Tigray','SNNPR','Somali','Dire Dawa'];
const PAYMENT_METHODS = [
  {id:1,name:'Bank Transfer'},{id:2,name:'Mobile Money (TeleBirr)'},
  {id:3,name:'Cash'},{id:4,name:'Cheque'},
];
const PAYMENT_FREQUENCIES = [
  {id:1,name:'Monthly'},{id:2,name:'Bi-weekly'},{id:3,name:'Weekly'},
];
const DUTIES_OPTIONS = [
  'House cleaning','Cooking','Childcare','Elderly care','Laundry',
  'Grocery shopping','Gardening','Driving','Pet care','Other',
];

const STEPS = ['Parties','Terms','Review'];

export default function ContractBuilder({navigation, route}) {
  const {workerId, workerName, householdId, householdName} = route?.params || {};
  const {saveContract, CONTRACT_TYPES, LABOR_LAW_DEFAULTS: law} = useContext(ContractContext);
  const {translate} = useContext(PreferenceContext);

  const [step, setStep]     = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal]   = useState({visible:false, fail:false, title:'', message:'', contractId:''});

  const [form, setForm] = useState({
    // Step 1 — Parties
    contract_type:      null,
    worker_name:        workerName || '',
    worker_id:          workerId   || '',
    worker_phone:       '',
    worker_address:     '',
    household_name:     householdName || '',
    household_id:       householdId   || '',
    household_phone:    '',
    household_address:  '',
    household_region:   '',
    broker_name:        '',
    broker_license_no:  '',
    start_date:         '',
    end_date:           '',
    probation_days:     '30',
    // Step 2 — Terms
    salary:             '',
    salary_currency:    'ETB',
    payment_method:     null,
    payment_frequency:  null,
    hours_per_week:     '48',
    rest_days:          '1',
    duties:             [],
    live_in:            false,
    accommodation_provided: false,
    meals_provided:     false,
    annual_leave:       '14',
    sick_leave:         '6',
    notice_period:      '30',
    // Computed
    severance_formula:  '1 month per year of service',
  });

  const [errors, setErrors] = useState({});

  const set = (k, v) => {
    setForm(p => ({...p, [k]: v}));
    setErrors(p => ({...p, [k]: ''}));
  };

  const toggleDuty = (d) => {
    set('duties', form.duties.includes(d)
      ? form.duties.filter(x => x !== d)
      : [...form.duties, d]);
  };

  // ── Validation per step ───────────────────────────────────────────────
  const validateStep = (s) => {
    const e = {};
    if (s === 0) {
      if (!form.contract_type)   e.contract_type   = 'Please select contract type';
      if (!form.worker_name)     e.worker_name     = 'Please enter worker name';
      if (!form.worker_phone)    e.worker_phone    = 'Please enter worker phone';
      if (!form.household_name)  e.household_name  = 'Please enter household name';
      if (!form.household_phone) e.household_phone = 'Please enter household phone';
      if (!form.start_date)      e.start_date      = 'Please enter start date';
    }
    if (s === 1) {
      if (!form.salary)                                  e.salary   = 'Please enter salary';
      if (+form.salary < law.min_salary)                 e.salary   = `Minimum salary is ${law.min_salary} ETB (Ethiopian Labor Law)`;
      if (!form.payment_method)                          e.payment_method = 'Please select payment method';
      if (!form.payment_frequency)                       e.payment_frequency = 'Please select payment frequency';
      if (+form.hours_per_week > law.max_hours_per_week) e.hours_per_week = `Max ${law.max_hours_per_week} hours/week (Labor Law)`;
      if (form.duties.length === 0)                      e.duties   = 'Please select at least one duty';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validateStep(step)) setStep(s => s + 1); };
  const back = () => setStep(s => s - 1);

  const handleSave = async () => {
    if (!validateStep(1)) { setStep(1); return; }
    setIsLoading(true);
    try {
      const contract = {
        ...form,
        status: 'draft',
        created_at: new Date().toISOString(),
      };
      const savedId = await saveContract(contract);
      setModal({
        visible: true, fail: false,
        title: 'Contract Created',
        message: `Contract ${savedId} created successfully. Both parties must sign to activate.`,
        contractId: savedId,
      });
    } catch {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not create contract.'});
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step 1: Parties ───────────────────────────────────────────────────
  const Step1 = () => (
    <ScrollView contentContainerStyle={styles.stepScroll}>
      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="file-document-outline" size={20} color={color.primary} />
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8}]}>Contract Type</Text>
        </View>
        <CustomDropDown
          label="Contract Type"
          data={CONTRACT_TYPES}
          currentSelected={form.contract_type}
          setSelected={val => set('contract_type', val)}
          PlaceHolders="Select contract type"
          error={errors.contract_type}
        />
        <View style={styles.rowHalf}>
          <View style={{flex:1}}>
            <CustomTextInput label="Start Date" placeholder="DD/MM/YYYY"
              input={form.start_date} setInput={v=>set('start_date',v)}
              keyboardType="numbers-and-punctuation" error={errors.start_date}/>
          </View>
          <View style={{flex:1}}>
            <CustomTextInput label="End Date" placeholder="DD/MM/YYYY (optional)"
              input={form.end_date} setInput={v=>set('end_date',v)}
              keyboardType="numbers-and-punctuation" optional/>
          </View>
        </View>
        <CustomTextInput label="Probation Period (Days)" placeholder="30"
          input={form.probation_days} setInput={v=>set('probation_days',v)}
          keyboardType="numeric"/>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="account-hard-hat" size={20} color="#E91E63"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:'#E91E63'}]}>Worker</Text>
        </View>
        <CustomTextInput label="Worker Full Name" placeholder="Enter worker's name..."
          input={form.worker_name} setInput={v=>set('worker_name',v)}
          autoCapitalize="words" error={errors.worker_name}/>
        <CustomTextInput label="Phone Number" placeholder="+251XXXXXXXXX"
          input={form.worker_phone} setInput={v=>set('worker_phone',v)}
          keyboardType="phone-pad" error={errors.worker_phone}/>
        <CustomTextInput label="Address" placeholder="Woreda / Kebele / City"
          input={form.worker_address} setInput={v=>set('worker_address',v)} optional/>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="home-account" size={20} color="#4CAF50"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:'#4CAF50'}]}>Household / Employer</Text>
        </View>
        <CustomTextInput label="Household Name" placeholder="Enter household name..."
          input={form.household_name} setInput={v=>set('household_name',v)}
          autoCapitalize="words" error={errors.household_name}/>
        <CustomTextInput label="Phone Number" placeholder="+251XXXXXXXXX"
          input={form.household_phone} setInput={v=>set('household_phone',v)}
          keyboardType="phone-pad" error={errors.household_phone}/>
        <CustomTextInput label="Address" placeholder="Woreda / City..."
          input={form.household_address} setInput={v=>set('household_address',v)} optional/>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="account-tie" size={20} color="#9C27B0"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8, color:'#9C27B0'}]}>Broker (Witness)</Text>
        </View>
        <CustomTextInput label="Broker Name" placeholder="Enter broker name (optional)..."
          input={form.broker_name} setInput={v=>set('broker_name',v)}
          autoCapitalize="words" optional/>
        <CustomTextInput label="Broker License Number" placeholder="License No. (optional)..."
          input={form.broker_license_no} setInput={v=>set('broker_license_no',v)} optional/>
      </View>
    </ScrollView>
  );

  // ── Step 2: Terms ─────────────────────────────────────────────────────
  const Step2 = () => (
    <ScrollView contentContainerStyle={styles.stepScroll}>
      {/* Minimum wage warning */}
      <View style={styles.lawBox}>
        <MaterialCommunityIcons name="gavel" size={16} color={color.primary}/>
        <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:8, color:color.textGray}]}>
          Ethiopian Labor Law minimum wage: {law.min_salary} ETB/month · Max {law.max_hours_per_week} hrs/week · {law.rest_days_per_week} rest day/week
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="cash-multiple" size={20} color="#4CAF50"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8}]}>Compensation</Text>
        </View>
        <CustomTextInput label="Monthly Salary (ETB)" placeholder="e.g. 3500"
          input={form.salary} setInput={v=>set('salary',v)}
          keyboardType="numeric" error={errors.salary}/>
        {form.salary && +form.salary < law.min_salary && (
          <View style={styles.warnBox}>
            <AntDesign name="warning" size={13} color={color.red}/>
            <Text style={[{color:color.red, fontSize:scale(11), marginLeft:6, fontFamily:'Kanit-Regular'}]}>
              Below minimum wage ({law.min_salary} ETB). Not compliant with Ethiopian Labor Law.
            </Text>
          </View>
        )}
        <CustomDropDown label="Payment Method" data={PAYMENT_METHODS}
          currentSelected={form.payment_method} setSelected={v=>set('payment_method',v)}
          PlaceHolders="Select method" error={errors.payment_method}/>
        <CustomDropDown label="Payment Frequency" data={PAYMENT_FREQUENCIES}
          currentSelected={form.payment_frequency} setSelected={v=>set('payment_frequency',v)}
          PlaceHolders="Select frequency" error={errors.payment_frequency}/>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="clock-outline" size={20} color="#FF9800"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8}]}>Working Hours</Text>
        </View>
        <View style={styles.rowHalf}>
          <View style={{flex:1}}>
            <CustomTextInput label="Hours Per Week" placeholder="48"
              input={form.hours_per_week} setInput={v=>set('hours_per_week',v)}
              keyboardType="numeric" error={errors.hours_per_week}/>
          </View>
          <View style={{flex:1}}>
            <CustomTextInput label="Rest Days Per Week" placeholder="1"
              input={form.rest_days} setInput={v=>set('rest_days',v)} keyboardType="numeric"/>
          </View>
        </View>
        {/* Live-in toggles */}
        {[
          {key:'live_in',          label:'Live-in arrangement'},
          {key:'accommodation_provided', label:'Accommodation provided'},
          {key:'meals_provided',   label:'Meals provided'},
        ].map(item => (
          <TouchableOpacity key={item.key}
            style={styles.toggleRow}
            onPress={() => set(item.key, !form[item.key])}>
            <MaterialCommunityIcons
              name={form[item.key] ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={22} color={form[item.key] ? color.primary : color.outline}/>
            <Text style={[textStyles.text_regular, {fontSize:scale(13), marginLeft:8}]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="clipboard-list-outline" size={20} color="#9C27B0"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8}]}>Duties & Responsibilities</Text>
        </View>
        {errors.duties && <Text style={styles.errorText}>{errors.duties}</Text>}
        <View style={styles.dutiesGrid}>
          {DUTIES_OPTIONS.map(d => (
            <TouchableOpacity key={d}
              style={[styles.dutyChip,
                form.duties.includes(d) && {backgroundColor:color.primary, borderColor:color.primary}]}
              onPress={() => toggleDuty(d)}>
              <Text style={[{fontSize:scale(11), fontFamily:'Kanit-Regular',
                color: form.duties.includes(d) ? color.white : color.textGray}]}>
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="beach" size={20} color="#3680E1"/>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginLeft:8}]}>Leave Entitlements</Text>
        </View>
        <View style={styles.rowHalf}>
          <View style={{flex:1}}>
            <CustomTextInput label="Annual Leave Days" placeholder="14"
              input={form.annual_leave} setInput={v=>set('annual_leave',v)} keyboardType="numeric"/>
          </View>
          <View style={{flex:1}}>
            <CustomTextInput label="Sick Leave Days" placeholder="6"
              input={form.sick_leave} setInput={v=>set('sick_leave',v)} keyboardType="numeric"/>
          </View>
        </View>
        <View style={styles.rowHalf}>
          <View style={{flex:1}}>
            <CustomTextInput label="Notice Period (Days)" placeholder="30"
              input={form.notice_period} setInput={v=>set('notice_period',v)} keyboardType="numeric"/>
          </View>
          <View style={{flex:1, justifyContent:'flex-end', paddingBottom:10}}>
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
              Severance: {form.severance_formula}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // ── Step 3: Review ────────────────────────────────────────────────────
  const Step3 = () => {
    const Row = ({label, value, warn}) => (
      <View style={styles.reviewRow}>
        <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
        <Text style={[textStyles.text_Bold, {fontSize:scale(12), color: warn ? color.red : color.textBlack}]}>
          {value || '—'}
        </Text>
      </View>
    );
    return (
      <ScrollView contentContainerStyle={styles.stepScroll}>
        <View style={[styles.card, {borderTopWidth:3, borderTopColor:color.primary}]}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(15), marginBottom:10, color:color.primary}]}>
            {form.contract_type?.name || 'Employment Contract'}
          </Text>
          <Row label="Worker"        value={form.worker_name}/>
          <Row label="Household"     value={form.household_name}/>
          <Row label="Start Date"    value={form.start_date}/>
          <Row label="End Date"      value={form.end_date || 'Open-ended'}/>
          <Row label="Probation"     value={`${form.probation_days} days`}/>
        </View>

        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:8, color:'#4CAF50'}]}>Compensation</Text>
          <Row label="Monthly Salary"    value={`${form.salary} ETB`}  warn={+form.salary < law.min_salary}/>
          <Row label="Payment Method"    value={form.payment_method?.name}/>
          <Row label="Payment Frequency" value={form.payment_frequency?.name}/>
        </View>

        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:8, color:'#FF9800'}]}>Working Conditions</Text>
          <Row label="Hours/Week"   value={`${form.hours_per_week} hrs`} warn={+form.hours_per_week > law.max_hours_per_week}/>
          <Row label="Rest Days"    value={`${form.rest_days}/week`}/>
          <Row label="Live-in"      value={form.live_in ? 'Yes' : 'No'}/>
          <Row label="Meals"        value={form.meals_provided ? 'Provided' : 'Not provided'}/>
          <Row label="Duties"       value={form.duties.join(', ')}/>
        </View>

        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:8, color:'#3680E1'}]}>Leave & Termination</Text>
          <Row label="Annual Leave"  value={`${form.annual_leave} days`}/>
          <Row label="Sick Leave"    value={`${form.sick_leave} days`}/>
          <Row label="Notice Period" value={`${form.notice_period} days`}/>
          <Row label="Severance"     value={form.severance_formula}/>
        </View>

        <View style={styles.complianceBox}>
          <AntDesign name="checkcircle" size={16} color={+form.salary >= law.min_salary ? color.green : color.red}/>
          <Text style={[textStyles.text_regular, {fontSize:scale(12), marginLeft:8, flex:1,
            color: +form.salary >= law.min_salary ? color.green : color.red}]}>
            {+form.salary >= law.min_salary
              ? 'Contract meets Ethiopian Labor Law minimum wage requirements'
              : `Salary below minimum wage (${law.min_salary} ETB). Please correct before signing.`}
          </Text>
        </View>

        <View style={{marginTop:8}}>
          <Button theme="primary"
            label={isLoading ? 'Creating Contract...' : 'Create Contract'}
            onPress={handleSave} disabled={isLoading}/>
        </View>
        <View style={{marginTop:10}}>
          <Button theme="secondary" label="Edit Terms" onPress={() => setStep(1)}/>
        </View>
        <View style={{height:30}}/>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="Back" title="New Contract"
        onPressBack={() => step === 0 ? navigation.goBack() : back()}/>

      {/* Step indicator */}
      <View style={styles.stepBar}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle,
                i < step && {backgroundColor:color.green, borderColor:color.green},
                i === step && {backgroundColor:color.primary, borderColor:color.primary},
                i > step && {backgroundColor:'transparent', borderColor:color.outline},
              ]}>
                {i < step
                  ? <AntDesign name="check" size={14} color={color.white}/>
                  : <Text style={[{fontSize:scale(11), fontFamily:'Kanit-Regular',
                      color: i === step ? color.white : color.outline}]}>{i+1}</Text>
                }
              </View>
              <Text style={[textStyles.text_regular, {fontSize:scale(10),
                color: i === step ? color.primary : color.textGray, marginTop:3}]}>{s}</Text>
            </View>
            {i < STEPS.length - 1 && (
              <View style={[styles.stepLine, {backgroundColor: i < step ? color.green : color.outline}]}/>
            )}
          </React.Fragment>
        ))}
      </View>

      {step === 0 && <Step1/>}
      {step === 1 && <Step2/>}
      {step === 2 && <Step3/>}

      {/* Nav buttons (steps 0 and 1) */}
      {step < 2 && (
        <View style={styles.navRow}>
          {step > 0 && (
            <View style={{flex:1}}>
              <Button theme="secondary" label="Back" onPress={back}/>
            </View>
          )}
          <View style={{flex:1}}>
            <Button theme="primary" label="Next" onPress={next}/>
          </View>
        </View>
      )}

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p=>({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        id={modal.contractId}
        handleClose={() => {
          setModal(p=>({...p,visible:false}));
          if (!modal.fail) navigation.navigate('contract-detail', {contractId: modal.contractId});
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  stepBar: {
    flexDirection:'row', alignItems:'center', justifyContent:'center',
    paddingHorizontal:24, paddingVertical:12,
    borderBottomWidth:1, borderColor:color.light_primary, backgroundColor:color.white,
  },
  stepItem: {alignItems:'center'},
  stepCircle: {
    width:28, height:28, borderRadius:14, borderWidth:2,
    alignItems:'center', justifyContent:'center',
  },
  stepLine: {flex:1, height:2, marginHorizontal:4, marginBottom:16},
  stepScroll: {padding:16, paddingBottom:20, backgroundColor:'#F4F6FB'},
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:14, elevation:2},
  sectionHead: {flexDirection:'row', alignItems:'center', marginBottom:12},
  rowHalf: {flexDirection:'row', gap:10},
  dutiesGrid: {flexDirection:'row', flexWrap:'wrap', gap:8, marginTop:4},
  dutyChip: {
    paddingHorizontal:10, paddingVertical:6,
    borderRadius:20, borderWidth:1.5, borderColor:color.outline,
  },
  toggleRow: {flexDirection:'row', alignItems:'center', paddingVertical:8},
  lawBox: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:color.white_primary, borderRadius:10, padding:12, marginBottom:14,
  },
  warnBox: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.light_red, borderRadius:8, padding:8, marginBottom:8,
  },
  reviewRow: {
    flexDirection:'row', justifyContent:'space-between',
    paddingVertical:6, borderBottomWidth:1, borderColor:color.light_primary,
  },
  complianceBox: {
    flexDirection:'row', alignItems:'flex-start',
    borderRadius:12, padding:12, marginBottom:14,
    borderWidth:1.5,
  },
  navRow: {
    flexDirection:'row', gap:10, padding:16,
    borderTopWidth:1, borderColor:color.light_primary, backgroundColor:color.white,
  },
  errorText: {color:color.red, fontSize:scale(11), marginBottom:6, fontFamily:'Kanit-Regular'},
});
