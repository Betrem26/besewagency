/**
 * Commissions screen — broker views their earned commissions + requests payment
 * Pulls from commission-service GET /commission/stats and GET /commission/orders/search
 * Payment via AddisPayment (TeleBirr/CBE Birr)
 */
import React, {useState, useCallback, useContext, useEffect} from 'react';
import {
  View,
  ScrollView,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import CommissionCard from '../../../components/Cards/commision/CommissionCard';
import BottomModal from '../../../components/modal/BottomModal';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {COMMISSION_URL} from '../../../config/api';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';
import {initiateCommissionPayment, getEscrowStats} from '../../../services/BrokerApiService';

const SORT_OPTIONS = [
  {id: 1, name: 'sort_by_date'},
  {id: 2, name: 'sort_by_amount'},
  {id: 3, name: 'sort_by_type'},
];

export default function Commisions({navigation}) {
  const {userInfo} = useContext(AuthContext);

  const [commissions, setCommissions]       = useState([]);
  const [stats, setStats]                   = useState(null);
  const [escrowStats, setEscrowStats]       = useState(null);
  const [isLoading, setIsLoading]           = useState(true);
  const [refreshing, setRefreshing]         = useState(false);
  const [commissionFilter, setCommissionFilter] = useState(SORT_OPTIONS[0]);
  const [selected, setSelected]             = useState(null);
  const [showDetail, setShowDetail]         = useState(false);
  const [requesting, setRequesting]         = useState(false);

  const token = userInfo?.token || userInfo?.access_token;

  const buildHeaders = useCallback(() => ({
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  }), [token]);

  const fetchData = useCallback(async () => {
    try {
      const h = buildHeaders();

      // Fetch stats
      const statsRes = await fetch(`${COMMISSION_URL}/commission/stats`, {headers: h});
      if (statsRes.ok) {
        const statsData = await statsRes.json().catch(() => null);
        if (statsData) setStats(statsData);
      }

      // Fetch commission orders (broker's own)
      const ordersRes = await fetch(`${COMMISSION_URL}/commission/orders/search`, {headers: h});
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json().catch(() => null);
        const orders = Array.isArray(ordersData)
          ? ordersData
          : ordersData?.orders || ordersData?.data || [];
        // Normalize to card shape
        const normalized = orders.map(o => ({
          id:       o._id || o.id || String(Math.random()),
          status:   o.status || o.commission_type || 'deposit',
          amount:   o.amount || o.commission_amount || 0,
          date:     o.created_at
            ? new Date(o.created_at).toLocaleDateString('en-ET')
            : o.date || '—',
          customer: o.household_name || o.client_name || o.customer || 'Household',
          employee: o.worker_name    || o.agent_name  || o.employee  || '—',
          payment:  o.payment_method || o.payment     || 'TeleBirr',
          invoice:  o.invoice_number || o.order_id    || o.id        || '—',
        }));
        setCommissions(normalized);
      }
    } catch (_) {
      // Commission service may not be running — show empty state
    } finally {
      setIsLoading(false);
    }
  }, [userInfo, buildHeaders]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const sortedCommissions = [...commissions].sort((a, b) => {
    if (commissionFilter.name === 'sort_by_amount') return b.amount - a.amount;
    if (commissionFilter.name === 'sort_by_type')
      return (a.status || '').localeCompare(b.status || '');
    // default: sort_by_date (newest first — already server-ordered)
    return 0;
  });

  const totalAmount = commissions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const totalEarned = stats?.total_earned ?? totalAmount;
  const pendingAmount = commissions
    .filter(c => c.status === 'credit' || c.status === 'pending')
    .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

  const handleRequestPayment = async () => {
    if (pendingAmount <= 0) {
      Alert.alert('No Pending Amount', 'You have no pending commissions to collect.');
      return;
    }
    const brokerPartyId = userInfo?.party_id || userInfo?.partyId || userInfo?._id || '';
    Alert.alert(
      `Collect ${pendingAmount.toLocaleString()} ETB`,
      `Your commission of ${pendingAmount.toLocaleString()} ETB is pending payment.\n\nSelect how you'd like to receive it:`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Via TeleBirr',
          onPress: async () => {
            setRequesting(true);
            try {
              const phone = userInfo?.phone_number || userInfo?.mobile || '';
              await initiateCommissionPayment({
                amount: pendingAmount,
                currency: 'ETB',
                brokerPartyId,
                payoutPhone: phone,
              });
              Alert.alert(
                'Payout Requested ✓',
                `Your payout of ${pendingAmount.toLocaleString()} ETB has been submitted.\n\nYou will receive an SMS confirmation when transferred to your TeleBirr (${phone || 'registered number'}).`,
              );
              await fetchData();
            } catch (e) {
              Alert.alert('Error', e?.message || 'Payout request failed. Please try again or contact support.');
            } finally {
              setRequesting(false);
            }
          },
        },
        {
          text: 'Via Bank Transfer',
          onPress: () => {
            navigation.navigate('payment-page', {
              amount: pendingAmount,
              description: `Commission payout — ${pendingAmount.toLocaleString()} ETB`,
              type: 'commission_payout',
              onSuccess: async ({reference}) => {
                await initiateCommissionPayment({
                  amount: pendingAmount,
                  currency: 'ETB',
                  brokerPartyId,
                }).catch(() => {});
                Alert.alert('Payout Initiated ✓', `Reference: ${reference}`);
              },
            });
          },
        },
      ],
    );
  };

  return (
    <View style={{flex: 1}}>
      <TransparentNav title="Commissions" />
      <View style={{backgroundColor: color.white, flex: 1}}>

        {/* Total earnings banner */}
        <View style={styles.banner}>
          <View style={styles.bannerLeft}>
            <MaterialCommunityIcons name="cash-multiple" size={28} color={color.primary} />
          </View>
          <View style={{flex: 1}}>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
              Total Commissions Earned
            </Text>
            <Text style={[textStyles.text_Bold, {fontSize: scale(22), color: color.primary}]}>
              {totalEarned.toLocaleString()} ETB
            </Text>
            {pendingAmount > 0 && (
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), color: '#FF9800'}]}>
                {pendingAmount.toLocaleString()} ETB pending
              </Text>
            )}
          </View>
          {stats && (
            <View style={{alignItems: 'flex-end'}}>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>
                {stats.paid ?? commissions.filter(c => c.status === 'deposit').length} paid
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(10), color: '#FF9800'}]}>
                {stats.pending ?? commissions.filter(c => c.status === 'credit').length} pending
              </Text>
            </View>
          )}
        </View>

        {/* Request Payment button — visible when there's pending commission */}
        {pendingAmount > 0 && (
          <TouchableOpacity
            style={[styles.paymentBtn, requesting && {opacity: 0.6}]}
            onPress={handleRequestPayment}
            disabled={requesting}>
            {requesting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <MaterialCommunityIcons name="cash-check" size={18} color="#fff"/>
            )}
            <Text style={styles.paymentBtnText}>
              {pendingAmount.toLocaleString()} ETB pending — Collect now
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={16} color="#fff"/>
          </TouchableOpacity>
        )}

        {/* Escrow status shortcut */}
        <TouchableOpacity
          style={styles.escrowBtn}
          onPress={() => navigation.navigate('escrow-status')}>
          <MaterialCommunityIcons name="lock-outline" size={16} color={color.primary} />
          <Text style={styles.escrowBtnText}>View Escrow Status</Text>
          <MaterialCommunityIcons name="chevron-right" size={14} color={color.primary} />
        </TouchableOpacity>

        {/* Sort control */}
        <View style={styles.sortRow}>
          <MaterialIcons name="filter-list" size={22} color={color.primary} />
          <CustomDropDown
            borderColor={color.white}
            maxHeight={100}
            small={true}
            noIcon={true}
            textColor={color.primary}
            currentSelected={commissionFilter}
            value={commissionFilter}
            setSelected={setCommissionFilter}
            data={SORT_OPTIONS}
          />
        </View>

        {isLoading ? (
          <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
        ) : commissions.length === 0 ? (
          <ScrollView
            contentContainerStyle={styles.onboardingScroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
            }>

            {/* Rate highlight card */}
            <View style={styles.rateCard}>
              <View style={styles.rateIconWrap}>
                <MaterialCommunityIcons name="percent" size={28} color="#fff" />
              </View>
              <View style={{flex: 1}}>
                <Text style={styles.rateTitle}>You earn 10% per placement</Text>
                <Text style={styles.rateSub}>
                  For every successful domestic worker placement, you receive 10% of the worker's first-month gross salary — paid securely via escrow.
                </Text>
              </View>
            </View>

            {/* Fee breakdown example */}
            <View style={styles.exampleCard}>
              <Text style={styles.exampleTitle}>Example: 5,000 ETB salary worker</Text>
              {[
                {label: 'Worker gross salary',    val: '5,000 ETB', color: '#111827'},
                {label: 'Your commission (10%)',  val: '+ 500 ETB',  color: '#0E9F6E', bold: true},
                {label: 'Platform fee (5%)',       val: '250 ETB',   color: '#6B7280'},
                {label: 'Household pays total',   val: '5,750 ETB', color: color.primary, bold: true},
              ].map((row, i) => (
                <View key={i} style={[styles.exRow, i === 3 && styles.exRowTotal]}>
                  <Text style={[styles.exLabel, row.bold && {fontFamily: 'Nunito-Bold'}]}>{row.label}</Text>
                  <Text style={[styles.exVal, {color: row.color}, row.bold && {fontFamily: 'Nunito-Bold'}]}>{row.val}</Text>
                </View>
              ))}
            </View>

            {/* How it works steps */}
            <Text style={styles.sectionTitle}>How it works</Text>
            {[
              {
                step: '1',
                icon: 'home-search-outline',
                color: '#3B82F6',
                bg: '#EFF6FF',
                title: 'Household posts a request',
                desc: 'A household lists what kind of domestic worker they need — cook, cleaner, nanny, etc.',
              },
              {
                step: '2',
                icon: 'account-group-outline',
                color: '#8B5CF6',
                bg: '#F5F3FF',
                title: 'You propose your best worker',
                desc: 'Match and send a proposal from your roster. The household reviews and selects.',
              },
              {
                step: '3',
                icon: 'lock-outline',
                color: '#D97706',
                bg: '#FFF7E6',
                title: 'Household pays into escrow',
                desc: 'Once they accept, the household\'s payment is held securely in escrow. Funds are protected for both parties.',
              },
              {
                step: '4',
                icon: 'check-circle-outline',
                color: '#0E9F6E',
                bg: '#E6F7F0',
                title: 'Placement confirmed → you get paid',
                desc: 'After the worker starts, escrow is released. Your 10% commission is transferred to your TeleBirr or bank account.',
              },
            ].map((item, i) => (
              <View key={i} style={styles.stepCard}>
                <View style={[styles.stepIconWrap, {backgroundColor: item.bg}]}>
                  <MaterialCommunityIcons name={item.icon} size={22} color={item.color} />
                </View>
                <View style={styles.stepDivider} />
                <View style={{flex: 1}}>
                  <Text style={styles.stepTitle}>{item.title}</Text>
                  <Text style={styles.stepDesc}>{item.desc}</Text>
                </View>
                <View style={[styles.stepBadge, {backgroundColor: item.bg}]}>
                  <Text style={[styles.stepBadgeText, {color: item.color}]}>{item.step}</Text>
                </View>
              </View>
            ))}

            {/* Payout methods */}
            <Text style={styles.sectionTitle}>Payout methods</Text>
            <View style={styles.payoutRow}>
              {[
                {icon: 'cellphone', label: 'TeleBirr',     color: '#EF4444', bg: '#FEF2F2'},
                {icon: 'bank',      label: 'Bank Transfer', color: '#3B82F6', bg: '#EFF6FF'},
                {icon: 'cash',      label: 'CBE Birr',     color: '#0E9F6E', bg: '#E6F7F0'},
              ].map((m, i) => (
                <View key={i} style={[styles.payoutChip, {backgroundColor: m.bg}]}>
                  <MaterialCommunityIcons name={m.icon} size={18} color={m.color} />
                  <Text style={[styles.payoutChipText, {color: m.color}]}>{m.label}</Text>
                </View>
              ))}
            </View>

            {/* CTA */}
            <TouchableOpacity
              style={styles.ctaBtn}
              onPress={() => navigation.navigate('broker-requests')}
              activeOpacity={0.85}>
              <MaterialCommunityIcons name="magnify" size={20} color="#fff" />
              <Text style={styles.ctaBtnText}>Browse Household Requests</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color="#fff" />
            </TouchableOpacity>

            <View style={{height: 40}} />
          </ScrollView>
        ) : (
          <ScrollView
            style={{backgroundColor: color.white}}
            contentContainerStyle={{padding: 20, gap: 15}}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />
            }>
            {sortedCommissions.map((commission, index) => (
              <CommissionCard
                key={commission.id || index}
                status={commission.status}
                customer={commission.customer}
                amount={commission.amount}
                date={commission.date}
                reference={commission.invoice}
                onPress={() => navigation.navigate('commission-details', {commission})}
                id={commission.id}
              />
            ))}
            <View style={{height: 30}} />
          </ScrollView>
        )}

        {/* Detail bottom sheet */}
        <BottomModal
          modalVisible={showDetail}
          setModalVisible={setShowDetail}
          handleSelected={() => {}}
          innerModal={
            selected ? (
              <View style={styles.detailSheet}>
                <Text style={[textStyles.text_Bold, {textAlign: 'center', textTransform: 'capitalize', marginBottom: 16}]}>
                  Commission Detail
                </Text>
                {[
                  ['Date',    selected.date],
                  ['Paid by', selected.customer],
                  ['Worker',  selected.employee],
                  ['Method',  selected.payment],
                  ['Amount',  `${Number(selected.amount).toLocaleString()} ETB`],
                  ['Invoice', selected.invoice],
                ].map(([label, value]) => (
                  <View key={label} style={styles.detailRow}>
                    <Text style={[textStyles.text_regular, {color: color.primary, fontSize: 16, textTransform: 'capitalize'}]}>
                      {label}
                    </Text>
                    <Text style={[textStyles.text_regular, {fontSize: 16}]}>{value || '—'}</Text>
                  </View>
                ))}
              </View>
            ) : null
          }
        />
      </View>
    </View>
  );
}

