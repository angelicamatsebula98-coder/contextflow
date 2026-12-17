const MS_DAY = 86400000;
export const DONE_WORDS = ['done', 'closed', 'resolved', 'complete', 'completed', 'cancelled', 'canceled'];

export function clamp(value, min = 0, max = 100) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

export function round(value, digits = 0) {
  const factor = 10 ** digits;
  return Math.round((Number(value) || 0) * factor) / factor;
}

export function dateOnly(value) {
  if (!value) return null;
  const text = String(value);
  const match = text.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

export function todayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  const a = dateOnly(from);
  const b = dateOnly(to);
  if (!a || !b) return null;
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / MS_DAY);
}

export function isDoneStatus(status, statusCategory) {
  if (statusCategory) return String(statusCategory).toLowerCase() === 'done';
  return DONE_WORDS.includes(String(status || '').trim().toLowerCase());
}

export function formatDateKey(value) {
  const key = dateOnly(value);
  if (!key) return 'No date';
  return new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
}

export function initials(name) {
  const parts = String(name || 'Unassigned').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'UN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function priorityRank(priority) {
  const value = String(priority || '').toLowerCase();
  if (value.includes('blocker') || value === 'highest' || value === 'critical' || value === 'p0') return 5;
  if (value === 'high' || value === 'p1' || value === 'major') return 4;
  if (value === 'medium' || value === 'p2' || value === 'normal') return 3;
  if (value === 'low' || value === 'p3' || value === 'minor') return 2;
  if (value === 'lowest' || value === 'trivial' || value === 'p4') return 1;
  return 0;
}

export function isHighPriority(priority) {
  return priorityRank(priority) >= 4;
}

const BLOCKED_STATUS = /\b(blocked|impeded|impediment|on hold|waiting|pending external|external dependency)\b/i;
const BLOCKED_LABEL = /\b(blocked|blocker|impediment|waiting|external-dependency)\b/i;

function linkStub(link) {
  if (!link) return null;
  const fields = link.fields || {};
  const status = fields.status?.name || link.status || 'Unknown';
  const statusCategory = fields.status?.statusCategory?.key || link.statusCategory || '';
  return {
    key: link.key || fields.key || 'Unknown',
    summary: fields.summary || link.summary || 'Linked work item',
    status,
    statusCategory,
    type: fields.issuetype?.name || link.type || 'Issue'
  };
}

export function readLinks(issue) {
  const blocks = [];
  const blockedBy = [];
  const relates = [];
  for (const link of issue.rawLinks || issue.issuelinks || []) {
    const type = link.type || {};
    const outward = String(type.outward || '').toLowerCase();
    const inward = String(type.inward || '').toLowerCase();
    if (link.outwardIssue) {
      const stub = linkStub(link.outwardIssue);
      if (!stub) continue;
      if (outward.includes('blocked by') || outward.includes('depends on') || outward.includes('is required by')) blockedBy.push(stub);
      else if (outward.includes('block') || outward.includes('is depended by') || outward.includes('depends on')) blocks.push(stub);
      else relates.push(stub);
    }
    if (link.inwardIssue) {
      const stub = linkStub(link.inwardIssue);
      if (!stub) continue;
      if (inward.includes('blocked by') || inward.includes('depends on') || inward.includes('is required by')) blockedBy.push(stub);
      else if (inward.includes('block') || inward.includes('is depended by')) blocks.push(stub);
      else relates.push(stub);
    }
  }
  return { blocks, blockedBy, relates };
}

export function calculateMetrics(issues, signals, { truncated = false, scope, now = new Date() } = {}) {
  const open = issues.filter((issue) => !issue.done);
  const done = issues.filter((issue) => issue.done);
  const inProgress = open.filter((issue) => /progress|review|testing/i.test(issue.statusCategory || issue.status || ''));
  const todo = open.filter((issue) => !inProgress.includes(issue));
  const overdue = open.filter((issue) => issue.overdueDays > 0);
  const dueSoon = open.filter((issue) => issue.dueInDays !== null && issue.dueInDays >= 0 && issue.dueInDays <= 7);
  const unassigned = open.filter((issue) => !issue.assignee);
  const highPriorityOpen = open.filter((issue) => isHighPriority(issue.priority));
  const blocked = issues.filter((issue) => issue.isBlocked);
  const delayed = issues.filter((issue) => issue.isDelayed);
  const stale = open.filter((issue) => issue.staleDays > 21);
  const doneCutoff = Date.parse(now.toISOString()) - 28 * MS_DAY;
  const recentDone = done.filter((issue) => issue.resolutionDate && Date.parse(issue.resolutionDate) >= doneCutoff);
  const storyPoints = (list) => list.reduce((sum, issue) => sum + (Number(issue.storyPoints) || 0), 0);
  const dueDateCoverage = issues.length ? issues.filter((issue) => issue.dueDate).length / issues.length : 0;
  const assigneeCoverage = open.length ? open.filter((issue) => issue.assignee).length / open.length : 1;
  const completionRate = issues.length ? done.length / issues.length : 0;
  const overdueRate = open.length ? overdue.length / open.length : 0;
  const blockedRate = open.length ? blocked.length / open.length : 0;
  return {
    scope: scope || 'Open work plus completed work from the last 90 days',
    truncated,
    total: issues.length,
    open: open.length,
    done: done.length,
    inProgress: inProgress.length,
    todo: todo.length,
    overdue: overdue.length,
    dueSoon: dueSoon.length,
    unassigned: unassigned.length,
    highPriorityOpen: highPriorityOpen.length,
    blocked: blocked.length,
    delayed: delayed.length,
    stale: stale.length,
    doneLast28: recentDone.length,
    throughputPerWeek: round(recentDone.length / 4, 1),
    completionRate: round(completionRate * 100, 1),
    overdueRate: round(overdueRate * 100, 1),
    blockedRate: round(blockedRate * 100, 1),
    openStoryPoints: round(storyPoints(open), 1),
    doneStoryPoints: round(storyPoints(done), 1),
    dueDateCoverage: round(dueDateCoverage * 100, 0),
    assigneeCoverage: round(assigneeCoverage * 100, 0),
    dataQuality: {
      dueDateCoverage: round(dueDateCoverage * 100, 0),
      assigneeCoverage: round(assigneeCoverage * 100, 0),
      storyPointCoverage: issues.length ? round((issues.filter((i) => i.storyPoints !== null && i.storyPoints !== undefined).length / issues.length) * 100, 0) : 0
    }
  };
}

function addReason(reasons, code, label, evidence, kind = 'verified') {
  if (reasons.some((reason) => reason.code === code)) return;
  reasons.push({ code, label, evidence, kind });
}

