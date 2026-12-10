// Fake data for the Backlog Review prototype. Nothing here is real: the
// issues, people, pull requests and AI reasons are invented for the demo.

export type Confidence = 'high' | 'medium';

export type EvidenceKind =
  | 'pr'
  | 'release'
  | 'activity'
  | 'similar'
  | 'commit'
  | 'removed'
  | 'person'
  | 'missing'
  | 'priority';

export interface Evidence {
  kind: EvidenceKind;
  label: string;
  detail: string;
}

export type CategoryKey = 'done' | 'obsolete' | 'duplicates' | 'clarify' | 'unlinked';

export interface Suggestion {
  id: string;
  category: CategoryKey;
  title: string;
  reporter: string;
  created: string;
  lastActivity: string;
  project: string;
  confidence: Confidence;
  reason: string;
  evidence: Evidence[];
  // Set when the AI learns from a "keep" reason and lowers this one.
  learnedNote?: string;
  // Duplicates: the main issue this one merges into.
  duplicateOf?: {id: string; title: string};
  // Needs clarification: the question the AI drafted for the reporter.
  question?: string;
  // Only shown once the PM removes this priority (its issues become unlinked).
  priorityId?: string;
}

type SuggestionData = Omit<Suggestion, 'category'>;

export const TEAM = {
  name: 'Payments',
  cycle: 'Cycle 24',
  planningDate: 'Thu, Dec 12',
  backlogSize: 812,
  pm: 'Maya Lin',
};

