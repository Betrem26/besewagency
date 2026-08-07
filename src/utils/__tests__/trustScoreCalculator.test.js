import { calculateTrustScore, getUnifiedTrustScore, getUnifiedTrustTier } from '../trustScoreCalculator';

describe('Trust Score Calculator', () => {
  it('should calculate base trust score when no verifications are completed', () => {
    const candidate = {
      documents: [],
      verified: false,
    };
    const result = calculateTrustScore(candidate);
    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.breakdown).toBeDefined();
  });

  it('should assign higher trust score when ID and health verifications are completed', () => {
    const unverifiedCandidate = {
      id_verified: false,
      health_verified: false,
    };
    const verifiedCandidate = {
      id_verified: true,
      health_verified: true,
      national_id_verified: true,
      medical_cert_valid: true,
      tb_test_negative: true,
    };

    const scoreUnverified = calculateTrustScore(unverifiedCandidate).total;
    const scoreVerified = calculateTrustScore(verifiedCandidate).total;

    expect(scoreVerified).toBeGreaterThan(scoreUnverified);
  });

  it('should correctly determine trust tiers', () => {
    const tierGold = getUnifiedTrustTier(90);
    const tierSilver = getUnifiedTrustTier(75);
    const tierBronze = getUnifiedTrustTier(60);
    const tierProbation = getUnifiedTrustTier(40);

    expect(tierGold.label).toBe('Gold');
    expect(tierSilver.label).toBe('Silver');
    expect(tierBronze.label).toBe('Bronze');
    expect(tierProbation.label).toBe('Probation');
  });
});
