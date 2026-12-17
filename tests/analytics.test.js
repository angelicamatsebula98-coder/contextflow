import { describe, expect, it } from 'vitest';
import { createDemoDataset, searchDemoPages } from '../src/shared/demo.js';
import {
  analyzeRelease,
  answerQuestion,
  buildSnapshot,
  calculateHealth,
  clamp,
  dateOnly,
  daysBetween,
  detectSignals,
  extractSearchTerms,
  generateReport,
  isDoneStatus,
  priorityRank,
  todayKey
} from '../src/shared/analytics.js';

const NOW = new Date('2026-06-15T12:00:00.000Z');

function demoSnapshot() {
  const dataset = createDemoDataset(NOW);
  return {
    dataset,
    snapshot: buildSnapshot({
      project: dataset.project,
      projects: dataset.projects,
      issues: dataset.issues,
      sprint: dataset.sprint,
      versionMeta: dataset.versionMeta,
      source: 'demo',
      warnings: dataset.warnings,
      scope: dataset.scope,
      now: NOW,
      confluence: { status: 'demo' }
    })
  };
}

describe('date and value helpers', () => {
  it('normalises dates and rejects non-dates', () => {
    expect(dateOnly('2026-06-15T10:00:00Z')).toBe('2026-06-15');
    expect(dateOnly('not a date')).toBeNull();
    expect(daysBetween('2026-06-10', '2026-06-15')).toBe(5);
    expect(daysBetween(null, '2026-06-15')).toBeNull();
    expect(todayKey(NOW)).toBe('2026-06-15');
  });

  it('clamps out-of-range values safely', () => {
    expect(clamp(140)).toBe(100);
    expect(clamp(-5)).toBe(0);
    expect(clamp(Number.NaN)).toBe(0);
  });

  it('recognises done statuses and priority order', () => {
    expect(isDoneStatus('Anything', 'done')).toBe(true);
    expect(isDoneStatus('Resolved')).toBe(true);
    expect(isDoneStatus('In Progress')).toBe(false);
    expect(priorityRank('Highest')).toBe(5);
    expect(priorityRank('High')).toBe(4);
    expect(priorityRank('Unknown')).toBe(0);
  });
});

describe('signal detection', () => {
  it('finds the demo blocker with every verified cause', () => {
    const { dataset } = demoSnapshot();
    const signals = detectSignals(dataset.issues, { sprint: dataset.sprint, now: NOW });
    const blocker = signals.find((signal) => signal.key === 'ORBIT-101');
    expect(blocker).toBeTruthy();
    expect(blocker.kind).toBe('blocked');
    expect(blocker.reasons.map((reason) => reason.code)).toEqual(
      expect.arrayContaining(['status', 'label', 'flagged', 'blocked-by-ORBIT-96'])
    );
    expect(blocker.downstream.map((item) => item.key)).toEqual(
      expect.arrayContaining(['ORBIT-104', 'ORBIT-108', 'ORBIT-111'])
    );
    expect(blocker.severity).toBe('critical');
  });

  it('propagates a blocking link from the linked issue perspective', () => {
    const { dataset } = demoSnapshot();
    const signals = detectSignals(dataset.issues, { sprint: dataset.sprint, now: NOW });
    const downstream = signals.find((signal) => signal.key === 'ORBIT-96');
    expect(downstream.downstream.map((item) => item.key)).toContain('ORBIT-101');
  });

  it('never marks done issues as blocked, even when their old status text says blocked', () => {
    const issues = [{
      key: 'TEST-1', summary: 'Closed blocker', status: 'Blocked', statusCategory: 'Done',
      priority: 'High', dueDate: null, labels: ['blocked'], flagged: true,
      links: { blocks: [], blockedBy: [], relates: [] }
    }];
    const signals = detectSignals(issues, { now: NOW });
    expect(signals).toHaveLength(0);
  });
});

