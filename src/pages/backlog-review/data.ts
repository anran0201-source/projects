// Fake data for the Backlog Review prototype. Nothing here is real: the
// issues, people, pull requests and AI reasons are invented for the demo.

export type Confidence = 'high' | 'medium';

export type EvidenceKind = 'pr' | 'release' | 'activity' | 'similar' | 'commit';

export interface Evidence {
  kind: EvidenceKind;
  label: string;
  detail: string;
}

export interface DoneSuggestion {
  id: string;
  title: string;
  reporter: string;
  created: string;
  lastActivity: string;
  project: string;
  confidence: Confidence;
  reason: string;
  evidence: Evidence[];
  // Set when the AI learns from a "keep open" reason and lowers this one.
  learnedNote?: string;
}

export const TEAM = {
  name: 'Payments',
  cycle: 'Cycle 24',
  planningDate: 'Thu, Dec 12',
  backlogSize: 812,
  pm: 'Maya Lin',
};

export const DONE_SUGGESTIONS: DoneSuggestion[] = [
  {
    id: 'PAY-1182',
    title: 'Webhook retries stop after first timeout',
    reporter: 'Jonas Weber',
    created: 'Mar 4',
    lastActivity: '4 months ago',
    project: 'Payments reliability',
    confidence: 'high',
    reason: 'PR #482 that fixes this was merged 3 months ago',
    evidence: [
      {kind: 'pr', label: 'PR #482 merged · Sep 2', detail: '"Retry webhooks with backoff after timeout" links this issue'},
      {kind: 'release', label: 'Release v2.14 · Sep 9', detail: 'Release notes: "Webhook retries now continue after timeouts"'},
      {kind: 'activity', label: 'No activity for 4 months', detail: 'No comments or new reports since the fix shipped'},
    ],
  },
  {
    id: 'PAY-1207',
    title: 'Refund button shows on already-refunded orders',
    reporter: 'Priya Raman',
    created: 'Mar 19',
    lastActivity: '5 months ago',
    project: 'Checkout redesign',
    confidence: 'high',
    reason: 'Fixed by PR #455; the button was removed in the redesign',
    evidence: [
      {kind: 'pr', label: 'PR #455 merged · Aug 14', detail: '"Hide refund action when order.refunded" mentions PAY-1207'},
      {kind: 'activity', label: 'No activity for 5 months', detail: 'Last comment: "Should be fixed by the redesign"'},
    ],
  },
  {
    id: 'PAY-1093',
    title: 'Currency rounding off by one cent in JPY invoices',
    reporter: 'Kenji Sato',
    created: 'Jan 28',
    lastActivity: '3 months ago',
    project: 'Self-serve invoicing',
    confidence: 'high',
    reason: 'PR #470 fixed zero-decimal currencies; tests cover JPY',
    evidence: [
      {kind: 'pr', label: 'PR #470 merged · Aug 29', detail: '"Handle zero-decimal currencies in invoice totals" closes PAY-1093 in its description'},
      {kind: 'commit', label: 'Test added', detail: 'invoice_rounding.test.ts covers JPY and KRW'},
    ],
  },
  {
    id: 'PAY-1251',
    title: 'Apple Pay sheet freezes on iOS 17.2',
    reporter: 'Support · Zendesk',
    created: 'Apr 10',
    lastActivity: '6 months ago',
    project: 'Checkout redesign',
    confidence: 'high',
    reason: 'SDK upgrade in PR #431 fixed it; no reports since',
    evidence: [
      {kind: 'pr', label: 'PR #431 merged · Jun 3', detail: '"Bump Stripe iOS SDK to 23.4" references this freeze'},
      {kind: 'activity', label: 'Support tickets stopped', detail: '0 new Zendesk tickets tagged apple-pay-freeze since Jun 5'},
    ],
  },
  {
    id: 'PAY-1310',
    title: 'Payout CSV export missing fee column',
    reporter: 'Elena Costa',
    created: 'May 2',
    lastActivity: '3 months ago',
    project: 'Self-serve invoicing',
    confidence: 'high',
    reason: 'PR #488 added the fee column to payout exports',
    evidence: [
      {kind: 'pr', label: 'PR #488 merged · Sep 11', detail: '"Add fee and net columns to payout CSV" links PAY-1310'},
      {kind: 'release', label: 'Release v2.15 · Sep 16', detail: 'Changelog lists "Fees in payout exports"'},
    ],
  },
  {
    id: 'PAY-1024',
    title: 'Duplicate charge when user double-clicks Pay',
    reporter: 'Marco Bianchi',
    created: 'Jan 9',
    lastActivity: '7 months ago',
    project: 'Payments reliability',
    confidence: 'high',
    reason: 'Idempotency keys shipped in PR #402',
    evidence: [
      {kind: 'pr', label: 'PR #402 merged · May 6', detail: '"Idempotency keys on charge creation" closes PAY-1024 and PAY-1031'},
      {kind: 'similar', label: 'PAY-1031 closed as done', detail: 'Same root cause, closed by the same PR'},
    ],
  },
  {
    id: 'PAY-1288',
    title: 'Saved cards not shown for guest checkout',
    reporter: 'Priya Raman',
    created: 'Apr 22',
    lastActivity: '2 months ago',
    project: 'Checkout redesign',
    confidence: 'medium',
    reason: 'PR #497 touched saved cards, but only for signed-in users',
    evidence: [
      {kind: 'pr', label: 'PR #497 merged · Oct 1', detail: '"Show saved cards in new checkout" mentions this issue'},
      {kind: 'activity', label: 'Open question in comments', detail: 'Last comment asks whether guests are covered; no reply'},
    ],
  },
  {
    id: 'PAY-1145',
    title: 'Slow load of transaction history over 10k rows',
    reporter: 'Aisha Bello',
    created: 'Feb 17',
    lastActivity: '4 months ago',
    project: 'Payments reliability',
    confidence: 'medium',
    reason: 'Pagination added in PR #460; no performance check since',
    evidence: [
      {kind: 'pr', label: 'PR #460 merged · Aug 20', detail: '"Paginate transaction history API" links this issue'},
      {kind: 'activity', label: 'No benchmark attached', detail: 'Nobody confirmed the page is fast now'},
    ],
  },
  {
    id: 'PAY-1336',
    title: 'Tax ID field rejects valid EU VAT numbers',
    reporter: 'Elena Costa',
    created: 'May 15',
    lastActivity: '2 months ago',
    project: 'Self-serve invoicing',
    confidence: 'medium',
    reason: 'A commit updated VAT validation, but not for all countries',
    evidence: [
      {kind: 'commit', label: 'Commit 9f3a1c · Oct 8', detail: '"Update VAT regex for DE, FR, NL" references PAY-1336'},
      {kind: 'activity', label: 'Reporter mentioned AT and BE', detail: 'Those countries are not in the commit'},
    ],
  },
  {
    id: 'PAY-1199',
    title: 'Receipt emails use old logo',
    reporter: 'Hannah Fox',
    created: 'Mar 12',
    lastActivity: '6 months ago',
    project: 'None',
    confidence: 'high',
    reason: 'Email templates were replaced in PR #419',
    evidence: [
      {kind: 'pr', label: 'PR #419 merged · May 28', detail: '"New email templates" replaced every receipt template'},
      {kind: 'similar', label: 'PAY-1198 closed as done', detail: '"Invoice emails use old logo" was closed by the same PR'},
    ],
  },
  {
    id: 'PAY-1262',
    title: '3DS challenge opens in a new tab on Safari',
    reporter: 'Support · Zendesk',
    created: 'Apr 14',
    lastActivity: '3 months ago',
    project: 'Checkout redesign',
    confidence: 'medium',
    reason: 'PR #476 moved 3DS into an iframe; partial fix per comments',
    evidence: [
      {kind: 'pr', label: 'PR #476 merged · Sep 4', detail: '"Render 3DS challenge in modal iframe" links this issue'},
      {kind: 'activity', label: 'QA comment', detail: '"Fixed on desktop Safari, still opens a tab on iPad"'},
    ],
  },
  {
    id: 'PAY-1057',
    title: 'Dashboard total excludes pending refunds',
    reporter: 'Marco Bianchi',
    created: 'Jan 20',
    lastActivity: '5 months ago',
    project: 'Payments reliability',
    confidence: 'high',
    reason: 'PR #444 changed totals to include pending refunds',
    evidence: [
      {kind: 'pr', label: 'PR #444 merged · Jul 18', detail: '"Count pending refunds in dashboard totals" closes PAY-1057'},
      {kind: 'release', label: 'Release v2.12 · Jul 22', detail: 'Release notes mention the change'},
    ],
  },
];

