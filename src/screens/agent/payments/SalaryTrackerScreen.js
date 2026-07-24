/**
 * Feature 8: Salary Tracker — Agent manages worker salary records
 * Tracks salary, deductions, advances, payment history per worker
 */
import React, {useContext, useState, useEffect} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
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
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getBrokerWorkers} from '../../../services/BrokerApiService';

const DEDUCTION_TYPES = [
  {id:1, name:'Salary Advance'},
  {id:2, name:'Loan Repayment'},
  {id:3, name:'Absence Deduction'},
  {id:4, name:'Other'},
];

const PAYMENT_METHODS = [
  {id:1, name:'Cash'},
  {id:2, name:'TeleBirr'},
  {id:3, name:'CBE Birr'},
  {id:4, name:'Bank Transfer'},
];

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export default function SalaryTrackerScreen({navigation, route}) {
  const {workerId} = route?.params || {};
  const [workers, setWorkers]               = useState([]);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [activeTab, setActiveTab]           = useState('record');
  const [history, setHistory]               = useState([]);
  const [modal, setModal]                   = useState({visible:false, fail:false, title:'', message:''});

  const currentMonth = MONTHS[new Date().getMonth()];
  const currentYear  = new Date().getFullYear();

  const [salaryForm, setSalaryForm] = useState({
    month:          currentMonth,
    year:           currentYear.toString(),
    gross_salary:   '',
    deduction_type: null,
    deduction_amt:  '',
    deduction_note: '',
    bonus:          '',
    payment_method: null,
    payment_date:   new Date().toLocaleDateString('en-GB'),
    notes:          '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Load real workers from party-service / AsyncStorage
    getBrokerWorkers().then(data => {
      const list = (Array.isArray(data) ? data : data?.data || []).map(w => ({
        id:    w.party_id || w._id || String(Math.random()),
        name:  w.full_name || w.name || w.party_id || 'Worker',
        role:  (w.offered_services || []).join(', ') || 'Domestic Worker',
        gross: w.salary_expectation || 0,
        start: w.createdAt ? new Date(w.createdAt).toLocaleDateString('en-GB', {month:'short', year:'numeric'}) : '—',
      }));
      setWorkers(list);
      // Auto-select if navigated with workerId
      if (workerId) {
        const found = list.find(w => w.id === workerId);
        if (found) { setSelectedWorker(found); setSalaryForm(p => ({...p, gross_salary: found.gross?.toString() || ''})); }
      }
    }).catch(() => setWorkers([]));
    loadHistory();
  }, [workerId]);

  const loadHistory = async () => {
    try {
      const key = `salary_history_${workerId || 'all'}`;
      const raw = await AsyncStorage.getItem(key);
      if (raw) setHistory(JSON.parse(raw));
    } catch (_) {}
  };

  const setF = (k, v) => { setSalaryForm(p => ({...p, [k]: v})); setErrors(p => ({...p, [k]: ''})); };

  const validate = () => {
    const e = {};
    if (!selectedWorker)          e.worker        = 'Please select a worker';
    if (!salaryForm.gross_salary)  e.gross_salary  = 'Please enter gross salary';
    if (isNaN(Number(salaryForm.gross_salary))) e.gross_salary = 'Must be a number';
    if (Number(salaryForm.gross_salary) < 2000) e.gross_salary = 'Minimum 2,000 ETB';
    if (!salaryForm.payment_method) e.payment_method = 'Please select payment method';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRecord = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const gross      = Number(salaryForm.gross_salary);
      const bonus      = Number(salaryForm.bonus || 0);
      const deduction  = Number(salaryForm.deduction_amt || 0);
      const platformFee= Math.round(gross * 0.05);
      const net        = gross + bonus - deduction - platformFee;

      const record = {
        id:               `SAL-${Date.now().toString(36).toUpperCase()}`,
        worker_id:        selectedWorker.id,
        worker_name:      selectedWorker.name,
        worker_role:      selectedWorker.role,
        month:            salaryForm.month,
        year:             salaryForm.year,
        gross_salary:     gross,
        bonus,
        deduction_amount: deduction,
        deduction_type:   salaryForm.deduction_type?.name || '',
        deduction_note:   salaryForm.deduction_note,
        platform_fee:     platformFee,
        net_pay:          net,
        payment_method:   salaryForm.payment_method?.name,
        payment_date:     salaryForm.payment_date,
        notes:            salaryForm.notes,
        recorded_at:      new Date().toISOString(),
        status:           'paid',
      };

      const updated = [record, ...history];
      setHistory(updated);
      await AsyncStorage.setItem(`salary_history_${selectedWorker.id}`, JSON.stringify(updated));

      setModal({
        visible: true, fail: false,
        title:   'Salary Recorded',
        message: `Payment of ${net.toLocaleString()} ETB recorded for ${selectedWorker.name} · ${salaryForm.month} ${salaryForm.year}. Record ID: ${record.id}`,
      });

      // Reset form
      setSalaryForm(p => ({...p, bonus:'', deduction_amt:'', deduction_note:'', notes:'',
        deduction_type:null, month:currentMonth}));
    } catch {
      setModal({visible:true, fail:true, title:'Error', message:'Could not save record.'});
    } finally {
      setIsLoading(false);
    }
  };

  // ── Computed values ──────────────────────────────────────────────────────
  const gross      = Number(salaryForm.gross_salary || 0);
  const bonus      = Number(salaryForm.bonus || 0);
  const deduction  = Number(salaryForm.deduction_amt || 0);
  const platformFee= Math.round(gross * 0.05);
  const netPay     = gross + bonus - deduction - platformFee;

  const totalPaidAllTime = history.reduce((a, r) => a + (r.net_pay || 0), 0);

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="salary_tracker" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* ── Stats overview ── */}
        <View style={styles.statsRow}>
          {[
            {label:'Workers',        val: workers.length,                         color: color.primary, icon:'account-group'},
            {label:'Total Paid',     val: `${totalPaidAllTime.toLocaleString()} ETB`,  color: color.green,   icon:'cash-check'},
            {label:'This Month',     val: `${history.filter(r=>r.month===currentMonth).length} records`, color:'#FF9800', icon:'calendar-check'},
          ].map((s, i) => (
            <View key={i} style={[styles.statBox, {borderTopColor: s.color}]}>
              <MaterialCommunityIcons name={s.icon} size={20} color={s.color} />
              <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:s.color, marginTop:4}]}>{s.val}</Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(9), textAlign:'center'}]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Tab bar ── */}
        <View style={styles.tabBar}>
          {['record','history','reports'].map(t => (
            <TouchableOpacity
              key={t} style={[styles.tab, activeTab===t && styles.tabActive]}
              onPress={() => setActiveTab(t)}>
              <Text style={[textStyles.text_regular, {fontSize:scale(12), textTransform:'capitalize',
                color: activeTab===t ? color.primary : color.textGray}]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Record Tab ── */}
        {activeTab === 'record' && (
          <View>
            {/* Worker selector */}
            <View style={styles.card}>
              <SectionLabel icon="account" color={color.primary} label="Select Worker" />
              <View style={styles.workerGrid}>
                {workers.map(w => (
                  <TouchableOpacity
                    key={w.id}
                    style={[styles.workerChip,
                      selectedWorker?.id === w.id && {borderColor:color.primary, backgroundColor:color.white_primary}]}
                    onPress={() => {
                      setSelectedWorker(w);
                      setF('gross_salary', w.gross.toString());
                      setErrors(p => ({...p, worker:''}));
                    }}>
                    <MaterialCommunityIcons name="account" size={18}
                      color={selectedWorker?.id === w.id ? color.primary : color.textGray} />
                    <View style={{marginLeft:6}}>
                      <Text style={[textStyles.text_Bold, {fontSize:scale(11),
                        color:selectedWorker?.id===w.id ? color.primary : color.textBlack}]}>
                        {w.name}
                      </Text>
                      <Text style={[textStyles.text_regular_gray, {fontSize:scale(9)}]}>{w.role}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
              {errors.worker && <Text style={styles.errorText}>{errors.worker}</Text>}
            </View>

            {/* Payment period */}
            <View style={styles.card}>
              <SectionLabel icon="calendar-range" color="#9C27B0" label="Payment Period" />
              <View style={{flexDirection:'row', gap:10}}>
                <View style={{flex:2}}>
                  <CustomDropDown
                    label="month"
                    data={MONTHS.map((m,i) => ({id:i+1, name:m}))}
                    currentSelected={salaryForm.month ? {id:1, name:salaryForm.month} : null}
                    setSelected={v => setF('month', v.name)}
                    PlaceHolders="Select month"
                  />
                </View>
                <View style={{flex:1}}>
                  <CustomTextInput
                    label="year"
                    placeholder="2025"
                    input={salaryForm.year}
                    setInput={v => setF('year', v)}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            {/* Salary details */}
            <View style={styles.card}>
              <SectionLabel icon="cash-multiple" color="#4CAF50" label="Salary Details" />
              <CustomTextInput
                label="gross_salary_etb"
                placeholder="Minimum 2,000 ETB"
                input={salaryForm.gross_salary}
                setInput={v => setF('gross_salary', v)}
                keyboardType="numeric"
                error={errors.gross_salary}
              />
              <CustomTextInput
                label="bonus_etb"
                placeholder="0"
                input={salaryForm.bonus}
                setInput={v => setF('bonus', v)}
                keyboardType="numeric"
                optional
              />

              {/* Live breakdown */}
              {gross > 0 && (
                <View style={styles.breakdown}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(12), marginBottom:6}]}>
                    Payment Breakdown
                  </Text>
                  {[
                    {label:'Gross Salary',    val:gross,       color:color.textBlack},
                    {label:'Bonus',           val:bonus,       color:color.green,   show: bonus > 0},
                    {label:'Deduction',       val:-deduction,  color:color.red,     show: deduction > 0},
                    {label:'Platform Fee (5%)', val:-platformFee, color:color.red},
                    {label:'Net Pay',         val:netPay,      color:color.primary, bold:true},
                  ].filter(r => r.show !== false).map((row, i) => (
                    <View key={i} style={[styles.breakdownRow,
                      row.bold && {borderTopWidth:1, borderColor:color.outline, paddingTop:6, marginTop:4}]}>
                      <Text style={[textStyles.text_regular, {fontSize:scale(12),
                        fontFamily: row.bold ? 'Nunito-Bold' : 'Kanit-Regular', flex:1}]}>
                        {row.label}
                      </Text>
                      <Text style={[textStyles.text_Bold, {fontSize:scale(12), color:row.color}]}>
                        {row.val >= 0 ? '' : '-'}{Math.abs(row.val).toLocaleString()} ETB
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Deductions */}
            <View style={styles.card}>
              <SectionLabel icon="minus-circle-outline" color={color.red} label="Deductions (Optional)" />
              <CustomDropDown
                label="deduction_type"
                data={DEDUCTION_TYPES}
                currentSelected={salaryForm.deduction_type}
                setSelected={v => setF('deduction_type', v)}
                PlaceHolders="Select deduction type"
              />
              {salaryForm.deduction_type && (
                <>
                  <CustomTextInput
                    label="deduction_amount_etb"
                    placeholder="0"
                    input={salaryForm.deduction_amt}
                    setInput={v => setF('deduction_amt', v)}
                    keyboardType="numeric"
                  />
                  <CustomTextInput
                    label="deduction_note"
                    placeholder="Reason for deduction"
                    input={salaryForm.deduction_note}
                    setInput={v => setF('deduction_note', v)}
                    optional
                  />
                </>
              )}
            </View>

            {/* Payment method */}
            <View style={styles.card}>
              <SectionLabel icon="contactless-payment" color="#3680E1" label="Payment Method" />
              <CustomDropDown
                label="payment_method"
                data={PAYMENT_METHODS}
                currentSelected={salaryForm.payment_method}
                setSelected={v => setF('payment_method', v)}
                PlaceHolders="Select method"
                error={errors.payment_method}
              />
              <CustomTextInput
                label="payment_date"
                placeholder="DD/MM/YYYY"
                input={salaryForm.payment_date}
                setInput={v => setF('payment_date', v)}
                keyboardType="numbers-and-punctuation"
              />
              <CustomTextInput
                label="notes"
                placeholder="Any additional notes"
                input={salaryForm.notes}
                setInput={v => setF('notes', v)}
                optional
              />
            </View>

            <Button
              theme="primary"
              label={isLoading ? 'saving...' : 'record_payment'}
              onPress={handleRecord}
              disabled={isLoading}
            />
          </View>
        )}

        {/* ── History Tab ── */}
        {activeTab === 'history' && (
          <View>
            {history.length === 0 ? (
              <View style={styles.emptyBox}>
                <MaterialCommunityIcons name="receipt-text-outline" size={44} color={color.outline} />
                <Text style={[textStyles.text_regular_gray, {marginTop:10, textAlign:'center', fontSize:scale(13)}]}>
                  No salary records yet. Record the first payment above.
                </Text>
              </View>
            ) : (
              history.map((r, i) => (
                <View key={i} style={styles.historyCard}>
                  <View style={styles.historyTop}>
                    <View style={[styles.historyAvatar, {backgroundColor: color.light_primary}]}>
                      <MaterialCommunityIcons name="account" size={20} color={color.primary} />
                    </View>
                    <View style={{flex:1, marginLeft:10}}>
                      <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{r.worker_name}</Text>
                      <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                        {r.month} {r.year} · {r.payment_method}
                      </Text>
                    </View>
                    <View style={styles.paidChip}>
                      <Text style={[{color:color.green, fontSize:scale(10), fontFamily:'Kanit-Regular'}]}>Paid</Text>
                    </View>
                  </View>
                  <View style={styles.historyAmounts}>
                    <AmountTag label="Gross"   val={r.gross_salary}   color={color.textBlack} />
                    {r.bonus > 0 && <AmountTag label="Bonus" val={r.bonus} color={color.green} />}
                    {r.deduction_amount > 0 && <AmountTag label="Deduction" val={-r.deduction_amount} color={color.red} />}
                    <AmountTag label="Net Pay" val={r.net_pay} color={color.primary} bold />
                  </View>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(9), marginTop:4}]}>
                    ID: {r.id} · {new Date(r.recorded_at).toLocaleDateString()}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {/* ── Reports Tab ── */}
        {activeTab === 'reports' && (
          <View>
            <View style={styles.card}>
              <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:12}]}>
                Worker Salary Overview
              </Text>
              {workers.map(w => {
                const workerHistory = history.filter(r => r.worker_id === w.id);
                const totalPaid     = workerHistory.reduce((a, r) => a + r.net_pay, 0);
                const avgPay        = workerHistory.length ? Math.round(totalPaid / workerHistory.length) : 0;
                return (
                  <View key={w.id} style={styles.reportRow}>
                    <View style={[styles.reportAvatar, {backgroundColor:color.light_primary}]}>
                      <MaterialCommunityIcons name="account" size={18} color={color.primary} />
                    </View>
                    <View style={{flex:1, marginLeft:8}}>
                      <Text style={[textStyles.text_Bold, {fontSize:scale(12)}]}>{w.name}</Text>
                      <Text style={[textStyles.text_regular_gray, {fontSize:scale(10)}]}>
                        {workerHistory.length} payment{workerHistory.length!==1?'s':''} · Avg {avgPay.toLocaleString()} ETB
                      </Text>
                      <TrustScoreBar label="" score={w.gross} maxScore={10000} barColor={color.primary} />
                    </View>
                    <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:color.green}]}>
                      {totalPaid.toLocaleString()} ETB
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Cost comparison */}
            <View style={[styles.card, {borderLeftWidth:3, borderLeftColor:color.green}]}>
              <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
                Cost Savings vs Traditional System
              </Text>
              {[
                {label:'Current monthly cost (Besew)',   val: workers.reduce((a,w)=>a+Math.round(w.gross*1.05),0), color:color.primary},
                {label:'Traditional broker system cost', val: workers.reduce((a,w)=>a+Math.round(w.gross*1.35),0), color:color.red},
                {label:'Monthly savings',                val: workers.reduce((a,w)=>a+Math.round(w.gross*0.30),0), color:color.green, bold:true},
              ].map((row, i) => (
                <View key={i} style={[styles.breakdownRow,
                  row.bold && {borderTopWidth:1, borderColor:color.outline, paddingTop:6, marginTop:4}]}>
                  <Text style={[textStyles.text_regular, {flex:1, fontSize:scale(12),
                    fontFamily: row.bold ? 'Nunito-Bold' : 'Kanit-Regular'}]}>
                    {row.label}
                  </Text>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(12), color:row.color}]}>
                    {row.val.toLocaleString()} ETB
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={{height:40}} />
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />
    </View>
  );
}

const SectionLabel = ({icon, color:c, label}) => (
  <View style={styles.sectionLabel}>
    <MaterialCommunityIcons name={icon} size={16} color={c} />
    <Text style={[textStyles.text_Bold, {fontSize:scale(12), marginLeft:6, color:c}]}>{label}</Text>
  </View>
);

const AmountTag = ({label, val, color:c, bold}) => (
  <View style={[styles.amountTag, {backgroundColor: c + '18'}]}>
    <Text style={[{fontSize:scale(9), color:c, fontFamily:'Kanit-Regular'}]}>{label}</Text>
    <Text style={[{fontSize:scale(11), color:c, fontFamily: bold ? 'Nunito-Bold' : 'Kanit-Regular'}]}>
      {val >= 0 ? '' : '-'}{Math.abs(val).toLocaleString()} ETB
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container:  {flex:1, backgroundColor:color.white},
  scroll:     {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  statsRow:   {flexDirection:'row', gap:8, marginBottom:14},
  statBox: {
    flex:1, backgroundColor:color.white, borderRadius:12, padding:10,
    alignItems:'center', elevation:2, borderTopWidth:3,
  },
  tabBar: {
    flexDirection:'row', backgroundColor:color.white,
    borderRadius:12, padding:4, marginBottom:14, elevation:1,
  },
  tab:       {flex:1, alignItems:'center', paddingVertical:8, borderRadius:10},
  tabActive: {backgroundColor:color.light_primary},
  card: {backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:12, elevation:2},
  sectionLabel: {
    flexDirection:'row', alignItems:'center',
    marginBottom:10, paddingBottom:6, borderBottomWidth:1, borderColor:color.light_primary,
  },
  workerGrid: {gap:8},
  workerChip: {
    flexDirection:'row', alignItems:'center',
    borderWidth:1.5, borderColor:color.outline, borderRadius:10,
    padding:10,
  },
  breakdown: {
    backgroundColor:color.white_primary, borderRadius:10, padding:12, marginTop:10,
  },
  breakdownRow: {flexDirection:'row', justifyContent:'space-between', marginBottom:6},
  emptyBox: {
    backgroundColor:color.white, borderRadius:14, padding:40,
    alignItems:'center', elevation:2,
  },
  historyCard: {
    backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:10, elevation:2,
  },
  historyTop:    {flexDirection:'row', alignItems:'center', marginBottom:10},
  historyAvatar: {width:38, height:38, borderRadius:19, alignItems:'center', justifyContent:'center'},
  paidChip: {backgroundColor:color.light_green, paddingHorizontal:8, paddingVertical:3, borderRadius:8},
  historyAmounts: {flexDirection:'row', gap:6, flexWrap:'wrap'},
  amountTag: {paddingHorizontal:8, paddingVertical:4, borderRadius:8, alignItems:'center'},
  reportRow: {
    flexDirection:'row', alignItems:'center',
    paddingVertical:10, borderBottomWidth:1, borderColor:'#F8F9FA',
  },
  reportAvatar: {width:36, height:36, borderRadius:18, alignItems:'center', justifyContent:'center'},
  errorText: {color:color.red, fontSize:scale(11), fontFamily:'Kanit-Regular', marginTop:4},
});