describe('snapshot assembly', () => {
  it('separates verified counts from labelled estimates', () => {
    const { snapshot, dataset } = demoSnapshot();
    expect(snapshot.meta.source).toBe('demo');
    expect(snapshot.meta.isDemo).toBe(true);
    expect(snapshot.meta.disclaimer).toMatch(/DEMO WORKSPACE/);
    expect(snapshot.metrics.total).toBe(dataset.issues.length);
    expect(snapshot.metrics.open + snapshot.metrics.done).toBe(snapshot.metrics.total);
    expect(snapshot.metrics.blocked).toBeLessThanOrEqual(snapshot.metrics.open);
    expect(snapshot.health.score).toBeGreaterThanOrEqual(0);
    expect(snapshot.health.score).toBeLessThanOrEqual(100);
    expect(snapshot.health.factors.length).toBeGreaterThan(0);
    expect(snapshot.health.factors.every((factor) => factor.kind === 'estimate')).toBe(true);
    expect(snapshot.health.note).toMatch(/estimate/i);
    expect(snapshot.attention.length).toBeLessThanOrEqual(6);
  });

  it('sorts overdue work by days overdue', () => {
    const { snapshot } = demoSnapshot();
    const days = snapshot.overdue.map((issue) => issue.overdueDays);
    expect(days).toEqual([...days].sort((a, b) => b - a));
  });

  it('returns a no-data health estimate instead of inventing one', () => {
    const health = calculateHealth({ total: 0, open: 0, done: 0 }, [], { available: false });
    expect(health.category).toBe('No data');
    expect(health.score).toBe(0);
    expect(health.confidence).toBe('none');
    expect(health.factors).toHaveLength(0);
  });

  it('does not saturate the blocker factor when the blocked rate is a percentage', () => {
    const issues = Array.from({ length: 40 }, (_, index) => ({ key: `TEST-${index + 1}` }));
    const metrics = {
      total: 40, open: 20, done: 20, completionRate: 50, overdue: 0, overdueRate: 0,
      dueSoon: 0, dueDateCoverage: 100, blockedRate: 0, blocked: 0, delayed: 0
    };
    const blockerScore = (overrides) => calculateHealth({ ...metrics, ...overrides }, issues, { available: false })
      .factors.find((factor) => factor.key === 'blockers').score;

    expect(blockerScore({})).toBe(100);
    expect(blockerScore({ blockedRate: 10, blocked: 2 })).toBeGreaterThan(0);
    expect(blockerScore({ blockedRate: 40, blocked: 8 })).toBeLessThan(blockerScore({ blockedRate: 10, blocked: 2 }));
    expect(blockerScore({ blockedRate: 40, blocked: 8 })).toBe(0);
  });
});

describe('release analysis', () => {
  it('produces a full assessment for the demo release', () => {
    const { snapshot } = demoSnapshot();
    const risk = analyzeRelease({
      issues: snapshot.issues,
      releaseName: '2.4',
      targetDate: snapshot.releases[0].dueDate,
      sprint: snapshot.sprint,
      now: NOW
    });
    expect(risk.scope.total).toBeGreaterThan(0);
    expect(risk.score).toBeGreaterThanOrEqual(0);
    expect(risk.score).toBeLessThanOrEqual(100);
    expect(['Low', 'Medium', 'High', 'Critical']).toContain(risk.level);
    expect(risk.factors).toHaveLength(5);
    expect(risk.factors.every((factor) => factor.evidence.length > 0)).toBe(true);
    expect(risk.forecast.available).toBe(true);
    expect(risk.forecast.range.earliest < risk.forecast.range.latest).toBe(true);
    expect(risk.evidence.length).toBeGreaterThan(0);
    expect(risk.actions.length).toBeGreaterThan(0);
  });

  it('does not invent a forecast when there is no recent throughput', () => {
    const issues = [{
      key: 'TEST-1', summary: 'Open item', status: 'To Do', statusCategory: 'To Do',
      priority: 'High', dueDate: null, labels: [], flagged: false, done: false,
      overdueDays: 0, links: { blocks: [], blockedBy: [], relates: [] }, resolutionDate: null, fixVersions: []
    }];
    const risk = analyzeRelease({ issues, now: NOW });
    expect(risk.forecast.available).toBe(false);
    expect(risk.forecast.date).toBeNull();
    expect(risk.forecast.range).toBeNull();
    expect(risk.evidence.some((line) => line.includes('No completed issues'))).toBe(true);
  });

  it('scopes to a named fix version', () => {
    const { snapshot } = demoSnapshot();
    const all = analyzeRelease({ issues: snapshot.issues, now: NOW });
    const scoped = analyzeRelease({ issues: snapshot.issues, releaseName: '2.5', now: NOW });
    expect(scoped.scope.total).toBeLessThan(all.scope.total);
    expect(scoped.releaseName).toBe('2.5');
  });
});