export type CategoryKey = 'done' | 'obsolete' | 'duplicates' | 'clarify' | 'unlinked';

export interface Category {
  key: CategoryKey;
  label: string;
  description: string;
  count: number;
  highConfidence: number;
}

export const CATEGORIES: Category[] = [
  {
    key: 'done',
    label: 'Likely already done',
    description: 'A merged PR, release or commit suggests the issue is fixed',
    count: DONE_SUGGESTIONS.length,
    highConfidence: DONE_SUGGESTIONS.filter(s => s.confidence === 'high').length,
  },
  {
    key: 'obsolete',
    label: 'Probably obsolete',
    description: 'Feature removed, reporter gone, or no activity for over a year',
    count: 41,
    highConfidence: 26,
  },
  {
    key: 'duplicates',
    label: 'Duplicates',
    description: '24 issues that overlap, in 11 groups to merge',
    count: 24,
    highConfidence: 15,
  },
  {
    key: 'clarify',
    label: 'Needs clarification',
    description: 'Missing steps to reproduce, acceptance criteria or an owner',
    count: 17,
    highConfidence: 9,
  },
  {
    key: 'unlinked',
    label: 'Not linked to current priorities',
    description: 'No connection to an active project or initiative',
    count: 23,
    highConfidence: 12,
  },
];

