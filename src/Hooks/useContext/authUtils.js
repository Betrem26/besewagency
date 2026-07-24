export const normalizePhone = phone => {
  if (!phone) return '';
  let p = String(phone).replace(/[\s\-()]/g, '');
  if (p.startsWith('0') && p.length >= 9) p = `+251${p.slice(1)}`;
  if (p.startsWith('251') && !p.startsWith('+')) p = `+${p}`;
  if (!p.startsWith('+') && /^9\d{8}$/.test(p)) p = `+251${p}`;
  return p;
};

export const resolveAccountId = userInfo => {
  if (!userInfo || typeof userInfo !== 'object') return null;
  return (
    userInfo.account_id ||
    userInfo.id ||
    userInfo._id ||
    userInfo.party_id ||
    userInfo.accountId ||
    null
  );
};
