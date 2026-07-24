export function getProposalCoverageItems({worker = {}, scoreData = {}, assignments = []} = {}) {
  const completedAssignments = (assignments || []).filter(a => a?.status === 'completed' || a?.status === 'active').length;

  const verificationDone = Boolean(
    worker?.id_verified || worker?.health_verified || scoreData?.national_id_verified || scoreData?.medical_cert_valid
  );
  const referencesDone = Boolean(
    scoreData?.family_refs_verified || scoreData?.employer_refs_positive || scoreData?.community_ref_verified || scoreData?.peer_refs_verified
  );
  const trainingDone = Boolean(
    scoreData?.training_completed || (scoreData?.completed_courses || []).length > 0
  );
  const contractDone = Boolean(
    worker?.contract_status || worker?.contract_signed || worker?.active_contract_id || worker?.current_contract_id || completedAssignments > 0
  );
  const feedbackDone = Boolean(
    worker?.average_rating || scoreData?.avg_rating || completedAssignments > 0
  );

  return [
    {
      key: 'verification',
      label: 'Verification',
      description: 'ID, health and background checks',
      done: verificationDone,
      icon: 'shield-check-outline',
      color: '#3680E1',
    },
    {
      key: 'references',
      label: 'References',
      description: 'Family, employer and community references',
      done: referencesDone,
      icon: 'account-multiple-check',
      color: '#9C27B0',
    },
    {
      key: 'training',
      label: 'Training',
      description: 'Free and subsidized learning programs',
      done: trainingDone,
      icon: 'school-outline',
      color: '#FF7043',
    },
    {
      key: 'contract',
      label: 'Contract & Pay',
      description: 'Employment terms and salary tracking',
      done: contractDone,
      icon: 'file-document-outline',
      color: '#4CAF50',
    },
    {
      key: 'feedback',
      label: 'Feedback',
      description: 'Monthly ratings and trust updates',
      done: feedbackDone,
      icon: 'star-circle-outline',
      color: '#FF9800',
    },
    {
      key: 'support',
      label: 'Support',
      description: 'Dispute handling and issue resolution',
      done: true,
      icon: 'alert-circle-outline',
      color: '#F44336',
    },
  ];
}
