# Household Worker Platform - Implementation Progress

**Based on:** Ethiopian Household Worker & Gig Worker Platform Proposal (May 4, 2026)

---

## ✅ Feature 1: Trust Score System (COMPLETE)

### What was built:

1. **TrustScoreContext** (`src/Hooks/useContext/TrustScoreContext.js`)
   - Full 0-100 scoring algorithm with 5 dimensions:
     - Identity Verification (25 pts)
     - Health & Safety (15 pts)
     - References (20 pts)
     - Performance (25 pts)
     - Behavioral (15 pts)
   - 4 trust tiers: Gold (85-100), Silver (70-84), Bronze (55-69), Probation (<55)
   - AsyncStorage persistence per worker
   - Functions: `calculateTrustScore`, `getTrustTier`, `updateScoreData`

2. **TrustScoreBadge** component (`src/components/TrustScore/TrustScoreBadge.js`)
   - Reusable circular badge with tier label
   - Sizes: sm, md, lg
   - Color-coded by tier

3. **TrustScoreBar** component (`src/components/TrustScore/TrustScoreBar.js`)
   - Horizontal progress bar for individual dimensions
   - Shows current score / max score

4. **TrustScoreDashboard** screen (`src/screens/agent/trustScore/TrustScoreDashboard.js`)
   - Full breakdown of all 5 dimensions
   - Hero card with total score + tier badge
   - Tier benefits list (from proposal)
   - Checklist of all 21 score components with checkmarks
   - "Improve Score" CTA buttons (navigation ready)

5. **Integration**
   - Wrapped App.js with `TrustScoreProvider`
   - Added route to AgentStack/HomeStack
   - Accessible via: `navigation.navigate('trust-score', {candidateId, candidateName})`

### How to use:

```javascript
// In any screen:
import {useContext} from 'react';
import {TrustScoreContext} from '../Hooks/useContext/TrustScoreContext';

const {getScore, updateScoreData} = useContext(TrustScoreContext);

// Get score
const {total, breakdown} = getScore('candidate_123');

// Update score data
updateScoreData('candidate_123', {
  national_id_verified: true,
  medical_cert_valid: true,
  avg_rating: 4.5,
});

// Display badge
import TrustScoreBadge from '../components/TrustScore/TrustScoreBadge';
<TrustScoreBadge score={total} size="md" />
```

### Next Integration Point:
- Add TrustScoreBadge to candidate profile screens
- Add Trust Score to candidate list cards
- Build the verification screens that the "Improve Score" buttons link to

---

## 🚧 Feature 2: Worker Verification (COMPLETE ✅)

### What was built:

1. **WorkerVerification.js** (`src/screens/agent/verification/WorkerVerification.js`)
   - Main screen with two tabs: ID Verification + Health Verification
   - Shows live Trust Score badge in header
   - Accessible from: `navigation.navigate('worker-verification', {candidateId, candidateName})`

2. **IDVerificationForm.js** (`src/screens/agent/verification/IDVerificationForm.js`)
   - ID type (National ID, Kebele, Passport, Driving Licence)
   - Full name, date of birth, ID number validation
   - Region, woreda, kebele address capture
   - Front & back ID card photo upload
   - ID expiry date tracking
   - Updates trust score: national_id_verified (+10), address_verified (+5)

3. **HealthVerificationForm.js** (`src/screens/agent/verification/HealthVerificationForm.js`)
   - Medical certificate upload with issue/expiry dates
   - Expiry status chip (Valid/Expiring/Expired)
   - Health status, clinic name, doctor name
   - TB test result + document upload
   - Optional: HIV/AIDS, Hepatitis B/C tests (with consent)
   - First aid certification upload
   - Updates trust score: medical_cert_valid (+5), tb_test_negative (+5), additional_tests_done (+3), first_aid_certified (+2)

4. **Navigation**: Added to HomeStack + CandidatesStack

---

## 📋 Feature 3: Reference System (COMPLETE ✅)

### What was built:

1. **ReferenceSystem.js** — Main hub showing all 4 layers with score progress bar and status per layer

2. **FamilyReferenceForm.js** — Layer 1
   - Primary + secondary family contacts (parent, sibling, spouse, etc.)
   - Phone verification simulation per contact
   - Updates: `family_refs_verified` → +5 pts

3. **EmployerReferenceForm.js** — Layer 2
   - Minimum 2 previous employers (up to 5)
   - Duration, reason for leaving, would-rehire dropdown
   - Star rating per employer
   - AI fake-reference detection (flags suspicious entries)
   - Updates: `employer_refs_positive` → +10 pts

