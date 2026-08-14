/**
 * CreateContractScreen — 2-step Ethiopian Labor Law compliant contract builder
 *
 * Step 1: Details (auto-populated from accepted proposal)
 *   - Contract type, worker name, household name, salary, start date
 *   - Working hours & rest day (Ethiopian Labor Law defaults)
 *
 * Step 2: Review & Create
 *   - Summary card with all terms
 *   - Upload physically-signed paper contract (photo or PDF)
 *   - One tap to create and send for signatures
 *
 * All data comes from the accepted proposal via route.params.
 * Broker does NOT manually enter worker/household phone or address.
 */
import React, {useContext, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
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
import {ContractContext, CONTRACT_STATUS} from '../../../Hooks/useContext/ContractContext';
import {getBrokerWorkers} from '../../../services/BrokerApiService';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';

const CONTRACT_TYPES = [
  {id: 1, name: 'Full-Time Live-In'},
  {id: 2, name: 'Full-Time Live-Out'},
  {id: 3, name: 'Full-Time Nanny / Childcare'},
  {id: 4, name: 'Full-Time Elderly Care'},
  {id: 5, name: 'Full-Time Housemaid / Cook'},
];

const REST_DAYS = [
  {id:1, name:'Sunday'},
  {id:2, name:'Saturday'},
  {id:3, name:'Friday'},
  {id:4, name:'Rotating'},
];

const HOURS_LIST = [
  {id:1, name:'40 hrs/week (standard full-time)'},
  {id:2, name:'44 hrs/week (full-time)'},
  {id:3, name:'48 hrs/week (maximum full-time)'},
];

const PAYMENT_CYCLE = [
  {id:1, name:'Weekly'},
  {id:2, name:'Bi-weekly'},
  {id:3, name:'Monthly'},
];

const STEPS = ['Details', 'Review'];

export default function CreateContractScreen({navigation, route}) {
  // All auto-populated from accepted proposal in BrokerRequestFeed
  const {
    workerId      = '',
    workerName    = '',
    householdId   = '',
    householdName = '',
    jobType       = 'Full-Time Live-In',
    salary        = '',
    requestId     = '',
  } = route?.params || {};

  const {saveContract, authFetch} = useContext(ContractContext);

  const [step, setStep]       = useState(0);
  const [errors, setErrors]   = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal]     = useState({visible:false, fail:false, title:'', message:'', contractId:''});
  // Signed physical contract document (photo or file URI)
  const [signedDocUri, setSignedDocUri]     = useState(null);
  const [signedDocName, setSignedDocName]   = useState('');
  const [uploadingDoc, setUploadingDoc]     = useState(false);

  const today   = new Date().toLocaleDateString('en-GB');
  const oneYear = new Date(Date.now() + 365*24*60*60*1000).toLocaleDateString('en-GB');

  const [form, setForm] = useState({
    contract_type:  jobType || 'Full-Time Live-In',
    worker_name:    workerName    || '',
    household_name: householdName,
    gross_salary:   salary ? String(salary).replace(/[^\d.]/g, '') : '',
    start_date:     today,
    end_date:       oneYear,
    work_hours:     '48 hrs/week (maximum full-time)',
    rest_day:       'Sunday',
    payment_cycle:  'Monthly',
    notice_period:  '7 days',
    live_in:        jobType?.toLowerCase().includes('live-in') ?? true,
    // Ethiopian Labor Law Proclamation 1156/2019 defaults
    annual_leave:   '14',
    sick_leave:     '6',
    maternity_leave:'120',
  });

  const set = (k, v) => {
    setForm(p => ({...p, [k]: v}));
    setErrors(p => ({...p, [k]: ''}));
  };

  // If workerName not passed (empty proposal), resolve from local roster cache
  React.useEffect(() => {
    if (!workerName && workerId) {
      getBrokerWorkers().then(workers => {
        const w = (Array.isArray(workers) ? workers : []).find(
          wk => (wk.party_id || wk._id || wk.id) === workerId
        );
        const name = w?.full_name || w?.name || '';
        if (name) setForm(p => ({...p, worker_name: name}));
      }).catch(() => {});
    }
  }, [workerId, workerName]);

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.contract_type)  e.contract_type  = 'Select contract type';
      if (!form.worker_name?.trim())    e.worker_name    = 'Required';
      if (!form.household_name?.trim()) e.household_name = 'Required';
      if (!form.gross_salary || isNaN(Number(form.gross_salary))) {
        e.gross_salary = 'Enter a valid salary amount';
      } else if (Number(form.gross_salary) < 2000) {
        e.gross_salary = 'Minimum 2,000 ETB (Ethiopian Labor Law)';
      }
      if (!form.start_date) e.start_date = 'Required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const nextStep = () => { if (validate()) setStep(p => p + 1); };
  const prevStep = () => setStep(p => p - 1);

  const handleCreate = async (asDraft = false) => {
    setIsLoading(true);
    try {
      console.log('[CreateContract] workerId:', workerId, 'workerName:', form.worker_name, 'requestId:', requestId);

      // Use workerId from params OR from form (broker can enter manually)
      const resolvedWorkerId = workerId || form.worker_id_manual || '';

      if (!resolvedWorkerId) {
        setModal({visible:true, fail:true, title:'Missing Worker ID',
          message:'Worker ID not found. Please go back to HH Requests → Accepted tab and tap Create Contract from there.'});
        setIsLoading(false);
        return;
      }
      const contractType = typeof form.contract_type === 'object'
        ? form.contract_type.name
        : form.contract_type;
      const grossSalary          = Number(form.gross_salary);
      // broker_commission_etb = 10% of gross salary (broker fee paid by household)
      const brokerCommissionEtb  = Math.round(grossSalary * 0.10);

      const contract = {
        // ── Required fields (CreateHouseholdContractDto) ──
        worker_id:              resolvedWorkerId,
        worker_name:            form.worker_name,
        request_id:             requestId,
        contract_type_name:     contractType,
        gross_salary:           grossSalary,
        start_date:             form.start_date,
        broker_commission_etb:  brokerCommissionEtb,
        // ── Optional fields ──
        household_id:           householdId,
        household_name:         form.household_name,
        salary_currency:        'ETB',
        arrangement:            contractType,
        end_date:               form.end_date,
        working_hours:          typeof form.work_hours === 'object' ? form.work_hours.name : form.work_hours,
        rest_day:               typeof form.rest_day === 'object' ? form.rest_day.name : form.rest_day,
        payment_cycle:          typeof form.payment_cycle === 'object' ? form.payment_cycle.name : form.payment_cycle,
        notice_period:          form.notice_period,
        live_in:                form.live_in,
        annual_leave:           Number(form.annual_leave),
        sick_leave:             Number(form.sick_leave),
        maternity_leave:        Number(form.maternity_leave),
        public_holidays:        true,
        status:                 asDraft ? CONTRACT_STATUS.DRAFT : CONTRACT_STATUS.PENDING,
        created_at:             new Date().toISOString(),
        signatures:             {},
      };
      const savedId = await saveContract(contract);

      // Upload signed document if broker attached one (non-blocking — failure shows warning not error)
      if (signedDocUri && savedId && !asDraft) {
        await uploadSignedDocument(savedId);
      }

      setModal({
        visible: true, fail: false,
        title: asDraft ? 'Draft Saved' : 'Contract Created ✓',
        message: asDraft
          ? `Draft saved. ID: ${savedId}`
          : `Contract ready for signatures.\n\nBoth parties must sign to activate.\n\nContract ID: ${savedId}`,
        contractId: savedId,
      });
    } catch (err) {
      setModal({visible:true, fail:true, title:'Error', message: err?.message || 'Could not create contract. Try again.'});
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Upload the physically-signed paper contract to POST /contracts/:id/upload-signed
   * Uses multipart/form-data with field name "document" (matches backend FileInterceptor)
   */
  const uploadSignedDocument = async (contractId) => {
    if (!signedDocUri) return;
    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('document', {
        uri: signedDocUri,
        name: signedDocName || `signed-contract-${contractId}.jpg`,
        type: signedDocName?.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
      });

      const {ok, data} = await authFetch(
        `/contracts/${contractId}/upload-signed`,
        {method: 'POST', body: formData},
      );

      if (!ok) {
        console.warn('[UploadSigned] Failed:', data?.message);
        Alert.alert(
          'Upload Warning',
          'Contract created but the signed document could not be uploaded. You can upload it from the contract detail screen.',
          [{text: 'OK'}],
        );
      }
    } catch (e) {
      console.warn('[UploadSigned] Error:', e?.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  /**
   * Launch image picker (gallery or camera) for signed paper contract
   */
  const pickSignedDocument = () => {
    Alert.alert(
      'Upload Signed Contract',
      'Take a photo of the signed contract or choose from your gallery.',
      [
        {
          text: 'Take Photo',
          onPress: () => {
            launchCamera(
              {mediaType: 'photo', quality: 0.85, includeBase64: false},
              response => {
                if (response.didCancel || response.errorCode) return;
                const asset = response.assets?.[0];
                if (asset) {
                  setSignedDocUri(asset.uri);
                  setSignedDocName(asset.fileName || `signed-contract-${Date.now()}.jpg`);
                }
              },
            );
          },
        },
        {
          text: 'Choose from Gallery',
          onPress: () => {
            launchImageLibrary(
              {mediaType: 'mixed', quality: 0.85, includeBase64: false},
              response => {
                if (response.didCancel || response.errorCode) return;
                const asset = response.assets?.[0];
                if (asset) {
                  setSignedDocUri(asset.uri);
                  setSignedDocName(asset.fileName || `signed-contract-${Date.now()}.jpg`);
                }
              },
            );
          },
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  };

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="Create Contract" />

      {/* Step bar */}
      <View style={styles.stepBar}>
        {STEPS.map((s, i) => (
          <View key={i} style={styles.stepItem}>
            <View style={[styles.stepDot, {
              backgroundColor: i < step ? color.green : i === step ? color.primary : color.outline,
            }]}>
              {i < step
                ? <AntDesign name="check" size={10} color="#fff"/>
                : <Text style={{color:'#fff', fontSize:scale(9), fontFamily:'Kanit-Regular'}}>{i+1}</Text>}
            </View>
            <Text style={{fontSize:scale(9), color: i===step ? color.primary : color.textGray,
              fontFamily:'Kanit-Regular', marginTop:2}}>{s}</Text>
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>

        {/* ── STEP 0: Details ── */}
        {step === 0 && (
          <View>
            {/* Info banner — data from proposal */}
            <View style={styles.infoBanner}>
              <MaterialCommunityIcons name="auto-fix" size={16} color="#1D4ED8"/>
              <Text style={styles.infoBannerText}>
                Auto-filled from accepted proposal. Adjust if needed.
              </Text>
            </View>

            <SectionTitle icon="card-account-details-outline" color="#3680E1" title="Contract Type" />
            <CustomDropDown
              label="contract_type"
              data={CONTRACT_TYPES}
              currentSelected={CONTRACT_TYPES.find(t => t.name === form.contract_type) || CONTRACT_TYPES[0]}
              setSelected={v => set('contract_type', v?.name || v)}
              PlaceHolders="Select type"
              error={errors.contract_type}
            />

            <SectionTitle icon="account" color="#9C27B0" title="Worker" />
            <CustomTextInput label="worker_name" placeholder="Worker full name"
              input={form.worker_name} setInput={v => set('worker_name', v)}
              autoCapitalize="words" error={errors.worker_name}/>
            {!workerId && (
              <CustomTextInput
                label="Worker Party ID"
                placeholder="e.g. ETH26-1-TT-166"
                input={form.worker_id_manual || ''}
                setInput={v => set('worker_id_manual', v)}
                autoCapitalize="characters"
                error={!form.worker_id_manual ? 'Required — find this in My Workers tab' : ''}
              />
            )}

            <SectionTitle icon="home-account" color="#E91E63" title="Household" />
            <CustomTextInput label="household_name" placeholder="Household name"
              input={form.household_name} setInput={v => set('household_name', v)}
              autoCapitalize="words" error={errors.household_name}/>

            <SectionTitle icon="cash-multiple" color="#4CAF50" title="Salary" />
            <CustomTextInput label="gross_monthly_salary_etb" placeholder="Min 2,000 ETB"
              input={form.gross_salary} setInput={v => set('gross_salary', v)}
              keyboardType="numeric" error={errors.gross_salary}/>
            {form.gross_salary && !isNaN(Number(form.gross_salary)) && Number(form.gross_salary) >= 2000 && (
              <View style={styles.salaryBreakdown}>
                {[
                  {label:'Gross Salary',           val: Number(form.gross_salary),                          c: color.textBlack},
                  {label:'Broker Commission (10%)', val: Math.round(Number(form.gross_salary)*0.10),         c: '#D97706'},
                  {label:'Platform Fee (5%)',        val: Math.round(Number(form.gross_salary)*0.05),         c: color.red},
                  {label:'Worker Take-Home',         val: Math.round(Number(form.gross_salary)*0.85),         c: color.green},
                ].map((row,i) => (
                  <View key={i} style={styles.breakdownRow}>
                    <Text style={{fontSize:scale(12), fontFamily:'Kanit-Regular', color:'#374151'}}>{row.label}</Text>
                    <Text style={{fontSize:scale(12), fontFamily:'Nunito-Bold', color:row.c}}>
                      {row.val.toLocaleString()} ETB
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <SectionTitle icon="calendar-range" color="#3680E1" title="Contract Period" />
            <View style={styles.row}>
              <View style={{flex:1}}>
                <CustomTextInput label="start_date" placeholder="DD/MM/YYYY"
                  input={form.start_date} setInput={v => set('start_date', v)}
                  keyboardType="numbers-and-punctuation" error={errors.start_date}/>
              </View>
              <View style={{flex:1}}>
                <CustomTextInput label="end_date" placeholder="DD/MM/YYYY"
                  input={form.end_date} setInput={v => set('end_date', v)}
                  keyboardType="numbers-and-punctuation"/>
              </View>
            </View>

            <SectionTitle icon="clock-outline" color="#9C27B0" title="Working Hours & Rest" />
            <View style={styles.infoChip}>
              <AntDesign name="infocirlceo" size={13} color={color.primary}/>
              <Text style={{fontSize:scale(11), marginLeft:5, color:color.textGray, fontFamily:'Kanit-Regular'}}>
                Ethiopian Labor Law: Max 48 hrs/week, 1 mandatory rest day
              </Text>
            </View>
            <CustomDropDown label="weekly_working_hours" data={HOURS_LIST}
              currentSelected={HOURS_LIST.find(h => h.name === form.work_hours) || HOURS_LIST[2]}
              setSelected={v => set('work_hours', v?.name || v)}
              PlaceHolders="Select hours"/>
            <CustomDropDown label="weekly_rest_day" data={REST_DAYS}
              currentSelected={REST_DAYS.find(r => r.name === form.rest_day) || REST_DAYS[0]}
              setSelected={v => set('rest_day', v?.name || v)}
              PlaceHolders="Select rest day"/>
            <CustomDropDown label="payment_cycle" data={PAYMENT_CYCLE}
              currentSelected={PAYMENT_CYCLE.find(p => p.name === form.payment_cycle) || PAYMENT_CYCLE[2]}
              setSelected={v => set('payment_cycle', v?.name || v)}
              PlaceHolders="Select cycle"/>
          </View>
        )}

        {/* ── STEP 1: Review ── */}
        {step === 1 && (
          <View>
            <View style={styles.reviewHeader}>
              <MaterialCommunityIcons name="file-check-outline" size={28} color={color.primary}/>
              <Text style={{fontSize:scale(16), fontFamily:'Nunito-Bold', color:color.primary, marginLeft:8}}>
                Contract Summary
              </Text>
            </View>

            {[
              ['Contract Type',       form.contract_type],
              ['Worker',              form.worker_name + (workerId || form.worker_id_manual ? ` (${workerId || form.worker_id_manual})` : '')],
              ['Household',           form.household_name],
              ['Gross Salary',        form.gross_salary ? `${Number(form.gross_salary).toLocaleString()} ETB/month` : '—'],
              ['Broker Commission',   form.gross_salary ? `${Math.round(Number(form.gross_salary)*0.10).toLocaleString()} ETB (10%)` : '—'],
              ['Platform Fee',        form.gross_salary ? `${Math.round(Number(form.gross_salary)*0.05).toLocaleString()} ETB (5%)` : '—'],
              ['Start Date',          form.start_date],
              ['End Date',            form.end_date],
              ['Working Hours',       form.work_hours],
              ['Rest Day',            form.rest_day],
              ['Payment Cycle',       form.payment_cycle],
              ['Notice Period',       form.notice_period],
              ['Live-in',             form.live_in ? 'Yes' : 'No'],
              ['Annual Leave',        `${form.annual_leave} days`],
              ['Sick Leave',          `${form.sick_leave} days`],
              ['Maternity Leave',     `${form.maternity_leave} days`],
              ['Public Holidays',     'Included (Ethiopian Law)'],
            ].map(([label, val], i) => (
              <View key={i} style={[styles.reviewRow, {backgroundColor: i%2===0 ? '#F8F9FA' : '#fff'}]}>
                <Text style={{fontSize:scale(12), fontFamily:'Kanit-Regular', color:'#6B7280', flex:1}}>{label}</Text>
                <Text style={{fontSize:scale(12), fontFamily:'Nunito-Bold', color:'#111827', flex:1.5, textAlign:'right'}}>
                  {String(val || '—')}
                </Text>
              </View>
            ))}

            <View style={styles.legalNote}>
              <MaterialCommunityIcons name="gavel" size={16} color={color.primary}/>
              <Text style={{fontSize:scale(11), flex:1, marginLeft:8, color:color.textGray, fontFamily:'Kanit-Regular'}}>
                Complies with Ethiopian Labor Proclamation No. 1156/2019.{'\n'}Both parties must sign to activate.
              </Text>
            </View>

            {/* ── Signed Paper Contract Upload ── */}
            <View style={styles.uploadSection}>
              <View style={styles.uploadHeader}>
                <MaterialCommunityIcons name="file-upload-outline" size={20} color="#7C3AED"/>
                <Text style={styles.uploadTitle}>Upload Signed Physical Contract</Text>
                <View style={styles.optionalBadge}>
                  <Text style={styles.optionalBadgeText}>Recommended</Text>
                </View>
              </View>
              <Text style={styles.uploadSubtitle}>
                Snap a photo or attach the paper contract signed in-person with the household.
                Stored securely for broker &amp; admin verification.
              </Text>

              {signedDocUri ? (
                // Document attached — show preview chip
                <View style={styles.docAttached}>
                  <MaterialCommunityIcons name="file-check" size={20} color="#059669"/>
                  <View style={{flex:1, marginHorizontal:10}}>
                    <Text style={styles.docName} numberOfLines={1}>{signedDocName || 'signed-contract.jpg'}</Text>
                    <Text style={{fontSize:scale(10), color:'#6B7280', fontFamily:'Kanit-Regular'}}>
                      Ready to upload with contract
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => { setSignedDocUri(null); setSignedDocName(''); }}>
                    <AntDesign name="closecircle" size={18} color="#EF4444"/>
                  </TouchableOpacity>
                </View>
              ) : (
                // No doc yet — show picker button
                <TouchableOpacity style={styles.uploadButton} onPress={pickSignedDocument}>
                  <MaterialCommunityIcons name="camera-plus-outline" size={22} color="#7C3AED"/>
                  <Text style={styles.uploadButtonText}>Take Photo or Choose File</Text>
                </TouchableOpacity>
              )}

              {uploadingDoc && (
                <View style={styles.uploadProgress}>
                  <ActivityIndicator size="small" color="#7C3AED"/>
                  <Text style={{fontSize:scale(11), marginLeft:8, color:'#7C3AED', fontFamily:'Kanit-Regular'}}>
                    Uploading signed contract...
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Navigation */}
        <View style={styles.navRow}>
          {step > 0 && (
            <View style={{flex:1, marginRight:6}}>
              <Button theme="secondary" label="back" onPress={prevStep}/>
            </View>
          )}
          <View style={{flex:1}}>
            {step < STEPS.length - 1 ? (
              <Button theme="primary" label="next" onPress={nextStep}/>
            ) : (
              <View style={{gap:8}}>
                <Button theme="primary"
                  label={isLoading ? 'Creating...' : 'Create Contract'}
                  onPress={() => handleCreate(false)} disabled={isLoading}/>
                <Button theme="secondary"
                  label="Save as Draft"
                  onPress={() => handleCreate(true)} disabled={isLoading}/>
              </View>
            )}
          </View>
        </View>

      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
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
    <MaterialCommunityIcons name={icon} size={18} color={c}/>
    <Text style={{fontSize:scale(13), fontFamily:'Nunito-Bold', marginLeft:6, color:c}}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  container:   {flex:1, backgroundColor:'#fff'},
  stepBar:     {flexDirection:'row', justifyContent:'space-between', paddingHorizontal:16,
    paddingVertical:10, backgroundColor:'#fff', borderBottomWidth:1, borderColor:color.light_primary},
  stepItem:    {alignItems:'center', flex:1},
  stepDot:     {width:scale(20), height:scale(20), borderRadius:scale(10),
    alignItems:'center', justifyContent:'center'},
  scroll:      {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  infoBanner:  {flexDirection:'row', alignItems:'center', backgroundColor:'#EFF6FF',
    borderRadius:10, padding:10, marginBottom:14, borderWidth:1, borderColor:'#BFDBFE'},
  infoBannerText: {flex:1, marginLeft:8, fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#1D4ED8'},
  sectionTitle:{flexDirection:'row', alignItems:'center', marginTop:14, marginBottom:8,
    paddingBottom:6, borderBottomWidth:1, borderColor:color.light_primary},
  row:         {flexDirection:'row', gap:10},
  infoChip:    {flexDirection:'row', alignItems:'center', backgroundColor:color.white_primary,
    borderRadius:8, paddingHorizontal:10, paddingVertical:6, marginBottom:10},
  salaryBreakdown: {backgroundColor:'#F0FFF4', borderRadius:10, padding:12, marginBottom:10,
    borderWidth:1, borderColor:'#BBF7D0'},
  breakdownRow:{flexDirection:'row', justifyContent:'space-between', marginBottom:4},
  reviewHeader:{flexDirection:'row', alignItems:'center', marginBottom:14},
  reviewRow:   {flexDirection:'row', justifyContent:'space-between', paddingHorizontal:10,
    paddingVertical:8, borderRadius:6},
  legalNote:   {flexDirection:'row', alignItems:'flex-start', backgroundColor:color.white_primary,
    borderRadius:10, padding:12, marginTop:14},
  // ── Upload signed contract styles ──────────────────────────────────────────
  uploadSection: {
    marginTop:16, backgroundColor:'#FAF5FF',
    borderRadius:12, padding:14,
    borderWidth:1, borderColor:'#E9D5FF',
  },
  uploadHeader:  {flexDirection:'row', alignItems:'center', marginBottom:6},
  uploadTitle:   {fontSize:scale(13), fontFamily:'Nunito-Bold', color:'#5B21B6', marginLeft:8, flex:1},
  optionalBadge: {backgroundColor:'#EDE9FE', borderRadius:6, paddingHorizontal:8, paddingVertical:2},
  optionalBadgeText: {fontSize:scale(10), fontFamily:'Kanit-Regular', color:'#7C3AED'},
  uploadSubtitle:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280', marginBottom:12, lineHeight:16},
  uploadButton:  {
    flexDirection:'row', alignItems:'center', justifyContent:'center',
    backgroundColor:'#fff', borderRadius:10, padding:14,
    borderWidth:1.5, borderColor:'#DDD6FE', borderStyle:'dashed',
    gap:10,
  },
  uploadButtonText: {fontSize:scale(13), fontFamily:'Nunito-Bold', color:'#7C3AED'},
  docAttached:   {
    flexDirection:'row', alignItems:'center',
    backgroundColor:'#ECFDF5', borderRadius:10, padding:12,
    borderWidth:1, borderColor:'#A7F3D0',
  },
  docName:       {fontSize:scale(12), fontFamily:'Nunito-Bold', color:'#065F46'},
  uploadProgress:{flexDirection:'row', alignItems:'center', marginTop:10, paddingHorizontal:4},
  navRow:      {flexDirection:'row', marginTop:20},
});
