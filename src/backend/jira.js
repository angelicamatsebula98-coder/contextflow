import { asUser, assumeTrustedRoute } from '@forge/api';

const FIELD_CACHE = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;
const PAGE_SIZE = 100;
const MAX_PAGES = 3;

export class JiraError extends Error {
  constructor(message, status = 0, code = 'jira_error') {
    super(message);
    this.name = 'JiraError';
    this.status = status;
    this.code = code;
  }
}

export function assertProjectKey(value) {
  const key = String(value || '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(key)) {
    throw new JiraError('Project key must start with a letter and contain only letters, numbers or underscores.', 400, 'invalid_project_key');
  }
  return key;
}

function jsonHeaders() {
  return { headers: { Accept: 'application/json' } };
}

async function readError(response) {
  try {
    const body = await response.json();
    const messages = body?.errorMessages?.length ? body.errorMessages.join(' ') : null;
    return messages || body?.message || `HTTP ${response.status}`;
  } catch {
    try {
      return (await response.text()).slice(0, 300) || `HTTP ${response.status}`;
    } catch {
      return `HTTP ${response.status}`;
    }
  }
}

async function jiraGet(path) {
  // Always act as the signed-in user. There is no app-level read path, so the
  // app can never see more than the person viewing the page.
  // Every path passed here is built by this module from validated project keys
  // and URLSearchParams, never echoed directly from user input. `route` rejects
  // a whole interpolated path because it can contain `/` or `?`, so mark the
  // internally constructed path as trusted.
  const response = await asUser().requestJira(assumeTrustedRoute(path), jsonHeaders());
  if (!response.ok) {
    const message = await readError(response);
    const code = response.status === 401 || response.status === 403 ? 'permission_denied'
      : response.status === 404 ? 'not_found' : 'jira_api_error';
    throw new JiraError(message, response.status, code);
  }
  return response.json();
}

export async function discoverFields(cloudId) {
  const cacheKey = cloudId || 'default';
  const cached = FIELD_CACHE.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.fields;
  let list = [];
  try {
    list = await jiraGet('/rest/api/3/field');
  } catch {
    list = [];
  }
  const byName = (pattern) => list.find((field) => pattern.test(String(field.name || '')))?.id || null;
  const fields = {
    storyPoints: byName(/^story points?$/i) || byName(/story point estimate/i) || 'customfield_10016',
    sprint: byName(/^sprint$/i) || 'customfield_10020',
    flagged: byName(/^flagged$/i) || null,
    epicLink: byName(/^epic link$/i) || null,
    discovered: list.length > 0
  };
  FIELD_CACHE.set(cacheKey, { fields, expires: Date.now() + CACHE_TTL_MS });
  return fields;
}

function parseSprintValue(value) {
  if (!value) return null;
  let values = value;
  if (!Array.isArray(values)) values = [values];
  const sprints = [];
  for (const entry of values) {
    let sprint = entry;
    if (typeof sprint === 'string') {
      try {
        sprint = JSON.parse(sprint);
      } catch {
        continue;
      }
    }
    if (sprint && typeof sprint === 'object' && sprint.id) {
      sprints.push({
        id: sprint.id,
        name: sprint.name || `Sprint ${sprint.id}`,
        state: sprint.state || 'unknown',
        startDate: sprint.startDate || null,
        endDate: sprint.endDate || null,
        goal: sprint.goal || null,
        boardId: sprint.boardId || sprint.originBoardId || null
      });
    }
  }
  if (!sprints.length) return null;
  const rank = { active: 0, future: 1, closed: 2 };
  return sprints.sort((a, b) => (rank[a.state] ?? 3) - (rank[b.state] ?? 3))[0];
}

export function httpBase(value) {
  const match = String(value || '').match(/^(https:\/\/[^/]+)/i);
  return match ? match[1] : null;
}

function mapPerson(person) {
  if (!person) return null;
  return {
    accountId: person.accountId || null,
    name: person.displayName || person.name || 'Unknown user',
    active: person.active !== false
  };
}

