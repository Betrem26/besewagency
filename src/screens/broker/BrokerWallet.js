/**
 * BrokerWallet.js — Broker Wallet & Payout Screen
 * Complete wallet management with earnings, withdrawals, and transaction history
 */

import React, {useState, useEffect, useContext, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, RefreshControl, Image, StatusBar,
  Dimensions, Modal, KeyboardAvoidingView, Platform, TextInput,
  FlatList, Linking, SectionList,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {useLocalization} from '../../Hooks/useContext/Preference';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import WalletService from '../../services/BrokerWalletService';

const {width} = Dimensions.get('window');
const C = {
  primary: '#4F46E5',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  bg: '#F1F5FB',
  card: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
};

// ─── Modal Sheet Component ────────────────────────────────────────────────────
const ModalSheet = ({visible, onClose, title, children, maxHeight = '85%'}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)'}}>
      <View style={[s.sheet, {maxHeight}]}>
        <View style={s.sheetHandle} />
        <View style={s.sheetHeader}>
          <Text style={s.sheetTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={s.sheetClose}>
            <MaterialCommunityIcons name="close" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 30, paddingTop: 10}}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>
);

// ─── Balance Card Component ───────────────────────────────────────────────────
function BalanceCard({label, amount, icon, accent, subtext, onPress}) {
  return (
    <TouchableOpacity style={[s.balanceCard, {borderLeftColor: accent}]} onPress={onPress} activeOpacity={0.75}>
      <View style={s.balanceLeft}>
        <View style={[s.balanceIcon, {backgroundColor: accent + '15'}]}>
          <MaterialCommunityIcons name={icon} size={24} color={accent} />
        </View>
        <View style={s.balanceText}>
          <Text style={s.balanceLabel}>{label}</Text>
          {subtext && <Text style={s.balanceSubtext}>{subtext}</Text>}
        </View>
      </View>
      <View style={s.balanceRight}>
        <Text style={s.balanceAmount}>{amount}</Text>
        {onPress && <MaterialCommunityIcons name="chevron-right" size={20} color={C.border} />}
      </View>
    </TouchableOpacity>
  );
}

// ─── Transaction Item Component ───────────────────────────────────────────────
function TransactionItem({item}) {
  const isCredit = item.type === 'credit' || item.transactionType === 'EARNED';
  const icon = isCredit ? 'arrow-top-left' : 'arrow-bottom-right';
  const iconColor = isCredit ? C.success : C.danger;
  const sign = isCredit ? '+' : '-';
  
  const dateStr = item.date || item.createdAt;
  const date = new Date(dateStr);
  const timeStr = date.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: '2-digit'});

  return (
    <View style={s.transactionItem}>
      <View style={[s.transactionIcon, {backgroundColor: iconColor + '15'}]}>
        <MaterialCommunityIcons name={icon} size={18} color={iconColor} />
      </View>
      <View style={s.transactionMid}>
        <Text style={s.transactionTitle}>{item.description || (isCredit ? 'Earnings' : 'Withdrawal')}</Text>
        <Text style={s.transactionTime}>{item.reference || timeStr}</Text>
      </View>
      <View style={s.transactionRight}>
        <Text style={[s.transactionAmount, {color: iconColor}]}>
          {sign}{item.amount?.toLocaleString('en-US', {maximumFractionDigits: 0}) || 0} ETB
        </Text>
        <Text style={s.transactionStatus}>{item.status || 'Completed'}</Text>
      </View>
    </View>
  );
}

