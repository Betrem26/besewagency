/**
 * Household Payments Screen — Besew Platform
 * Based on proposal: 5% platform fee + 10% broker (1st month only) = 15% total vs 30-40%
 */
import React, {useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, StatusBar} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import {hh, hhShadow} from '../../styles/householdTheme';
import TrustScoreBar from '../../components/TrustScore/TrustScoreBar';

// Demo active workers — 3,000 ETB/month avg from proposal example
const DEMO_WORKERS = [
  {id:'w1', name:'Tigist Bekele',  role:'Housekeeper', gross:3500, months_active:6},
  {id:'w2', name:'Almaz Hailu',    role:'Nanny',       gross:4000, months_active:4},
];

const PAYMENT_HISTORY = [
  {id:'p1', worker:'Tigist Bekele', month:'June 2025',  amount:3500, status:'paid',    date:'Jun 30'},
  {id:'p2', worker:'Almaz Hailu',   month:'June 2025',  amount:4000, status:'paid',    date:'Jun 30'},
  {id:'p3', worker:'Tigist Bekele', month:'May 2025',   amount:3500, status:'paid',    date:'May 31'},
  {id:'p4', worker:'Almaz Hailu',   month:'May 2025',   amount:4000, status:'paid',    date:'May 31'},
  {id:'p5', worker:'Tigist Bekele', month:'July 2025',  amount:3500, status:'pending', date:'Due Jul 31'},
  {id:'p6', worker:'Almaz Hailu',   month:'July 2025',  amount:4000, status:'pending', date:'Due Jul 31'},
];

const STATUS_CONFIG = {
  paid:    {color: '#00A36C', bg: '#E6F7F0', label: 'Paid'},
  pending: {color: '#D97706', bg: '#FFF7E6', label: 'Pending'},
  overdue: {color: color.red, bg: '#FEECEC', label: 'Overdue'},
};

