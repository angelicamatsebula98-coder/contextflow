import resolverModule from '@forge/resolver';

// Forge's webpack interop can hand a CommonJS module namespace to a default
// import instead of the exported class. Accept either shape so the resolver is
// always constructed from the actual class.
const Resolver = resolverModule?.default || resolverModule;
import {
  getActiveSprintFromIssues,
  getIssues,
  getProject,
  getProjects,
  getVersions,
  httpBase,
  JiraError,
  assertProjectKey
} from './jira.js';
import {
  checkConfluence,
  listPins,
  pinPage,
  searchPages,
  unpinPage,
  ConfluenceError
} from './confluence.js';
import { createDemoDataset, searchDemoPages } from '../shared/demo.js';
import {
  analyzeRelease,
  answerQuestion,
  buildSnapshot,
  extractSearchTerms,
  generateReport
} from '../shared/analytics.js';

const DOC_PATTERN = /document|confluence|page|decision|adr|requirement|spec|runbook|policy|context|link/i;

function siteUrlFrom(context) {
  // Only return a real HTTPS origin. Forge's installContext is an ARI
  // (`ari:cloud:jira::site/...`), not a browser URL, and must never be used
  // to build links.
  return httpBase(context?.siteUrl);
}

function contextProject(context) {
  return context?.extension?.project
    || context?.project
    || null;
}

function contextProjectKey(context) {
  const project = contextProject(context);
  return project?.key
    || context?.extension?.projectKey
    || context?.extension?.jira?.projectKey
    || context?.projectKey
    || null;
}

function projectKeyFrom(payload, context) {
  const candidate = payload?.projectKey
    || payload?.context?.jira?.projectKey
    || contextProjectKey(context);
  return assertProjectKey(candidate);
}

function cloudIdFrom(context) {
  return context?.cloudId || null;
}

function validateText(value, { name, max = 200, required = true } = {}) {
  const text = String(value ?? '').trim();
  if (!text && required) throw new JiraError(`${name} is required.`, 400, 'missing_input');
  if (text.length > max) throw new JiraError(`${name} must be ${max} characters or fewer.`, 400, 'invalid_input');
  return text;
}

function errorResponse(error) {
  const known = error instanceof JiraError || error instanceof ConfluenceError;
  // Forge does not include resolver exceptions in `forge logs` by default.
  // Log the stack so a live-only failure can be diagnosed from the console.
  console.error('ContextFlow resolver error:', error?.stack || error);
  return {
    ok: false,
    error: {
      code: known ? error.code : 'unexpected_error',
      message: known ? error.message : 'ContextFlow could not complete that request. Please retry.',
      status: known ? error.status : 500
    }
  };
}

function compactIssues(issues) {
  return issues.map((issue) => {
    const { rawLinks, estimateSeconds, spentSeconds, typeIcon, ...rest } = issue;
    void rawLinks;
    void estimateSeconds;
    void spentSeconds;
    void typeIcon;
    return {
      ...rest,
      assignee: issue.assignee ? { accountId: issue.assignee.accountId, name: issue.assignee.name } : null
    };
  });
}

async function loadLive({ projectKey, context, includeConfluence = true }) {
  const key = assertProjectKey(projectKey);
  const siteUrl = siteUrlFrom(context);
  const cloudId = cloudIdFrom(context);
  const [project, data, versions] = await Promise.all([
    getProject(key, { siteUrl }),
    getIssues(key, { cloudId, siteUrl }),
    getVersions(key)
  ]);
  const confluence = includeConfluence
    ? await checkConfluence()
    : { status: 'unknown', message: 'Confluence status was not checked for this request.' };
  const sprint = await getActiveSprintFromIssues(data.issues);
  const warnings = [];
  if (data.truncated) {
    warnings.push('The Jira result cap (300 issues) was reached. Later issues may be missing from every number on this page.');
  }
  if (!data.fields.discovered) {
    warnings.push('Jira field metadata could not be read, so story points and sprint fields use default custom-field ids. Some values may be blank.');
  }
  return {
    key,
    project,
    issues: data.issues,
    versions,
    sprint,
    warnings,
    truncated: data.truncated,
    confluence,
    siteUrl,
    cloudId
  };
}