// ─── Bank Account Selector Component ──────────────────────────────────────────
function BankAccountSelector({accounts, selectedId, onSelect}) {
  return (
    <View style={s.bankSelector}>
      {accounts?.map(account => (
        <TouchableOpacity
          key={account.bankAccountId || account.id}
          style={[s.bankOption, selectedId === (account.bankAccountId || account.id) && s.bankOptionSelected]}
          onPress={() => onSelect(account.bankAccountId || account.id)}>
          <View style={s.bankOptionIcon}>
            <MaterialCommunityIcons 
              name={account.paymentMethod === 'TELEBIRR' ? 'phone' : 'bank'} 
              size={20} 
              color={C.primary} 
            />
          </View>
          <View style={s.bankOptionText}>
            <Text style={s.bankOptionName}>{account.bankName}</Text>
            <Text style={s.bankOptionAccount}>
              {account.paymentMethod === 'TELEBIRR' 
                ? account.phoneNumber 
                : account.accountNumber?.slice(-4)?.padStart(account.accountNumber.length, '*')}
            </Text>
          </View>
          {selectedId === (account.bankAccountId || account.id) && (
            <MaterialCommunityIcons name="check-circle" size={20} color={C.success} />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Main Wallet Screen ───────────────────────────────────────────────────────
export default function BrokerWallet({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const {translate} = useLocalization();

  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [withdrawalConfig, setWithdrawalConfig] = useState(null);
  const [supportedBanks, setSupportedBanks] = useState([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Modal states
  const [activeModal, setActiveModal] = useState(null);
  
  // Withdrawal modal
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(null);
  const [withdrawPaymentMethod, setWithdrawPaymentMethod] = useState('BANK');
  const [withdrawReason, setWithdrawReason] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  
  // Add bank modal
  const [bankPaymentMethod, setBankPaymentMethod] = useState('BANK');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountType, setAccountType] = useState('CHECKING');
  const [isAddingBank, setIsAddingBank] = useState(false);
  const [bankError, setBankError] = useState('');

  // ── Load wallet data ──────────────────────────────────────────────────────
  const loadWalletData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [walletRes, txRes, bankRes, configRes] = await Promise.allSettled([
        WalletService.getBrokerWallet(),
        WalletService.getBrokerTransactions(20, 0),
        WalletService.getBankAccounts(),
        WalletService.getWithdrawalConfig(),
      ]);

      if (walletRes.status === 'fulfilled') {
        setWallet(walletRes.value);
      } else {
        Alert.alert('Error', 'Failed to load wallet data');
      }

      if (txRes.status === 'fulfilled') {
        const txList = txRes.value?.transactions || txRes.value || [];
        setTransactions(Array.isArray(txList) ? txList : []);
      }

      if (bankRes.status === 'fulfilled') {
        const accounts = bankRes.value || [];
        setBankAccounts(Array.isArray(accounts) ? accounts : []);
        const defaultAccount = accounts?.find(a => a.isDefault);
        setSelectedBankId(defaultAccount?.bankAccountId || defaultAccount?.id || null);
      }

      if (configRes.status === 'fulfilled') {
        setWithdrawalConfig(configRes.value);
        // Extract bank list from config
        if (configRes.value?.supportedBanks) {
          setSupportedBanks(configRes.value.supportedBanks);
        }
      }
    } catch (err) {
      console.error('Error loading wallet data:', err);
      Alert.alert('Error', 'Failed to load wallet information');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWalletData();
  }, [loadWalletData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadWalletData();
    setRefreshing(false);
  }, [loadWalletData]);

  // ── Handle adding a new bank account or TeleBirr ──────────────────────────
  const handleAddBankAccount = async () => {
    // Validate inputs
    if (!bankName) {
      setBankError('Please select a bank');
      return;
    }
    if (!accountHolderName.trim()) {
      setBankError('Account holder name is required');
      return;
    }

    if (bankPaymentMethod === 'BANK') {
      if (!accountNumber.trim()) {
        setBankError('Account number is required');
        return;
      }
      if (!/^\d+$/.test(accountNumber.trim())) {
        setBankError('Account number must contain only digits');
        return;
      }
    } else if (bankPaymentMethod === 'TELEBIRR') {
      if (!phoneNumber.trim()) {
        setBankError('Phone number is required for TeleBirr');
        return;
      }
      if (!/^\+?[1-9]\d{1,14}$/.test(phoneNumber.trim())) {
        setBankError('Phone must be in format: +251912345678');
        return;
      }
    }

    setIsAddingBank(true);
    setBankError('');
    try {
      const result = await WalletService.addBankAccount({
        paymentMethod: bankPaymentMethod,
        bankName,
        accountNumber: bankPaymentMethod === 'BANK' ? accountNumber : undefined,
        phoneNumber: bankPaymentMethod === 'TELEBIRR' ? phoneNumber : undefined,
        accountHolderName,
        accountType,
      });

      Alert.alert('Success', result.message || 'Account added successfully. Awaiting verification.');
      
      // Reset form
      setBankName('');
      setAccountNumber('');
      setPhoneNumber('');
      setAccountHolderName('');
      setAccountType('CHECKING');
      setBankPaymentMethod('BANK');
      setActiveModal(null);
      
      // Reload accounts
      loadWalletData();
    } catch (err) {
      setBankError(err.message || 'Failed to add account');
      Alert.alert('Error', err.message || 'Could not add account');
    } finally {
      setIsAddingBank(false);
    }
  };

  // ── Handle withdrawal request with payment method ──────────────────────────
  const handleRequestWithdrawal = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid withdrawal amount');
      return;
    }

    if (!selectedBankId) {
      Alert.alert('No Account', 'Please select or add a payment account first');
      return;
    }

    const amount = parseFloat(withdrawAmount);
    if (amount > (wallet?.availableBalance || 0)) {
      Alert.alert('Insufficient Balance', `Available balance: ${wallet?.availableBalance || 0} ETB`);
      return;
    }

    if (withdrawalConfig?.minimumAmount && amount < withdrawalConfig.minimumAmount) {
      Alert.alert(
        'Below Minimum',
        `Minimum withdrawal amount: ${withdrawalConfig.minimumAmount} ETB`
      );
      return;
    }

    setIsWithdrawing(true);
    try {
      const result = await WalletService.requestWithdrawal({
        amount,
        bankAccountId: selectedBankId,
        paymentMethod: withdrawPaymentMethod,
        description: withdrawReason || 'Withdrawal request',
      });

      Alert.alert('Success', `${withdrawPaymentMethod === 'TELEBIRR' ? 'TeleBirr' : 'Bank'} withdrawal #${result.withdrawalId} submitted.\nExpected arrival: ${result.estimatedArrival}`);
      setWithdrawAmount('');
      setWithdrawReason('');
      setActiveModal(null);
      loadWalletData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to submit withdrawal request');
    } finally {
      setIsWithdrawing(false);
    }
  };

  // ── Format currency ───────────────────────────────────────────────────────
  const formatCurrency = (num) => {
    if (!num) return '0 ETB';
    return `${num.toLocaleString('en-US', {maximumFractionDigits: 0})} ETB`;
  };

  if (isLoading) {
    return (
      <View style={s.root}>
        <StatusBar barStyle="light-content" backgroundColor="#3730A3" />
        <View style={s.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={s.loadingText}>Loading wallet...</Text>
        </View>
      </View>
    );
  }

  // ── Transaction sections for SectionList ──────────────────────────────────
  const transactionSections = transactions.length > 0 ? [
    {
      title: 'Recent Transactions',
      data: transactions.slice(0, 10),
    }
  ] : [];

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#3730A3" />

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.primary]} />}>

        {/* ── Hero: Balance Overview ────────────────────────────────────────── */}
        <LinearGradient
          colors={['#3730A3', '#4F46E5', '#6D5FFA']}
          start={{x: 0, y: 0}} end={{x: 1, y: 1}}
          style={s.hero}>
          
          <View style={s.heroContent}>
            <Text style={s.heroLabel}>Available Balance</Text>
            <Text style={s.heroAmount}>{formatCurrency(wallet?.availableBalance || 0)}</Text>
            <Text style={s.heroSubtext}>
              {wallet?.pendingBalance ? `${formatCurrency(wallet.pendingBalance)} in probation` : 'No pending funds'}
            </Text>
          </View>

          {/* Quick action buttons */}
          <View style={s.heroActions}>
            <TouchableOpacity
              style={s.heroBtn}
              onPress={() => setActiveModal('withdraw')}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name="arrow-top-right" size={20} color="#fff" />
              <Text style={s.heroBtnText}>Withdraw</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.heroBtn}
              onPress={() => setActiveModal('addbank')}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name="plus" size={20} color="#fff" />
              <Text style={s.heroBtnText}>Add Bank</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* ── Balance Breakdown Cards ───────────────────────────────────────── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Balance Details</Text>
          </View>

          <BalanceCard
            label="Total Earned"
            amount={formatCurrency(wallet?.totalEarned || 0)}
            icon="cash-multiple"
            accent={C.success}
            subtext={`${wallet?.placementsCount || 0} placements`}
          />

          <BalanceCard
            label="In Escrow"
            amount={formatCurrency(wallet?.pendingBalance || 0)}
            icon="lock-clock"
            accent={C.warning}
            subtext="Locked during probation (30 days)"
          />

          <BalanceCard
            label="Commission Rate"
            amount={`${wallet?.commissionRate || 10}%`}
            icon="percent"
            accent={C.primary}
            subtext="First-month commission"
          />
        </View>

        {/* ── Linked Bank Accounts ──────────────────────────────────────────── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Linked Bank Accounts</Text>
            <TouchableOpacity onPress={() => setActiveModal('addbank')}>
              <Text style={s.sectionLink}>Add New</Text>
            </TouchableOpacity>
          </View>

          {bankAccounts.length > 0 ? (
            bankAccounts.map(account => (
              <TouchableOpacity
                key={account.bankAccountId || account.id}
                style={[s.bankCard, selectedBankId === (account.bankAccountId || account.id) && s.bankCardSelected]}
                onPress={() => setSelectedBankId(account.bankAccountId || account.id)}
                activeOpacity={0.7}>
                <View style={s.bankCardIcon}>
                  <MaterialCommunityIcons name="bank" size={24} color={C.primary} />
                </View>
                <View style={s.bankCardInfo}>
                  <Text style={s.bankCardName}>{account.bankName}</Text>
                  <Text style={s.bankCardNumber}>
                    {account.accountNumber?.slice(-4)?.padStart(account.accountNumber.length, '*')}
                  </Text>
                  <Text style={s.bankCardHolder}>{account.accountHolderName}</Text>
                </View>
                <View style={s.bankCardStatus}>
                  {account.verified ? (
                    <View style={[s.badge, {backgroundColor: '#D1FAE5'}]}>
                      <Text style={{color: '#065F46', fontSize: 11, fontWeight: '600'}}>Verified</Text>
                    </View>
                  ) : (
                    <View style={[s.badge, {backgroundColor: '#FEF3C7'}]}>
                      <Text style={{color: '#92400E', fontSize: 11, fontWeight: '600'}}>Pending</Text>
                    </View>
                  )}
                  {selectedBankId === (account.bankAccountId || account.id) && (
                    <MaterialCommunityIcons name="check-circle" size={20} color={C.success} style={{marginTop: 8}} />
                  )}
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={s.emptyState}>
              <MaterialCommunityIcons name="bank-outline" size={36} color={C.border} />
              <Text style={s.emptyText}>No bank accounts linked</Text>
              <Text style={s.emptySubtext}>Add a bank account to receive payouts</Text>
              <TouchableOpacity
                style={s.emptyBtn}
                onPress={() => setActiveModal('addbank')}>
                <Text style={s.emptyBtnText}>Add Bank Account</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── Recent Transactions ───────────────────────────────────────────── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Recent Transactions</Text>
            {transactions.length > 10 && (
              <TouchableOpacity onPress={() => navigation.navigate('transaction-history')}>
                <Text style={s.sectionLink}>See All</Text>
              </TouchableOpacity>
            )}
          </View>

          {transactions.length > 0 ? (
            <View>
              {transactions.slice(0, 5).map((tx, i) => (
                <TransactionItem key={i} item={tx} />
              ))}
            </View>
          ) : (
            <View style={s.emptyState}>
              <MaterialCommunityIcons name="history" size={36} color={C.border} />
              <Text style={s.emptyText}>No transactions yet</Text>
              <Text style={s.emptySubtext}>Your earnings will appear here</Text>
            </View>
          )}
        </View>

        <View style={{height: 100}} />
      </ScrollView>

      {/* ─── Withdrawal Modal ───────────────────────────────────────────────── */}
      <ModalSheet
        visible={activeModal === 'withdraw'}
        onClose={() => setActiveModal(null)}
        title="Request Withdrawal">
        
        <View style={s.modalContent}>
          <View style={s.balanceBox}>
            <Text style={s.balanceBoxLabel}>Available Balance</Text>
            <Text style={s.balanceBoxAmount}>{formatCurrency(wallet?.availableBalance || 0)}</Text>
          </View>

          {withdrawalConfig?.minimumAmount && (
            <View style={s.infoBox}>
              <MaterialCommunityIcons name="information" size={16} color={C.warning} />
              <Text style={s.infoText}>
                Minimum withdrawal: {formatCurrency(withdrawalConfig.minimumAmount)}
              </Text>
            </View>
          )}

          <View style={s.formGroup}>
            <Text style={s.label}>Payment Method</Text>
            <View style={s.paymentMethodTabs}>
              <TouchableOpacity
                style={[s.paymentMethodTab, withdrawPaymentMethod === 'BANK' && s.paymentMethodTabActive]}
                onPress={() => setWithdrawPaymentMethod('BANK')}>
                <MaterialCommunityIcons name="bank" size={16} color={withdrawPaymentMethod === 'BANK' ? '#fff' : C.muted} />
                <Text style={[s.paymentMethodTabText, withdrawPaymentMethod === 'BANK' && {color: '#fff'}]}>Bank Transfer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.paymentMethodTab, withdrawPaymentMethod === 'TELEBIRR' && s.paymentMethodTabActive]}
                onPress={() => setWithdrawPaymentMethod('TELEBIRR')}>
                <MaterialCommunityIcons name="phone" size={16} color={withdrawPaymentMethod === 'TELEBIRR' ? '#fff' : C.muted} />
                <Text style={[s.paymentMethodTabText, withdrawPaymentMethod === 'TELEBIRR' && {color: '#fff'}]}>TeleBirr</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.formGroup}>
            <Text style={s.label}>Withdrawal Amount (ETB)</Text>
            <TextInput
              placeholder="Enter amount"
              keyboardType="decimal-pad"
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              style={s.input}
              placeholderTextColor="#CBD5E1"
            />
          </View>

          <View style={s.formGroup}>
            <Text style={s.label}>Select {withdrawPaymentMethod === 'TELEBIRR' ? 'TeleBirr' : 'Bank'} Account</Text>
            {bankAccounts.length > 0 ? (
              <BankAccountSelector
                accounts={bankAccounts.filter(a => a.paymentMethod === withdrawPaymentMethod)}
                selectedId={selectedBankId}
                onSelect={setSelectedBankId}
              />
            ) : (
              <TouchableOpacity
                style={s.addBankLink}
                onPress={() => {
                  setActiveModal(null);
                  setActiveModal('addbank');
                }}>
                <MaterialCommunityIcons name="plus" size={18} color={C.primary} />
                <Text style={s.addBankLinkText}>Add a {withdrawPaymentMethod === 'TELEBIRR' ? 'TeleBirr' : 'bank'} account first</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={s.formGroup}>
            <Text style={s.label}>Reason (Optional)</Text>
            <TextInput
              placeholder="e.g., Personal use, Investment"
              value={withdrawReason}
              onChangeText={setWithdrawReason}
              style={[s.input, s.textareaInput]}
              placeholderTextColor="#CBD5E1"
              multiline
              numberOfLines={3}
            />
          </View>

          <TouchableOpacity
            style={[s.submitBtn, isWithdrawing && {opacity: 0.6}]}
            onPress={handleRequestWithdrawal}
            disabled={isWithdrawing}
            activeOpacity={0.85}>
            {isWithdrawing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="arrow-top-right" size={18} color="#fff" />
                <Text style={s.submitBtnText}>Request Withdrawal</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ModalSheet>

      {/* ─── Add Bank/TeleBirr Account Modal ─────────────────────────────────── */}
      <ModalSheet
        visible={activeModal === 'addbank'}
        onClose={() => {
          setBankError('');
          setActiveModal(null);
        }}
        title="Add Payment Account">
        
        <View style={s.modalContent}>
          {bankError && (
            <View style={{backgroundColor: '#FEE2E2', borderRadius: 8, padding: 12, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#EF4444'}}>
              <Text style={{color: '#991B1B', fontSize: 12, fontWeight: '500'}}>{bankError}</Text>
            </View>
          )}

          <Text style={s.bankWarning}>
            Choose your preferred payment method for receiving payouts.
          </Text>

          <View style={s.formGroup}>
            <Text style={s.label}>Payment Method</Text>
            <View style={s.paymentMethodTabs}>
              <TouchableOpacity
                style={[s.paymentMethodTab, bankPaymentMethod === 'BANK' && s.paymentMethodTabActive]}
                onPress={() => { setBankPaymentMethod('BANK'); setBankError(''); }}>
                <MaterialCommunityIcons name="bank" size={16} color={bankPaymentMethod === 'BANK' ? '#fff' : C.muted} />
                <Text style={[s.paymentMethodTabText, bankPaymentMethod === 'BANK' && {color: '#fff'}]}>Bank</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.paymentMethodTab, bankPaymentMethod === 'TELEBIRR' && s.paymentMethodTabActive]}
                onPress={() => { setBankPaymentMethod('TELEBIRR'); setBankError(''); }}>
                <MaterialCommunityIcons name="phone" size={16} color={bankPaymentMethod === 'TELEBIRR' ? '#fff' : C.muted} />
                <Text style={[s.paymentMethodTabText, bankPaymentMethod === 'TELEBIRR' && {color: '#fff'}]}>TeleBirr</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.formGroup}>
            <Text style={s.label}>Bank Name</Text>
            <TouchableOpacity 
              style={[s.selectInput, {backgroundColor: bankName ? '#fff' : '#F9FAFB'}]}
              onPress={() => {/* TODO: Open bank picker */}}>
              <Text style={[s.selectText, bankName && {color: C.text, fontWeight: '500'}]}>
                {bankName || 'Select bank...'}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={20} color={C.border} />
            </TouchableOpacity>
          </View>

          {bankPaymentMethod === 'BANK' && (
            <>
              <View style={s.formGroup}>
                <Text style={s.label}>Account Number</Text>
                <TextInput
                  placeholder="e.g., 1234567890"
                  keyboardType="number-pad"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  style={s.input}
                  placeholderTextColor="#CBD5E1"
                />
              </View>

              <View style={s.formGroup}>
                <Text style={s.label}>Account Type</Text>
                <TouchableOpacity 
                  style={[s.selectInput, {backgroundColor: accountType ? '#fff' : '#F9FAFB'}]}
                  onPress={() => {/* TODO: Open account type picker */}}>
                  <Text style={[s.selectText, accountType && {color: C.text, fontWeight: '500'}]}>
                    {accountType === 'CHECKING' ? 'Checking' : accountType === 'SAVING' ? 'Savings' : 'Business'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={20} color={C.border} />
                </TouchableOpacity>
              </View>
            </>
          )}

          {bankPaymentMethod === 'TELEBIRR' && (
            <View style={s.formGroup}>
              <Text style={s.label}>Phone Number</Text>
              <TextInput
                placeholder="+251912345678"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                style={s.input}
                placeholderTextColor="#CBD5E1"
              />
            </View>
          )}

          <View style={s.formGroup}>
            <Text style={s.label}>Account Holder Name</Text>
            <TextInput
              placeholder="Full name as on record"
              value={accountHolderName}
              onChangeText={setAccountHolderName}
              style={s.input}
              placeholderTextColor="#CBD5E1"
            />
          </View>

          <TouchableOpacity
            style={[s.submitBtn, isAddingBank && {opacity: 0.6}]}
            onPress={handleAddBankAccount}
            disabled={isAddingBank}
            activeOpacity={0.85}>
            {isAddingBank ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="check" size={18} color="#fff" />
                <Text style={s.submitBtnText}>Add Account</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={s.bankInfo}>
            Verification required. You'll receive an SMS confirmation code.
          </Text>
        </View>
      </ModalSheet>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: C.bg},
  scroll: {paddingBottom: 20},
  loadingBox: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  loadingText: {marginTop: 12, color: C.muted, fontSize: scale(13)},

  // Hero section
  hero: {paddingVertical: 28, paddingHorizontal: 20, overflow: 'hidden'},
  heroContent: {marginBottom: 20},
  heroLabel: {fontSize: scale(13), color: 'rgba(255,255,255,0.8)', fontFamily: 'Kanit-Regular'},
  heroAmount: {fontSize: scale(32), fontFamily: 'Nunito-Bold', color: '#fff', marginVertical: 4},
  heroSubtext: {fontSize: scale(11), color: 'rgba(255,255,255,0.7)', fontFamily: 'Kanit-Regular'},
  heroActions: {flexDirection: 'row', gap: 12},
  heroBtn: {flex: 1, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, paddingVertical: 11, alignItems: 'center', justifyContent: 'center', gap: 6},
  heroBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(12)},

  // Section
  section: {marginTop: 20, paddingHorizontal: 16},
  sectionHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14},
  sectionTitle: {fontSize: scale(14), fontFamily: 'Nunito-Bold', color: C.text, letterSpacing: 0.2},
  sectionLink: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.primary},

  // Balance cards
  balanceCard: {backgroundColor: C.card, borderRadius: 14, borderLeftWidth: 4, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 16, marginBottom: 10, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: {width: 0, height: 2}, shadowRadius: 4},
  balanceLeft: {flexDirection: 'row', alignItems: 'center', flex: 1},
  balanceIcon: {width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  balanceText: {},
  balanceLabel: {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 2},
  balanceSubtext: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.border},
  balanceRight: {alignItems: 'flex-end'},
  balanceAmount: {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: C.text},

  // Bank accounts
  bankCard: {backgroundColor: C.card, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10},
  bankCardSelected: {borderColor: C.primary, backgroundColor: '#EEF2FF'},
  bankCardIcon: {width: 44, height: 44, borderRadius: 12, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginRight: 12},
  bankCardInfo: {flex: 1},
  bankCardName: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: C.text, marginBottom: 2},
  bankCardNumber: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 1},
  bankCardHolder: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.border},
  bankCardStatus: {alignItems: 'flex-end'},
  badge: {paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 4},

  // Transactions
  transactionItem: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border},
  transactionIcon: {width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  transactionMid: {flex: 1},
  transactionTitle: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.text, marginBottom: 2},
  transactionTime: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.muted},
  transactionRight: {alignItems: 'flex-end'},
  transactionAmount: {fontSize: scale(12), fontFamily: 'Nunito-Bold', marginBottom: 2},
  transactionStatus: {fontSize: scale(9), fontFamily: 'Kanit-Regular', color: C.muted},

  // Empty state
  emptyState: {backgroundColor: C.card, borderRadius: 14, paddingVertical: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 12},
  emptyText: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: C.text, marginTop: 12},
  emptySubtext: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: C.muted, marginTop: 4},
  emptyBtn: {marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: C.primary, borderRadius: 8},
  emptyBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(12)},

  // Modal
  sheet: {backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 12},
  sheetHandle: {width: 40, height: 4, backgroundColor: C.border, borderRadius: 2, alignSelf: 'center', marginBottom: 12},
  sheetHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border},
  sheetTitle: {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: C.text},
  sheetClose: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center'},

  // Modal content
  modalContent: {paddingVertical: 12},
  balanceBox: {backgroundColor: '#EEF2FF', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16},
  balanceBoxLabel: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 4},
  balanceBoxAmount: {fontSize: scale(20), fontFamily: 'Nunito-Bold', color: C.primary},

  // Forms
  formGroup: {marginBottom: 16},
  label: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.text, marginBottom: 8},
  input: {borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: scale(12), color: C.text},
  textareaInput: {paddingVertical: 10, textAlignVertical: 'top'},
  selectInput: {borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  selectText: {fontSize: scale(12), color: C.muted},

  // Bank selector
  bankSelector: {gap: 10},
  bankOption: {borderWidth: 1.5, borderColor: C.border, borderRadius: 10, flexDirection: 'row', alignItems: 'center', padding: 12},
  bankOptionSelected: {borderColor: C.primary, backgroundColor: '#EEF2FF'},
  bankOptionIcon: {width: 40, height: 40, borderRadius: 10, backgroundColor: C.primary + '15', alignItems: 'center', justifyContent: 'center', marginRight: 12},
  bankOptionText: {flex: 1},
  bankOptionName: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.text},
  bankOptionAccount: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.muted, marginTop: 2},

  // Buttons
  submitBtn: {backgroundColor: C.primary, borderRadius: 12, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8},
  submitBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(14)},

  // Info boxes
  infoBox: {backgroundColor: '#FEF3C7', borderRadius: 10, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16, gap: 8},
  infoText: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#92400E', flex: 1},
  bankWarning: {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 16, lineHeight: 18},
  bankInfo: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.muted, marginTop: 16, textAlign: 'center', lineHeight: 16},

  // Links
  addBankLink: {flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.primary, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 12, justifyContent: 'center', gap: 6},
  addBankLinkText: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.primary},
});
  // Bank accounts
  bankCard: {backgroundColor: C.card, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10},
  bankCardSelected: {borderColor: C.primary, backgroundColor: '#EEF2FF'},
  bankCardIcon: {width: 44, height: 44, borderRadius: 12, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginRight: 12},
  bankCardInfo: {flex: 1},
  bankCardName: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: C.text, marginBottom: 2},
  bankCardNumber: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 1},
  bankCardHolder: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.border},
  bankCardStatus: {alignItems: 'flex-end'},
  badge: {paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 4},

  // Transactions
  transactionItem: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border},
  transactionIcon: {width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  transactionMid: {flex: 1},
  transactionTitle: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.text, marginBottom: 2},
  transactionTime: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.muted},
  transactionRight: {alignItems: 'flex-end'},
  transactionAmount: {fontSize: scale(12), fontFamily: 'Nunito-Bold', marginBottom: 2},
  transactionStatus: {fontSize: scale(9), fontFamily: 'Kanit-Regular', color: C.muted},

  // Empty state
  emptyState: {backgroundColor: C.card, borderRadius: 14, paddingVertical: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 12},
  emptyText: {fontSize: scale(13), fontFamily: 'Nunito-Bold', color: C.text, marginTop: 12},
  emptySubtext: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: C.muted, marginTop: 4},
  emptyBtn: {marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: C.primary, borderRadius: 8},
  emptyBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(12)},

  // Modal
  sheet: {backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 12},
  sheetHandle: {width: 40, height: 4, backgroundColor: C.border, borderRadius: 2, alignSelf: 'center', marginBottom: 12},
  sheetHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border},
  sheetTitle: {fontSize: scale(15), fontFamily: 'Nunito-Bold', color: C.text},
  sheetClose: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center'},

  // Modal content
  modalContent: {paddingVertical: 12},
  balanceBox: {backgroundColor: '#EEF2FF', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16},
  balanceBoxLabel: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 4},
  balanceBoxAmount: {fontSize: scale(20), fontFamily: 'Nunito-Bold', color: C.primary},

  // Forms
  formGroup: {marginBottom: 16},
  label: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.text, marginBottom: 8},
  input: {borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: scale(12), color: C.text},
  textareaInput: {paddingVertical: 10, textAlignVertical: 'top'},
  selectInput: {borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  selectText: {fontSize: scale(12), color: C.muted},

  // Payment method tabs
  paymentMethodTabs: {flexDirection: 'row', gap: 8, marginBottom: 12},
  paymentMethodTab: {flex: 1, flexDirection: 'row', borderWidth: 1.5, borderColor: C.border, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', gap: 6},
  paymentMethodTabActive: {backgroundColor: C.primary, borderColor: C.primary},
  paymentMethodTabText: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.muted},

  // Bank selector
  bankSelector: {gap: 10},
  bankOption: {borderWidth: 1.5, borderColor: C.border, borderRadius: 10, flexDirection: 'row', alignItems: 'center', padding: 12},
  bankOptionSelected: {borderColor: C.primary, backgroundColor: '#EEF2FF'},
  bankOptionIcon: {width: 40, height: 40, borderRadius: 10, backgroundColor: C.primary + '15', alignItems: 'center', justifyContent: 'center', marginRight: 12},
  bankOptionText: {flex: 1},
  bankOptionName: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.text},
  bankOptionAccount: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.muted, marginTop: 2},

  // Buttons
  submitBtn: {backgroundColor: C.primary, borderRadius: 12, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8},
  submitBtnText: {color: '#fff', fontFamily: 'Nunito-Bold', fontSize: scale(14)},

  // Info boxes
  infoBox: {backgroundColor: '#FEF3C7', borderRadius: 10, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16, gap: 8},
  infoText: {fontSize: scale(11), fontFamily: 'Kanit-Regular', color: '#92400E', flex: 1},
  bankWarning: {fontSize: scale(12), fontFamily: 'Kanit-Regular', color: C.muted, marginBottom: 16, lineHeight: 18},
  bankInfo: {fontSize: scale(10), fontFamily: 'Kanit-Regular', color: C.muted, marginTop: 16, textAlign: 'center', lineHeight: 16},

  // Links
  addBankLink: {flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.primary, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 12, justifyContent: 'center', gap: 6},
  addBankLinkText: {fontSize: scale(12), fontFamily: 'Nunito-Bold', color: C.primary},
});