const DONE: SuggestionData[] = [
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

const OBSOLETE: SuggestionData[] = [
  {
    id: 'PAY-874',
    title: 'Support Internet Explorer 11 in hosted checkout',
    reporter: 'Lena Fischer',
    created: '2 years ago',
    lastActivity: '19 months ago',
    project: 'No project',
    confidence: 'high',
    reason: 'We dropped Internet Explorer 11 from supported browsers in January',
    evidence: [
      {kind: 'removed', label: 'Browser support policy · Jan 8', detail: 'Internet Explorer 11 removed from supported browsers'},
      {kind: 'activity', label: 'No activity for 19 months', detail: 'No comments, links or new reports'},
    ],
  },
  {
    id: 'PAY-912',
    title: 'Legacy v1 API returns the wrong currency code',
    reporter: 'Omar Haddad',
    created: '20 months ago',
    lastActivity: '11 months ago',
    project: 'No project',
    confidence: 'high',
    reason: 'The v1 API was shut down in June, so this can no longer happen',
    evidence: [
      {kind: 'removed', label: 'v1 API sunset · Jun 30', detail: 'All v1 endpoints now return 410 Gone'},
      {kind: 'activity', label: 'No new reports since the sunset', detail: 'Last report was 11 months ago'},
    ],
  },
  {
    id: 'PAY-957',
    title: 'PayPal Express button misaligned on mobile',
    reporter: 'Grace Kim',
    created: '15 months ago',
    lastActivity: '9 months ago',
    project: 'Checkout redesign',
    confidence: 'high',
    reason: 'The PayPal Express button was removed in the new checkout',
    evidence: [
      {kind: 'commit', label: 'Commit 4f2a91 · Aug 12', detail: 'Removed PayPalExpressButton, replaced by the PayPal wallet option'},
      {kind: 'release', label: 'Release v2.13 · Aug 19', detail: 'New checkout rolled out to all merchants'},
    ],
  },
  {
    id: 'PAY-1003',
    title: 'Export transactions to QuickBooks Desktop',
    reporter: 'Daniel Brooks',
    created: '18 months ago',
    lastActivity: '14 months ago',
    project: 'No project',
    confidence: 'medium',
    reason: 'The reporter has left and nobody has asked for it in 14 months',
    evidence: [
      {kind: 'person', label: 'Reporter left the company', detail: 'Daniel Brooks was deactivated in March'},
      {kind: 'activity', label: 'No activity for 14 months', detail: 'No customer requests linked'},
    ],
  },
  {
    id: 'PAY-988',
    title: 'Spike: move fraud rules to an outside vendor',
    reporter: 'Ana Souza',
    created: '16 months ago',
    lastActivity: '10 months ago',
    project: 'Payments reliability',
    confidence: 'medium',
    reason: 'The decision this spike was for seems to have been made in February',
    evidence: [
      {kind: 'activity', label: 'Decision doc · Feb 14', detail: '"Fraud rules: go with Sentinel" is linked in a comment'},
      {kind: 'activity', label: 'No activity for 10 months', detail: 'The spike was never started'},
    ],
  },
  {
    id: 'PAY-1041',
    title: 'Accept Bitcoin payments for EU merchants',
    reporter: 'Felix Martin',
    created: '17 months ago',
    lastActivity: '16 months ago',
    project: 'No project',
    confidence: 'medium',
    reason: 'No activity for 16 months and not on any roadmap',
    evidence: [
      {kind: 'activity', label: 'No activity for 16 months', detail: 'One reaction, no customer requests'},
      {kind: 'priority', label: 'Not on any roadmap', detail: 'No initiative or project mentions crypto payments'},
    ],
  },
];

const DUPLICATES: SuggestionData[] = [
  {
    id: 'PAY-1371',
    title: "Apple Pay sheet doesn't open on Safari 17",
    reporter: 'Chloe Martin',
    created: 'Oct 2',
    lastActivity: '6 weeks ago',
    project: 'Checkout redesign',
    confidence: 'high',
    reason: 'Same error and steps to reproduce as PAY-1298',
    duplicateOf: {id: 'PAY-1298', title: 'Apple Pay fails to launch in Safari'},
    evidence: [
      {kind: 'similar', label: 'Same error in the logs', detail: '"ApplePaySession is not supported" in both issues'},
      {kind: 'similar', label: 'Same steps to reproduce', detail: 'Safari 17 on macOS, tap Apple Pay, nothing opens'},
    ],
  },
  {
    id: 'PAY-1385',
    title: 'Payout CSV has the wrong date format',
    reporter: 'Marco Rossi',
    created: 'Oct 14',
    lastActivity: '5 weeks ago',
    project: 'Self-serve invoicing',
    confidence: 'high',
    reason: 'Describes the same bug as PAY-1240, from another merchant',
    duplicateOf: {id: 'PAY-1240', title: 'Payout export uses US dates for EU merchants'},
    evidence: [
      {kind: 'similar', label: 'Same file and column', detail: 'Both point at the "Paid on" column in payouts.csv'},
      {kind: 'similar', label: 'Same merchant region', detail: 'Both reporters are EU merchants'},
    ],
  },
  {
    id: 'PAY-1398',
    title: "Can't add a second bank account for payouts",
    reporter: 'Hana Sato',
    created: 'Oct 28',
    lastActivity: '3 weeks ago',
    project: 'No project',
    confidence: 'high',
    reason: 'Asks for the same feature as PAY-1322',
    duplicateOf: {id: 'PAY-1322', title: 'Support multiple payout bank accounts'},
    evidence: [
      {kind: 'similar', label: 'Same request', detail: 'Both ask to split payouts across bank accounts'},
      {kind: 'activity', label: 'PAY-1322 has 7 customer requests', detail: 'Merging keeps all requests in one place'},
    ],
  },
  {
    id: 'PAY-1412',
    title: 'Customers charged twice when double-clicking Pay',
    reporter: 'Liam Novak',
    created: 'Nov 6',
    lastActivity: '2 weeks ago',
    project: 'Payments reliability',
    confidence: 'medium',
    reason: 'Same symptom as PAY-1166, but the trigger may be different',
    duplicateOf: {id: 'PAY-1166', title: 'Duplicate charges on slow networks'},
    evidence: [
      {kind: 'similar', label: 'Same symptom', detail: 'Two charges with the same order ID'},
      {kind: 'similar', label: 'Different trigger', detail: 'A double click here, a network retry in PAY-1166'},
    ],
  },
  {
    id: 'PAY-1426',
    title: 'Decline reason not shown to the customer',
    reporter: 'Ines Duarte',
    created: 'Nov 19',
    lastActivity: '1 week ago',
    project: 'Checkout redesign',
    confidence: 'medium',
    reason: 'Overlaps with PAY-1187, which covers friendlier decline messages',
    duplicateOf: {id: 'PAY-1187', title: 'Show friendly decline messages at checkout'},
    evidence: [
      {kind: 'similar', label: 'Overlapping scope', detail: 'PAY-1187 covers the message text, this one whether it shows at all'},
    ],
  },
];

const CLARIFY: SuggestionData[] = [
  {
    id: 'PAY-1433',
    title: 'Checkout is slow',
    reporter: 'Sam Ortiz',
    created: 'Nov 22',
    lastActivity: '1 week ago',
    project: 'Checkout redesign',
    confidence: 'high',
    reason: 'No page, device or timing, so nobody can reproduce it',
    question:
      'Hi Sam, which part of checkout feels slow, and on what device and network? A rough time (e.g. "Pay takes 8 seconds") or a screen recording would help us find it.',
    evidence: [
      {kind: 'missing', label: 'No steps to reproduce', detail: 'The description is one sentence'},
      {kind: 'missing', label: 'No device or browser', detail: 'No logs or session linked'},
    ],
  },
  {
    id: 'PAY-1408',
    title: 'Fix the invoice thing',
    reporter: 'Ruth Adler',
    created: 'Nov 2',
    lastActivity: '4 weeks ago',
    project: 'Self-serve invoicing',
    confidence: 'high',
    reason: "The title and description don't say which invoice problem",
    question:
      'Hi Ruth, which invoice problem do you mean: the PDF layout, the totals, or emails not sending? An invoice number would help.',
    evidence: [
      {kind: 'missing', label: 'Problem not described', detail: 'The description says "see call"'},
      {kind: 'missing', label: 'No example', detail: 'No invoice number or screenshot'},
    ],
  },
  {
    id: 'PAY-1417',
    title: 'Make refunds better',
    reporter: 'Tom Becker',
    created: 'Nov 10',
    lastActivity: '3 weeks ago',
    project: 'No project',
    confidence: 'high',
    reason: 'No problem statement or acceptance criteria',
    question:
      'Hi Tom, what is hard about refunds today, and what would "better" look like? One example of a refund that went wrong would help us scope it.',
    evidence: [
      {kind: 'missing', label: 'No acceptance criteria', detail: 'Nothing says when this would be done'},
      {kind: 'missing', label: 'No customer linked', detail: 'Unclear who asked for it'},
    ],
  },
  {
    id: 'PAY-1395',
    title: 'Error on the payment page for some customers',
    reporter: 'Nina Petrov',
    created: 'Oct 30',
    lastActivity: '4 weeks ago',
    project: 'Payments reliability',
    confidence: 'medium',
    reason: 'Has a screenshot, but no error code or merchant',
    question:
      'Hi Nina, thanks for the screenshot. Which merchant was this, and roughly when? With that we can find the error in the logs.',
    evidence: [
      {kind: 'missing', label: 'No error code or merchant', detail: 'The screenshot crops out the URL'},
      {kind: 'activity', label: 'Screenshot attached', detail: 'Shows a generic "Something went wrong"'},
    ],
  },
  {
    id: 'PAY-1441',
    title: 'Add support for the new tax rules',
    reporter: 'Victor Lang',
    created: 'Dec 1',
    lastActivity: '6 days ago',
    project: 'Self-serve invoicing',
    confidence: 'medium',
    reason: "Doesn't say which country, though a linked thread may",
    question:
      'Hi Victor, which country\'s tax rules is this about, and from what date do they apply?',
    evidence: [
      {kind: 'missing', label: 'No country or date', detail: 'The description says "the new rules"'},
      {kind: 'activity', label: 'Slack thread linked', detail: 'The team may already know the details'},
    ],
  },
];

const UNLINKED: SuggestionData[] = [
  {
    id: 'PAY-1102',
    title: 'Dark mode for the merchant dashboard',
    reporter: 'Eva Lindqvist',
    created: '11 months ago',
    lastActivity: '7 months ago',
    project: 'No project',
    confidence: 'high',
    reason: 'No project, initiative or customer request',
    evidence: [
      {kind: 'priority', label: 'Not linked to any priority', detail: 'No project or initiative'},
      {kind: 'activity', label: '2 reactions, no requests', detail: 'Internal idea only'},
    ],
  },
  {
    id: 'PAY-1131',
    title: 'Celebrate a merchant\'s first payout with confetti',
    reporter: 'Kai Müller',
    created: '10 months ago',
    lastActivity: '8 months ago',
    project: 'No project',
    confidence: 'high',
    reason: 'A nice idea with no link to current goals',
    evidence: [
      {kind: 'priority', label: 'Not linked to any priority', detail: 'Closest is Mobile onboarding, which has no such scope'},
    ],
  },
  {
    id: 'PAY-1154',
    title: 'Rewrite currency formatting in Rust',
    reporter: 'Arjun Mehta',
    created: '9 months ago',
    lastActivity: '6 months ago',
    project: 'No project',
    confidence: 'high',
    reason: 'An engineering idea with no problem it solves today',
    evidence: [
      {kind: 'priority', label: 'Not linked to any priority', detail: 'No incident or performance issue points to it'},
      {kind: 'activity', label: 'No activity for 6 months', detail: 'No comments since it was filed'},
    ],
  },
  {
    id: 'PAY-1219',
    title: 'Accept gift cards at checkout',
    reporter: 'Sofia Greco',
    created: '8 months ago',
    lastActivity: '2 months ago',
    project: 'No project',
    confidence: 'medium',
    reason: 'Loosely related to Checkout redesign, but not in its scope',
    evidence: [
      {kind: 'priority', label: 'Near Checkout redesign', detail: 'The redesign spec does not mention gift cards'},
      {kind: 'activity', label: '3 customer requests', detail: 'Worth checking before you icebox it'},
    ],
  },
  {
    id: 'PAY-1277',
    title: 'Slack alerts for unusually large payments',
    reporter: 'Ben Carter',
    created: '6 months ago',
    lastActivity: '2 months ago',
    project: 'No project',
    confidence: 'medium',
    reason: 'Could support Payments reliability, but is not linked to it',
    evidence: [
      {kind: 'priority', label: 'Near Payments reliability', detail: 'The Q1 goal is about failures, not large payments'},
    ],
  },
  {
    id: 'PAY-1176',
    title: 'Custom domain for hosted invoices',
    reporter: 'Julia Wójcik',
    created: '9 months ago',
    lastActivity: '3 months ago',
    project: 'No project',
    confidence: 'medium',
    reason: 'Related to Self-serve invoicing, but not in its plan',
    evidence: [
      {kind: 'priority', label: 'Near Self-serve invoicing', detail: 'The project plan lists PDFs and emails, not domains'},
      {kind: 'activity', label: '1 customer request', detail: 'From a large merchant'},
    ],
  },
];

// Mobile onboarding issues. They join "Not linked to current priorities"
// only if the PM removes that priority.
const MOBILE_ONBOARDING: SuggestionData[] = [
  ['PAY-1361', 'Biometric login during mobile signup'],
  ['PAY-1366', 'Skip identity check for test accounts on mobile'],
  ['PAY-1372', 'Progress bar in mobile onboarding'],
  ['PAY-1380', 'Onboarding emails link to desktop pages'],
].map(([id, title]): SuggestionData => ({
  id,
  title,
  reporter: 'Maya Lin',
  created: '3 months ago',
  lastActivity: '5 weeks ago',
  project: 'Mobile onboarding',
  confidence: 'high',
  reason: 'Belongs to Mobile onboarding, which you removed from priorities',
  priorityId: 'p3',
  evidence: [
    {kind: 'priority', label: 'Mobile onboarding removed', detail: 'You removed it from priorities in this review'},
    {kind: 'activity', label: 'No activity for 5 weeks', detail: 'Same as the rest of the project'},
  ],
}));

const withCategory = (category: CategoryKey, items: SuggestionData[]) =>
  items.map(s => ({...s, category}));

// Every suggestion, in review order. Mobile onboarding issues are filtered
// out until their priority is removed.
export const SUGGESTIONS: Suggestion[] = [
  ...withCategory('done', DONE),
  ...withCategory('obsolete', OBSOLETE),
  ...withCategory('duplicates', DUPLICATES),
  ...withCategory('clarify', CLARIFY),
  ...withCategory('unlinked', [...UNLINKED, ...MOBILE_ONBOARDING]),
];

export interface Category {
  key: CategoryKey;
  label: string;
  description: string;
  // What the AI's suggestion does, as a button label, in the list, and once applied.
  action: string;
  pending: string;
  applied: string;
  keepLabel: string;
  why: string;
  groups: Record<Confidence, string>;
  bulkAll: (n: number) => string;
  bulkSelected: (n: number) => string;
  count: number;
  highConfidence: number;
}

type CategoryCopy = Omit<Category, 'count' | 'highConfidence'>;

const CATEGORY_COPY: CategoryCopy[] = [
  {
    key: 'done',
    label: 'Likely already done',
    description: 'A merged PR, release or commit suggests the issue is fixed',
    action: 'Close as done',
    pending: 'Will close',
    applied: 'Closed',
    keepLabel: 'Keep open',
    why: "Why I think it's done",
    groups: {
      high: 'High confidence: a merged fix is linked',
      medium: 'Check first: the fix may be partial',
    },
    bulkAll: n => `Close all high confidence (${n})`,
    bulkSelected: n => `Close ${n} selected`,
  },
  {
    key: 'obsolete',
    label: 'Probably obsolete',
    description: 'The feature is gone, the reporter left, or nobody has asked in over a year',
    action: 'Close as obsolete',
    pending: 'Will close',
    applied: 'Closed',
    keepLabel: 'Keep open',
    why: "Why I think it's obsolete",
    groups: {
      high: 'High confidence: the feature or code is gone',
      medium: 'Check first: quiet for a long time',
    },
    bulkAll: n => `Close all high confidence (${n})`,
    bulkSelected: n => `Close ${n} selected`,
  },
  {
    key: 'duplicates',
    label: 'Duplicates',
    description: 'Another issue describes the same problem or request',
    action: 'Merge',
    pending: 'Will merge',
    applied: 'Merged',
    keepLabel: 'Keep separate',
    why: "Why I think it's a duplicate",
    groups: {
      high: 'High confidence: same problem, same steps',
      medium: 'Check first: similar, but may differ',
    },
    bulkAll: n => `Merge all high confidence (${n})`,
    bulkSelected: n => `Merge ${n} selected`,
  },
  {
    key: 'clarify',
    label: 'Needs clarification',
    description: 'Too vague to act on. I drafted a question for each reporter',
    action: 'Ask reporter',
    pending: 'Will ask',
    applied: 'Asked',
    keepLabel: "Don't ask",
    why: "What's missing",
    groups: {
      high: 'High confidence: key details are missing',
      medium: 'Check first: the team may already know',
    },
    bulkAll: n => `Ask about all high confidence (${n})`,
    bulkSelected: n => `Ask about ${n} selected`,
  },
  {
    key: 'unlinked',
    label: 'Not linked to current priorities',
    description: 'No connection to an active project or initiative',
    action: 'Move to icebox',
    pending: 'Will icebox',
    applied: 'Iceboxed',
    keepLabel: 'Keep in backlog',
    why: "Why it's not linked",
    groups: {
      high: 'High confidence: no link to any goal',
      medium: 'Check first: close to a current goal',
    },
    bulkAll: n => `Icebox all high confidence (${n})`,
    bulkSelected: n => `Icebox ${n} selected`,
  },
];

// Counts come from the suggestions in play, so they always match the review.
export function getCategories(suggestions: Suggestion[]): Category[] {
  return CATEGORY_COPY.map(copy => {
    const items = suggestions.filter(s => s.category === copy.key);
    return {
      ...copy,
      count: items.length,
      highConfidence: items.filter(s => s.confidence === 'high').length,
    };
  });
}

// The suggestion's action, e.g. "Merge into PAY-1298".
export function actionLabel(category: Category, s: Suggestion): string {
  return s.duplicateOf ? `Merge into ${s.duplicateOf.id}` : category.action;
}

// Applying these takes the issue out of the active backlog.
export const LEAVES_BACKLOG: CategoryKey[] = ['done', 'obsolete', 'duplicates', 'unlinked'];
// Applying these tells the reporter what happened.
export const NOTIFIES_REPORTER: CategoryKey[] = ['done', 'obsolete', 'duplicates'];

export interface Priority {
  id: string;
  name: string;
  source: string;
  aiNote: string;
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
    issueCount: 64,
  },
  {
    id: 'p2',
    name: 'Checkout redesign',
    source: 'Project · In progress',
    aiNote: 'In progress, due Jan 30',
    issueCount: 48,
  },
  {
    id: 'p3',
    name: 'Mobile onboarding',
    source: 'Project · In progress',
    aiNote: 'Marked in progress',
    issueCount: 4,
    staleHint: 'No issue in this project has moved for 5 weeks. Is it still a priority?',
  },
  {
    id: 'p4',
    name: 'Self-serve invoicing',
    source: 'Project · Planned',
    aiNote: 'Planned for Q1',
    issueCount: 31,
  },
];