describe('grounded assistant', () => {
  it('refuses to guess about an issue outside scope', () => {
    const { snapshot } = demoSnapshot();
    const answer = answerQuestion({ question: 'What is the status of ZZZZ-999?', snapshot });
    expect(answer.kind).toBe('issue-not-found');
    expect(answer.answer).toMatch(/will not guess/i);
    expect(answer.citations.issues).toHaveLength(0);
  });

  it('answers blocker questions with issue citations and separate estimates', () => {
    const { snapshot } = demoSnapshot();
    const answer = answerQuestion({ question: 'Which blockers need attention?', snapshot });
    expect(answer.kind).toBe('blockers');
    expect(answer.citations.issues.length).toBeGreaterThan(0);
    expect(answer.facts.length).toBeGreaterThan(0);
    expect(answer.estimates.every((line) => line.includes('heuristic'))).toBe(true);
  });

  it('answers release questions without claiming certainty', () => {
    const { snapshot } = demoSnapshot();
    const answer = answerQuestion({ question: 'Is the next release at risk?', snapshot });
    expect(answer.kind).toBe('release');
    expect(answer.answer).not.toMatch(/will ship|will not ship|guaranteed/i);
    expect(answer.estimates.some((line) => /heuristic/i.test(line))).toBe(true);
  });

  it('labels documentation results as keyword matches', () => {
    const { snapshot } = demoSnapshot();
    const pages = searchDemoPages('SSO', NOW);
    const answer = answerQuestion({ question: 'What documentation covers SSO?', snapshot, pages, confluenceStatus: 'connected' });
    expect(answer.kind).toBe('documents');
    expect(answer.citations.pages.length).toBeGreaterThan(0);
    expect(answer.note).toMatch(/keyword/i);
  });

  it('extracts search terms and strips issue keys', () => {
    expect(extractSearchTerms('What does ORBIT-101 say about the SSO decision?')).toBe('say SSO decision');
  });
});

describe('reports', () => {
  it('labels the source and limitations in every report type', () => {
    const { snapshot } = demoSnapshot();
    for (const type of ['health', 'blocker', 'release', 'team']) {
      const report = generateReport({ type, snapshot });
      expect(report.markdown).toMatch(/Source:\*\* DEMO DATA/);
      expect(report.markdown).toMatch(/Data limitations/);
      expect(report.markdown).toMatch(/estimate/i);
      expect(report.markdown).not.toMatch(/will definitely ship|guaranteed release/i);
      expect(report.type).toBe(type);
    }
  });

  it('includes pinned Confluence context when present', () => {
    const { snapshot } = demoSnapshot();
    const report = generateReport({
      type: 'health',
      snapshot,
      pins: { 'ORBIT-101': [{ id: 'p1', title: 'ADR-007: SSO provider', space: 'ENG' }] }
    });
    expect(report.markdown).toMatch(/Linked Confluence context/);
    expect(report.markdown).toMatch(/ADR-007/);
  });
});
