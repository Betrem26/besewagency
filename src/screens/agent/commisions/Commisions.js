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
  Linking,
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
import {initiateCommissionPayment} from '../../../services/BrokerApiService';

const SORT_OPTIONS = [
  {id: 1, name: 'sort_by_date'},
  {id: 2, name: 'sort_by_amount'},
  {id: 3, name: 'sort_by_type'},
];

export default function Commisions({navigation}) {
  const {userInfo} = useContext(AuthContext);

  const [commissions, setCommissions]       = useState([]);
  const [stats, setStats]                   = useState(null);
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
    setRequesting(true);
    try {
      const result = await initiateCommissionPayment({
        amount:        pendingAmount,
        currency:      'ETB',
        description:   `Broker commission payout — ${userInfo?.profile_name || userInfo?.name || 'Broker'}`,
        customerName:  userInfo?.profile_name || userInfo?.name || 'Broker',
        customerEmail: userInfo?.email || '',
        customerPhone: userInfo?.phone_number || userInfo?.phonenumber || '',
        paymentType:   'commission',
        customerPartyId: userInfo?.party_id || userInfo?._id,
      });
      if (result?.paymentUrl || result?.checkoutUrl) {
        const url = result.checkoutUrl || result.paymentUrl;
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
        } else {
          Alert.alert('Payment', `Open this URL to complete payment:\n${url}`);
        }
      } else {
        Alert.alert('Payment Initiated', 'Payment request submitted. You will receive your commission via TeleBirr/CBE Birr.');
      }
    } catch (e) {
      Alert.alert('Error', e?.message || 'Could not initiate payment. Try again.');
    } finally {
      setRequesting(false);
    }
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
            style={styles.paymentBtn}
            onPress={handleRequestPayment}
            disabled={requesting}>
            <MaterialCommunityIcons name="bank-transfer-out" size={18} color="#fff"/>
            <Text style={styles.paymentBtnText}>
              {requesting ? 'Processing...' : `Collect ${pendingAmount.toLocaleString()} ETB`}
            </Text>
            <MaterialCommunityIcons name="cellphone" size={16} color="#fff"/>
          </TouchableOpacity>
        )}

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
          <View style={styles.empty}>
            <MaterialCommunityIcons name="cash-remove" size={56} color={color.outline} />
            <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginTop: 12}]}>
              No commissions yet
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), textAlign: 'center', marginTop: 4}]}>
              Commissions appear here after you complete placements
            </Text>
          </View>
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
};