function mapIssue(issue, fields, siteUrl) {
  const f = issue.fields || {};
  const storyPointsRaw = fields.storyPoints ? f[fields.storyPoints] : null;
  const storyPoints = storyPointsRaw === null || storyPointsRaw === undefined || storyPointsRaw === ''
    ? null : Number(storyPointsRaw);
  const flaggedRaw = fields.flagged ? f[fields.flagged] : null;
  const flagged = Array.isArray(flaggedRaw)
    ? flaggedRaw.some((item) => item?.value === 'Impediment' || item?.value === 'Flagged' || item?.value)
    : Boolean(flaggedRaw);
  const parent = f.parent ? {
    key: f.parent.key,
    summary: f.parent.fields?.summary || null,
    type: f.parent.fields?.issuetype?.name || null
  } : null;
  const epicRaw = fields.epicLink ? f[fields.epicLink] : null;
  const epic = epicRaw || (parent?.type === 'Epic' ? parent.key : null);
  // A Forge product context does not always include siteUrl. Jira's own
  // `self` link is a reliable same-site HTTPS base, so use it as a fallback.
  const base = httpBase(siteUrl) || httpBase(issue.self);
  return {
    id: issue.id,
    key: issue.key,
    summary: f.summary || 'Untitled issue',
    type: f.issuetype?.name || 'Issue',
    typeIcon: f.issuetype?.iconUrl || null,
    status: f.status?.name || 'Unknown',
    statusCategory: f.status?.statusCategory?.key || '',
    priority: f.priority?.name || 'None',
    assignee: mapPerson(f.assignee),
    reporter: mapPerson(f.reporter),
    dueDate: f.duedate || null,
    created: f.created || null,
    updated: f.updated || null,
    resolutionDate: f.resolutiondate || null,
    labels: Array.isArray(f.labels) ? f.labels : [],
    components: (f.components || []).map((component) => component.name).filter(Boolean),
    fixVersions: (f.fixVersions || []).map((version) => ({
      id: version.id,
      name: version.name,
      released: Boolean(version.released),
      dueDate: version.releaseDate || null
    })),
    parent,
    epic: epic || null,
    storyPoints: Number.isFinite(storyPoints) ? storyPoints : null,
    sprint: fields.sprint ? parseSprintValue(f[fields.sprint]) : null,
    flagged,
    estimateSeconds: f.timeoriginalestimate ?? null,
    spentSeconds: f.timespent ?? null,
    rawLinks: f.issuelinks || [],
    links: { blocks: [], blockedBy: [], relates: [] },
    url: base ? `${base}/browse/${issue.key}` : null
  };
}

export async function getProjects() {
  const data = await jiraGet('/rest/api/3/project/search?maxResults=100&orderBy=name&action=browse');
  return (data.values || []).map((project) => ({
    id: project.id,
    key: project.key,
    name: project.name,
    style: project.style || project.projectTypeKey || 'software',
    category: project.projectCategory?.name || null,
    lead: project.lead?.displayName || null,
    url: project.self?.startsWith('http')
      ? `${httpBase(project.self)}/browse/${project.key}`
      : null
  }));
}

export async function getProject(projectKey, context = {}) {
  const key = assertProjectKey(projectKey);
  const project = await jiraGet(`/rest/api/3/project/${encodeURIComponent(key)}`);
  const base = httpBase(context.siteUrl) || httpBase(project.self);
  return {
    id: project.id,
    key: project.key,
    name: project.name,
    style: project.style || project.projectTypeKey || 'software',
    category: project.projectCategory?.name || null,
    lead: project.lead?.displayName || null,
    description: project.description || null,
    url: base ? `${base}/browse/${project.key}` : null
  };
}

export async function getVersions(projectKey) {
  try {
    const versions = await jiraGet(`/rest/api/3/project/${encodeURIComponent(projectKey)}/versions`);
    return (versions || []).filter((version) => !version.archived).map((version) => ({
      id: version.id,
      name: version.name,
      description: version.description || null,
      dueDate: version.releaseDate || null,
      released: Boolean(version.released),
      overdue: Boolean(version.overdue)
    }));
  } catch {
    return [];
  }
}

export async function getIssues(projectKey, { cloudId = null, siteUrl = null, maxIssues = MAX_PAGES * PAGE_SIZE } = {}) {
  const key = assertProjectKey(projectKey);
  const fields = await discoverFields(cloudId);
  const jql = `project = "${key}" AND (statusCategory != Done OR resolved >= -90d) ORDER BY updated DESC`;
  const fieldList = [
    'summary', 'status', 'priority', 'assignee', 'reporter', 'duedate', 'created', 'updated',
    'resolutiondate', 'labels', 'components', 'fixVersions', 'parent', 'issuetype', 'issuelinks',
    'timeoriginalestimate', 'timespent',
    ...(fields.storyPoints ? [fields.storyPoints] : []),
    ...(fields.sprint ? [fields.sprint] : []),
    ...(fields.flagged ? [fields.flagged] : []),
    ...(fields.epicLink ? [fields.epicLink] : [])
  ].filter((value, index, all) => value && all.indexOf(value) === index);

  const issues = [];
  let nextPageToken = null;
  let pages = 0;
  let truncated = false;
  while (pages < MAX_PAGES) {
    const params = new URLSearchParams({
      jql,
      maxResults: String(PAGE_SIZE),
      fields: fieldList.join(',')
    });
    if (nextPageToken) params.set('nextPageToken', nextPageToken);
    const data = await jiraGet(`/rest/api/3/search/jql?${params.toString()}`);
    const batch = data.issues || [];
    let clipped = false;
    for (const issue of batch) {
      if (issues.length >= maxIssues) {
        clipped = true;
        break;
      }
      issues.push(mapIssue(issue, fields, siteUrl));
    }
    pages += 1;
    nextPageToken = data.nextPageToken || null;
    if (issues.length >= maxIssues) {
      truncated = clipped || Boolean(nextPageToken);
      break;
    }
    if (!nextPageToken) break;
  }

  return { issues, fields, truncated, jql };
}

export async function getActiveSprintFromIssues(issues) {
  const sprints = new Map();
  for (const issue of issues) {
    if (!issue.sprint?.id) continue;
    sprints.set(String(issue.sprint.id), issue.sprint);
  }
  if (!sprints.size) return null;
  const all = [...sprints.values()];
  return all.find((sprint) => sprint.state === 'active')
    || all.find((sprint) => sprint.state === 'future')
    || null;
}