export function detectSignals(issues, { sprint, now = new Date() } = {}) {
  const today = todayKey(now);
  for (const issue of issues) {
    issue.done = isDoneStatus(issue.status, issue.statusCategory);
    issue.dueInDays = issue.dueDate ? daysBetween(today, issue.dueDate) : null;
    issue.overdueDays = issue.done || issue.dueInDays === null || issue.dueInDays >= 0 ? 0 : Math.abs(issue.dueInDays);
    const updated = issue.updated ? Date.parse(issue.updated) : null;
    issue.staleDays = updated ? Math.max(0, Math.floor((now.getTime() - updated) / MS_DAY)) : 0;
    issue.links = issue.links || readLinks(issue);
    issue.isBlocked = false;
    issue.isDelayed = false;
  }
  const byKey = new Map(issues.map((issue) => [issue.key, issue]));
  const activeSprintId = sprint?.id ? String(sprint.id) : null;

  for (const issue of issues) {
    if (issue.done) continue;
    const reasons = [];
    const statusText = String(issue.status || '');
    if (BLOCKED_STATUS.test(statusText)) {
      addReason(reasons, 'status', `Status is “${statusText}”`, `Jira status field = ${statusText}`);
    }
    if ((issue.labels || []).some((label) => BLOCKED_LABEL.test(label))) {
      addReason(reasons, 'label', 'Issue carries a blocker/ dependency label', `Labels: ${issue.labels.join(', ')}`);
    }
    if (issue.flagged) {
      addReason(reasons, 'flagged', 'Issue is flagged in Jira', 'Jira Flagged field = true');
    }
    const unresolvedBlockers = issue.links.blockedBy.filter((link) => {
      const linked = byKey.get(link.key);
      return !(linked ? linked.done : isDoneStatus(link.status, link.statusCategory));
    });
    for (const blocker of unresolvedBlockers) {
      const linked = byKey.get(blocker.key);
      addReason(
        reasons,
        `blocked-by-${blocker.key}`,
        `Blocked by ${blocker.key}`,
        `${blocker.key} “${blocker.summary}” is ${linked?.status || blocker.status}${linked?.assignee ? `, owned by ${linked.assignee.name}` : ''}`,
        linked ? 'verified' : 'heuristic'
      );
    }
    if (reasons.length) {
      issue.isBlocked = true;
      issue.blockReasons = reasons;
    }
    if (issue.overdueDays > 0) issue.isDelayed = true;
  }

  const signals = [];
  for (const issue of issues) {
    if (issue.done) continue;
    if (!issue.isBlocked && !issue.isDelayed) continue;
    const reasons = [...(issue.blockReasons || [])];
    if (issue.overdueDays > 0) {
      addReason(reasons, 'overdue', `${issue.overdueDays} day${issue.overdueDays === 1 ? '' : 's'} overdue`, `Due ${formatDateKey(issue.dueDate)}; today is ${formatDateKey(today)}`);
    }
    if (issue.overdueDays === 0 && issue.dueInDays !== null && issue.dueInDays >= 0 && issue.dueInDays <= 7) {
      addReason(reasons, 'due-soon', `Due in ${issue.dueInDays} day${issue.dueInDays === 1 ? '' : 's'}`, `Due ${formatDateKey(issue.dueDate)}`);
    }
    if (!issue.assignee && isHighPriority(issue.priority)) {
      addReason(reasons, 'unassigned', 'High-priority work has no owner', 'Jira Assignee field is empty');
    }
    if (issue.staleDays > 21) {
      addReason(reasons, 'stale', `No update for ${issue.staleDays} days`, `Jira Updated field = ${formatDateKey(issue.updated)}`, 'heuristic');
    }
    if (issue.storyPoints !== null && issue.storyPoints !== undefined && Number(issue.storyPoints) >= 5) {
      addReason(reasons, 'large', `Large item (${issue.storyPoints} points)`, 'Story point estimate from Jira', 'heuristic');
    }

    const downstream = [];
    const visited = new Set([issue.key]);
    let frontier = [{ key: issue.key, depth: 0 }];
    while (frontier.length && downstream.length < 25) {
      const next = [];
      for (const current of frontier) {
        const currentIssue = byKey.get(current.key);
        if (!currentIssue) continue;
        for (const blocked of currentIssue.links.blocks) {
          if (visited.has(blocked.key) || downstream.length >= 25) continue;
          visited.add(blocked.key);
          const linked = byKey.get(blocked.key);
          downstream.push({
            key: blocked.key,
            summary: linked?.summary || blocked.summary,
            status: linked?.status || blocked.status,
            priority: linked?.priority || 'Unknown',
            depth: current.depth + 1,
            inScope: Boolean(linked)
          });
          next.push({ key: blocked.key, depth: current.depth + 1 });
        }
      }
      frontier = next;
    }

    let score = 0;
    if (issue.isBlocked) score += 30;
    if (issue.overdueDays > 0) score += 18;
    if (downstream.length > 0) score += 12;
    if (downstream.length >= 3) score += 12;
    if (isHighPriority(issue.priority)) score += 12;
    if (issue.flagged) score += 6;
    if (activeSprintId && String(issue.sprint?.id || '') === activeSprintId) score += 10;
    if (!issue.assignee) score += 5;
    if (issue.staleDays > 21) score += 4;
    const severity = score >= 65 ? 'critical' : score >= 40 ? 'high' : score >= 22 ? 'medium' : 'low';
    const kind = issue.isBlocked ? 'blocked' : 'delayed';
    signals.push({
      key: issue.key,
      summary: issue.summary,
      kind,
      type: issue.type,
      status: issue.status,
      priority: issue.priority,
      assignee: issue.assignee,
      dueDate: issue.dueDate,
      overdueDays: issue.overdueDays,
      dueInDays: issue.dueInDays,
      flagged: issue.flagged,
      sprint: issue.sprint,
      storyPoints: issue.storyPoints,
      score,
      severity,
      reasons,
      blockedBy: issue.links.blockedBy,
      blocks: issue.links.blocks,
      downstream,
      downstreamCount: downstream.length,
      url: issue.url || null
    });
  }
  signals.sort((a, b) => b.score - a.score || String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));
  return signals;
}