export interface KeepReason {
  value: string;
  label: string;
  description: string;
  // What the AI says it will be more careful with.
  learning: string;
}

const OTHER: KeepReason = {
  value: 'other',
  label: 'Other',
  description: 'Tell the AI why in your own words',
  learning: 'issues like this one',
};

export const KEEP_REASONS: Record<CategoryKey, KeepReason[]> = {
  done: [
    {value: 'partial', label: 'Only partly fixed', description: 'The PR fixed some cases, not all', learning: 'PRs that cover only some of the cases an issue describes'},
    {value: 'still-happening', label: 'Still happening', description: 'We have new reports or can reproduce it', learning: 'issues with recent customer reports, even when a PR is linked'},
    {value: 'wrong-pr', label: 'Wrong PR linked', description: 'The linked PR is about something else', learning: 'PRs that only mention an issue in passing'},
    OTHER,
  ],
  obsolete: [
    {value: 'still-wanted', label: 'Still wanted', description: 'Customers or the team still need it', learning: 'old issues that customers still ask about'},
    {value: 'planned', label: 'Planned soon', description: "It's on the roadmap, just not linked yet", learning: 'quiet issues that are on the roadmap'},
    OTHER,
  ],
  duplicates: [
    {value: 'different', label: 'Different problem', description: 'Looks similar, but the cause is different', learning: 'issues with the same symptom but a different cause'},
    {value: 'wrong-main', label: 'Wrong main issue', description: 'It duplicates something else', learning: 'which issue to merge into'},
    OTHER,
  ],
  clarify: [
    {value: 'clear-enough', label: 'Clear enough', description: 'The team knows what this means', learning: 'short issues the team already understands'},
    {value: 'ask-myself', label: "I'll ask myself", description: 'I know the reporter and will follow up', learning: 'issues you prefer to follow up on yourself'},
    OTHER,
  ],
  unlinked: [
    {value: 'supports-priority', label: 'Supports a priority', description: 'It helps a current goal, just not linked', learning: 'issues that support a goal without being linked to it'},
    {value: 'customer', label: 'Promised to a customer', description: 'We committed to it outside the roadmap', learning: 'issues with customer commitments'},
    OTHER,
  ],
};

