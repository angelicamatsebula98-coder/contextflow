import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = readFileSync(path.join(root, 'manifest.yml'), 'utf8');
const parsed = parse(manifest);

describe('Forge manifest', () => {
  it('is valid YAML with the expected module and resource shape', () => {
    expect(parsed).toBeTypeOf('object');
    expect(parsed.modules['jira:projectPage'][0].key).toBe('contextflow-project-page');
    expect(parsed.modules.action).toHaveLength(3);
    expect(parsed.modules['rovo:agent'][0].actions).toEqual([
      'cf-project-snapshot', 'cf-search-documents', 'cf-release-risk'
    ]);
    expect(parsed.modules.function.map((fn) => fn.key)).toEqual([
      'resolver', 'rovoProjectSnapshot', 'rovoSearchDocuments', 'rovoReleaseRisk'
    ]);
    expect(parsed.resources.map((resource) => resource.key)).toEqual(['main', 'cf-assets', 'cf-prompts']);
    expect(parsed.permissions.scopes).not.toContain('write:jira-work');
    // A registered app carries a real immutable ARI; placeholders are rejected below.
    expect(parsed.app.id).toMatch(/^ari:cloud:ecosystem::app\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it('points every function handler at a real export in src/backend/index.js', () => {
    const source = readFileSync(path.join(root, 'src', 'backend', 'index.js'), 'utf8');
    for (const fn of parsed.modules.function) {
      const [file, exportName] = fn.handler.split('.');
      expect(file).toBe('backend/index');
      expect(fn.handler).not.toMatch(/^src\//);
      expect(source).toMatch(new RegExp(`export (const|async function) ${exportName}\\b`));
    }
  });

  it('declares the Jira project page with a resolver', () => {
    expect(manifest).toMatch(/jira:projectPage:/);
    expect(parsed.modules['jira:projectPage'][0].resolver.function).toBe('resolver');
    expect(parsed.app.runtime.name).toBe('nodejs24.x');
  });

  it('declares the Rovo agent and its three actions', () => {
    expect(manifest).toMatch(/rovo:agent:/);
    expect(manifest).toMatch(/actionVerb: GET/);
    for (const action of ['cf-project-snapshot', 'cf-search-documents', 'cf-release-risk']) {
      expect(manifest).toContain(action);
    }
    expect(manifest).toContain('resource:cf-prompts;rovo-agent-prompt.md');
    expect(manifest).toContain('resource:cf-assets;contextflow-agent.svg');
  });

  it('uses least-privilege read scopes and app storage', () => {
    expect(manifest).toContain('read:jira-work');
    expect(manifest).toContain('read:jira-user');
    expect(manifest).toContain('search:confluence');
    expect(manifest).toContain('storage:app');
    expect(manifest).not.toMatch(/write:/);
    expect(manifest).not.toMatch(/read:issue:jira-software/);
  });

  it('does not ship a placeholder app id', () => {
    expect(manifest).not.toMatch(/app\/00000000-0000-0000-0000-000000000000/);
    expect(manifest).not.toMatch(/REPLACE_WITH_YOUR_FORGE_APP_ID/);
  });

  it('keeps Confluence optional so the Jira dashboard still installs', () => {
    expect(manifest).toMatch(/confluence:\s*\n\s*required: false/);
    expect(manifest).toMatch(/jira:\s*\n\s*required: true/);
  });
});
