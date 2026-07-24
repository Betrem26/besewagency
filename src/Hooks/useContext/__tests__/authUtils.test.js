import {resolveAccountId} from '../authUtils';

describe('resolveAccountId', () => {
  it('prefers the real account id over the party id for account updates', () => {
    expect(resolveAccountId({account_id: 'ACC-001', party_id: 'PARTY-001'})).toBe('ACC-001');
  });

  it('falls back to mongo-like identifiers when no account id is present', () => {
    expect(resolveAccountId({_id: 'mongo-123', party_id: 'PARTY-002'})).toBe('mongo-123');
  });
});
