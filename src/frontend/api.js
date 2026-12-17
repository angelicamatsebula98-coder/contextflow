// `@forge/bridge` throws when its module is evaluated outside an Atlassian
// iframe, which would blank the app during local `vite` development. Load it
// lazily, and only when we are actually embedded in a Forge Custom UI frame.
const embedded = typeof window !== 'undefined' && window.self !== window.top;
const previewPins = {};

let bridgePromise = null;
function loadBridge() {
  if (!bridgePromise) bridgePromise = import('@forge/bridge');
  return bridgePromise;
}

function isBridgeUnavailable(error) {
  const text = String(error?.message || error || '').toLowerCase();
  return text.includes('iframe') || text.includes('bridge') || text.includes('not supported') || text.includes('timeout')
    || text.includes('undefined') || text.includes('failed to fetch');
}

async function preview(operation, payload = {}) {
  const [{ createDemoDataset, searchDemoPages }, analytics] = await Promise.all([
    import('../shared/demo.js'),
    import('../shared/analytics.js')
  ]);
  const dataset = createDemoDataset(new Date());
  const snapshot = analytics.buildSnapshot({
    project: dataset.project,
    projects: dataset.projects,
    issues: dataset.issues,
    sprint: dataset.sprint,
    versionMeta: dataset.versionMeta,
    source: 'demo',
    site: null,
    warnings: [...dataset.warnings, 'Local preview: no Forge runtime is connected, so this browser tab is using synthetic demo data only.'],
    scope: dataset.scope,
    now: dataset.now,
    pins: previewPins,
    confluence: { status: 'demo', message: 'Preview mode uses synthetic Confluence pages.' }
  });
  snapshot.pinned = Object.entries(previewPins).flatMap(([issueKey, pages]) => pages.map((page) => ({ ...page, issueKey })));

  switch (operation) {
    case 'getContext':
      return { ok: true, data: { accountId: 'preview-user', cloudId: null, siteUrl: null, projectKey: 'ORBIT', projectId: 'demo-orbit' } };
    case 'getProjects':
      return { ok: true, data: { projects: dataset.projects, current: 'ORBIT' } };
    case 'getSnapshot':
      return { ok: true, data: { snapshot, isDemo: true } };
    case 'searchContext': {
      const pages = searchDemoPages(payload.query || '', new Date());
      return {
        ok: true,
        data: {
          query: payload.query,
          pages,
          total: pages.length,
          status: 'demo',
          message: 'Local preview: synthetic Confluence results. No live search was performed.'
        }
      };
    }
    case 'pinDocument': {
      const issueKey = String(payload.issueKey || '').toUpperCase();
      if (!issueKey || !payload.page?.id) {
        return { ok: false, error: { code: 'invalid_input', message: 'Choose an issue and a document first.' } };
      }
      previewPins[issueKey] = [payload.page, ...(previewPins[issueKey] || []).filter((page) => page.id !== payload.page.id)].slice(0, 12);
      return { ok: true, data: { pins: previewPins } };
    }
    case 'unpinDocument': {
      const issueKey = String(payload.issueKey || '').toUpperCase();
      previewPins[issueKey] = (previewPins[issueKey] || []).filter((page) => page.id !== payload.pageId);
      if (!previewPins[issueKey].length) delete previewPins[issueKey];
      return { ok: true, data: { pins: previewPins } };
    }
    case 'getPins':
      return { ok: true, data: { pins: previewPins } };
    case 'getReleaseRisk': {
      const risk = analytics.analyzeRelease({
        issues: snapshot.issues,
        releaseName: payload.releaseName || null,
        targetDate: payload.targetDate || null,
        sprint: snapshot.sprint,
        now: new Date()
      });
      return { ok: true, data: { releaseRisk: risk, releases: snapshot.releases } };
    }
    case 'askAssistant': {
      const pages = /document|confluence|page|decision|adr|requirement|spec|runbook|policy|context/i.test(payload.question || '')
        ? searchDemoPages(analytics.extractSearchTerms(payload.question), new Date())
        : [];
      return {
        ok: true,
        data: {
          answer: analytics.answerQuestion({ question: payload.question, snapshot, pages, confluenceStatus: 'demo' }),
          isDemo: true,
          generatedAt: new Date().toISOString()
        }
      };
    }
    case 'generateReport': {
      const report = analytics.generateReport({ type: payload.type || 'health', snapshot, pins: previewPins });
      return { ok: true, data: { report, isDemo: true } };
    }
    default:
      return { ok: false, error: { code: 'preview_unknown', message: `Unknown operation: ${operation}` } };
  }
}

// Forge's resolver context can omit the project on Jira Service Management
// project pages. Custom UI can read it from the bridge; call it once and reuse
// it. Only `projectKey` is added to resolver payloads — no extra bridge APIs or
// non-contract fields are sent to the backend.
let bridgeContextPromise = null;
async function bridgeContext() {
  if (!bridgeContextPromise) {
    bridgeContextPromise = (async () => {
      try {
        const bridge = await loadBridge();
        // `@forge/bridge` exposes the context helper on its `view` object.
        return (await bridge.view.getContext()) || {};
      } catch {
        return {};
      }
    })();
  }
  return bridgeContextPromise;
}

function projectKeyFromContext(context) {
  return context?.extension?.project?.key
    || context?.extension?.projectKey
    || context?.extension?.jira?.projectKey
    || context?.project?.key
    || context?.projectKey
    || null;
}

function projectFromUrl() {
  const match = String(window.location?.pathname || '').match(/\/projects\/([A-Za-z0-9_]+)\//);
  return match ? match[1].toUpperCase() : null;
}

export async function call(operation, payload = {}) {
  if (!embedded) {
    try {
      return await preview(operation, payload);
    } catch (error) {
      return { ok: false, error: { code: 'preview_failed', message: error?.message || 'Preview failed.' } };
    }
  }
  try {
    const bridge = await loadBridge();
    const context = operation === 'getContext' || !payload.projectKey ? await bridgeContext() : {};
    const fallbackKey = projectKeyFromContext(context) || projectFromUrl();
    const enriched = fallbackKey && !payload.projectKey ? { ...payload, projectKey: fallbackKey } : payload;

    if (operation === 'getContext') {
      const response = await bridge.invoke('getContext', payload);
      if (!response?.ok) return response;
      return {
        ok: true,
        data: {
          ...response.data,
          projectKey: response.data?.projectKey || fallbackKey,
          projectId: response.data?.projectId || context?.extension?.project?.id || null,
          moduleKey: response.data?.moduleKey || context?.moduleKey || null
        }
      };
    }
    return await bridge.invoke(operation, enriched);
  } catch (error) {
    if (isBridgeUnavailable(error)) {
      return {
        ok: false,
        error: {
          code: 'bridge_unavailable',
          message: 'The Forge bridge did not respond. Refresh the page or run the app through “forge tunnel”.'
        }
      };
    }
    return { ok: false, error: { code: 'invoke_failed', message: error?.message || 'The app could not reach its backend.' } };
  }
}

export const isPreview = !embedded;
