import { asUser, assumeTrustedRoute } from '@forge/api';
import { kvs } from '@forge/kvs';
import { assertProjectKey, httpBase } from './jira.js';
import { buildCql, joinConfluenceUrl, stripHtml } from '../shared/confluence-text.js';

const RESULT_LIMIT = 12;

export { buildCql, stripHtml } from '../shared/confluence-text.js';

export class ConfluenceError extends Error {
  constructor(message, status = 0, code = 'confluence_error') {
    super(message);
    this.name = 'ConfluenceError';
    this.status = status;
    this.code = code;
  }
}

function mapResult(result, base) {
  const content = result.content || {};
  return {
    id: String(content.id || result.id || ''),
    title: result.title || content.title || 'Untitled page',
    type: content.type || 'page',
    space: content.space?.key || result.resultGlobalContainer?.displayUrl?.match(/\/spaces\/([^/]+)/)?.[1] || null,
    spaceName: content.space?.name || result.resultGlobalContainer?.title || null,
    excerpt: stripHtml(result.excerpt || content.excerpt || '', 360),
    updated: result.lastModified || content.version?.when || null,
    updatedLabel: result.friendlyLastModified || null,
    url: joinConfluenceUrl(result.url, base),
    isDemo: false
  };
}

export async function searchPages({ query, siteUrl = null, limit = RESULT_LIMIT } = {}) {
  const cql = buildCql(query);
  const params = new URLSearchParams({
    cql,
    limit: String(Math.min(25, Math.max(1, limit))),
    expand: 'content.space,content.version'
  });
  const response = await asUser().requestConfluence(
    assumeTrustedRoute(`/wiki/rest/api/search?${params.toString()}`),
    { headers: { Accept: 'application/json' } }
  );
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      message = body?.message || message;
    } catch {
      // keep the status message
    }
    throw new ConfluenceError(message, response.status, response.status === 401 || response.status === 403 ? 'permission_denied' : 'confluence_api_error');
  }
  const data = await response.json();
  const origin = httpBase(siteUrl);
  const base = data._links?.base || (origin ? `${origin}/wiki` : null);
  return {
    query: String(query || '').trim(),
    cql,
    total: data.totalSize ?? data.size ?? (data.results || []).length,
    pages: (data.results || []).map((result) => mapResult(result, base)).filter((page) => page.id)
  };
}

export async function checkConfluence() {
  try {
    // Use the search endpoint itself as the health check: it only needs the
    // `search:confluence` scope and proves the app can actually search.
    const params = new URLSearchParams({
      cql: 'type=page ORDER BY lastmodified DESC',
      limit: '1'
    });
    const response = await asUser().requestConfluence(
      assumeTrustedRoute(`/wiki/rest/api/search?${params.toString()}`),
      { headers: { Accept: 'application/json' } }
    );
    if (response.ok) {
      return { status: 'connected', message: 'Confluence is connected. Searches run with your permissions.' };
    }
    if (response.status === 401 || response.status === 403) {
      return {
        status: 'permission_denied',
        message: 'Confluence is connected but the signed-in user cannot search Confluence. Ask an admin to grant Confluence access.'
      };
    }
    return { status: 'unavailable', message: `Confluence returned HTTP ${response.status}. Context search is unavailable.` };
  } catch (error) {
    return {
      status: 'unavailable',
      message: `Confluence could not be reached (${error?.message || 'network error'}). The Jira dashboard still works.`
    };
  }
}

function storageKey(projectKey, cloudId) {
  const key = assertProjectKey(projectKey);
  const site = String(cloudId || 'default').replace(/[^A-Za-z0-9-]/g, '').slice(0, 64) || 'default';
  return `cf.pins.${site}.${key}`;
}

export async function listPins(projectKey, cloudId) {
  const data = await kvs.get(storageKey(projectKey, cloudId));
  if (!data || typeof data !== 'object') return {};
  return data;
}

export async function pinPage({ projectKey, cloudId, issueKey, page }) {
  const issue = String(issueKey || '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,19}-\d{1,9}$/.test(issue)) {
    throw new ConfluenceError('Issue key must look like PROJECT-123.', 400, 'invalid_issue_key');
  }
  if (!page?.id || !page?.title) {
    throw new ConfluenceError('A Confluence page id and title are required to pin a document.', 400, 'invalid_page');
  }
  const pins = await listPins(projectKey, cloudId);
  const existing = Array.isArray(pins[issue]) ? pins[issue] : [];
  const entry = {
    id: String(page.id).slice(0, 80),
    title: String(page.title).slice(0, 240),
    space: page.space ? String(page.space).slice(0, 80) : null,
    spaceName: page.spaceName ? String(page.spaceName).slice(0, 160) : null,
    excerpt: stripHtml(page.excerpt || '', 360),
    url: typeof page.url === 'string' && /^https?:\/\//.test(page.url) ? page.url.slice(0, 1000) : null,
    pinnedAt: new Date().toISOString()
  };
  const next = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(0, 12);
  pins[issue] = next;
  await kvs.set(storageKey(projectKey, cloudId), pins);
  return pins;
}

export async function unpinPage({ projectKey, cloudId, issueKey, pageId }) {
  const issue = String(issueKey || '').trim().toUpperCase();
  const pins = await listPins(projectKey, cloudId);
  if (Array.isArray(pins[issue])) {
    pins[issue] = pins[issue].filter((item) => item.id !== String(pageId));
    if (!pins[issue].length) delete pins[issue];
    await kvs.set(storageKey(projectKey, cloudId), pins);
  }
  return pins;
}
