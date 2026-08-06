import { getMergedUserProfile } from '../userProfileHelpers';

describe('User Profile Helper', () => {
  it('should merge profile data prioritizing cached edits over defaults', () => {
    const userInfo = { email: 'broker@besew.com', role: 'broker' };
    const partyProfile = { full_name: 'Original Name', phone: '+251911000000' };
    const cachedProfile = { full_name: 'Updated Broker Name', phone: '+251922112233' };

    const merged = getMergedUserProfile(userInfo, partyProfile, cachedProfile);

    expect(merged.full_name).toBe('Updated Broker Name');
    expect(merged.phone).toBe('+251922112233');
    expect(merged.email).toBe('broker@besew.com');
  });

  it('should fallback to party profile if cache is empty', () => {
    const userInfo = { email: 'test@besew.com' };
    const partyProfile = { name: 'Party User', phone: '+251900000000' };

    const merged = getMergedUserProfile(userInfo, partyProfile, null);

    expect(merged.full_name).toBe('Party User');
    expect(merged.phone).toBe('+251900000000');
  });
});
