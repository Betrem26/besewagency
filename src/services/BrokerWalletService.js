/**
 * BrokerWalletService.js
 * API service layer for Broker Wallet & Payout operations
 * Uses auto token refresh on 401 errors
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {COMMISSION_URL, ACCOUNT_URL} from '../config/api';

const getToken = () => AsyncStorage.getItem('userToken');

const buildHeaders = async () => {
  const token = await getToken();
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };
};

/**
 * Fetch with automatic token refresh on 401
 */
const fetchWithAuth = async (url, options = {}) => {
  const h = await buildHeaders();
  let response = await fetch(url, {...options, headers: {...h, ...(options.headers || {})}});

  if (response.status === 401) {
    console.log('[WalletService] 401 received, attempting token refresh...');
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token');

      const refreshRes = await fetch(`${ACCOUNT_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({refresh_token: refreshToken}),
      });

      if (!refreshRes.ok) throw new Error('Refresh failed');

      const refreshData = await refreshRes.json();
      const newToken = refreshData.access_token || refreshData.token || refreshData.accessToken;
      if (!newToken) throw new Error('No token in refresh response');

      await AsyncStorage.setItem('userToken', newToken);
      if (refreshData.refresh_token) {
        await AsyncStorage.setItem('refreshToken', refreshData.refresh_token);
      }

      console.log('[WalletService] Token refreshed, retrying...');
      response = await fetch(url, {
        ...options,
        headers: {...h, Authorization: `Bearer ${newToken}`, ...(options.headers || {})},
      });
    } catch (err) {
      console.error('[WalletService] Token refresh failed:', err.message);
    }
  }

  return response;
};

const parseResponse = async (res) => {
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = null;
  }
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
 */
export const getBrokerWallet = async () => {
  const res = await fetchWithAuth(`${COMMISSION_URL}/broker/wallet`);
  return parseResponse(res);
};

/**
 * Get broker transaction history
 * GET /broker/transactions?limit=20&offset=0
 */
export const getBrokerTransactions = async (limit = 20, offset = 0) => {
  const res = await fetchWithAuth(
    `${COMMISSION_URL}/broker/transactions?limit=${limit}&offset=${offset}`,
  );
  return parseResponse(res);
};

/**
 * Register or update bank account or TeleBirr for payouts
 * POST /broker/bank-accounts
 */
export const addBankAccount = async (dto) => {
  const res = await fetchWithAuth(`${COMMISSION_URL}/broker/bank-accounts`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get all linked bank accounts for this broker
 * GET /broker/bank-accounts
 */
export const getBankAccounts = async () => {
  const res = await fetchWithAuth(`${COMMISSION_URL}/broker/bank-accounts`);
  return parseResponse(res);
};

/**
 * Set a bank account as default for payouts
 * PUT /broker/bank-accounts/:bankAccountId/set-default
 */
export const setDefaultBankAccount = async (bankAccountId) => {
  const res = await fetchWithAuth(
    `${COMMISSION_URL}/broker/bank-accounts/${encodeURIComponent(bankAccountId)}/set-default`,
    {method: 'PUT'},
  );
  return parseResponse(res);
};

/**
 * Request withdrawal to linked bank account or TeleBirr
 * POST /broker/withdrawals
 */
export const requestWithdrawal = async (dto) => {
  const res = await fetchWithAuth(`${COMMISSION_URL}/broker/withdrawals`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
  return parseResponse(res);
};

/**
 * Get withdrawal status
 * GET /broker/withdrawals/:withdrawalId
 */
export const getWithdrawalStatus = async (withdrawalId) => {
  const res = await fetchWithAuth(
    `${COMMISSION_URL}/broker/withdrawals/${encodeURIComponent(withdrawalId)}`,
  );
  return parseResponse(res);
};

/**
 * Get broker earnings summary/statistics
 * GET /broker/earnings
 */
export const getBrokerEarningsSummary = async () => {
  const res = await fetchWithAuth(`${COMMISSION_URL}/broker/earnings`);
  return parseResponse(res);
};

/**
 * Get minimum withdrawal amount configuration
 * GET /broker/withdrawal-config
 */
export const getWithdrawalConfig = async () => {
  const res = await fetchWithAuth(`${COMMISSION_URL}/broker/withdrawal-config`);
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
