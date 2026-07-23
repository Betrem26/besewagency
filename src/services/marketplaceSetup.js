import {PARTY_URL, authHeaders} from '../config/api';

export function getAuthToken(authData) {
  return authData?.token || authData?.access_token || authData?.accessToken;
}

export function getPartyId(authData) {
  return authData?.party_id || authData?.sub || authData?.Uid || authData?.uid;
}

export async function registerHouseholdProfile(partyId, token) {
  const response = await fetch(`${PARTY_URL}/company-households`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({partyId}),
  });
  const data = await response.json();
  // 409 = already registered — treat as success
  if (!response.ok && response.status !== 409) {
    throw new Error(data.message || 'Failed to register household on marketplace');
  }
  return data;
}

export async function registerBrokerProfile(account, partyId, token) {
  const companyResponse = await fetch(`${PARTY_URL}/company-data`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      company_name: account.agency_name,
      tin_number: account.tin_number,
      liscence_number: account.liscence_number,
      phone_number: account.phone_number,
      region: account.region,
      city: account.city,
      company_type: {id: 5, name: 'Broker'},
      company_level: {id: 4, name: 'Agency'},
      license_type: account.liscence_type,
    }),
  });
  const companyData = await companyResponse.json();
  if (!companyResponse.ok) {
    throw new Error(companyData.message || 'Failed to create broker company profile');
  }

  const companyId = companyData.company_id || companyData.data?.company_id;
  if (!companyId) {
    throw new Error('Company profile created but company_id was not returned');
  }

  const brokerResponse = await fetch(`${PARTY_URL}/brokers`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      party_id: partyId,
      company_id: companyId,
      license_expiry_date: account.license_expiry_date,
      service_areas: [account.city, account.region].filter(Boolean),
      license_category: 'domestic_worker',
      commission_rate: 10,
      commission_first_month_only: true,
    }),
  });
  const brokerData = await brokerResponse.json();
  if (!brokerResponse.ok && brokerResponse.status !== 409) {
    throw new Error(brokerData.message || 'Failed to create broker profile');
  }
  return brokerData;
}

/** After account-service registration, create party-service marketplace profile. */
export async function setupMarketplaceProfile(accountType, account, authData) {
  const token = getAuthToken(authData);
  const partyId = getPartyId(authData);
  if (!token || !partyId) {
    throw new Error('Registration succeeded but auth token or party ID is missing');
  }
  if (accountType === 4) {
    return registerHouseholdProfile(partyId, token);
  }
  if (accountType === 2) {
    return registerBrokerProfile(account, partyId, token);
  }
  return null;
}