export function buildWorkload(issues, signals) {
  const open = issues.filter((issue) => !issue.done);
  const signalsByKey = new Map(signals.map((signal) => [signal.key, signal]));
  const people = new Map();
  for (const issue of open) {
    const key = issue.assignee?.accountId || issue.assignee?.name || '__unassigned';
    const current = people.get(key) || {
      name: issue.assignee?.name || 'Unassigned',
      accountId: issue.assignee?.accountId || null,
      initials: issue.assignee?.initials || initials('Unassigned'),
      total: 0,
      overdue: 0,
      blocked: 0,
      points: 0,
      issues: []
    };
    current.total += 1;
    if (issue.overdueDays > 0) current.overdue += 1;
    if (issue.isBlocked) current.blocked += 1;
    current.points += Number(issue.storyPoints) || 0;
    current.issues.push(issue.key);
    people.set(key, current);
  }
  const rows = [...people.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const assigned = rows.filter((row) => row.name !== 'Unassigned');
  const average = assigned.length ? assigned.reduce((sum, row) => sum + row.total, 0) / assigned.length : 0;
  const max = assigned.length ? Math.max(...assigned.map((row) => row.total)) : 0;
  const unassigned = rows.find((row) => row.name === 'Unassigned')?.total || 0;
  return {
    rows: rows.map((row) => ({
      ...row,
      share: open.length ? round((row.total / open.length) * 100, 0) : 0,
      signals: row.issues.map((key) => signalsByKey.get(key)).filter(Boolean).slice(0, 4)
    })),
    average: round(average, 1),
    max,
    unassigned,
    focusShare: open.length ? round(((rows[0]?.total || 0) / open.length) * 100, 0) : 0,
    balanceScore: (() => {
      if (open.length < 3 || assigned.length < 2) return 72;
      const spread = average ? (max - average) / average : 0;
      return Math.round(clamp(100 - spread * 38 - (unassigned / open.length) * 35));
    })()
  };
}

export function summarizeSprint(sprint, issues, now = new Date()) {
  if (!sprint) return { available: false, reason: 'No active sprint was found for this project.' };
  const sprintIssues = issues.filter((issue) => String(issue.sprint?.id || '') === String(sprint.id));
  if (!sprintIssues.length) {
    return {
      available: false,
      name: sprint.name,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
      reason: 'The active sprint was found, but none of its issues are in the analysis scope.'
    };
  }
  const done = sprintIssues.filter((issue) => issue.done).length;
  const open = sprintIssues.length - done;
  const blocked = sprintIssues.filter((issue) => issue.isBlocked).length;
  const overdue = sprintIssues.filter((issue) => issue.overdueDays > 0).length;
  const totalDays = Math.max(1, daysBetween(sprint.startDate, sprint.endDate) || 1);
  const elapsed = daysBetween(sprint.startDate, todayKey(now));
  const elapsedDays = elapsed === null ? 0 : Math.max(0, Math.min(totalDays, elapsed));
  const completion = sprintIssues.length ? (done / sprintIssues.length) * 100 : 0;
  const timeProgress = (elapsedDays / totalDays) * 100;
  return {
    available: true,
    id: sprint.id,
    name: sprint.name,
    goal: sprint.goal || null,
    startDate: sprint.startDate,
    endDate: sprint.endDate,
    state: sprint.state || 'active',
    total: sprintIssues.length,
    done,
    open,
    blocked,
    overdue,
    completion: round(completion, 0),
    timeProgress: round(timeProgress, 0),
    paceDelta: round(completion - timeProgress, 0),
    daysRemaining: Math.max(0, totalDays - elapsedDays),
    totalDays,
    status: completion >= timeProgress - 5 ? 'on-pace' : completion >= timeProgress - 20 ? 'slipping' : 'at-risk'
  };
}

function factor(key, label, weight, score, summary, evidence) {
  return { key, label, weight, score: Math.round(clamp(score)), summary, evidence, kind: 'estimate' };
}

export function calculateHealth(metrics, issues, sprintSummary) {
  if (!issues.length) {
    return {
      score: 0,
      category: 'No data',
      confidence: 'none',
      factors: [],
      facts: ['No issues are visible in the current analysis scope.'],
      note: 'A health score cannot be calculated without issue data.'
    };
  }
  const dueCoverage = metrics.dueDateCoverage / 100;
  const scheduleScore = dueCoverage < 0.25
    ? 62
    : 100 - metrics.overdueRate * 1.35 - (metrics.dueSoon / Math.max(1, metrics.open)) * 30;
  const factors = [
    factor('progress', 'Delivery progress', 25, metrics.completionRate,
      `${metrics.done} of ${metrics.total} scoped issues are complete.`,
      `${metrics.completionRate}% completion across ${metrics.total} issues in scope`),
    factor('schedule', 'Schedule pressure', 25, scheduleScore,
      metrics.overdue
        ? `${metrics.overdue} open issue${metrics.overdue === 1 ? '' : 's'} are past due.`
        : 'No open issue is past its due date.',
      `${metrics.overdueRate}% of open work overdue; ${metrics.dueDateCoverage}% of issues have due dates`),
    factor('blockers', 'Blocker load', 20, 100 - (metrics.blockedRate / 100) * 210 - Math.min(25, metrics.blocked * 5),
      `${metrics.blocked} open issue${metrics.blocked === 1 ? '' : 's'} have a verified or declared blocker signal.`,
      `${metrics.blockedRate}% of open work blocked; ${metrics.delayed} delayed`),
    factor('workload', 'Workload balance', 15, metrics.workloadBalance ?? 70,
      metrics.workloadSummary || 'Work is distributed across the visible assignees.',
      metrics.workloadEvidence || 'Derived from open issue counts, not capacity plans'),
    factor('sprint', 'Sprint stability', 15, sprintSummary?.available ? 62 + sprintSummary.paceDelta * 1.8 : 65,
      sprintSummary?.available
        ? `${sprintSummary.name}: ${sprintSummary.completion}% complete with ${sprintSummary.timeProgress}% of time elapsed.`
        : 'No active sprint data is available.',
      sprintSummary?.available
        ? `Pace delta ${sprintSummary.paceDelta >= 0 ? '+' : ''}${sprintSummary.paceDelta} percentage points`
        : 'Sprint factor is renormalised out when sprint data is unavailable')
  ];
  const available = sprintSummary?.available ? factors : factors.filter((item) => item.key !== 'sprint');
  const totalWeight = available.reduce((sum, item) => sum + item.weight, 0);
  const score = Math.round(available.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight);
  const category = score >= 78 ? 'Healthy' : score >= 62 ? 'Stable' : score >= 46 ? 'Watch' : 'At risk';
  const confidence = issues.length >= 25 && metrics.dueDateCoverage >= 60 ? 'high'
    : issues.length >= 10 && metrics.dueDateCoverage >= 30 ? 'medium' : 'low';
  return {
    score,
    category,
    confidence,
    factors,
    facts: [
      `${metrics.total} issues analysed (${metrics.open} open, ${metrics.done} complete).`,
      `${metrics.overdue} overdue, ${metrics.blocked} blocked, ${metrics.unassigned} unassigned.`,
      `Scope: ${metrics.scope}.`,
      metrics.truncated ? 'Result cap reached; later issues may be missing.' : 'All issues in the requested scope were retrieved.'
    ],
    note: 'ContextFlow Health is a transparent heuristic estimate, not a prediction or an Atlassian measure. Every input is shown below.'
  };
}

export function buildReleases(issues, versionMeta = []) {
  const map = new Map();
  for (const issue of issues) {
    for (const version of issue.fixVersions || []) {
      const name = typeof version === 'string' ? version : version.name;
      if (!name) continue;
      const release = map.get(name) || {
        name,
        dueDate: versionMeta.find((meta) => meta.name === name)?.dueDate || null,
        released: versionMeta.find((meta) => meta.name === name)?.released || false,
        issues: []
      };
      release.issues.push(issue);
      map.set(name, release);
    }
  }
  return [...map.values()].map((release) => {
    const open = release.issues.filter((issue) => !issue.done);
    const done = release.issues.filter((issue) => issue.done);
    return {
      name: release.name,
      dueDate: release.dueDate,
      released: release.released,
      total: release.issues.length,
      open: open.length,
      done: done.length,
      overdue: open.filter((issue) => issue.overdueDays > 0).length,
      blocked: open.filter((issue) => issue.isBlocked).length,
      progress: release.issues.length ? Math.round((done.length / release.issues.length) * 100) : 0
    };
  }).sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')) || a.name.localeCompare(b.name));
}

export function analyzeRelease({ issues, releaseName = null, targetDate = null, now = new Date(), sprint = null }) {
  const scoped = releaseName
    ? issues.filter((issue) => (issue.fixVersions || []).some((version) => (typeof version === 'string' ? version : version.name) === releaseName))
    : issues;
  const open = scoped.filter((issue) => !issue.done);
  const done = scoped.filter((issue) => issue.done);
  const overdue = open.filter((issue) => issue.overdueDays > 0);
  const blocked = open.filter((issue) => issue.isBlocked);
  const unassigned = open.filter((issue) => !issue.assignee);
  const high = open.filter((issue) => isHighPriority(issue.priority));
  const dependencyExposed = blocked.filter((issue) => issue.links?.blocks?.length);
  const downstream = new Set();
  for (const issue of blocked) {
    const queue = [...(issue.links?.blocks || [])];
    const seen = new Set();
    while (queue.length && seen.size < 30) {
      const link = queue.shift();
      if (!link || seen.has(link.key)) continue;
      seen.add(link.key);
      downstream.add(link.key);
      const linked = issues.find((candidate) => candidate.key === link.key);
      if (linked) queue.push(...(linked.links?.blocks || []));
    }
  }
  const throughput = done.filter((issue) => issue.resolutionDate && Date.parse(issue.resolutionDate) >= now.getTime() - 28 * MS_DAY).length / 4;
  const forecastWeeks = throughput > 0 ? open.length / throughput : null;
  const forecastDate = forecastWeeks !== null ? new Date(now.getTime() + forecastWeeks * 7 * MS_DAY).toISOString().slice(0, 10) : null;
  const scheduleTarget = targetDate || null;
  const gapDays = scheduleTarget && forecastDate ? daysBetween(scheduleTarget, forecastDate) : null;
  const overdueRate = open.length ? overdue.length / open.length : 0;
  const blockedRate = open.length ? blocked.length / open.length : 0;
  const unassignedRate = open.length ? unassigned.length / open.length : 0;
  const highRate = open.length ? high.length / open.length : 0;
  const gapRisk = gapDays === null ? (open.length ? 18 : 0) : gapDays > 0 ? Math.min(100, 45 + gapDays * 2.2) : gapDays < 0 ? Math.max(0, 45 - Math.abs(gapDays) * 1.5) : 45;
  const factors = [
    { key: 'schedule', label: 'Schedule exposure', weight: 30, score: Math.round(clamp(overdueRate * 140 + gapRisk * 0.6)), evidence: `${overdue.length} overdue of ${open.length} open${forecastDate ? `; throughput forecast ${formatDateKey(forecastDate)}` : '; no recent throughput to forecast'}` },
    { key: 'blockers', label: 'Unresolved blockers', weight: 25, score: Math.round(clamp(blockedRate * 220 + blocked.length * 4)), evidence: `${blocked.length} blocked open issue${blocked.length === 1 ? '' : 's'}` },
    { key: 'dependencies', label: 'Dependency impact', weight: 15, score: Math.round(clamp(dependencyExposed.length * 22 + downstream.size * 6)), evidence: `${dependencyExposed.length} blocking link${dependencyExposed.length === 1 ? '' : 's'} expose ${downstream.size} downstream item${downstream.size === 1 ? '' : 's'}` },
    { key: 'ownership', label: 'Ownership gaps', weight: 10, score: Math.round(clamp(unassignedRate * 120 + highRate * 30)), evidence: `${unassigned.length} unassigned; ${high.length} high-priority open` },
    { key: 'scope', label: 'Scope pressure', weight: 20, score: Math.round(clamp((open.length / Math.max(1, scoped.length)) * 55 + (sprint?.available && sprint.status !== 'on-pace' ? 25 : 0))), evidence: `${open.length} open item${open.length === 1 ? '' : 's'} in ${releaseName || 'project scope'}` }
  ];
  const score = Math.round(factors.reduce((sum, item) => sum + item.score * item.weight, 0) / 100);
  const level = score >= 70 ? 'Critical' : score >= 50 ? 'High' : score >= 30 ? 'Medium' : 'Low';
  const actions = [];
  if (overdue.length) actions.push(`Re-baseline or descope ${overdue.slice(0, 3).map((issue) => issue.key).join(', ')} before the release decision.`);
  if (blocked.length) actions.push(`Resolve the ${blocked.length} blocked item${blocked.length === 1 ? '' : 's'}, starting with ${blocked[0].key} (${blocked[0].status}).`);
  if (dependencyExposed.length) actions.push(`Confirm an owner and checkpoint for dependency chains affecting ${downstream.size} downstream item${downstream.size === 1 ? '' : 's'}.`);
  if (unassigned.length) actions.push(`Assign owners to ${unassigned.slice(0, 3).map((issue) => issue.key).join(', ')}.`);
  if (!actions.length) actions.push('Keep the current plan; re-run ContextFlow before the release decision to confirm nothing changed.');
  if (forecastWeeks !== null && scheduleTarget && gapDays > 0) actions.push(`Close the ${gapDays}-day forecast gap or move the target date from ${formatDateKey(scheduleTarget)}.`);
  return {
    releaseName: releaseName || 'All scoped work',
    targetDate: scheduleTarget,
    generatedAt: now.toISOString(),
    scope: {
      total: scoped.length,
      open: open.length,
      done: done.length,
      overdue: overdue.length,
      blocked: blocked.length,
      unassigned: unassigned.length,
      highPriority: high.length,
      downstreamExposed: downstream.size
    },
    score,
    level,
    factors,
    confidence: done.length >= 5 && scoped.length >= 10 ? 'medium' : 'low',
    forecast: {
      available: forecastWeeks !== null,
      throughputPerWeek: round(throughput, 1),
      weeksRemaining: forecastWeeks === null ? null : round(forecastWeeks, 1),
      date: forecastDate,
      range: forecastWeeks === null ? null : {
        earliest: new Date(now.getTime() + forecastWeeks * 0.75 * 7 * MS_DAY).toISOString().slice(0, 10),
        latest: new Date(now.getTime() + forecastWeeks * 1.35 * 7 * MS_DAY).toISOString().slice(0, 10)
      },
      gapDays,
      note: 'Forecast is an estimate based on issues completed in the last 28 days. It assumes throughput stays constant and is not a commitment.'
    },
    evidence: [
      `${open.length} of ${scoped.length} scoped items remain open.`,
      `${overdue.length} are overdue; ${blocked.length} have a blocker signal; ${unassigned.length} are unassigned.`,
      `${downstream.size} downstream item${downstream.size === 1 ? '' : 's'} are reachable from current blocking links.`,
      throughput > 0 ? `${round(throughput, 1)} issues/week completed across the last 28 days.` : 'No completed issues in the last 28 days, so no throughput forecast is available.'
    ],
    actions,
    topRisks: [...overdue, ...blocked.filter((issue) => !overdue.includes(issue))].slice(0, 8).map((issue) => ({
      key: issue.key,
      summary: issue.summary,
      status: issue.status,
      priority: issue.priority,
      dueDate: issue.dueDate,
      overdueDays: issue.overdueDays,
      blocked: issue.isBlocked,
      url: issue.url || null
    }))
  };
}

export function buildSnapshot({
  project,
  issues,
  projects = [],
  sprint = null,
  versionMeta = [],
  source = 'jira',
  site = null,
  fields = {},
  warnings = [],
  scope,
  truncated = false,
  now = new Date(),
  pins = {},
  confluence = { status: 'unknown' }
}) {
  const safeIssues = issues.map((issue) => ({
    ...issue,
    assignee: issue.assignee ? { ...issue.assignee, initials: issue.assignee.initials || initials(issue.assignee.name) } : null,
    labels: issue.labels || [],
    components: issue.components || [],
    fixVersions: issue.fixVersions || [],
    storyPoints: issue.storyPoints === undefined ? null : issue.storyPoints
  }));
  const signals = detectSignals(safeIssues, { sprint, now });
  const metrics = calculateMetrics(safeIssues, signals, { truncated, scope, now });
  const workload = buildWorkload(safeIssues, signals);
  metrics.workloadBalance = workload.balanceScore;
  metrics.workloadSummary = workload.rows.length
    ? `${workload.rows.length} assignee bucket${workload.rows.length === 1 ? '' : 's'}; highest share of open work is ${workload.focusShare}%.`
    : 'No open work is assigned.';
  metrics.workloadEvidence = `Open issue counts by assignee; average ${workload.average}, maximum ${workload.max}`;
  const sprintSummary = summarizeSprint(sprint, safeIssues, now);
  const health = calculateHealth(metrics, safeIssues, sprintSummary);
  const releases = buildReleases(safeIssues, versionMeta);
  const releaseRisk = analyzeRelease({ issues: safeIssues, releaseName: releases[0]?.name || null, targetDate: releases[0]?.dueDate || null, now, sprint: sprintSummary });
  const overdue = safeIssues.filter((issue) => !issue.done && issue.overdueDays > 0)
    .sort((a, b) => b.overdueDays - a.overdueDays)
    .map((issue) => ({
      key: issue.key,
      summary: issue.summary,
      status: issue.status,
      priority: issue.priority,
      assignee: issue.assignee,
      dueDate: issue.dueDate,
      overdueDays: issue.overdueDays,
      blocked: issue.isBlocked,
      url: issue.url || null
    }));
  return {
    meta: {
      source,
      isDemo: source === 'demo',
      generatedAt: now.toISOString(),
      scope: metrics.scope,
      truncated,
      site,
      fields,
      warnings,
      confluence,
      disclaimer: source === 'demo'
        ? 'DEMO WORKSPACE: every issue, person and document below is synthetic sample data. It is not connected to your Atlassian site.'
        : 'Live Atlassian data visible to the signed-in user. Health scores and forecasts are estimates; counts and issue fields are verified from Jira.'
    },
    project,
    projects,
    issues: safeIssues,
    metrics,
    health,
    signals,
    blockers: signals.filter((signal) => signal.kind === 'blocked'),
    overdue,
    workload,
    sprint: sprintSummary,
    releases,
    releaseRisk,
    pins,
    attention: signals.slice(0, 6)
  };
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'what', 'which', 'who', 'why', 'how', 'is', 'are', 'do', 'does', 'of', 'in', 'on', 'to', 'our', 'we', 'i', 'a', 'an', 'should', 'next', 'me', 'tell', 'about', 'show', 'project', 'please', 'can', 'you', 'status']);