function assembleSnapshot(live, { source = 'jira', pins = {}, fields = {}, scope, issues = null, project = null, projects = [] } = {}) {
  return buildSnapshot({
    project: project || live.project,
    projects,
    issues: issues || live.issues,
    sprint: live.sprint,
    versionMeta: live.versions,
    source,
    site: live.siteUrl,
    fields,
    warnings: live.warnings,
    scope: scope || 'All open issues plus issues completed in the last 90 days',
    truncated: Boolean(live.truncated),
    now: new Date(),
    pins,
    confluence: live.confluence
  });
}

async function buildLiveSnapshot({ projectKey, context, includeConfluence = true }) {
  const live = await loadLive({ projectKey, context, includeConfluence });
  let pins = {};
  try {
    pins = await listPins(live.key, live.cloudId);
  } catch {
    live.warnings.push('Stored document pins could not be read. The dashboard is still showing live Jira data.');
  }
  const snapshot = assembleSnapshot(live, { pins });
  snapshot.issues = compactIssues(snapshot.issues);
  snapshot.pinned = Object.entries(pins).flatMap(([issueKey, pages]) => pages.map((page) => ({ ...page, issueKey })));
  return snapshot;
}

function buildDemoSnapshot({ pins = {} } = {}) {
  const dataset = createDemoDataset(new Date());
  const snapshot = buildSnapshot({
    project: dataset.project,
    projects: dataset.projects,
    issues: dataset.issues,
    sprint: dataset.sprint,
    versionMeta: dataset.versionMeta,
    source: 'demo',
    site: null,
    warnings: dataset.warnings,
    scope: dataset.scope,
    truncated: false,
    now: dataset.now,
    pins,
    confluence: { status: 'demo', message: 'Demo mode uses ten synthetic Confluence pages. No Confluence request is made.' }
  });
  snapshot.pinned = Object.entries(pins).flatMap(([issueKey, pages]) => pages.map((page) => ({ ...page, issueKey })));
  return { snapshot, dataset };
}

async function snapshotFor(payload, context) {
  if (payload?.demo === true) {
    // Never mix a real site's stored pins into the synthetic demo workspace.
    return { snapshot: buildDemoSnapshot().snapshot, isDemo: true };
  }
  return {
    snapshot: await buildLiveSnapshot({
      projectKey: projectKeyFrom(payload, context),
      context,
      includeConfluence: payload?.includeConfluence !== false
    }),
    isDemo: false
  };
}

function rovoProjectKey(payload, context) {
  return projectKeyFrom(payload, context);
}

const resolver = new Resolver();

resolver.define('getContext', async (req) => {
  const context = req.context || {};
  const project = contextProject(context);
  return {
    ok: true,
    data: {
      accountId: context.accountId || null,
      cloudId: context.cloudId || null,
      siteUrl: siteUrlFrom(context),
      projectKey: contextProjectKey(context),
      projectId: project?.id || null,
      moduleKey: context.moduleKey || null
    }
  };
});