4. **CommunityReferenceForm.js** — Layer 3
   - Kebele chairman / community leader reference
   - Address and criminal record confirmation
   - Training institution reference with completion date
   - Updates: `community_ref_verified` → +3 pts

5. **PeerReferenceForm.js** — Layer 4
   - Colleague / fellow domestic worker references (min 2)
   - Work ethic assessment + reliability star rating
   - Duplicate phone AI detection
   - Updates: `peer_refs_verified` → +2 pts

6. **Navigation**: Added `references` route to HomeStack + CandidatesStack

### Access:
```js
navigation.navigate('references', {candidateId: 'abc', candidateName: 'Abebe'})
```

---

## ⭐ Feature 4: Feedback & Rating System (COMPLETE ✅)

### What was built:

1. **FeedbackContext.js** — Global state for all feedback
   - `submitHouseholdFeedback(workerId, feedback)` → saves + persists
   - `submitWorkerFeedback(householdId, feedback)` → saves + persists
   - `calcTrustImpact(feedback)` → computes ±trust score delta
   - AsyncStorage persistence per worker/household

2. **HouseholdRatingScreen.js** — Household rates worker monthly
   - 4 star-rating categories: Quality of Work, Reliability, Honesty, Communication
   - Auto-computes overall average from categories
   - Yes/No: Would recommend? Would extend contract?
   - 500-char written feedback
   - Month selector (Jan–Dec)
   - Live trust score impact preview
   - On submit → updates worker's trust score (avg_rating, positive_feedback_ratio)

3. **WorkerRatingScreen.js** — Worker rates household monthly
   - 4 star-rating categories: Fair Treatment, Timely Payment, Safe Environment, Clear Expectations
   - Yes/No: Would work again? Would recommend?
   - 500-char written feedback with character counter
   - Ethiopian Labor Law rights reminder

4. **FeedbackHistoryScreen.js** — Full feedback history + analytics
   - Hero card with worker name, avg rating stars, trust badge
   - 3 stat boxes: Avg Rating, Total Reviews, Recommend %
   - Category average bars across all reviews
   - Received/Given tab toggle
   - Full review cards with star display, tags, written feedback
   - Action buttons to launch new rating screens

### Routes added:
- `household-rating` → HouseholdRatingScreen
- `worker-rating`    → WorkerRatingScreen
- `feedback-history` → FeedbackHistoryScreen

### Access:
```js
navigation.navigate('feedback-history', {workerId: 'abc', workerName: 'Abebe'})
navigation.navigate('household-rating', {workerId, workerName, householdId, householdName})
navigation.navigate('worker-rating', {workerId, workerName, householdId, householdName})
```

---

## 📝 Feature 5: Digital Contracts (COMPLETE ✅)

### What was built:

1. **ContractContext.js** — Global contract state
   - `saveContract`, `getContract`, `getWorkerContracts`
   - `signContract(contractId, signerType)` — worker or household e-signature
   - `updateContractStatus` — draft/pending/active/expired/terminated/disputed
   - AsyncStorage persistence, unique contract IDs (CNT-XXXXXX)

2. **CreateContractScreen.js** — 6-step contract builder
   - Step 1: Parties (contract type, worker & household details)
   - Step 2: Terms (dates, working hours, rest day, payment cycle, notice period)
   - Step 3: Duties (job description, live-in accommodation toggle)
   - Step 4: Salary (gross salary with live ETB breakdown — 5% platform fee shown)
   - Step 5: Leave (annual 14 days, sick 6 days, maternity 120 days per Ethiopian Labor Law)
   - Step 6: Review summary before saving
   - Minimum wage validation: 2,000 ETB enforced
   - Save as Draft or Create Contract

3. **ContractDetailScreen.js** — View + e-sign contract
   - Status badge (Draft/Pending/Active/Expired/Terminated/Disputed)
   - Full contract details: parties, terms, salary breakdown, leave
   - E-signature section: worker + household can each sign
   - Terminate contract with confirmation
   - Dispute escalation button in header

---

## 🤝 Feature 6: Dispute Resolution (COMPLETE ✅)

### What was built:

1. **DisputeScreen.js** — Full 4-stage dispute flow
   - Resolution path visualization (70% broker / 25% arbitration / 5% legal)
   - 6 dispute categories with icon grid selector
   - Severity level: Low / Medium / High / Critical
   - "Against" field: Worker or Household
   - Description (min 30 chars) + evidence text
   - Trust score impact warning shown before submission
   - On submit: dispute filed against worker → sets `no_disputes: false` (-5 pts)
   - **Submitted confirmation screen** showing:
     - Unique dispute ID (DSP-XXXXXX)
     - What happens next (4-step timeline)
     - Back to home button

### Routes added to HomeStack + CandidatesStack:
- `create-contract`  → CreateContractScreen
- `contract-detail`  → ContractDetailScreen
- `dispute`          → DisputeScreen

### Access:
```js
navigation.navigate('create-contract', {workerId, workerName, householdId, householdName})
navigation.navigate('contract-detail', {contractId})
navigation.navigate('dispute', {contractId, workerId, workerName})
```

---

## 🏠 Feature 7: Household User Type (COMPLETE ✅)

### What was built:

1. **HouseholdDashboard.js** — Main household home with stats, quick actions, active worker cards
2. **FindWorkersScreen.js** — Search/browse verified workers with tier, role, score filters + Hire Now CTA
3. **HouseholdPaymentsScreen.js** — Payment tracking, cost breakdown, salary records, TeleBirr pay button
4. **HouseholdStack.js** — Full navigation stack for household user type
5. **TopLevelStack.js** — account_type=4 routes to HouseholdStack
6. **AuthContext.js** — account_type=4 mapped to 'household'

---

## 💰 Feature 8: Salary / Payment Tracking (COMPLETE ✅)

### What was built:

1. **SalaryTrackerScreen.js** — Agent-side salary management
   - Worker selector, payment period, gross + bonus + deduction entry
   - Live salary breakdown (gross → deductions → 5% platform fee → net pay)
   - Payment method: Cash, TeleBirr, CBE Birr, Bank Transfer
   - History tab + Reports tab with cost savings comparison
   - AsyncStorage persistence

2. **Dashboard** updated with "Salary" tile + "Household View" tile

---

## ✅ AGENCY-BROKERAGE MODEL (COMPLETE)

### Business Rule Enforced:
**Households CANNOT browse candidates directly. All worker connections go through Licensed Agencies/Brokers.**

### What was built:

**New Context:**
- `JobRequestContext.js` — Full request lifecycle state management
  - `postJobRequest()` — Household creates job requirement
  - `claimRequest()` — Agent claims an available request
  - `sendProposal()` — Agent sends **anonymized** worker profile (NO name, phone, address)
  - `acceptProposal()` / `rejectProposal()` — Household responds
  - Request statuses: Pending → Assigned → Proposal Received → Match Accepted → Contract Pending → Active

**Household Screens (3 core screens, NO candidate browsing):**
1. `HouseholdDashboard.js` — Stats, quick actions, proposal alerts, "how it works"
2. `PostJobRequest.js` — Job requirement form (type, arrangement, salary, region, notes)
3. `RequestTracker.js` — Pipeline tracker with anonymized proposal view + Accept/Reject

**Agent Screens:**
4. `IncomingJobRequests.js` — View open requests, claim them, select from verified candidates, send anonymized proposals

**Proposal Privacy (enforced in code):**
```
Household SEES:         Household NEVER sees:
✅ Reference code        ❌ Worker name
✅ Trust Score           ❌ Phone number
✅ Verification badges   ❌ Home address
✅ Experience summary    ❌ Photo
✅ Languages             ❌ Direct contact
✅ Proposed salary
```

**HouseholdStack** — Removed: FindWorkersScreen, GigMarketplaceScreen, direct candidate access
**HouseholdStack** — Kept: PostRequest, RequestTracker, Payments, Contracts, Rating, Dispute

### Flow:
```
Household → Post Request → [Agent sees it] → Agent Claims → 
Agent Selects Candidate → Sends Anonymized Proposal →
Household Reviews → Accepts → Contract Generated → Worker Placed
```

| # | Feature                    | Status   |
|---|----------------------------|----------|
| 1 | Trust Score System         | ✅ Done  |
| 2 | Worker Verification        | ✅ Done  |
| 3 | Reference System           | ✅ Done  |
| 4 | Feedback & Rating          | ✅ Done  |
| 5 | Digital Contracts          | ✅ Done  |
| 6 | Dispute Resolution         | ✅ Done  |
| 7 | Household User Type        | ✅ Done  |
| 8 | Salary / Payment Tracking  | ✅ Done  |