export default function HouseholdPaymentsScreen({navigation, route}) {
  const {householdId} = route?.params || {};
  const [activeTab, setActiveTab] = useState('summary');

  // ── Calculations per proposal ─────────────────────────────────────────
  const totalGross       = DEMO_WORKERS.reduce((a,w) => a+w.gross, 0);
  const platformFee      = Math.round(totalGross * 0.05);     // 5% per proposal
  // Broker commission: 10% of first month salary, one-time per worker
  const brokerCommission = DEMO_WORKERS.reduce((a,w) => a + Math.round(w.gross * 0.10), 0);
  const totalMonthly     = totalGross + platformFee;

  // Traditional system cost for comparison
  const traditionalCommission = DEMO_WORKERS.reduce((a,w) => a + Math.round(w.gross * 0.35), 0);
  const monthlySavings = traditionalCommission - platformFee;

  const paidThisMonth    = PAYMENT_HISTORY.filter(p => p.month==='June 2025' && p.status==='paid').reduce((a,p)=>a+p.amount,0);
  const pendingThisMonth = PAYMENT_HISTORY.filter(p => p.status==='pending').reduce((a,p)=>a+p.amount,0);

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={hh.primaryDeep} barStyle="light-content" />
      <LinearGradient
        colors={hh.headerGradient}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.header}>
        <Text style={styles.hTitle}>Payments</Text>
        <Text style={styles.hSub}>
          Salary, platform fee, and broker commission
        </Text>
      </LinearGradient>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Overview Cards ── */}
        <View style={styles.overviewRow}>
          {[
            {label:'Monthly Cost',   val:`${totalMonthly.toLocaleString()} ETB`, color:hh.primary, icon:'cash-multiple'},
            {label:'Paid',           val:`${paidThisMonth.toLocaleString()} ETB`, color:hh.success,  icon:'check-circle'},
            {label:'Pending',        val:`${pendingThisMonth.toLocaleString()} ETB`, color:hh.warning, icon:'clock-outline'},
          ].map((card,i) => (
            <View key={i} style={[styles.overviewCard, {borderTopColor:card.color}]}>
              <MaterialCommunityIcons name={card.icon} size={20} color={card.color} />
              <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:card.color, marginTop:4}]}>
                {card.val}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(9), textAlign:'center'}]}>
                {card.label}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Cost breakdown (proposal-accurate) ── */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:12}]}>
            Monthly Cost Breakdown
          </Text>
          {[
            {label:'Worker Salaries (gross)',           val:totalGross,   color:color.textBlack},
            {label:'Platform Fee (5% of salaries)',     val:platformFee,  color:color.red},
            {label:'Total Monthly Household Cost',      val:totalMonthly, color:color.primary, bold:true},
          ].map((row,i) => (
            <View key={i} style={[styles.breakdownRow,
              row.bold && {borderTopWidth:1, borderColor:color.outline, paddingTop:8, marginTop:4}]}>
              <Text style={[textStyles.text_regular, {fontSize:scale(13), flex:1,
                fontFamily: row.bold ? 'Nunito-Bold' : 'Kanit-Regular'}]}>
                {row.label}
              </Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:row.color}]}>
                {row.val.toLocaleString()} ETB
              </Text>
            </View>
          ))}

          {/* Broker commission note */}
          <View style={styles.brokerNote}>
            <AntDesign name="infocirlceo" size={13} color={color.primary} />
            <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:6, color:color.textGray}]}>
              Broker commission: 10% of first month salary per worker ({brokerCommission.toLocaleString()} ETB) — paid once at placement, not monthly.
            </Text>
          </View>
        </View>

        {/* ── Savings vs traditional (from proposal) ── */}
        <View style={[styles.card, {borderLeftWidth:4, borderLeftColor:color.green}]}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:10}]}>
            Your Savings vs Traditional System
          </Text>
          {[
            {label:'Traditional broker commission (monthly est.)', val:traditionalCommission, color:color.red},
            {label:'Besew platform fee (monthly)',                  val:platformFee,           color:color.primary},
            {label:'Monthly savings',                              val:monthlySavings,         color:color.green, bold:true},
            {label:'Annual savings',                               val:monthlySavings*12,      color:color.green, bold:true},
          ].map((row,i) => (
            <View key={i} style={[styles.breakdownRow,
              row.bold && {borderTopWidth:1, borderColor:color.outline, paddingTop:8, marginTop:4}]}>
              <Text style={[textStyles.text_regular, {fontSize:scale(12), flex:1,
                fontFamily: row.bold ? 'Nunito-Bold' : 'Kanit-Regular'}]}>
                {row.label}
              </Text>
              <Text style={[textStyles.text_Bold, {fontSize:scale(12), color:row.color}]}>
                {row.val.toLocaleString()} ETB
              </Text>
            </View>
          ))}
          <View style={styles.savingsBadge}>
            <Text style={[textStyles.text_Bold, {color:color.white, fontSize:scale(12)}]}>
              40% total cost savings · 75,800 → 45,800 ETB/year
            </Text>
          </View>
        </View>

        {/* ── Per worker salary cards ── */}
        <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:8}]}>
          Per Worker Salary
        </Text>
        {DEMO_WORKERS.map(w => {
          const fee      = Math.round(w.gross * 0.05);
          const takeHome = w.gross;   // worker receives full gross; household pays fee on top
          const workerTH = Math.round(w.gross * 0.875); // worker take-home ~87.5% (per proposal 85-90%)
          return (
            <View key={w.id} style={[styles.card, {marginBottom:10}]}>
              <View style={styles.workerHeader}>
                <View style={[styles.workerAvatar, {backgroundColor: '#E3EFFB'}]}>
                  <MaterialCommunityIcons name="account" size={22} color={color.primary} />
                </View>
                <View style={{flex:1, marginLeft:10}}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{w.name}</Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                    {w.role} · {w.months_active} months active
                  </Text>
                </View>
                <Text style={[textStyles.text_Bold, {fontSize:scale(14), color:color.primary}]}>
                  {w.gross.toLocaleString()} ETB
                </Text>
              </View>
              <View style={{marginTop:10, gap:6}}>
                <TrustScoreBar label="Your Cost (gross)"       score={w.gross}    maxScore={10000} barColor={color.primary} />
                <TrustScoreBar label="Worker Take-home (~87%)" score={workerTH}   maxScore={10000} barColor={color.green} />
                <TrustScoreBar label="Platform Fee (5%)"       score={fee}        maxScore={10000} barColor={color.red} />
              </View>
              <View style={styles.salaryTagRow}>
                <SalaryTag label={`Gross: ${w.gross.toLocaleString()} ETB`}       c={color.primary} />
                <SalaryTag label={`Fee: ${fee.toLocaleString()} ETB`}              c={color.red} />
                <SalaryTag label={`Worker gets: ${workerTH.toLocaleString()} ETB`} c={color.green} />
              </View>
            </View>
          );
        })}

        {/* ── Payment history ── */}
        <Text style={[textStyles.text_Bold, {fontSize:scale(14), marginBottom:8}]}>
          Payment History
        </Text>
        <View style={styles.tabBar}>
          {['all','paid','pending'].map(t => (
            <TouchableOpacity key={t}
              style={[styles.tab, activeTab===t && styles.tabActive]}
              onPress={() => setActiveTab(t)}>
              <Text style={[textStyles.text_regular, {fontSize:scale(12), textTransform:'capitalize',
                color:activeTab===t ? color.primary : color.textGray}]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {PAYMENT_HISTORY
          .filter(p => activeTab==='all' || p.status===activeTab)
          .map((p,i) => {
            const sc = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;
            return (
              <View key={i} style={styles.historyRow}>
                <View style={[styles.historyIcon, {backgroundColor:sc.bg}]}>
                  <MaterialCommunityIcons
                    name={p.status==='paid' ? 'check' : 'clock-outline'}
                    size={16} color={sc.color}
                  />
                </View>
                <View style={{flex:1, marginLeft:10}}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{p.worker}</Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                    {p.month} · {p.date}
                  </Text>
                </View>
                <View style={{alignItems:'flex-end'}}>
                  <Text style={[textStyles.text_Bold, {fontSize:scale(13), color:color.primary}]}>
                    {p.amount.toLocaleString()} ETB
                  </Text>
                  <View style={[styles.statusChip, {backgroundColor:sc.bg}]}>
                    <Text style={[{fontSize:scale(9), color:sc.color, fontFamily:'Kanit-Regular'}]}>
                      {sc.label}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

        {/* Pay now button */}
        {pendingThisMonth > 0 && (
          <TouchableOpacity
            style={styles.payNowBtn}
            onPress={() => navigation.navigate('payment')}>
            <MaterialCommunityIcons name="contactless-payment" size={22} color={color.white} />
            <Text style={[textStyles.text_Bold, {color:color.white, fontSize:scale(14), marginLeft:8}]}>
              Pay {pendingThisMonth.toLocaleString()} ETB via TeleBirr
            </Text>
          </TouchableOpacity>
        )}

        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
}

const SalaryTag = ({label, c}) => (
  <View style={[styles.salaryTag, {backgroundColor: c + '18'}]}>
    <Text style={[{fontSize: scale(9), color: c, fontFamily: 'Kanit-Regular'}]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: hh.bg},
  header: {
    paddingTop: 52,
    paddingBottom: 22,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  hTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(20),
    color: '#fff',
  },
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  scroll: {padding: 16, paddingBottom: 40},
  overviewRow: {flexDirection: 'row', gap: 8, marginBottom: 14},
  overviewCard: {
    flex: 1,
    backgroundColor: hh.card,
    borderRadius: 16,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: hh.lineSoft,
    borderTopWidth: 3,
    ...hhShadow.card,
  },
  card: {
    backgroundColor: hh.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  breakdownRow: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6},
  brokerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: hh.primarySoft,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: hh.primaryWash,
  },
  savingsBadge: {
    backgroundColor: hh.success,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  workerHeader: {flexDirection: 'row', alignItems: 'center'},
  workerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  salaryTagRow: {flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap'},
  salaryTag: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999},
  tabBar: {
    flexDirection: 'row',
    backgroundColor: hh.card,
    borderRadius: 14,
    padding: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: hh.lineSoft,
  },
  tab: {flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 999},
  tabActive: {backgroundColor: hh.primarySoft},
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: hh.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: hh.lineSoft,
    ...hhShadow.card,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 3,
  },
  payNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hh.primary,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 6,
    ...hhShadow.glow,
  },
});