export function extractSearchTerms(question) {
  return String(question || '')
    .replace(/[A-Z][A-Z0-9]+-\d+/g, ' ')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word.toLowerCase()))
    .slice(0, 8)
    .join(' ');
}

export function answerQuestion({ question, snapshot, pages = [], confluenceStatus = 'unknown' }) {
  const text = String(question || '').trim();
  const lower = text.toLowerCase();
  const issueMatch = text.match(/\b([A-Z][A-Z0-9]+-\d+)\b/);
  const citation = (issues = [], docs = []) => ({
    issues: issues.filter(Boolean).slice(0, 6).map((issue) => ({ key: issue.key, summary: issue.summary, status: issue.status, url: issue.url || null })),
    pages: docs.slice(0, 5).map((page) => ({ id: page.id, title: page.title, space: page.space, url: page.url || null }))
  });
  const issueByKey = (key) => snapshot.issues.find((issue) => issue.key === key);

  if (issueMatch) {
    const issue = issueByKey(issueMatch[1]);
    if (!issue) {
      return {
        kind: 'issue-not-found',
        headline: `${issueMatch[1]} is not in the analysis scope`,
        answer: `I cannot see ${issueMatch[1]} in the ${snapshot.meta.scope.toLowerCase()} for ${snapshot.project.key}. It may be closed, outside the project, or hidden by your permissions. I will not guess about it.`,
        citations: citation(),
        facts: ['No matching issue key returned by Jira.'],
        estimates: []
      };
    }
    const signal = snapshot.signals.find((item) => item.key === issue.key);
    const blockers = issue.links.blockedBy.filter((link) => !issueByKey(link.key)?.done).map((link) => link.key);
    const downstream = signal?.downstream.map((item) => item.key) || [];
    return {
      kind: 'issue',
      headline: `${issue.key} · ${issue.summary}`,
      answer: [
        `${issue.key} is ${issue.status} with ${issue.priority} priority, assigned to ${issue.assignee?.name || 'no one'}.`,
        issue.overdueDays > 0 ? `It is ${issue.overdueDays} days past due (${formatDateKey(issue.dueDate)}).` : issue.dueDate ? `It is due ${formatDateKey(issue.dueDate)}.` : 'It has no due date.',
        blockers.length ? `Verified dependency: it is blocked by ${blockers.join(', ')}.` : 'No unresolved “blocked by” link was found.',
        downstream.length ? `Resolution affects ${downstream.length} downstream item${downstream.length === 1 ? '' : 's'}: ${downstream.slice(0, 6).join(', ')}.` : 'No downstream blocking links were found.'
      ].join(' '),
      citations: citation([issue, ...blockers.map(issueByKey)]),
      facts: [
        `Jira status: ${issue.status}`,
        `Priority: ${issue.priority}`,
        `Due date: ${issue.dueDate || 'not set'}`,
        blockers.length ? `Blocked by: ${blockers.join(', ')}` : 'No unresolved blocker links'
      ],
      estimates: signal ? [`Signal severity: ${signal.severity} (heuristic)`] : []
    };
  }

  if (/block|imped|stuck|waiting|depend/.test(lower)) {
    const top = snapshot.signals.filter((signal) => signal.kind === 'blocked').slice(0, 5);
    if (!top.length) {
      return {
        kind: 'blockers',
        headline: 'No blocker signals detected in the current scope',
        answer: `I found no unresolved “blocked by” links, blocked statuses, blocker labels or flagged issues in ${snapshot.project.key}. This does not prove work is unblocked outside the analysis scope.`,
        citations: citation(),
        facts: [`${snapshot.metrics.open} open issues checked.`],
        estimates: []
      };
    }
    return {
      kind: 'blockers',
      headline: `${top.length} blocker signal${top.length === 1 ? '' : 's'} need attention`,
      answer: top.map((signal) => `${signal.key} (${signal.status}, ${signal.priority}) is ${signal.reasons[0]?.label.toLowerCase()}. ${signal.downstreamCount ? `It can affect ${signal.downstreamCount} downstream item${signal.downstreamCount === 1 ? '' : 's'}.` : 'No downstream links were found.'}`).join(' '),
      citations: citation(top.map((signal) => issueByKey(signal.key)), []),
      facts: top.map((signal) => `${signal.key}: ${signal.reasons.map((reason) => reason.label).join('; ')}`),
      estimates: top.map((signal) => `${signal.key} severity: ${signal.severity} (heuristic)`)
    };
  }

  if (/release|ship|ready|readiness|launch|deadline/.test(lower)) {
    const risk = snapshot.releaseRisk;
    return {
      kind: 'release',
      headline: `${risk.releaseName}: ${risk.level} risk (${risk.score}/100 estimate)`,
      answer: `${risk.scope.open} of ${risk.scope.total} scoped items are open; ${risk.scope.overdue} are overdue and ${risk.scope.blocked} have blocker signals. ${risk.forecast.available ? `At recent throughput, the remaining work is ${risk.forecast.weeksRemaining} weeks (${formatDateKey(risk.forecast.date)}).` : 'There is not enough recent completed work to forecast.'} ${risk.actions[0]}`,
      citations: citation(risk.topRisks.map((item) => issueByKey(item.key))),
      facts: risk.evidence,
      estimates: [`Risk score ${risk.score}/100 and ${risk.level.toLowerCase()} level are heuristic estimates.`, risk.forecast.note]
    };
  }

  if (/document|confluence|page|decision|adr|requirement|spec|runbook|policy|context/.test(lower)) {
    if (pages.length) {
      return {
        kind: 'documents',
        headline: `${pages.length} relevant Confluence page${pages.length === 1 ? '' : 's'} found`,
        answer: pages.slice(0, 5).map((page) => `${page.title} (${page.space || 'Unknown space'}) — ${page.excerpt || 'No excerpt.'}`).join(' '),
        citations: citation([], pages),
        facts: pages.slice(0, 5).map((page) => `${page.title}${page.space ? ` · ${page.space}` : ''}`),
        estimates: [],
        note: confluenceStatus === 'unavailable'
          ? 'Confluence is not connected for this installation; these are demo pages.' : 'Search matches are keyword-based, not semantic relevance scores.'
      };
    }
    const terms = extractSearchTerms(text);
    return {
      kind: 'documents-empty',
      headline: 'No matching documentation returned',
      answer: terms
        ? `I searched Confluence for “${terms}” but received no visible pages. Try a shorter phrase, a page title, or confirm that Confluence is connected and you can view the space.`
        : 'Tell me the topic you want to find, for example “SSO decision” or “release checklist”, and I will search Confluence.',
      citations: citation(),
      facts: confluenceStatus === 'unavailable' ? ['Confluence is not connected for this installation.'] : [],
      estimates: [],
      note: confluenceStatus === 'unavailable' ? 'Connect Confluence to the app, then retry.' : undefined
    };
  }

  if (/workload|assigned|assignee|who|capacity|overload|balance/.test(lower)) {
    const rows = snapshot.workload.rows.filter((row) => row.name !== 'Unassigned').slice(0, 5);
    return {
      kind: 'workload',
      headline: rows.length ? `${rows[0].name} currently holds the largest share of open work` : 'No assigned open work',
      answer: rows.length
        ? rows.map((row) => `${row.name}: ${row.total} open, ${row.overdue} overdue, ${row.blocked} blocked (${row.share}% of open work).`).join(' ')
        : `${snapshot.metrics.unassigned} open issues are unassigned.`,
      citations: citation(rows.flatMap((row) => row.signals.slice(0, 2).map((signal) => issueByKey(signal.key)))),
      facts: rows.map((row) => `${row.name}: ${row.total} open; ${row.overdue} overdue`),
      estimates: ['Balanced/overloaded labels are based on open issue counts, not capacity or working hours.']
    };
  }

  if (/sprint/.test(lower)) {
    const sprint = snapshot.sprint;
    if (!sprint?.available) {
      return { kind: 'sprint', headline: 'No usable active sprint data', answer: sprint?.reason || 'No active sprint was found.', citations: citation(), facts: [], estimates: [] };
    }
    return {
      kind: 'sprint',
      headline: `${sprint.name}: ${sprint.status.replace('-', ' ')}`,
      answer: `${sprint.done} of ${sprint.total} sprint issues are complete (${sprint.completion}%), while ${sprint.timeProgress}% of the sprint has elapsed. ${sprint.blocked} are blocked and ${sprint.overdue} are overdue.`,
      citations: citation(snapshot.signals.filter((signal) => signal.sprint?.id === sprint.id).slice(0, 4).map((signal) => issueByKey(signal.key))),
      facts: [`Sprint dates: ${formatDateKey(sprint.startDate)} to ${formatDateKey(sprint.endDate)}`, `${sprint.daysRemaining} days remain.`],
      estimates: [`Pace delta: ${sprint.paceDelta >= 0 ? '+' : ''}${sprint.paceDelta} percentage points (completion minus elapsed time).`]
    };
  }

  if (/overdue|late|delay|deadline|behind/.test(lower)) {
    const items = snapshot.overdue.slice(0, 6);
    return {
      kind: 'overdue',
      headline: items.length ? `${snapshot.metrics.overdue} overdue open issue${snapshot.metrics.overdue === 1 ? '' : 's'}` : 'No overdue open issues found',
      answer: items.length
        ? items.map((item) => `${item.key} is ${item.overdueDays} days overdue (${item.status}, ${item.assignee?.name || 'unassigned'})${item.blocked ? ' and blocked' : ''}.`).join(' ')
        : `No open issue in ${snapshot.project.key} has a due date in the past.`,
      citations: citation(items.map((item) => issueByKey(item.key))),
      facts: items.map((item) => `${item.key}: due ${formatDateKey(item.dueDate)}, ${item.overdueDays} days overdue`),
      estimates: []
    };
  }

  if (/health|progress|status|doing|summary|overview|how is/.test(lower)) {
    return {
      kind: 'health',
      headline: `${snapshot.project.name} is ${snapshot.health.category} — ${snapshot.health.score}/100 (estimate)`,
      answer: `${snapshot.metrics.done} of ${snapshot.metrics.total} scoped issues are complete. ${snapshot.metrics.overdue} are overdue, ${snapshot.metrics.blocked} are blocked and ${snapshot.metrics.unassigned} are unassigned. The strongest negative signal is ${[...snapshot.health.factors].sort((a, b) => a.score - b.score)[0]?.label.toLowerCase() || 'not available'}.`,
      citations: citation(snapshot.attention.map((signal) => issueByKey(signal.key))),
      facts: snapshot.health.facts,
      estimates: [`Health score ${snapshot.health.score}/100, confidence ${snapshot.health.confidence}.`, snapshot.health.note]
    };
  }

  return {
    kind: 'fallback',
    headline: 'I can answer from the data ContextFlow has verified',
    answer: `Ask about project health, blockers, overdue work, sprint pace, workload, release risk or Confluence documentation for ${snapshot.project.key}. I only use Jira and Confluence records returned by the API; when data is missing I say so.`,
    citations: citation(),
    facts: [`${snapshot.metrics.total} issues and ${snapshot.metrics.blocked} blocker signals currently in scope.`],
    estimates: [],
    suggestions: ['Which blockers need attention?', 'Is the next release at risk?', 'Show overdue work', 'What documentation covers SSO?']
  };
}

