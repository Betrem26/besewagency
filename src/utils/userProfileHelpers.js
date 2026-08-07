/**
 * User Profile Helper
 * Single source of truth for combining AuthContext userInfo, PartyContext partyProfile,
 * and persistent storage cache into a unified user profile object.
 */

export function getMergedUserProfile(userInfo = {}, partyProfile = {}, cachedProfile = {}) {
  return {
    // Identity
    id: userInfo?.id || partyProfile?.id || partyProfile?._id || cachedProfile?.id || '',
    full_name:
      cachedProfile?.full_name ||
      partyProfile?.name ||
      partyProfile?.full_name ||
      userInfo?.full_name ||
      userInfo?.name ||
      userInfo?.agency_name ||
      '',
    email:
      cachedProfile?.email ||
      partyProfile?.email ||
      userInfo?.email ||
      '',
    phone:
      cachedProfile?.phone ||
      partyProfile?.phone ||
      userInfo?.phone ||
      userInfo?.phoneNumber ||
      '',
    
    // Role & Agency
    role: userInfo?.app_role || userInfo?.role || 'broker',
    agency_name:
      cachedProfile?.agency_name ||
      partyProfile?.agency_name ||
      userInfo?.agency_name ||
      'Besew Placement Agency',
    license_number:
      cachedProfile?.license_number ||
      partyProfile?.license_number ||
      userInfo?.license_number ||
      'LIC-ET-2024-8842',
    tin_number:
      cachedProfile?.tin_number ||
      partyProfile?.tin_number ||
      userInfo?.tin_number ||
      '0048291048',

    // Location
    region:
      cachedProfile?.region ||
      partyProfile?.region ||
      userInfo?.region ||
      'Addis Ababa',
    subcity:
      cachedProfile?.subcity ||
      partyProfile?.subcity ||
      userInfo?.subcity ||
      'Bole',
    woreda:
      cachedProfile?.woreda ||
      partyProfile?.woreda ||
      userInfo?.woreda ||
      '03',
    address:
      cachedProfile?.address ||
      partyProfile?.address ||
      userInfo?.address ||
      'Bole Medhanialem, Building 4',

    // Metadata
    bio:
      cachedProfile?.bio ||
      partyProfile?.bio ||
      'Licensed domestic worker placement broker in Addis Ababa.',
    commission_rate:
      cachedProfile?.commission_rate ||
      partyProfile?.commission_rate ||
      '10%',
    verified: true,
  };
}
