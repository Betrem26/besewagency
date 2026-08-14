/**
 * BrokerWalletService.js
 * API service layer for Broker Wallet & Payout operations
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {COMMISSION_URL, ACCOUNT_URL} from '../config/api';

const getToken = () => AsyncStorage.getItem('userToken');

const headers = async () => {
  const token = await getToken();
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };
};

const parseResponse = async (res) => {
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
  if (!res.ok) {
    const msg = data?.message || data?.error || `HTTP ${res.status}`;
    console.error('[WalletService] API Error:', {status: res.status, message: msg, url: res.url});
    throw new Error(msg);
  }
  return data;
};

/**
 * Get broker wallet balance and summary
 * GET /broker/wallet
 * Returns: { availableBalance, pendingBalance, totalEarned, linkedBankAccounts, lastUpdated }
 */
export const getBrokerWallet = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/broker/wallet`, {headers: h});
  return parseResponse(res);
};

/**
 * Get broker transaction history
 * GET /broker/transactions?limit=20&offset=0
 * Returns: { transactions, total, page, pageSize }
 */
export const getBrokerTransactions = async (limit = 20, offset = 0) => {
  const h = await headers();
  const res = await fetch(
    `${COMMISSION_URL}/broker/transactions?limit=${limit}&offset=${offset}`,
    {headers: h}
  );
  return parseResponse(res);
};

/**
 * Register or update bank account or TeleBirr for payouts
 * POST /broker/bank-accounts
 * Body: { paymentMethod (BANK|TELEBIRR), bankName, accountNumber (for BANK), phoneNumber (for TELEBIRR), accountHolderName, accountType }
 * Returns: { bankAccountId, bankName, accountNumber, phoneNumber, verified, status }
 */
export const addBankAccount = async (dto) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/broker/bank-accounts`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get all linked bank accounts for this broker
 * GET /broker/bank-accounts
 * Returns: [ { bankAccountId, bankName, accountNumber, isDefault, verified, status } ]
 */
export const getBankAccounts = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/broker/bank-accounts`, {headers: h});
  return parseResponse(res);
};

/**
 * Set a bank account as default for payouts
 * PUT /broker/bank-accounts/:bankAccountId/set-default
 */
export const setDefaultBankAccount = async (bankAccountId) => {
  const h = await headers();
  const res = await fetch(
    `${COMMISSION_URL}/broker/bank-accounts/${encodeURIComponent(bankAccountId)}/set-default`,
    {method: 'PUT', headers: h}
  );
  return parseResponse(res);
};

/**
 * Request withdrawal to linked bank account or TeleBirr
 * POST /broker/withdrawals
 * Body: { amount, bankAccountId, paymentMethod, description }
 * Returns: { withdrawalId, amount, status, transactionRef, estimatedArrival }
 */
export const requestWithdrawal = async (dto) => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/broker/withdrawals`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get withdrawal status
 * GET /broker/withdrawals/:withdrawalId
 */
export const getWithdrawalStatus = async (withdrawalId) => {
  const h = await headers();
  const res = await fetch(
    `${COMMISSION_URL}/broker/withdrawals/${encodeURIComponent(withdrawalId)}`,
    {headers: h}
  );
  return parseResponse(res);
};

/**
 * Get broker earnings summary/statistics
 * GET /broker/earnings
 * Returns: { totalEarned, availableBalance, pendingBalance, monthlyEarnings, placementsCount }
 */
export const getBrokerEarningsSummary = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/broker/earnings`, {headers: h});
  return parseResponse(res);
};

/**
 * Get minimum withdrawal amount configuration
 * GET /broker/withdrawal-config
 * Returns: { minimumAmount, maximumAmount, feePercentage, processingDays }
 */
export const getWithdrawalConfig = async () => {
  const h = await headers();
  const res = await fetch(`${COMMISSION_URL}/broker/withdrawal-config`, {headers: h});
  return parseResponse(res);
};

export default {
  getBrokerWallet,
  getBrokerTransactions,
  addBankAccount,
  getBankAccounts,
  setDefaultBankAccount,
  requestWithdrawal,
  getWithdrawalStatus,
  getBrokerEarningsSummary,
  getWithdrawalConfig,
};
