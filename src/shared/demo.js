const PEOPLE = {
  maya: { accountId: 'demo-maya', name: 'Maya Chen' },
  idris: { accountId: 'demo-idris', name: 'Idris Bello' },
  sofia: { accountId: 'demo-sofia', name: 'Sofia Ruiz' },
  noah: { accountId: 'demo-noah', name: 'Noah Park' },
  priya: { accountId: 'demo-priya', name: 'Priya Nair' },
  lucas: { accountId: 'demo-lucas', name: 'Lucas Meyer' }
};

function day(base, offset) {
  const date = new Date(base);
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function stamp(base, offset, hour = 10) {
  const date = new Date(base);
  date.setUTCHours(hour, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString();
}

function person(name) {
  const found = PEOPLE[name];
  return found ? { ...found, initials: found.name.split(' ').map((part) => part[0]).join('') } : null;
}

function stub(issue, status = 'In Progress', statusCategory = 'In Progress') {
  return { key: issue.key, summary: issue.summary, status, statusCategory, type: issue.type || 'Story' };
}

function makeIssue(now, data) {
  const issue = {
    id: `demo-${data.key}`,
    key: data.key,
    summary: data.summary,
    type: data.type || 'Story',
    status: data.status || 'To Do',
    statusCategory: data.statusCategory || (data.status === 'Done' ? 'Done' : ['In Progress', 'In Review', 'Blocked'].includes(data.status) ? 'In Progress' : 'To Do'),
    priority: data.priority || 'Medium',
    assignee: data.assignee ? person(data.assignee) : null,
    reporter: person(data.reporter || 'priya'),
    dueDate: data.due === undefined ? null : day(now, data.due),
    created: stamp(now, data.created ?? -45),
    updated: stamp(now, data.updated ?? -2),
    resolutionDate: data.resolved !== undefined ? stamp(now, data.resolved) : null,
    labels: data.labels || [],
    components: data.components || [],
    fixVersions: data.fixVersions || [],
    parent: data.parent || null,
    epic: data.epic || null,
    storyPoints: data.points ?? null,
    sprint: data.sprint === false ? null : {
      id: 2403,
      name: 'ORBIT 24.3 — SSO & billing',
      state: 'active',
      startDate: day(now, -6),
      endDate: day(now, 8),
      goal: 'Ship SSO configuration and harden billing before the 2.4 cut.'
    },
    flagged: Boolean(data.flagged),
    estimateSeconds: null,
    spentSeconds: null,
    links: { blocks: [], blockedBy: [], relates: [] },
    url: null
  };
  return issue;
}

export function createDemoDataset(now = new Date()) {
  const issues = [
    makeIssue(now, { key: 'ORBIT-101', summary: 'SSO: complete Okta metadata exchange', type: 'Story', status: 'Blocked', priority: 'Highest', assignee: 'maya', due: -3, points: 8, labels: ['blocked', 'sso'], fixVersions: ['2.4'], flagged: true, updated: -1 }),
    makeIssue(now, { key: 'ORBIT-102', summary: 'Billing webhook retry and dead-letter handling', status: 'In Progress', priority: 'High', assignee: 'idris', due: 2, points: 5, fixVersions: ['2.4'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-103', summary: 'Write release notes for 2.4', status: 'To Do', priority: 'Medium', assignee: 'sofia', due: 6, points: 2, fixVersions: ['2.4'], updated: -3 }),
    makeIssue(now, { key: 'ORBIT-104', summary: 'Admin SSO configuration screen', status: 'To Do', priority: 'High', assignee: 'noah', due: 4, points: 5, fixVersions: ['2.4'], updated: -2 }),
    makeIssue(now, { key: 'ORBIT-105', summary: 'Fix audit log CSV export timezone bug', status: 'Done', priority: 'Medium', assignee: 'priya', due: -2, points: 3, fixVersions: ['2.4'], resolved: -2, updated: -2 }),
    makeIssue(now, { key: 'ORBIT-106', summary: 'Tenant migration dry run on staging', status: 'In Progress', priority: 'High', assignee: 'lucas', due: -1, points: 8, labels: ['migration'], fixVersions: ['2.4'], updated: -4 }),
    makeIssue(now, { key: 'ORBIT-107', summary: 'GDPR data-retention copy review', status: 'In Review', priority: 'Medium', assignee: 'sofia', due: 1, points: 3, fixVersions: ['2.4'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-108', summary: 'Security review sign-off for SSO', status: 'To Do', priority: 'High', assignee: 'priya', due: 7, points: 2, fixVersions: ['2.4'], updated: -5 }),
    makeIssue(now, { key: 'ORBIT-109', summary: 'Invoice PDF template for annual plans', status: 'To Do', priority: 'Medium', assignee: null, due: 9, points: 3, fixVersions: ['2.4'], updated: -7 }),
    makeIssue(now, { key: 'ORBIT-110', summary: 'API rate-limit dashboard', status: 'In Progress', priority: 'Medium', assignee: 'noah', due: 3, points: 3, fixVersions: ['2.5'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-111', summary: 'SSO session timeout and re-auth flow', status: 'To Do', priority: 'High', assignee: 'maya', due: 5, points: 5, fixVersions: ['2.4'], updated: -2 }),
    makeIssue(now, { key: 'ORBIT-112', summary: 'Billing proration edge case for downgrades', status: 'In Progress', priority: 'High', assignee: 'idris', due: 4, points: 5, fixVersions: ['2.4'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-113', summary: 'Load test checkout at 3x peak', status: 'Done', priority: 'High', assignee: 'lucas', due: -5, points: 5, fixVersions: ['2.4'], resolved: -5, updated: -5 }),
    makeIssue(now, { key: 'ORBIT-114', summary: 'Prepare sprint demo script', status: 'Done', priority: 'Low', assignee: 'sofia', due: -1, points: 1, resolved: -1, updated: -1 }),
    makeIssue(now, { key: 'ORBIT-115', summary: 'Mobile deep-link regression after iOS update', status: 'Blocked', priority: 'Highest', assignee: 'noah', due: 2, points: 5, labels: ['blocked', 'mobile'], fixVersions: ['2.4'], flagged: true, updated: -2 }),
    makeIssue(now, { key: 'ORBIT-116', summary: 'Rotate deep-link signing certificate', status: 'In Progress', priority: 'High', assignee: 'priya', due: -2, points: 2, labels: ['certificate'], fixVersions: ['2.4'], updated: -6 }),
    makeIssue(now, { key: 'ORBIT-117', summary: 'Accessibility audit fixes for billing screens', status: 'To Do', priority: 'Medium', assignee: null, due: 12, points: 5, fixVersions: ['2.5'], updated: -12 }),
    makeIssue(now, { key: 'ORBIT-118', summary: 'Capture app-store screenshots for 2.4', status: 'To Do', priority: 'Low', assignee: 'sofia', due: 10, points: 2, fixVersions: ['2.4'], updated: -8 }),
    makeIssue(now, { key: 'ORBIT-119', summary: 'Usage analytics events for SSO funnel', status: 'In Review', priority: 'Medium', assignee: 'lucas', due: 2, points: 3, fixVersions: ['2.4'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-120', summary: 'Billing reconciliation report', status: 'To Do', priority: 'Medium', assignee: 'idris', due: 14, points: 5, fixVersions: ['2.5'], updated: -6 }),
    makeIssue(now, { key: 'ORBIT-121', summary: 'SAML metadata validator for admin console', status: 'To Do', priority: 'Medium', assignee: 'maya', due: 8, points: 5, fixVersions: ['2.4'], updated: -3 }),
    makeIssue(now, { key: 'ORBIT-122', summary: 'Fix login redirect loop on expired session', status: 'Done', priority: 'Highest', assignee: 'noah', due: -8, points: 3, fixVersions: ['2.4'], resolved: -8, updated: -8 }),
    makeIssue(now, { key: 'ORBIT-123', summary: 'Clarify rate-limit error copy', status: 'Done', priority: 'Low', assignee: 'sofia', due: -4, points: 1, fixVersions: ['2.4'], resolved: -4, updated: -4 }),
    makeIssue(now, { key: 'ORBIT-124', summary: 'Document SSO setup for workspace admins', status: 'In Progress', priority: 'High', assignee: 'priya', due: 2, points: 2, fixVersions: ['2.4'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-125', summary: 'Complete 2.4 release checklist', status: 'To Do', priority: 'High', assignee: null, due: 5, points: 1, fixVersions: ['2.4'], updated: -9 }),
    makeIssue(now, { key: 'ORBIT-126', summary: 'Canary deployment plan for billing service', status: 'In Review', priority: 'High', assignee: 'lucas', due: 1, points: 3, fixVersions: ['2.4'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-127', summary: 'Seat-based pricing migration plan', status: 'To Do', priority: 'Medium', assignee: 'idris', due: 20, points: 8, fixVersions: ['2.5'], updated: -10 }),
    makeIssue(now, { key: 'ORBIT-128', summary: 'Remove legacy refresh-token path', status: 'In Progress', priority: 'Medium', assignee: 'maya', due: -4, points: 3, fixVersions: ['2.4'], updated: -5 }),
    makeIssue(now, { key: 'ORBIT-129', summary: 'Partner API contract review', status: 'Blocked', priority: 'High', assignee: 'lucas', due: 3, points: 3, labels: ['external-dependency'], fixVersions: ['2.4'], updated: -2 }),
    makeIssue(now, { key: 'ORBIT-130', summary: 'Prepare 2.4 release cut', status: 'To Do', priority: 'High', assignee: 'priya', due: 8, points: 2, fixVersions: ['2.4'], updated: -2 }),
    makeIssue(now, { key: 'ORBIT-131', summary: 'Partner sandbox credentials renewal', status: 'In Progress', priority: 'High', assignee: null, due: -5, points: 1, labels: ['external-dependency'], fixVersions: ['2.4'], updated: -7 }),
    makeIssue(now, { key: 'ORBIT-96', summary: 'Okta signing certificate rotation', status: 'In Progress', priority: 'Highest', assignee: 'priya', due: -2, points: 3, labels: ['certificate'], fixVersions: ['2.4'], updated: -2 }),
    makeIssue(now, { key: 'ORBIT-132', summary: 'SSO admin onboarding walkthrough', status: 'To Do', priority: 'Medium', assignee: 'sofia', due: 16, points: 3, fixVersions: ['2.5'], updated: -5 }),
    makeIssue(now, { key: 'ORBIT-133', summary: 'Audit log retention configuration', status: 'In Progress', priority: 'Medium', assignee: 'noah', due: 11, points: 3, fixVersions: ['2.5'], updated: -1 }),
    makeIssue(now, { key: 'ORBIT-134', summary: 'Upgrade billing service Node runtime', status: 'Done', priority: 'Medium', assignee: 'lucas', due: -12, points: 3, fixVersions: ['2.5'], resolved: -12, updated: -12 })
  ];

  const byKey = new Map(issues.map((issue) => [issue.key, issue]));
  const link = (from, to) => {
    const source = byKey.get(from);
    const target = byKey.get(to);
    if (!source || !target) return;
    source.links.blocks.push(stub(target, target.status));
    target.links.blockedBy.push(stub(source, source.status));
  };
  link('ORBIT-101', 'ORBIT-104');
  link('ORBIT-101', 'ORBIT-108');
  link('ORBIT-101', 'ORBIT-111');
  link('ORBIT-102', 'ORBIT-109');
  link('ORBIT-115', 'ORBIT-118');
  link('ORBIT-116', 'ORBIT-115');
  link('ORBIT-131', 'ORBIT-129');
  link('ORBIT-96', 'ORBIT-101');

  const pages = [
    {
      id: 'demo-page-1',
      title: 'ORBIT 2.4 Release Requirements',
      space: 'ORBIT',
      updated: stamp(now, -2),
      updatedLabel: '2 days ago',
      excerpt: 'Release 2.4 includes SSO configuration, billing webhook hardening, audit-log export fixes and GDPR retention copy. Exit criteria: security sign-off, canary plan and release checklist.',
      url: null,
      isDemo: true,
      body: 'SSO configuration, billing webhook retry, audit log export, GDPR retention copy, security sign-off, canary deployment, release checklist.'
    },
    {
      id: 'demo-page-2',
      title: 'ADR-007: SSO provider and session model',
      space: 'ENG',
      updated: stamp(now, -10),
      updatedLabel: '10 days ago',
      excerpt: 'Decision: Okta OIDC with per-workspace identity providers. Session timeout follows workspace policy. Signing certificates rotate every 90 days and require a documented runbook.',
      url: null,
      isDemo: true,
      body: 'Okta OIDC SSO decision, session timeout, identity provider, signing certificate rotation, security review.'
    },
    {
      id: 'demo-page-3',
      title: 'Runbook: rotating IdP signing certificates',
      space: 'ENG',
      updated: stamp(now, -3),
      updatedLabel: '3 days ago',
      excerpt: 'Steps to stage a new IdP signing certificate, validate metadata, roll the active certificate and verify SSO login across workspaces. Owner: Platform Security.',
      url: null,
      isDemo: true,
      body: 'certificate rotation, Okta metadata, SSO login, staging, rollback, platform security.'
    },
    {
      id: 'demo-page-4',
      title: 'Billing webhook retry policy',
      space: 'ORBIT',
      updated: stamp(now, -5),
      updatedLabel: '5 days ago',
      excerpt: 'Failed billing events retry with exponential backoff for 24 hours, then move to a dead-letter queue. Dead-letter events require an owner and a reconciliation report.',
      url: null,
      isDemo: true,
      body: 'billing webhook, retry, dead-letter queue, reconciliation, invoice.'
    },
    {
      id: 'demo-page-5',
      title: 'Release readiness checklist',
      space: 'ORBIT',
      updated: stamp(now, -1),
      updatedLabel: 'Yesterday',
      excerpt: 'Required before release cut: zero unresolved blockers, security sign-off, rollback plan, canary plan, support brief, release notes and on-call coverage.',
      url: null,
      isDemo: true,
      body: 'release checklist, blockers, security sign-off, rollback, canary, release notes, on-call.'
    },
    {
      id: 'demo-page-6',
      title: 'Security review process for identity changes',
      space: 'SEC',
      updated: stamp(now, -20),
      updatedLabel: '20 days ago',
      excerpt: 'Identity changes require threat modelling, secret handling review, certificate rotation evidence and a named security approver before production rollout.',
      url: null,
      isDemo: true,
      body: 'security review, identity, threat model, certificate, approval, SSO.'
    },
    {
      id: 'demo-page-7',
      title: 'Partner API sandbox access',
      space: 'PART',
      updated: stamp(now, -4),
      updatedLabel: '4 days ago',
      excerpt: 'Sandbox credentials expire every 30 days. Renewal is owned by the partnerships team; access requests require a support ticket and a named integration owner.',
      url: null,
      isDemo: true,
      body: 'partner sandbox, credentials, renewal, API contract, integration owner.'
    },
    {
      id: 'demo-page-8',
      title: 'Sprint 24.3 plan and goals',
      space: 'ORBIT',
      updated: stamp(now, -7),
      updatedLabel: '7 days ago',
      excerpt: 'Sprint goal: ship SSO configuration and harden billing before the 2.4 cut. Risks: Okta certificate rotation, mobile deep-link certificate and partner sandbox access.',
      url: null,
      isDemo: true,
      body: 'sprint plan, SSO, billing, Okta certificate, mobile deep link, partner sandbox, risks.'
    },
    {
      id: 'demo-page-9',
      title: 'Deep-link certificate rotation notes',
      space: 'MOB',
      updated: stamp(now, -2),
      updatedLabel: '2 days ago',
      excerpt: 'iOS deep links use a signing certificate stored in the mobile release pipeline. Rotation must be coordinated with the app-store review window.',
      url: null,
      isDemo: true,
      body: 'deep link, iOS, certificate rotation, app store, release pipeline.'
    },
    {
      id: 'demo-page-10',
      title: 'Data retention policy (GDPR)',
      space: 'LEGAL',
      updated: stamp(now, -30),
      updatedLabel: '30 days ago',
      excerpt: 'Audit logs retain 12 months; billing records retain 7 years. Customer deletion requests must remove personal data from exports and derived analytics.',
      url: null,
      isDemo: true,
      body: 'GDPR, data retention, audit log, export, deletion, legal.'
    }
  ];

  const project = {
    id: 'demo-orbit',
    key: 'ORBIT',
    name: 'Orbit Platform',
    style: 'software',
    lead: 'Maya Chen',
    category: 'Product delivery',
    url: null
  };

  return {
    project,
    projects: [
      project,
      { id: 'demo-atlas', key: 'ATLAS', name: 'Atlas Billing', style: 'software', lead: 'Idris Bello', category: 'Product delivery', url: null },
      { id: 'demo-nova', key: 'NOVA', name: 'Nova Mobile', style: 'software', lead: 'Noah Park', category: 'Product delivery', url: null }
    ],
    issues,
    sprint: {
      id: 2403,
      name: 'ORBIT 24.3 — SSO & billing',
      state: 'active',
      startDate: day(now, -6),
      endDate: day(now, 8),
      goal: 'Ship SSO configuration and harden billing before the 2.4 cut.'
    },
    versionMeta: [
      { name: '2.4', dueDate: day(now, 8), released: false },
      { name: '2.5', dueDate: day(now, 35), released: false }
    ],
    pages,
    warnings: [
      'Demo workspace: all issues, people and documents are synthetic.',
      'Dates are generated relative to today so the demo always contains current and overdue work.'
    ],
    scope: 'Open work plus completed work from the last 90 days (demo)',
    now
  };
}

export function searchDemoPages(query, now = new Date()) {
  const terms = String(query || '').toLowerCase().split(/\s+/).filter((term) => term.length > 2 && !['the', 'and', 'for', 'with', 'what', 'which', 'who', 'why', 'how', 'are', 'our'].includes(term));
  const dataset = createDemoDataset(now);
  return dataset.pages
    .map((page) => {
      const haystack = `${page.title} ${page.space} ${page.excerpt} ${page.body}`.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? (page.title.toLowerCase().includes(term) ? 3 : 1) : 0), 0);
      return { ...page, score };
    })
    .filter((page) => !terms.length || page.score > 0)
    .sort((a, b) => b.score - a.score || String(b.updated).localeCompare(String(a.updated)))
    .slice(0, 10);
}
