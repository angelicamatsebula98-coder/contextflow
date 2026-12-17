import { describe, expect, it } from 'vitest';
import { createDemoDataset, searchDemoPages } from '../src/shared/demo.js';

const NOW = new Date('2026-06-15T12:00:00.000Z');

describe('demo dataset', () => {
  it('is deterministic for a fixed date and clearly synthetic', () => {
    const first = createDemoDataset(NOW);
    const second = createDemoDataset(NOW);
    expect(first.issues.map((issue) => issue.key)).toEqual(second.issues.map((issue) => issue.key));
    expect(first.project.key).toBe('ORBIT');
    expect(first.warnings[0]).toMatch(/synthetic/i);
    expect(first.issues.length).toBeGreaterThanOrEqual(30);
  });

  it('uses unique issue keys and complete required fields', () => {
    const { issues } = createDemoDataset(NOW);
    const keys = issues.map((issue) => issue.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const issue of issues) {
      expect(issue.key).toMatch(/^ORBIT-\d+$/);
      expect(issue.summary.length).toBeGreaterThan(0);
      expect(issue.status.length).toBeGreaterThan(0);
      expect(issue.links).toBeTruthy();
      expect(Array.isArray(issue.labels)).toBe(true);
      expect(Array.isArray(issue.fixVersions)).toBe(true);
    }
  });

  it('keeps blocking links symmetric', () => {
    const { issues } = createDemoDataset(NOW);
    const byKey = new Map(issues.map((issue) => [issue.key, issue]));
    for (const issue of issues) {
      for (const target of issue.links.blocks) {
        const linked = byKey.get(target.key);
        expect(linked, `${issue.key} blocks ${target.key}`).toBeTruthy();
        expect(linked.links.blockedBy.map((item) => item.key)).toContain(issue.key);
      }
    }
  });

  it('anchors dates relative to the supplied now value', () => {
    const { issues, sprint } = createDemoDataset(NOW);
    const overdue = issues.filter((issue) => issue.dueDate && Date.parse(`${issue.dueDate}T00:00:00Z`) < NOW.getTime());
    expect(overdue.length).toBeGreaterThan(0);
    expect(sprint.startDate).toBe('2026-06-09');
    expect(sprint.endDate).toBe('2026-06-23');
  });

  it('searches synthetic pages by keyword and ranks title matches first', () => {
    const results = searchDemoPages('SSO decision', NOW);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((page) => page.isDemo)).toBe(true);
    expect(results[0].title.toLowerCase()).toContain('sso');
    expect(results[0].url).toBeNull();
  });

  it('returns all demo pages for an empty query', () => {
    expect(searchDemoPages('', NOW)).toHaveLength(10);
  });
});