function reportHeader(snapshot, title) {
  return [
    `# ${title}`,
    '',
    `**Project:** ${snapshot.project.name} (${snapshot.project.key})`,
    `**Generated:** ${new Date(snapshot.meta.generatedAt).toUTCString()}`,
    `**Source:** ${snapshot.meta.isDemo ? 'DEMO DATA — synthetic workspace, not connected to an Atlassian site' : 'Live Jira and Confluence data visible to the signed-in user'}`,
    `**Scope:** ${snapshot.meta.scope}`,
    '',
    '> ContextFlow separates verified facts from estimates. Counts and issue fields are read from Jira. Health, severity and forecasts are transparent heuristics.'
  ].join('\n');
}

function reportFooter(snapshot) {
  return [
    '',
    '---',
    '',
    '### Data limitations',
    ...snapshot.meta.warnings.map((warning) => `- ${warning}`),
    `- ${snapshot.meta.truncated ? 'The issue result cap was reached; later issues may be missing.' : 'All issues in the requested scope were retrieved.'}`,
    `- ${snapshot.metrics.dueDateCoverage}% of issues have due dates; schedule estimates are weaker where dates are missing.`,
    '- ContextFlow Health and release-risk scores are decision-support estimates, not guarantees.',
    '',
    'Generated by ContextFlow · Atlassian Forge · Uses the signed-in user’s permissions'
  ].join('\n');
}