export interface Candidate {
  id: string;
  title: string;
  project: string;
  points: number;
  why: string;
  isSuggested: boolean;
  // True when the team never estimated it and the points are the AI's guess.
  isAiEstimate?: boolean;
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

// The next AI-ranked issues, shown when the PM asks for more.
export const MORE_CANDIDATES: Candidate[] = [
  {id: 'PAY-1368', title: 'Retry button on failed invoice emails', project: 'Self-serve invoicing', points: 2, why: '2 customer requests', isSuggested: false},
  {id: 'PAY-1349', title: 'Payout status visible on mobile', project: 'Payments reliability', points: 3, why: 'Related to Q1 goal · support tickets', isSuggested: false},
  {id: 'PAY-1423', title: 'Saved addresses in new checkout', project: 'Checkout redesign', points: 3, why: 'Redesign scope · nice to have', isSuggested: false},
];

// Other open backlog issues the PM can search for and add by hand.
export const BACKLOG_ISSUES: Candidate[] = [
  {id: 'PAY-1298', title: 'Apple Pay fails to launch in Safari', project: 'Checkout redesign', points: 3, why: '2 duplicates merged in review', isSuggested: false},
  {id: 'PAY-1322', title: 'Support multiple payout bank accounts', project: 'No project', points: 8, why: 'Not linked to a current priority · 7 customer requests', isSuggested: false},
  {id: 'PAY-1166', title: 'Duplicate charges on slow networks', project: 'Payments reliability', points: 5, why: 'Q1 goal', isSuggested: false},
  {id: 'PAY-1240', title: 'Payout export uses US dates for EU merchants', project: 'Self-serve invoicing', points: 2, why: 'Customer bug', isSuggested: false},
  {id: 'PAY-1187', title: 'Show friendly decline messages at checkout', project: 'Checkout redesign', points: 3, why: 'Redesign scope', isSuggested: false},
  {id: 'PAY-1219', title: 'Accept gift cards at checkout', project: 'No project', points: 5, why: 'Not linked to a current priority · no estimate yet', isSuggested: false, isAiEstimate: true},
  {id: 'PAY-1277', title: 'Slack alerts for unusually large payments', project: 'No project', points: 3, why: 'Not linked to a current priority · no estimate yet', isSuggested: false, isAiEstimate: true},
  {id: 'PAY-1315', title: 'Partial refunds from the dashboard', project: 'Payments reliability', points: 5, why: 'Q1 goal · 4 customer requests', isSuggested: false},
  {id: 'PAY-1403', title: 'Tax ID on invoice PDFs', project: 'Self-serve invoicing', points: 2, why: 'Planned project', isSuggested: false},
  {id: 'PAY-1437', title: 'Load test the new checkout', project: 'Checkout redesign', points: 3, why: 'No estimate yet', isSuggested: false, isAiEstimate: true},
];

// Points the team finished in its last three cycles; capacity is the average.
export const PAST_CYCLE_POINTS = [22, 26, 24];
export const CYCLE_CAPACITY = Math.round(
  PAST_CYCLE_POINTS.reduce((n, p) => n + p, 0) / PAST_CYCLE_POINTS.length,
);
