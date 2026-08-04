/**
 * JobRequestContext — proposal handoff test
 *
 * Mocks fetch so no real network calls are made (CI has no backend).
 * Verifies the full broker-mediated flow:
 *   postJobRequest → claimRequest → sendProposal → acceptProposal → scheduleInterview
 */
import React, {useContext} from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {
  JobRequestProvider,
  JobRequestContext,
  REQUEST_STATUS,
} from '../src/Hooks/useContext/JobRequestContext';

// ── Mock fetch globally so claimRequest / sendProposal never hit the network ──
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({_id: 'server-id-1', status: 'assigned'}),
    text: () => Promise.resolve('{}'),
  }),
);

// ── Mock AsyncStorage (already set up via jest.config.js setupFiles) ──────────

describe('JobRequestContext proposal handoff', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('preserves broker proposal state when broker request feed refreshes', async () => {
    let ctx;

    const Consumer = () => {
      ctx = useContext(JobRequestContext);
      return null;
    };

    await act(async () => {
      TestRenderer.create(
        <JobRequestProvider>
          <Consumer />
        </JobRequestProvider>,
      );
    });

    let createdRequest;
    await act(async () => {
      createdRequest = await ctx.postJobRequest('household-1', {
        job_type: 'Housemaid / General Help',
        arrangement: 'Full-time',
        salary_range: '3000-4000 ETB',
        region: 'Bole',
        experience_level: '2-3 years experience',
      });
    });

    await act(async () => {
      await ctx.claimRequest(createdRequest.id, 'broker-1', 'Broker One');
    });

    await act(async () => {
      await ctx.sendProposal(createdRequest.id, {
        reference_code: 'CAND-001',
        experience_summary: '3 years housekeeping',
        trust_score: 84,
        trust_tier: 'Gold',
        id_verified: true,
        health_verified: true,
        tb_tested: true,
        languages: ['Amharic', 'English'],
        proposed_salary: '3500 ETB/month',
        proposed_salary_amount: 3500,
        proposed_start_date: 'Within 7 days',
        agent_note: 'Strong fit',
        worker_party_id: 'worker-001',
        household_party_id: 'household-1',
        broker_party_id: 'broker-1',
        broker_company_id: 'broker-1',
        household_company_id: 'household-1',
      });
    });

    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve([
          {
            _id: createdRequest.id,
            household_id: 'household-1',
            household_name: 'My Home',
            job_type: 'Housemaid / General Help',
            arrangement: 'Full-time',
            offered_salary: 3500,
            currency: 'ETB',
            location_summary: 'Bole',
            experience_level: '2-3 years experience',
            status: 'pending',
            agency_id: 'broker-1',
            agency_name: 'Broker One',
          },
        ]),
      }),
    );

    await act(async () => {
      await ctx.fetchBrokerRequests({location: 'Bole'});
    });

    const refreshed = ctx.availableRequests.find(r => r.id === createdRequest.id);
    expect(refreshed).toBeTruthy();
    expect(refreshed.status).toBe(REQUEST_STATUS.PROPOSAL_SENT);
    expect(refreshed.proposal?.reference_code).toBe('CAND-001');
    expect(refreshed.proposals?.[0]?.reference_code).toBe('CAND-001');
  });

  it(
    'moves a request through the full broker-mediated pipeline',
    async () => {
      let ctx;

      const Consumer = () => {
        ctx = useContext(JobRequestContext);
        return null;
      };

      let renderer;
      await act(async () => {
        renderer = TestRenderer.create(
          <JobRequestProvider>
            <Consumer />
          </JobRequestProvider>,
        );
      });

      // 1. Household posts a request
      let createdRequest;
      await act(async () => {
        createdRequest = await ctx.postJobRequest('household-1', {
          job_type: 'Housemaid / General Help',
          arrangement: 'Full-time',
          salary_range: '3000-4000 ETB',
          region: 'Bole',
          experience_level: '2-3 years experience',
        });
      });

      expect(createdRequest.id).toBeTruthy();
      expect(createdRequest.status).toBe(REQUEST_STATUS.PENDING);

      // 2. Broker claims the request
      await act(async () => {
        await ctx.claimRequest(createdRequest.id, 'broker-1', 'Broker One');
      });

      let afterClaim = ctx.getRequestById('household-1', createdRequest.id);
      expect(afterClaim.status).toBe(REQUEST_STATUS.ASSIGNED);
      expect(afterClaim.agency_id).toBe('broker-1');

      // 3. Broker sends anonymized proposal
      await act(async () => {
        await ctx.sendProposal(createdRequest.id, {
          reference_code: 'CAND-001',
          experience_summary: '3 years housekeeping',
          trust_score: 84,
          trust_tier: 'Gold',
          id_verified: true,
          health_verified: true,
          tb_tested: true,
          languages: ['Amharic', 'English'],
          proposed_salary: '3500 ETB/month',
          proposed_salary_amount: 3500,
          proposed_start_date: 'Within 7 days',
          agent_note: 'Strong fit',
          // Required fields for best-effort server call
          worker_party_id: 'worker-001',
          household_party_id: 'household-1',
          broker_party_id: 'broker-1',
          broker_company_id: 'broker-1',
          household_company_id: 'household-1',
        });
      });
      // Extra flush for the best-effort server call
      await act(async () => { await Promise.resolve(); });

      let afterProposal = ctx.getRequestById('household-1', createdRequest.id);
      expect(afterProposal.status).toBe(REQUEST_STATUS.PROPOSAL_SENT);
      expect(afterProposal.proposal.reference_code).toBe('CAND-001');
      expect(afterProposal.proposal.trust_score).toBe(84);

      // 4. Household accepts the proposal
      await act(async () => {
        await ctx.acceptProposal(createdRequest.id, 'household-1');
      });

      let afterAccept = ctx.getRequestById('household-1', createdRequest.id);
      expect(afterAccept.status).toBe(REQUEST_STATUS.MATCH_ACCEPTED);

      // 5. Interview is scheduled
      await act(async () => {
        await ctx.scheduleInterview(createdRequest.id, 'household-1', {
          scheduled_at: new Date(Date.now() + 86400000).toISOString(),
          location: 'Broker office',
          note: 'Interview requested after proposal acceptance',
        });
      });
      // Extra flush for state update
      await act(async () => { await Promise.resolve(); });

      const final = ctx.getRequestById('household-1', createdRequest.id);
      expect(final.status).toBe(REQUEST_STATUS.INTERVIEW_SCHEDULED);
      expect(final.interview).toMatchObject({
        location: 'Broker office',
        note: 'Interview requested after proposal acceptance',
      });

      renderer.unmount();
    },
    10000, // 10s timeout — generous but CI-safe
  );
});