resolver.define('getProjects', async (req) => {
  try {
    const projects = await getProjects();
    const current = contextProjectKey(req.context || {});
    return { ok: true, data: { projects, current } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('getSnapshot', async (req) => {
  try {
    const payload = req.payload || {};
    const { snapshot, isDemo } = await snapshotFor(payload, req.context);
    return { ok: true, data: { snapshot, isDemo } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('searchContext', async (req) => {
  try {
    const payload = req.payload || {};
    const query = validateText(payload.query, { name: 'Search terms', max: 200 });
    if (payload.demo === true) {
      const pages = searchDemoPages(query);
      return {
        ok: true,
        data: {
          query,
          pages,
          total: pages.length,
          status: 'demo',
          message: 'Demo mode: results are synthetic and clearly labelled. No Confluence request was made.'
        }
      };
    }
    projectKeyFrom(payload, req.context);
    const status = await checkConfluence();
    if (status.status !== 'connected') {
      return {
        ok: true,
        data: { query, pages: [], total: 0, status: status.status, message: status.message }
      };
    }
    // Do not AND the project key into the CQL: most pages do not literally
    // contain "ORBIT", so that would hide relevant decisions and runbooks.
    const result = await searchPages({ query, siteUrl: siteUrlFrom(req.context) });
    return {
      ok: true,
      data: {
        query,
        pages: result.pages,
        total: result.total,
        cql: result.cql,
        status: 'connected',
        message: result.pages.length
          ? 'Matches come from Confluence full-text search using your permissions.'
          : 'Confluence returned no visible pages for those terms.'
      }
    };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('pinDocument', async (req) => {
  try {
    const payload = req.payload || {};
    if (payload.demo === true) {
      return { ok: false, error: { code: 'demo_read_only', message: 'Pinning is disabled in demo mode because demo data is not stored.' } };
    }
    const pins = await pinPage({
      projectKey: projectKeyFrom(payload, req.context),
      cloudId: cloudIdFrom(req.context),
      issueKey: payload.issueKey,
      page: payload.page
    });
    return { ok: true, data: { pins } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('unpinDocument', async (req) => {
  try {
    const payload = req.payload || {};
    if (payload.demo === true) {
      return { ok: false, error: { code: 'demo_read_only', message: 'Pinning is disabled in demo mode.' } };
    }
    const pins = await unpinPage({
      projectKey: projectKeyFrom(payload, req.context),
      cloudId: cloudIdFrom(req.context),
      issueKey: payload.issueKey,
      pageId: payload.pageId
    });
    return { ok: true, data: { pins } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('getPins', async (req) => {
  try {
    const payload = req.payload || {};
    if (payload.demo === true) return { ok: true, data: { pins: {} } };
    const pins = await listPins(projectKeyFrom(payload, req.context), cloudIdFrom(req.context));
    return { ok: true, data: { pins } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('getReleaseRisk', async (req) => {
  try {
    const payload = req.payload || {};
    const releaseName = payload.releaseName ? validateText(payload.releaseName, { name: 'Fix version', max: 100 }) : null;
    const targetDate = payload.targetDate ? validateText(payload.targetDate, { name: 'Target date', max: 10 }) : null;
    if (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      throw new JiraError('Target date must use YYYY-MM-DD.', 400, 'invalid_date');
    }
    const { snapshot } = await snapshotFor({ ...payload, includeConfluence: false }, req.context);
    const forecast = analyzeRelease({
      issues: snapshot.issues,
      releaseName,
      targetDate,
      sprint: snapshot.sprint,
      now: new Date()
    });
    return { ok: true, data: { releaseRisk: forecast, releases: snapshot.releases } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('askAssistant', async (req) => {
  try {
    const payload = req.payload || {};
    const question = validateText(payload.question, { name: 'Question', max: 500 });
    const { snapshot, isDemo } = await snapshotFor({ ...payload, includeConfluence: false }, req.context);
    let pages = [];
    let confluenceStatus = snapshot.meta.confluence?.status || 'unknown';
    const terms = extractSearchTerms(question);
    if (isDemo) {
      if (DOC_PATTERN.test(question) || terms) pages = searchDemoPages(terms || question);
    } else if (DOC_PATTERN.test(question) && terms) {
      try {
        const status = await checkConfluence();
        confluenceStatus = status.status;
        if (status.status === 'connected') {
          const result = await searchPages({ query: terms, siteUrl: siteUrlFrom(req.context) });
          pages = result.pages;
        }
      } catch (error) {
        confluenceStatus = error?.status === 401 || error?.status === 403 ? 'permission_denied' : 'unavailable';
      }
    }
    const answer = answerQuestion({ question, snapshot, pages, confluenceStatus });
    return { ok: true, data: { answer, isDemo, generatedAt: new Date().toISOString() } };
  } catch (error) {
    return errorResponse(error);
  }
});

resolver.define('generateReport', async (req) => {
  try {
    const payload = req.payload || {};
    const type = ['health', 'blocker', 'release', 'team'].includes(payload.type) ? payload.type : 'health';
    const { snapshot, isDemo } = await snapshotFor({ ...payload, includeConfluence: false }, req.context);
    const report = generateReport({ type, snapshot, pins: snapshot.pins || {} });
    return { ok: true, data: { report, isDemo } };
  } catch (error) {
    return errorResponse(error);
  }
});

export const handler = resolver.getDefinitions();

function rovoSnapshot(payload, context) {
  return buildLiveSnapshot({ projectKey: rovoProjectKey(payload, context), context, includeConfluence: false });
}

export async function rovoProjectSnapshot(payload, context) {
  try {
    const snapshot = await rovoSnapshot(payload, context);
    const top = snapshot.signals.slice(0, 6).map((signal) => ({
      key: signal.key,
      summary: signal.summary,
      status: signal.status,
      priority: signal.priority,
      owner: signal.assignee?.name || 'Unassigned',
      dueDate: signal.dueDate,
      why: signal.reasons.map((reason) => `${reason.kind === 'verified' ? 'Verified' : 'Heuristic'}: ${reason.label}`),
      downstreamAffected: signal.downstreamCount
    }));
    return {
      source: 'ContextFlow · live Jira data visible to the requesting user',
      project: `${snapshot.project.name} (${snapshot.project.key})`,
      generatedAt: snapshot.meta.generatedAt,
      verifiedFacts: {
        totalIssues: snapshot.metrics.total,
        open: snapshot.metrics.open,
        done: snapshot.metrics.done,
        overdue: snapshot.metrics.overdue,
        blocked: snapshot.metrics.blocked,
        unassigned: snapshot.metrics.unassigned,
        completionPercent: snapshot.metrics.completionRate,
        scope: snapshot.meta.scope,
        truncated: snapshot.meta.truncated
      },
      heuristicEstimates: {
        healthScore: snapshot.health.score,
        healthCategory: snapshot.health.category,
        healthConfidence: snapshot.health.confidence,
        releaseRisk: `${snapshot.releaseRisk.level} (${snapshot.releaseRisk.score}/100)`,
        healthFactors: snapshot.health.factors.map((factor) => `${factor.label}: ${factor.score}/100 (weight ${factor.weight}%)`)
      },
      topBlockersAndDelays: top,
      sprint: snapshot.sprint,
      release: {
        name: snapshot.releaseRisk.releaseName,
        score: snapshot.releaseRisk.score,
        level: snapshot.releaseRisk.level,
        forecast: snapshot.releaseRisk.forecast,
        actions: snapshot.releaseRisk.actions
      },
      rules: [
        'Only state facts present in verifiedFacts or topBlockersAndDelays.',
        'Describe heuristicEstimates as estimates, never as fact.',
        'If a field is missing or the result was truncated, say so instead of guessing.'
      ]
    };
  } catch (error) {
    return { error: error?.message || 'ContextFlow could not read this project.', code: error?.code || 'jira_error' };
  }
}

export async function rovoSearchDocuments(payload, context) {
  try {
    rovoProjectKey(payload, context);
    const query = validateText(payload.query, { name: 'Search terms', max: 200 });
    const status = await checkConfluence();
    if (status.status !== 'connected') {
      return { error: status.message, confluenceStatus: status.status, pages: [] };
    }
    // Search the user's terms, not the project key: most pages do not
    // literally contain "ORBIT", so AND-ing the key would hide useful pages.
    const result = await searchPages({ query, siteUrl: siteUrlFrom(context) });
    return {
      source: 'ContextFlow · Confluence full-text search using the requesting user’s permissions',
      query,
      total: result.total,
      note: result.pages.length ? 'Keyword matches, not semantic relevance. Open the page to confirm context.' : 'No visible Confluence pages matched.',
      pages: result.pages.map((page) => ({
        title: page.title,
        space: page.space || page.spaceName,
        updated: page.updated,
        url: page.url,
        excerpt: page.excerpt
      }))
    };
  } catch (error) {
    return { error: error?.message || 'Confluence search failed.', code: error?.code || 'confluence_error', pages: [] };
  }
}

export async function rovoReleaseRisk(payload, context) {
  try {
    const projectKey = rovoProjectKey(payload, context);
    const snapshot = await buildLiveSnapshot({ projectKey, context, includeConfluence: false });
    const releaseName = payload.fixVersion ? validateText(payload.fixVersion, { name: 'Fix version', max: 100 }) : null;
    const targetDate = payload.targetDate ? validateText(payload.targetDate, { name: 'Target date', max: 10 }) : null;
    if (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      return { error: 'Target date must use YYYY-MM-DD.' };
    }
    const risk = analyzeRelease({
      issues: snapshot.issues,
      releaseName,
      targetDate,
      sprint: snapshot.sprint,
      now: new Date()
    });
    return {
      source: 'ContextFlow · live Jira data visible to the requesting user',
      release: risk.releaseName,
      targetDate: risk.targetDate,
      verifiedScopeFacts: risk.scope,
      heuristicRisk: { score: risk.score, level: risk.level, confidence: risk.confidence, factors: risk.factors },
      forecastEstimate: risk.forecast,
      evidence: risk.evidence,
      recommendedActions: risk.actions,
      topRisks: risk.topRisks.map((item) => ({ key: item.key, summary: item.summary, status: item.status, dueDate: item.dueDate, overdueDays: item.overdueDays })),
      rules: ['Report score, level and forecast as estimates.', 'Do not claim the release will or will not ship.']
    };
  } catch (error) {
    return { error: error?.message || 'Release assessment failed.', code: error?.code || 'jira_error' };
  }
}
