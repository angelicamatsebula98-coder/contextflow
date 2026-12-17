# Security overview

This document describes the security model of ContextFlow as submitted to Codegeist 2026. It is written for judges, site administrators, and anyone reviewing the code.

## 1. Design principles

1. **Read-only.** ContextFlow never writes to Jira or Confluence. There are no write scopes and no mutating API calls.
2. **User-scoped.** Every Jira and Confluence read uses `api.asUser()`. The app cannot see more than the signed-in user.
3. **No external egress.** There is no external backend, no external LLM, no third-party analytics, and no non-Atlassian `fetch`.
4. **Minimum stored data.** The only persistent data is document-pin metadata in Forge KVS.
5. **Facts before guesses.** Missing or truncated data is surfaced, not filled with invented values.
6. **Untrusted input.** Project keys, issue keys, search text, target dates, and pin payloads are validated and capped.

## 2. Data flow

```text
Browser (Forge Custom UI)
  │  @forge/bridge invoke()
  ▼
Forge resolver (src/backend/index.js)
  ├── api.asUser().requestJira()        read-only Jira REST v3
  ├── api.asUser().requestConfluence()  read-only Confluence REST v1 search
  └── @forge/kvs                        document pins (per cloud + project)
  │
  ▼
Shared deterministic analytics (src/shared/analytics.js)
  ├── counts, blocker signals, downstream reachability
  ├── health factors, release risk, forecast
  ├── Markdown reports
  └── rule-based assistant
```

No branch sends data to a non-Atlassian host.

## 3. Scopes and what they allow

| Scope | Used for | Not used for |
| --- | --- | --- |
| `read:jira-work` | Projects, JQL issue search, fields, versions, links | Creating/editing/transitioning issues |
| `read:jira-user` | Assignee/reporter display names | User administration, email marketing |
| `search:confluence` | Confluence CQL search visible to the user | Reading page bodies, editing pages |
| `storage:app` | Document pins in Forge KVS | Storing issue copies or page bodies |

If a scope is missing, the app shows a permission error or degrades; it does not use an app-level token to bypass the user.

## 4. Controls

| Control | Implementation |
| --- | --- |
| User-scoped reads | `api.asUser()` in `src/backend/jira.js` and `src/backend/confluence.js`; no `asApp()` customer-content path |
| Project-key validation | `assertProjectKey()` — starts with a letter, letters/numbers/underscore, max 20 chars |
| Issue-key validation | `pinPage()` / `unpinPage()` — `PROJECT-123` shape |
| Search-text validation | Trimmed, max 200 chars; CQL terms capped and quote-stripped |
| Target-date validation | `YYYY-MM-DD` only |
| Pin payload caps | Page id/title/space/excerpt/URL length caps; URL must be `http(s)` |
| No external egress | No external endpoints; CSP allows inline styles only |
| No secrets | No tokens, API keys, or credentials in frontend or repo |
| Demo isolation | Demo mode never reads or writes live KVS pins |
| Error handling | Known API errors return structured `{ ok: false, error }`; unexpected errors do not expose stack traces to the UI |
| Rovo input safety | Action inputs are validated; no write action exists; errors are returned as structured data, not invented content |
| Dependency hygiene | `npm audit` / lockfile review before release; MIT/ISC dependencies attributed in `docs/ATTRIBUTION.md` |

## 5. Threat model

| Threat | Impact | Mitigation |
| --- | --- | --- |
| A user tries to read a project they cannot browse | Data disclosure | JQL and project calls run as the user; Jira enforces permissions |
| A user tries to search a restricted Confluence space | Data disclosure | CQL search runs as the user; Confluence enforces permissions |
| Malicious project key / JQL injection | Data disclosure or errors | `assertProjectKey()` and quoting |
| Malicious CQL injection | Unexpected search scope | `buildCql()` strips quotes and caps terms; search still runs as the user |
| Oversized pin payload | Storage abuse / UI injection | Length caps; URL protocol check; React escapes text |
| Pin metadata leaks a restricted page title | Metadata disclosure | Pins are shared per project; documented warning; do not pin restricted content into a broad project |
| Rovo prompt injection | Agent misbehaviour | Actions are read-only and validated; prompt tells the model to use evidence and not invent; no write action |
| Dependency compromise | Code execution | Lockfile, review, `npm audit`, minimal dependency surface |
| Secret leakage | Account compromise | No secrets stored; no `.env` committed; `.gitignore` covers build output |
| Denial of service / rate limits | Slow or failed request | Pagination caps, request caps, structured errors, retryable UI |

## 6. Known security limitations

These are documented rather than hidden:

- **Pins are shared per installation/project, not per user.** A pin stores page title, space, excerpt and URL. A user who can open the project page can see that metadata. This is a product trade-off for shared evidence. Do not pin restricted content into a broadly visible project.
- **No audit log.** The app does not record who pinned what.
- **No admin configuration surface.** Scopes and behaviour are fixed at install time.
- **Confluence search is keyword-based.** It does not bypass permissions, but it can return pages the user can read that are not project-specific.
- **Rovo is Atlassian-hosted.** Rovo prompt processing is governed by Atlassian's terms, not by ContextFlow.
- **Forge KVS retention** is governed by Atlassian's platform behaviour. ContextFlow does not implement a separate purge job.
- **CSRF/XSS** is largely handled by the Forge iframe and React escaping, but the app has not had a formal penetration test.

## 7. Reporting a vulnerability

Please do not open a public issue for a security problem. Use the support contact in the Devpost submission or the private contact listed in `docs/site/support.html`. Include:

- the affected version/commit;
- the site type and user role;
- reproduction steps;
- the impact you believe is possible.

There is no bug bounty. Good-faith reports will be acknowledged.

## 8. Pre-submission security checklist

- [ ] `git grep -i "token\|secret\|password\|api[_-]key"` returns no real credentials.
- [ ] `manifest.yml` has no placeholder `app.id` and no licence key.
- [ ] `npm run verify` passes on the exact commit deployed.
- [ ] No `asApp()` call remains in customer-content paths.
- [ ] No external `fetch` or egress declaration exists.
- [ ] The install screen shows only the four documented scopes.
- [ ] Demo mode does not read live pins.
- [ ] Privacy policy and support URLs are public and accurate.
- [ ] The repository has no `.env`, build output, or personal data.
- [ ] Rovo actions return structured errors and never write.

## 9. Related documents

- `docs/PRIVACY.md` — privacy policy
- `docs/LIMITATIONS.md` — technical limitations
- `docs/DISTRIBUTION.md` — install link and sharing
- `docs/TESTING.md` — security and permission checks
- `docs/ATTRIBUTION.md` — dependency licences