const styles = {
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.light_primary,
    padding: scale(16),
    margin: scale(16),
    borderRadius: scale(14),
    gap: 12,
  },
  bannerLeft: {
    width: 48, height: 48,
    backgroundColor: color.white,
    borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 4,
  },
  sortRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  paymentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: color.green,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    paddingVertical: 13,
    elevation: 3,
  },
  paymentBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  escrowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: color.light_primary,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: color.primary,
  },
  escrowBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: color.primary,
    flex: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  detailSheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },

  // ── Onboarding / how-it-works ──────────────────────────────────────────────
  onboardingScroll: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: '#F4F6FB',
  },
  sectionTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#111827',
    marginTop: 18,
    marginBottom: 10,
  },

  // Rate card
  rateCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    backgroundColor: color.primary,
    borderRadius: 16,
    padding: 16,
    marginTop: 4,
    elevation: 4,
    shadowColor: color.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  rateIconWrap: {
    width: 52, height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  rateTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: '#fff',
    marginBottom: 4,
  },
  rateSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: 'rgba(255,255,255,0.85)',
    lineHeight: scale(16),
  },

  // Example breakdown card
  exampleCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginTop: 12,
    elevation: 2,
  },
  exampleTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: '#6B7280',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  exRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  exRowTotal: {
    borderBottomWidth: 0,
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
  },
  exLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#374151'},
  exVal:   {fontFamily: 'Kanit-Regular', fontSize: scale(12)},

  // Step cards
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    elevation: 1,
    gap: 12,
  },
  stepIconWrap: {
    width: 44, height: 44,
    borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  stepDivider: {width: 0},
  stepTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: '#111827',
    marginBottom: 3,
  },
  stepDesc: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#6B7280',
    lineHeight: scale(16),
  },
  stepBadge: {
    width: 24, height: 24,
    borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  stepBadgeText: {fontFamily: 'Nunito-Bold', fontSize: scale(11)},

  // Payout chips row
  payoutRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  payoutChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
  },
  payoutChipText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(10),
  },

  // CTA button
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: color.primary,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 20,
    elevation: 4,
    shadowColor: color.primary,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  ctaBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
    color: '#fff',
  },
};
