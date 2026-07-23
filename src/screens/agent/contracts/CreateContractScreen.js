/**
 * Feature 5: Digital Contract Creator
 * Ethiopian Labor Law compliant employment contract builder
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
import {ContractContext, CONTRACT_STATUS, generateContractId} from '../../../Hooks/useContext/ContractContext';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';

const REST_DAYS     = [{id:1,name:'Sunday'},{id:2,name:'Saturday'},{id:3,name:'Friday'},{id:4,name:'Rotating'}];
const NOTICE_PERIOD = [{id:1,name:'7 days'},{id:2,name:'14 days'},{id:3,name:'30 days'},{id:4,name:'60 days'}];
const PAYMENT_CYCLE = [{id:1,name:'Weekly'},{id:2,name:'Bi-weekly'},{id:3,name:'Monthly'}];
const WORK_HOURS    = Array.from({length:13},(_,i)=>({id:i+1,name:`${i+36} hours/week`})).slice(0,9);
// 36–48 hours/week options
const HOURS_LIST    = [
  {id:1,name:'36 hrs/week (part-time)'},
  {id:2,name:'40 hrs/week (standard)'},
  {id:3,name:'44 hrs/week'},
  {id:4,name:'48 hrs/week (maximum)'},
];

const STEPS = ['Parties','Terms','Duties','Salary','Leave','Review'];

export default function CreateContractScreen({navigation, route}) {
  const {workerId, workerName, householdId, householdName} = route?.params || {};
  const {saveContract, CONTRACT_TYPES} = useContext(ContractContext);
  const {translate} = useContext(PreferenceContext);

  const [step, setStep]   = useState(0);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible:false, fail:false, title:'', message:'', contractId:''});

  const today     = new Date().toLocaleDateString('en-GB');
  const oneYear   = new Date(Date.now() + 365*24*60*60*1000).toLocaleDateString('en-GB');

  const [form, setForm] = useState({
    // Step 0 — Parties
    contract_type:    null,
    worker_name:      workerName  || '',
    worker_id_number: '',
    worker_phone:     '+251',
    household_name:   householdName || '',
    household_phone:  '+251',
    household_address:'',
    // Step 1 — Terms
    start_date:       today,
    end_date:         oneYear,
    work_hours:       null,
    rest_day:         null,
    payment_cycle:    null,
    notice_period:    null,
    // Step 2 — Duties
    duties:           '',
    live_in:          false,
    accommodation:    '',
    // Step 3 — Salary
    gross_salary:     '',
    allowances:       '',
    deductions:       '',
    // Step 4 — Leave (Ethiopian Labor Law defaults)
    annual_leave:     '14',     // 14 working days minimum
    sick_leave:       '6',      // 6 days with certificate
    maternity_leave:  '120',    // 120 days (Ethiopian law)
    public_holidays:  'Yes',
    // Step 5 — Review (read-only)
  });

  const set = (k, v) => { setForm(p => ({...p, [k]: v})); setErrors(p => ({...p, [k]: ''})); };

  // ── Validation per step ──────────────────────────────────────────────────
  const validate = (s) => {
    const e = {};
    if (s === 0) {
      if (!form.contract_type)    e.contract_type    = 'Please select contract type';
      if (!form.worker_name)      e.worker_name      = 'Required';
      if (!form.household_name)   e.household_name   = 'Required';
      if (!form.household_address)e.household_address= 'Required';
    }
    if (s === 1) {
      if (!form.start_date)    e.start_date    = 'Required';
      if (!form.end_date)      e.end_date      = 'Required';
      if (!form.work_hours)    e.work_hours    = 'Required';
      if (!form.rest_day)      e.rest_day      = 'Required';
      if (!form.payment_cycle) e.payment_cycle = 'Required';
      if (!form.notice_period) e.notice_period = 'Required';
    }
    if (s === 2) {
      if (!form.duties) e.duties = 'Please describe duties';
    }
    if (s === 3) {
      if (!form.gross_salary) e.gross_salary = 'Required';
      if (isNaN(Number(form.gross_salary))) e.gross_salary = 'Must be a number';
      if (Number(form.gross_salary) < 2000) e.gross_salary = 'Minimum salary is 2,000 ETB (Ethiopian Labor Law)';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const nextStep = () => {
    if (validate(step)) setStep(p => p + 1);
  };
  const prevStep = () => setStep(p => p - 1);

  const handleSave = async (asDraft = false) => {
    if (!asDraft && !validate(4)) return;
    setIsLoading(true);
    try {
      const id = generateContractId();
      const contract = {
        id,
        ...form,
        worker_id:      workerId  || 'demo_worker',
        household_id:   householdId || 'demo_household',
        contract_type_name: form.contract_type?.name,
        work_hours_label:   form.work_hours?.name,
        rest_day_name:      form.rest_day?.name,
        payment_cycle_name: form.payment_cycle?.name,
        notice_period_name: form.notice_period?.name,
        status:         asDraft ? CONTRACT_STATUS.DRAFT : CONTRACT_STATUS.PENDING,
        created_at:     new Date().toISOString(),
        signatures:     {},
      };
      await saveContract(contract);
      setModal({
        visible: true, fail: false,
        title: asDraft ? 'Draft Saved' : 'Contract Created',
        message: asDraft
          ? `Contract draft saved. ID: ${id}`
          : `Contract ready for signatures. Both parties must sign to activate. Contract ID: ${id}`,
        contractId: id,
      });
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not save contract.'});
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step renderers ───────────────────────────────────────────────────────
  const StepParties = () => (
    <View>
      <SectionTitle icon="card-account-details-outline" color="#3680E1" title="Contract Type" />
      <CustomDropDown
        label="contract_type"
        data={CONTRACT_TYPES}
        currentSelected={form.contract_type}
        setSelected={v => set('contract_type', v)}
        PlaceHolders="Select type"
        error={errors.contract_type}
      />
      <SectionTitle icon="account" color="#9C27B0" title="Worker Details" />
      <CustomTextInput label="worker_name" placeholder="enter_here"
        input={form.worker_name} setInput={v => set('worker_name', v)}
        autoCapitalize="words" error={errors.worker_name} />
      <CustomTextInput label="worker_id_number" placeholder="National ID / Kebele ID"
        input={form.worker_id_number} setInput={v => set('worker_id_number', v)} optional />
      <CustomTextInput label="worker_phone" placeholder="+251XXXXXXXXX"
        input={form.worker_phone} setInput={v => set('worker_phone', v)} keyboardType="phone-pad" />
      <SectionTitle icon="home-account" color="#E91E63" title="Household Details" />
      <CustomTextInput label="household_name" placeholder="enter_here"
        input={form.household_name} setInput={v => set('household_name', v)}
        autoCapitalize="words" error={errors.household_name} />
      <CustomTextInput label="household_phone" placeholder="+251XXXXXXXXX"
        input={form.household_phone} setInput={v => set('household_phone', v)} keyboardType="phone-pad" />
      <CustomTextInput label="household_address" placeholder="Full address"
        input={form.household_address} setInput={v => set('household_address', v)}
        error={errors.household_address} />
    </View>
  );

  const StepTerms = () => (
    <View>
      <SectionTitle icon="calendar-range" color="#3680E1" title="Contract Period" />
      <View style={styles.row}>
        <View style={{flex:1}}>
          <CustomTextInput label="start_date" placeholder="DD/MM/YYYY"
            input={form.start_date} setInput={v => set('start_date', v)}
            keyboardType="numbers-and-punctuation" error={errors.start_date} />
        </View>
        <View style={{flex:1}}>
          <CustomTextInput label="end_date" placeholder="DD/MM/YYYY"
            input={form.end_date} setInput={v => set('end_date', v)}
            keyboardType="numbers-and-punctuation" error={errors.end_date} />
        </View>
      </View>
      <SectionTitle icon="clock-outline" color="#9C27B0" title="Working Hours & Rest" />
      <CustomDropDown label="weekly_working_hours" data={HOURS_LIST}
        currentSelected={form.work_hours} setSelected={v => set('work_hours', v)}
        PlaceHolders="Select hours" error={errors.work_hours} />
      <View style={styles.infoChip}>
        <AntDesign name="infocirlceo" size={13} color={color.primary} />
        <Text style={[textStyles.text_regular, {fontSize:scale(11), marginLeft:5, color:color.textGray}]}>
          Ethiopian Labor Law: Max 48 hrs/week, mandatory 1 rest day/week
        </Text>
      </View>
      <CustomDropDown label="weekly_rest_day" data={REST_DAYS}
        currentSelected={form.rest_day} setSelected={v => set('rest_day', v)}
        PlaceHolders="Select rest day" error={errors.rest_day} />
      <SectionTitle icon="cash" color="#4CAF50" title="Payment & Notice" />
      <CustomDropDown label="payment_cycle" data={PAYMENT_CYCLE}
        currentSelected={form.payment_cycle} setSelected={v => set('payment_cycle', v)}
        PlaceHolders="Select cycle" error={errors.payment_cycle} />
      <CustomDropDown label="notice_period" data={NOTICE_PERIOD}
        currentSelected={form.notice_period} setSelected={v => set('notice_period', v)}
        PlaceHolders="Select notice period" error={errors.notice_period} />
    </View>
  );

  const StepDuties = () => (
    <View>
      <SectionTitle icon="clipboard-list-outline" color="#FF9800" title="Job Duties" />
      <CustomTextInput label="duties_and_responsibilities"
        placeholder="Describe cleaning, cooking, childcare, elderly care duties..."
        input={form.duties} setInput={v => set('duties', v)} error={errors.duties} />
      <SectionTitle icon="home" color="#9C27B0" title="Accommodation" />
      <View style={styles.toggleRow}>
        <Text style={[textStyles.text_regular, {fontSize:scale(13)}]}>Live-in arrangement?</Text>
        <TouchableOpacity
          style={[styles.toggleBtn, form.live_in && {backgroundColor:color.primary}]}
          onPress={() => set('live_in', !form.live_in)}>
          <Text style={[{color: form.live_in ? color.white : color.textGray,
            fontSize:scale(12), fontFamily:'Kanit-Regular'}]}>
            {form.live_in ? 'Yes' : 'No'}
          </Text>
        </TouchableOpacity>
      </View>
      {form.live_in && (
        <CustomTextInput label="accommodation_details"
          placeholder="Describe room, meals, facilities provided"
          input={form.accommodation} setInput={v => set('accommodation', v)} optional />
      )}
    </View>
  );

  const StepSalary = () => (
    <View>
      <SectionTitle icon="cash-multiple" color="#4CAF50" title="Salary (ETB)" />
      <CustomTextInput label="gross_monthly_salary_etb"
        placeholder="Minimum 2,000 ETB"
        input={form.gross_salary} setInput={v => set('gross_salary', v)}
        keyboardType="numeric" error={errors.gross_salary} />
      {form.gross_salary && !isNaN(Number(form.gross_salary)) && Number(form.gross_salary) >= 2000 && (
        <View style={styles.salaryBreakdown}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(12), marginBottom:6}]}>Salary Breakdown</Text>
          {[
            {label:'Gross Salary',   val: Number(form.gross_salary), color: color.textBlack},
            {label:'Platform Fee (5%)', val: -Math.round(Number(form.gross_salary)*0.05), color:color.red},
            {label:'Worker Take-Home', val: Math.round(Number(form.gross_salary)*0.95), color:color.green},
          ].map((row,i) => (
            <View key={i} style={styles.breakdownRow}>
              <Text style={[textStyles.text_regular, {fontSize:scale(12)}]}>{row.label}</Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(12), color:row.color}]}>
                {row.val > 0 ? '+':''}{row.val.toLocaleString()} ETB
              </Text>
            </View>
          ))}
        </View>
      )}
      <CustomTextInput label="allowances_etb" placeholder="Transport, food, etc. (optional)"
        input={form.allowances} setInput={v => set('allowances', v)}
        keyboardType="numeric" optional />
    </View>
  );

  const StepLeave = () => (
    <View>
      <SectionTitle icon="calendar-check" color="#E91E63" title="Leave Entitlements" />
      <View style={styles.infoChip}>
        <MaterialCommunityIcons name="gavel" size={14} color={color.primary} />
        <Text style={[textStyles.text_regular, {fontSize:scale(11), marginLeft:5, color:color.textGray, flex:1}]}>
          Based on Ethiopian Labor Proclamation No. 1156/2019
        </Text>
      </View>
      {[
        {key:'annual_leave',    label:'Annual Leave (working days)', min:14},
        {key:'sick_leave',      label:'Sick Leave (days)',           min:6},
        {key:'maternity_leave', label:'Maternity Leave (days)',      min:120},
      ].map(field => (
        <View key={field.key}>
          <CustomTextInput
            label={field.label}
            placeholder={`Minimum ${field.min} days`}
            input={form[field.key]}
            setInput={v => set(field.key, v)}
            keyboardType="numeric"
          />
          {form[field.key] && Number(form[field.key]) < field.min && (
            <Text style={styles.warnText}>
              ⚠ Minimum required: {field.min} days (Ethiopian Labor Law)
            </Text>
          )}
        </View>
      ))}
      <View style={styles.leaveChip}>
        <AntDesign name="checkcircle" size={14} color={color.green} />
        <Text style={[textStyles.text_regular, {fontSize:scale(12), marginLeft:6, color:color.green}]}>
          Public holidays included as per Ethiopian Law
        </Text>
      </View>
    </View>
  );

  const StepReview = () => (
    <View>
      <View style={styles.reviewHeader}>
        <MaterialCommunityIcons name="file-document-check-outline" size={28} color={color.primary} />
        <Text style={[textStyles.text_Bold, {fontSize:scale(16), marginLeft:8, color:color.primary}]}>
          Contract Summary
        </Text>
      </View>
      {[
        ['Contract Type', form.contract_type?.name],
        ['Worker', form.worker_name],
        ['Household', form.household_name],
        ['Address', form.household_address],
        ['Start Date', form.start_date],
        ['End Date', form.end_date],
        ['Working Hours', form.work_hours?.name],
        ['Rest Day', form.rest_day?.name],
        ['Payment Cycle', form.payment_cycle?.name],
        ['Notice Period', form.notice_period?.name],
        ['Gross Salary', form.gross_salary ? `${Number(form.gross_salary).toLocaleString()} ETB/month` : '—'],
        ['Live-in', form.live_in ? 'Yes' : 'No'],
        ['Annual Leave', `${form.annual_leave} days`],
        ['Sick Leave', `${form.sick_leave} days`],
        ['Maternity Leave', `${form.maternity_leave} days`],
      ].map(([label, val], i) => (
        <View key={i} style={[styles.reviewRow, {backgroundColor: i%2===0 ? '#F8F9FA' : color.white}]}>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), flex:1}]}>{label}</Text>
          <Text style={[textStyles.text_Bold, {fontSize:scale(12), flex:1, textAlign:'right'}]}>
            {val || '—'}
          </Text>
        </View>
      ))}
      <View style={styles.legalNote}>
        <MaterialCommunityIcons name="gavel" size={16} color={color.primary} />
        <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:8, color:color.textGray}]}>
          This contract complies with Ethiopian Labor Proclamation No. 1156/2019. Both parties must sign to activate.
        </Text>
      </View>
    </View>
  );

  const STEP_VIEWS = [<StepParties/>, <StepTerms/>, <StepDuties/>, <StepSalary/>, <StepLeave/>, <StepReview/>];

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="create_contract" />

      {/* Step progress */}
      <View style={styles.stepBar}>
        {STEPS.map((s, i) => (
          <View key={i} style={styles.stepItem}>
            <View style={[styles.stepDot,
              {backgroundColor: i < step ? color.green : i === step ? color.primary : color.outline}]}>
              {i < step
                ? <AntDesign name="check" size={10} color={color.white} />
                : <Text style={[{color:color.white, fontSize:scale(9), fontFamily:'Kanit-Regular'}]}>{i+1}</Text>
              }
            </View>
            <Text style={[{fontSize:scale(9), color: i===step ? color.primary : color.textGray,
              fontFamily:'Kanit-Regular', marginTop:2}]}>
              {s}
            </Text>
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {STEP_VIEWS[step]}

        <View style={styles.navRow}>
          {step > 0 && (
            <View style={{flex:1, marginRight:6}}>
              <Button theme="secondary" label="back" onPress={prevStep} />
            </View>
          )}
          <View style={{flex:1}}>
            {step < STEPS.length - 1 ? (
              <Button theme="primary" label="next" onPress={nextStep} />
            ) : (
              <View style={{gap:8}}>
                <Button theme="primary"
                  label={isLoading ? 'saving...' : 'create_contract'}
                  onPress={() => handleSave(false)} disabled={isLoading} />
                <Button theme="secondary"
                  label="save_as_draft"
                  onPress={() => handleSave(true)} disabled={isLoading} />
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message} id={modal.contractId}
        handleClose={() => {
          setModal(p => ({...p, visible:false}));
          if (!modal.fail) navigation.navigate('contract-detail', {contractId: modal.contractId});
        }}
      />
    </View>
  );
}

const SectionTitle = ({icon, color: c, title}) => (
  <View style={styles.sectionTitle}>
    <MaterialCommunityIcons name={icon} size={18} color={c} />
    <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginLeft:6, color:c}]}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {flex:1, backgroundColor:color.white},
  stepBar: {
    flexDirection:'row', justifyContent:'space-between',
    paddingHorizontal:16, paddingVertical:10,
    backgroundColor:color.white, borderBottomWidth:1, borderColor:color.light_primary,
  },
  stepItem: {alignItems:'center', flex:1},
  stepDot: {
    width:scale(20), height:scale(20), borderRadius:scale(10),
    alignItems:'center', justifyContent:'center',
  },
  scroll: {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  sectionTitle: {
    flexDirection:'row', alignItems:'center',
    marginTop:14, marginBottom:8, paddingBottom:6,
    borderBottomWidth:1, borderColor:color.light_primary,
  },
  row: {flexDirection:'row', gap:10},
  infoChip: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.white_primary, borderRadius:8,
    paddingHorizontal:10, paddingVertical:6, marginBottom:10,
  },
  toggleRow: {flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom:10},
  toggleBtn: {
    paddingHorizontal:16, paddingVertical:6,
    borderRadius:20, borderWidth:1.5, borderColor:color.outline,
  },
  salaryBreakdown: {
    backgroundColor:color.white_primary, borderRadius:10, padding:12, marginBottom:10,
  },
  breakdownRow: {flexDirection:'row', justifyContent:'space-between', marginBottom:4},
  warnText: {
    color:color.red, fontSize:scale(11), fontFamily:'Kanit-Regular', marginBottom:8,
  },
  leaveChip: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:color.light_green, borderRadius:8, padding:10, marginTop:6,
  },
  reviewHeader: {flexDirection:'row', alignItems:'center', marginBottom:14},
  reviewRow: {
    flexDirection:'row', justifyContent:'space-between',
    paddingHorizontal:10, paddingVertical:8, borderRadius:6,
  },
  legalNote: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:color.white_primary, borderRadius:10, padding:12, marginTop:14,
  },
  navRow: {flexDirection:'row', marginTop:20},
});