export function generateReport({ type, snapshot, pins = {} }) {
  const health = snapshot.health;
  const risk = snapshot.releaseRisk;
  const commonFacts = [
    `- ${snapshot.metrics.total} issues in scope: ${snapshot.metrics.open} open, ${snapshot.metrics.done} complete (${snapshot.metrics.completionRate}%).`,
    `- ${snapshot.metrics.overdue} overdue, ${snapshot.metrics.blocked} blocked, ${snapshot.metrics.unassigned} unassigned.`,
    `- Due-date coverage: ${snapshot.metrics.dueDateCoverage}%; assignee coverage: ${snapshot.metrics.assigneeCoverage}%.`
  ];
  let title;
  let body;
  if (type === 'blocker') {
    title = 'Blocker and delay report';
    body = [
      '## What is blocked or delayed',
      snapshot.signals.length
        ? ['| Issue | Status | Severity | Cause | Downstream |', '| --- | --- | --- | --- | --- |',
            ...snapshot.signals.slice(0, 20).map((signal) => `| ${signal.key} | ${signal.status} | ${signal.severity} (estimate) | ${signal.reasons.map((reason) => reason.label).join('; ')} | ${signal.downstreamCount} |`)].join('\n')
        : 'No blocked or overdue issues were detected in the current scope.',
      '',
      '## Verified causes and impact',
      ...snapshot.signals.slice(0, 10).flatMap((signal) => [
        `### ${signal.key} — ${signal.summary}`,
        ...signal.reasons.map((reason) => `- **${reason.kind === 'verified' ? 'Verified' : 'Heuristic'}:** ${reason.label}. ${reason.evidence}`),
        signal.downstream.length ? `- **Affected downstream work:** ${signal.downstream.map((item) => `${item.key} (${item.status})`).join(', ')}` : '- No downstream links were found.',
        ''
      ]),
      '## Suggested next actions',
      ...snapshot.signals.slice(0, 8).map((signal) => `- ${signal.key}: ${signal.kind === 'blocked' ? 'resolve or escalate the blocking dependency, confirm an owner and set a checkpoint' : `re-baseline the date or descope; it is ${signal.overdueDays} days overdue`}.`),
      '',
      '## Verified context counts',
      ...commonFacts
    ].join('\n');
  } else if (type === 'release') {
    title = 'Release readiness report';
    body = [
      `## Recommendation: ${risk.level} risk (${risk.score}/100 estimate)`,
      '',
      `**Scope:** ${risk.releaseName}${risk.targetDate ? ` · target ${formatDateKey(risk.targetDate)}` : ' · no target date supplied'}`,
      '',
      '### Verified scope facts',
      `- ${risk.scope.open} open of ${risk.scope.total} scoped issues.`,
      `- ${risk.scope.overdue} overdue, ${risk.scope.blocked} blocked, ${risk.scope.unassigned} unassigned.`,
      `- ${risk.scope.downstreamExposed} downstream issues reachable from blocking links.`,
      '',
      '### Risk factors (estimates)',
      ...risk.factors.map((factor) => `- **${factor.label}** — ${factor.score}/100, weight ${factor.weight}%. ${factor.evidence}`),
      '',
      '### Throughput forecast (estimate)',
      risk.forecast.available
        ? `- ${risk.forecast.throughputPerWeek} issues/week based on the last 28 days.\n- About ${risk.forecast.weeksRemaining} weeks remain; point estimate ${formatDateKey(risk.forecast.date)} (range ${formatDateKey(risk.forecast.range.earliest)} to ${formatDateKey(risk.forecast.range.latest)}).\n- ${risk.forecast.gapDays === null ? 'No target date supplied, so no schedule gap is calculated.' : risk.forecast.gapDays > 0 ? `Forecast is ${risk.forecast.gapDays} days later than the target.` : `Forecast is ${Math.abs(risk.forecast.gapDays)} days earlier than the target.`}`
        : '- Not enough completed issues in the last 28 days to calculate throughput.',
      '',
      '### Top risks',
      risk.topRisks.length ? risk.topRisks.map((item) => `- ${item.key} — ${item.summary} (${item.status}${item.overdueDays ? `, ${item.overdueDays}d overdue` : ''})`).join('\n') : '- None identified.',
      '',
      '### Recommended actions',
      ...risk.actions.map((action) => `- ${action}`),
      '',
      '### Data quality',
      ...commonFacts
    ].join('\n');
  } else if (type === 'team') {
    title = 'Team update';
    body = [
      '## Snapshot',
      `- Health: **${health.category}** (${health.score}/100 estimate, ${health.confidence} confidence).`,
      `- Sprint: ${snapshot.sprint.available ? `**${snapshot.sprint.name}** — ${snapshot.sprint.done}/${snapshot.sprint.total} complete (${snapshot.sprint.completion}%), ${snapshot.sprint.daysRemaining} days remain.` : snapshot.sprint.reason}`,
      `- Release: **${risk.level}** risk for ${risk.releaseName}.`,
      '',
      '## Work completed in the last 28 days',
      `${snapshot.metrics.doneLast28} issues completed (${snapshot.metrics.throughputPerWeek}/week).`,
      '',
      '## Work in flight',
      `${snapshot.metrics.inProgress} in progress, ${snapshot.metrics.todo} not started, ${snapshot.metrics.blocked} blocked, ${snapshot.metrics.overdue} overdue.`,
      '',
      '## Blockers and decisions needed',
      ...(snapshot.signals.slice(0, 6).map((signal) => `- **${signal.key}** — ${signal.reasons[0]?.label || 'Needs attention'}; ${signal.assignee?.name || 'unassigned'}. ${signal.downstreamCount ? `${signal.downstreamCount} downstream item(s) affected.` : ''}`)),
      '',
      '## Workload',
      ...snapshot.workload.rows.slice(0, 6).map((row) => `- ${row.name}: ${row.total} open, ${row.overdue} overdue, ${row.blocked} blocked.`),
      '',
      '## Next steps',
      ...risk.actions.slice(0, 4).map((action) => `- ${action}`)
    ].join('\n');
  } else {
    title = 'Project health report';
    body = [
      `## Health: ${health.category} — ${health.score}/100 (estimate)`,
      `Confidence: ${health.confidence}. ${health.note}`,
      '',
      '### Verified facts',
      ...health.facts.map((fact) => `- ${fact}`),
      '',
      '### Health factors (transparent estimates)',
      ...health.factors.map((item) => `- **${item.label}** — ${item.score}/100, weight ${item.weight}%. ${item.summary}`),
      '',
      '### Attention queue',
      snapshot.attention.length
        ? snapshot.attention.map((signal) => `- **${signal.key}** (${signal.severity}) — ${signal.reasons.map((reason) => reason.label).join('; ')}${signal.downstreamCount ? `; affects ${signal.downstreamCount} downstream item(s)` : ''}.`).join('\n')
        : '- No blocked or overdue issues in scope.',
      '',
      '### Sprint',
      snapshot.sprint.available
        ? `${snapshot.sprint.name}: ${snapshot.sprint.completion}% complete, ${snapshot.sprint.timeProgress}% elapsed, ${snapshot.sprint.blocked} blocked, ${snapshot.sprint.overdue} overdue.`
        : snapshot.sprint.reason,
      '',
      '### Release outlook',
      `${risk.releaseName}: ${risk.level} risk (${risk.score}/100 estimate). ${risk.forecast.available ? `Throughput forecast: ${risk.forecast.weeksRemaining} weeks (${formatDateKey(risk.forecast.date)}).` : 'No throughput forecast available.'}`,
      '',
      '### Suggested decisions',
      ...risk.actions.map((action) => `- ${action}`),
      '',
      '### Team workload (open issue counts)',
      ...snapshot.workload.rows.slice(0, 8).map((row) => `- ${row.name}: ${row.total} open (${row.share}%), ${row.overdue} overdue.`)
    ].join('\n');
  }
  const pinned = Object.values(pins || {}).flat();
  const contextLines = pinned.length
    ? ['', '## Linked Confluence context', ...pinned.slice(0, 10).map((pin) => `- ${pin.title}${pin.space ? ` (${pin.space})` : ''}`)]
    : [];
  return {
    type,
    title,
    projectKey: snapshot.project.key,
    generatedAt: new Date().toISOString(),
    markdown: [reportHeader(snapshot, title), '', body, ...contextLines, reportFooter(snapshot)].join('\n')
  };
}
