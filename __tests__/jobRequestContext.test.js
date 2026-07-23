import React, {useContext} from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {
  JobRequestProvider,
  JobRequestContext,
  REQUEST_STATUS,
} from '../src/Hooks/useContext/JobRequestContext';

describe('JobRequestContext proposal handoff', () => {
  it('moves a request to match accepted and stores interview details', async () => {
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
        proposed_start_date: 'Within 7 days',
        agent_note: 'Strong fit',
      });
    });

    await act(async () => {
      await ctx.acceptProposal(createdRequest.id, 'household-1');
      await ctx.scheduleInterview(createdRequest.id, 'household-1', {
        location: 'Broker office',
        note: 'Interview requested after proposal acceptance',
      });
    });

    const updatedRequest = ctx.getRequestById('household-1', createdRequest.id);

    expect(updatedRequest.status).toBe(REQUEST_STATUS.INTERVIEW_SCHEDULED);
    expect(updatedRequest.interview).toEqual({
      location: 'Broker office',
      note: 'Interview requested after proposal acceptance',
    });

    renderer.unmount();
  });
});
