/**
 * Commissions screen — broker views their earned commissions
 *
 * DATA FLOW:
 *   Household pays via AddisPay → EscrowService locks funds (pendingBalance)
 *   30-day probation ends → EscrowService releases → availableBalance
 *   Broker withdraws from Wallet tab
 *
 * This screen pulls from:
 *   GET /broker/wallet       → balance summary (synced with Wallet tab)
 *   GET /broker/transactions → full transaction history
 *   GET /broker/earnings     → earnings breakdown
 */
import React, {useState, useCallback, useContext, useEffect} from 'react';
import {
  View, ScrollView, Text, ActivityIndicator,
  TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import WalletService from '../../../services/BrokerWalletService';

export default function Commisions({navigation}) {
  const [wallet, setWallet]           = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [earnings, setEarnings]       = useState(null);
  const [isLoading, setIsLoading]     = useState(true);
  const [refreshing, setRefreshing]   = useState(false);

  // ── Fetch all data from broker-wallet endpoints ───────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [walletRes, txRes, earningsRes] = await Promise.allSettled([
        WalletService.getBrokerWallet(),
        WalletService.getBrokerTransactions(50, 0),
        WalletService.getBrokerEarningsSummary(),
      ]);

      if (walletRes.status === 'fulfilled')   setWallet(walletRes.value);
      if (earningsRes.status === 'fulfilled') setEarnings(earningsRes.value);
      if (txRes.status === 'fulfilled') {
        const list = txRes.value?.transactions || txRes.value || [];
        setTransactions(Array.isArray(list) ? list : []);
      }
    } catch (_) {}
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  // ── Derived numbers ───────────────────────────────────────────────────────
  const totalEarned      = wallet?.totalEarned      ?? earnings?.totalEarned      ?? 0;
  const availableBalance = wallet?.availableBalance ?? earnings?.availableBalance ?? 0;
  const pendingBalance   = wallet?.pendingBalance   ?? earnings?.pendingBalance   ?? 0;
  const placementsCount  = wallet?.placementsCount  ?? earnings?.placementsCount  ?? 0;
  const commissionRate   = wallet?.commissionRate   ?? 10;

  const credits = transactions.filter(t => t.type === 'credit');
  const debits  = transactions.filter(t => t.type === 'debit');

  // ── Navigate to wallet for withdrawal ────────────────────────────────────
  // broker-wallet may only be registered in BrokerAccountStack — try parent if needed
  const handleCollectNow = () => {
    if (availableBalance <= 0) {
      Alert.alert(
        'No Available Balance',
        pendingBalance > 0
          ? `You have ${fmtETB(pendingBalance)} in escrow (30-day probation). It will be available once released.`
          : 'You have no available balance yet. Commissions appear here after a household payment is confirmed.',
      );
      return;
    }
    try {
      navigation.navigate('broker-wallet');
    } catch (_) {
      navigation.getParent()?.navigate('broker-wallet');
    }
  };

  const fmtETB = n => `${Number(n || 0).toLocaleString('en-US', {maximumFractionDigits: 0})} ETB`;

  // ── Status badge helper ───────────────────────────────────────────────────
  const TxStatusBadge = ({status, type}) => {
    const isCredit = type === 'credit';
    const cfg = {
      COMPLETED: {bg: '#D1FAE5', text: '#065F46'},
      PENDING:   {bg: '#FEF3C7', text: '#92400E'},
      FAILED:    {bg: '#FEE2E2', text: '#991B1B'},
    }[status] || {bg: '#F1F5F9', text: '#475569'};
    return (
      <View style={{backgroundColor: cfg.bg, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2}}>
        <Text style={{fontSize: scale(9), fontFamily: 'Nunito-Bold', color: cfg.text}}>
          {status}
        </Text>
      </View>
    );
  };

  return (
    <View style={{flex: 1, backgroundColor: '#F4F6FB'}}>
      <TransparentNav title="Commissions" />

      <ScrollView
        contentContainerStyle={{paddingBottom: 40}}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
        }>

        {isLoading ? (
          <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80}}>
            <ActivityIndicator size="large" color={color.primary} />
            <Text style={{marginTop: 12, color: '#64748B', fontFamily: 'Kanit-Regular', fontSize: scale(12)}}>
              Loading commissions…
            </Text>
          </View>
        ) : (
          <>
            {/* ── Hero summary card ─────────────────────────────────────── */}
            <View style={s.heroCard}>
              <View style={s.heroRow}>
                {/* Total earned */}
                <View style={s.heroStat}>
                  <MaterialCommunityIcons name="cash-multiple" size={22} color="#fff" style={{marginBottom: 4}} />
                  <Text style={s.heroStatLabel}>Total Earned</Text>
                  <Text style={s.heroStatValue}>{fmtETB(totalEarned)}</Text>
                </View>
                <View style={s.heroDiv} />
                {/* Available */}
                <View style={s.heroStat}>
                  <MaterialCommunityIcons name="wallet-outline" size={22} color="#fff" style={{marginBottom: 4}} />
                  <Text style={s.heroStatLabel}>Available</Text>
                  <Text style={[s.heroStatValue, {color: '#A7F3D0'}]}>{fmtETB(availableBalance)}</Text>
                </View>
                <View style={s.heroDiv} />
                {/* In escrow */}
                <View style={s.heroStat}>
                  <MaterialCommunityIcons name="lock-clock" size={22} color="#fff" style={{marginBottom: 4}} />
                  <Text style={s.heroStatLabel}>In Escrow</Text>
                  <Text style={[s.heroStatValue, {color: '#FDE68A'}]}>{fmtETB(pendingBalance)}</Text>
                </View>
              </View>

              {/* Sub info row */}
              <View style={s.heroBadgeRow}>
                <View style={s.heroBadge}>
                  <MaterialCommunityIcons name="briefcase-check-outline" size={13} color="#C4B5FD" />
                  <Text style={s.heroBadgeText}>{placementsCount} placements</Text>
                </View>
                <View style={s.heroBadge}>
                  <MaterialCommunityIcons name="percent" size={13} color="#C4B5FD" />
                  <Text style={s.heroBadgeText}>{commissionRate}% rate</Text>
                </View>
              </View>
            </View>

            {/* ── Collect / Withdraw CTA ────────────────────────────────── */}
            <TouchableOpacity
              style={[s.collectBtn, availableBalance <= 0 && {opacity: 0.5}]}
              onPress={handleCollectNow}
              activeOpacity={0.85}>
              <MaterialCommunityIcons name="bank-transfer-out" size={20} color="#fff" />
              <Text style={s.collectBtnText}>
                {availableBalance > 0
                  ? `Withdraw ${fmtETB(availableBalance)}`
                  : pendingBalance > 0
                    ? `${fmtETB(pendingBalance)} in escrow`
                    : 'No balance yet'}
              </Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color="#fff" />
            </TouchableOpacity>

            {/* ── Escrow info ───────────────────────────────────────────── */}
            {pendingBalance > 0 && (
              <View style={s.escrowBox}>
                <MaterialCommunityIcons name="information-outline" size={16} color="#92400E" />
                <Text style={s.escrowText}>
                  {fmtETB(pendingBalance)} is held in escrow (30-day probation period). It will move to available balance automatically.
                </Text>
              </View>
            )}

            {/* ── Commission rate card ──────────────────────────────────── */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>How your commission works</Text>
              <View style={s.rateCard}>
                {[
                  {label: 'Worker gross salary',   val: '5,000 ETB', color: '#111827'},
                  {label: 'Your commission (10%)', val: '+ 500 ETB',  color: '#059669', bold: true},
                  {label: 'Platform fee (5%)',      val: '250 ETB',   color: '#6B7280'},
                  {label: 'Household pays total',  val: '5,750 ETB', color: color.primary, bold: true},
                ].map((row, i) => (
                  <View key={i} style={[s.rateRow, i === 3 && s.rateRowTotal]}>
                    <Text style={[s.rateLabel, row.bold && {fontFamily: 'Nunito-Bold'}]}>{row.label}</Text>
                    <Text style={[s.rateVal, {color: row.color}, row.bold && {fontFamily: 'Nunito-Bold'}]}>{row.val}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ── Transaction history ───────────────────────────────────── */}
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>Transaction History</Text>
                <View style={{flexDirection: 'row', gap: 8}}>
                  <View style={s.countBadge}>
                    <Text style={{color: '#059669', fontSize: scale(10), fontFamily: 'Nunito-Bold'}}>
                      +{credits.length} credits
                    </Text>
                  </View>
                  <View style={[s.countBadge, {backgroundColor: '#FEE2E2'}]}>
                    <Text style={{color: '#DC2626', fontSize: scale(10), fontFamily: 'Nunito-Bold'}}>
                      -{debits.length} withdrawals
                    </Text>
                  </View>
                </View>
              </View>

              {transactions.length === 0 ? (
                <View style={s.emptyBox}>
                  <MaterialCommunityIcons name="history" size={36} color="#CBD5E1" />
                  <Text style={s.emptyTitle}>No transactions yet</Text>
                  <Text style={s.emptyDesc}>
                    Your commissions will appear here once a household payment is confirmed via AddisPay.
                  </Text>
                  {/* How-it-works steps */}
                  {[
                    {icon: 'home-search-outline',    color: '#3B82F6', title: 'Household pays via AddisPay',        desc: 'First-month salary locked in escrow'},
                    {icon: 'lock-clock',              color: '#D97706', title: '30-day probation period',            desc: 'Funds held, commission shown as "In Escrow"'},
                    {icon: 'check-circle-outline',    color: '#059669', title: 'Probation ends → funds released',   desc: 'Available balance credited to your wallet'},
                    {icon: 'bank-transfer-out',       color: '#8B5CF6', title: 'You withdraw',                      desc: 'Transfer to TeleBirr or bank account'},
                  ].map((step, i) => (
                    <View key={i} style={s.stepRow}>
                      <View style={[s.stepIcon, {backgroundColor: step.color + '15'}]}>
                        <MaterialCommunityIcons name={step.icon} size={20} color={step.color} />
                      </View>
                      <View style={{flex: 1}}>
                        <Text style={s.stepTitle}>{step.title}</Text>
                        <Text style={s.stepDesc}>{step.desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                transactions.map((tx, i) => {
                  const isCredit = tx.type === 'credit';
                  const sign     = isCredit ? '+' : '-';
                  const iconName = isCredit ? 'arrow-bottom-left' : 'arrow-top-right';
                  const iconColor = isCredit ? '#059669' : '#DC2626';
                  const dateStr  = tx.date || tx.createdAt;
                  const date     = dateStr ? new Date(dateStr).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: '2-digit'}) : '—';

                  return (
                    <View key={i} style={s.txRow}>
                      <View style={[s.txIcon, {backgroundColor: iconColor + '15'}]}>
                        <MaterialCommunityIcons name={iconName} size={18} color={iconColor} />
                      </View>
                      <View style={s.txMid}>
                        <Text style={s.txTitle} numberOfLines={1}>
                          {tx.description || (isCredit ? 'Commission earned' : 'Withdrawal')}
                        </Text>
                        <Text style={s.txSub}>{tx.reference || date}</Text>
                      </View>
                      <View style={{alignItems: 'flex-end', gap: 4}}>
                        <Text style={[s.txAmount, {color: iconColor}]}>
                          {sign}{fmtETB(tx.amount)}
                        </Text>
                        <TxStatusBadge status={tx.status} type={tx.type} />
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* ── Go to wallet ──────────────────────────────────────────── */}
            <TouchableOpacity
              style={s.walletLink}
              onPress={() => {
                try { navigation.navigate('broker-wallet'); }
                catch (_) { navigation.getParent()?.navigate('broker-wallet'); }
              }}>
              <MaterialCommunityIcons name="wallet" size={18} color={color.primary} />
              <Text style={s.walletLinkText}>Manage Bank Accounts & Withdrawals</Text>
              <MaterialCommunityIcons name="chevron-right" size={16} color={color.primary} />
            </TouchableOpacity>

            {/* ── Go to contracts ────────────────────────────────────────── */}
            <TouchableOpacity
              style={[s.walletLink, {marginTop: 8, backgroundColor: '#F0FDF4', borderColor: '#BBF7D0'}]}
              onPress={() => navigation.navigate('broker-contracts')}>
              <MaterialCommunityIcons name="file-document-edit-outline" size={18} color="#16A34A" />
              <Text style={[s.walletLinkText, {color: '#16A34A'}]}>View My Contracts</Text>
              <MaterialCommunityIcons name="chevron-right" size={16} color="#16A34A" />
            </TouchableOpacity>

          </>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = {
  // Hero card
  heroCard: {
    margin: 16,
    borderRadius: 20,
    backgroundColor: '#3730A3',
    padding: 20,
    elevation: 6,
    shadowColor: '#3730A3',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  heroRow: {flexDirection: 'row', alignItems: 'center'},
  heroStat: {flex: 1, alignItems: 'center'},
  heroStatLabel: {fontSize: scale(10), color: 'rgba(255,255,255,0.7)', fontFamily: 'Kanit-Regular', marginBottom: 2},
  heroStatValue: {fontSize: scale(14), color: '#fff', fontFamily: 'Nunito-Bold'},
  heroDiv: {width: 1, height: 44, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 4},
  heroBadgeRow: {flexDirection: 'row', gap: 10, marginTop: 14, justifyContent: 'center'},
  heroBadge: {flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20},
  heroBadgeText: {fontSize: scale(10), color: 'rgba(255,255,255,0.85)', fontFamily: 'Kanit-Regular'},

  // Collect button
  collectBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#059669', marginHorizontal: 16, marginBottom: 10,
    borderRadius: 14, paddingVertical: 14, elevation: 3,
  },
  collectBtnText: {flex: 1, textAlign: 'center', fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},

  // Escrow info box
  escrowBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#FEF3C7', marginHorizontal: 16, marginBottom: 10,
    borderRadius: 10, padding: 12, borderLeftWidth: 3, borderLeftColor: '#F59E0B',
  },
  escrowText: {flex: 1, fontSize: scale(11), color: '#92400E', fontFamily: 'Kanit-Regular', lineHeight: 17},

  // Sections
  section: {marginHorizontal: 16, marginTop: 16},
  sectionHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  sectionTitle: {fontSize: scale(14), fontFamily: 'Nunito-Bold', color: '#111827', marginBottom: 10},
  countBadge: {backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20},

  // Rate card
  rateCard: {backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 2},
  rateRow: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6'},
  rateRowTotal: {borderBottomWidth: 0, marginTop: 4, paddingTop: 10, borderTopWidth: 1.5, borderTopColor: '#E5E7EB'},
  rateLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#374151'},
  rateVal:   {fontFamily: 'Kanit-Regular', fontSize: scale(12)},

  // Transaction row
  txRow: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, elevation: 1, gap: 12},
  txIcon: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  txMid:  {flex: 1},
  txTitle: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: '#111827'},
  txSub:   {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: '#64748B', marginTop: 2},
  txAmount: {fontSize: scale(13), fontFamily: 'Nunito-Bold'},

  // Empty state
  emptyBox: {backgroundColor: '#fff', borderRadius: 14, padding: 20, alignItems: 'center', elevation: 1},
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827', marginTop: 12, marginBottom: 6},
  emptyDesc: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#64748B', textAlign: 'center', lineHeight: 17, marginBottom: 20},
  stepRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14, width: '100%'},
  stepIcon: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  stepTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#111827', marginBottom: 2},
  stepDesc:  {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#6B7280'},

  // Wallet link
  walletLink: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#EEF2FF', marginHorizontal: 16, marginTop: 16,
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#C7D2FE',
  },
  walletLinkText: {flex: 1, fontFamily: 'Nunito-Bold', fontSize: scale(12), color: color.primary},
};