export type PriorityLevel = 'focus' | 'maintain' | 'paused';

export interface Priority {
  id: string;
  name: string;
  source: string;
  aiNote: string;
  level: PriorityLevel;
  issueCount: number;
  // A hint the AI raises when its own read may be out of date.
  staleHint?: string;
}

export const PRIORITIES: Priority[] = [
  {
    id: 'p1',
    name: 'Payments reliability',
    source: 'Initiative · Q1 goal',
    aiNote: 'Q1 goal, 3 active projects',
    level: 'focus',
    issueCount: 64,
  },
  {
    id: 'p2',
    name: 'Checkout redesign',
    source: 'Project · In progress',
    aiNote: 'In progress, due Jan 30',
    level: 'focus',
    issueCount: 48,
  },
  {
    id: 'p3',
    name: 'Mobile onboarding',
    source: 'Project · In progress',
    aiNote: 'Marked in progress',
    level: 'focus',
    issueCount: 6,
    staleHint: 'No issue in this project has moved for 5 weeks. Is it still a focus?',
  },
  {
    id: 'p4',
    name: 'Self-serve invoicing',
    source: 'Project · Planned',
    aiNote: 'Planned for Q1',
    level: 'maintain',
    issueCount: 31,
  },
];

export const PRIORITY_LEVEL_OPTIONS = [
  {value: 'focus', label: 'Focus'},
  {value: 'maintain', label: 'Maintain'},
  {value: 'paused', label: 'Paused'},
];

export const KEEP_REASONS = [
  {
    value: 'partial',
    label: 'Only partly fixed',
    description: 'The PR fixed some cases, not all',
    learning: 'PRs that cover only some of the cases an issue describes',
  },
  {
    value: 'still-happening',
    label: 'Still happening',
    description: 'We have new reports or can reproduce it',
    learning: 'issues with recent customer reports, even when a PR is linked',
  },
  {
    value: 'wrong-pr',
    label: 'Wrong PR linked',
    description: 'The linked PR is about something else',
    learning: 'PRs that only mention an issue in passing',
  },
  {
    value: 'other',
    label: 'Other',
    description: 'Tell the AI why in your own words',
    learning: 'issues like this one',
  },
];

export interface Candidate {
  id: string;
  title: string;
  project: string;
  points: number;
  why: string;
  isSuggested: boolean;
}

export const CANDIDATES: Candidate[] = [
  {id: 'PAY-1402', title: 'Retry failed payouts automatically', project: 'Payments reliability', points: 5, why: '6 customer requests · Q1 goal', isSuggested: true},
  {id: 'PAY-1377', title: 'Alert when webhook failures pass 2%', project: 'Payments reliability', points: 3, why: 'Q1 goal · 2 incidents last month', isSuggested: true},
  {id: 'PAY-1419', title: 'Address autocomplete in new checkout', project: 'Checkout redesign', points: 5, why: 'Redesign scope · due Jan 30', isSuggested: true},
  {id: 'PAY-1430', title: 'Show fee breakdown before payment', project: 'Checkout redesign', points: 3, why: 'Redesign scope · 3 customer requests', isSuggested: false},
  {id: 'PAY-1391', title: 'Custom footer on invoice PDFs', project: 'Self-serve invoicing', points: 3, why: '4 customer requests', isSuggested: false},
  {id: 'PAY-1356', title: 'Merchants can download dispute evidence', project: 'Payments reliability', points: 5, why: 'Related to Q1 goal', isSuggested: false},
  {id: 'PAY-1444', title: 'Onboarding checklist for new merchants', project: 'Mobile onboarding', points: 5, why: 'Mobile onboarding project', isSuggested: false},
];

export const CYCLE_CAPACITY = 24;
