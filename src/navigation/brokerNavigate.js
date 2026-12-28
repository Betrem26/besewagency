/**
 * Broker nested navigation — Home stack sits inside broker-home-tab.
 * Tab siblings: broker-req-tab, broker-cand-tab, broker-cont-tab, broker-acc-tab
 *
 * TAB_MAP: routes that should jump to a sibling tab (optionally landing on a
 * specific screen inside that tab's stack).
 * Everything else is navigated in-stack via navigation.navigate(target).
 */
export function navigateBroker(navigation, target) {
  if (!navigation || !target) return;

  const TAB_MAP = {
    // ── Requests tab ──────────────────────────────────────────────────
    'broker-requests':       {tab: 'broker-req-tab'},
    'broker-req-tab':        {tab: 'broker-req-tab'},
    'household-requests':    {tab: 'broker-req-tab'},
    'request-detail':        {tab: 'broker-req-tab', screen: 'request-detail'},

    // ── Candidates tab ────────────────────────────────────────────────
    'broker-candidates':     {tab: 'broker-cand-tab'},
    'broker-cand-tab':       {tab: 'broker-cand-tab'},
    'broker-cand-home':      {tab: 'broker-cand-tab'},                          // alias → workers list
    'my-domestic-workers':   {tab: 'broker-cand-tab', screen: 'my-domestic-workers'},
    'broker-add-candidate':  {tab: 'broker-cand-tab', screen: 'broker-add-candidate'},
    'edit-candidate':        {tab: 'broker-cand-tab', screen: 'edit-candidate'},

    // Verification / profile tools (candidates tab)
    'trust-score':           {tab: 'broker-cand-tab', screen: 'trust-score'},
    'worker-verification':   {tab: 'broker-cand-tab', screen: 'worker-verification'},
    'health-verification':   {tab: 'broker-cand-tab', screen: 'health-verification'},
    'references':            {tab: 'broker-cand-tab', screen: 'references'},
    'feedback-history':      {tab: 'broker-cand-tab', screen: 'feedback-history'},
    'training':              {tab: 'broker-cand-tab', screen: 'training'},

    // ── Commission / contracts tab ────────────────────────────────────
    // NOTE: 'broker-contracts' intentionally NOT in this map.
    // My Contracts quick action on the Account tab navigates within
    // its own stack (BrokerAccountStack has BrokerContractsList registered).
    // This prevents the Commission screen from flashing when opening Contracts.
    'broker-commissions':    {tab: 'broker-cont-tab', screen: 'broker-commissions'},
    'broker-cont-tab':       {tab: 'broker-cont-tab'},   // lands on Commissions (initial)
    'create-contract':       {tab: 'broker-cont-tab', screen: 'create-contract'},
    'contract-detail':       {tab: 'broker-cont-tab', screen: 'contract-detail'},
    'salary-tracker':        {tab: 'broker-cont-tab', screen: 'salary-tracker'},
    'dispute':               {tab: 'broker-cont-tab', screen: 'dispute'},
    'escrow-status':         {tab: 'broker-cont-tab', screen: 'escrow-status'},
    'reports-analytics':     {tab: 'broker-cont-tab', screen: 'reports-analytics'},

    // ── Account tab ───────────────────────────────────────────────────
    'broker-acc-tab':        {tab: 'broker-acc-tab'},
    'broker-profile':        {tab: 'broker-acc-tab'},
    'profile':               {tab: 'broker-acc-tab'},
    'broker-reports':        {tab: 'broker-acc-tab', screen: 'broker-reports'},
  };

  const mapped = TAB_MAP[target];
  if (mapped) {
    // getParent() from a screen inside BrokerHomeStack → BottomTabBroker
    const tabNav = navigation.getParent?.();
    try {
      if (mapped.screen) {
        (tabNav || navigation).navigate(mapped.tab, {screen: mapped.screen});
      } else {
        (tabNav || navigation).navigate(mapped.tab);
      }
      return;
    } catch (_) {
      // fallback: try direct on navigation itself
      try {
        navigation.navigate(mapped.tab);
        return;
      } catch (__) {}
    }
  }

  // Not a tab route — navigate within the current stack (or bubble up)
  try {
    navigation.navigate(target);
  } catch (_) {
    const root =
      navigation.getParent?.()?.getParent?.() ||
      navigation.getParent?.();
    try {
      root?.navigate(target);
    } catch (__) {}
  }
}
