# Deployment

This document records the deployment procedure and the current deployment state. ContextFlow was registered, deployed to production, and installed on the demo site `one-atlas-ozmc.atlassian.net`. The current production app version is **2.7.0**; final live UI verification is still in progress.

## Environments

Forge has separate environments (commonly `development`, `staging`, `production`) and app versions within them.

| Environment | Intended use | Command |
| --- | --- | --- |
| `development` | Personal/dev site, fast iteration | `forge deploy` (default) |
| `staging` | Judge-style acceptance testing | `forge deploy -e staging` |
| `production` | Shared or public installation | `forge deploy -e production` |

Deploying code does not automatically install it everywhere. Existing installations need an upgrade when scopes or modules change:

```bash
forge install --upgrade --site your-site.atlassian.net --product jira
```

## Preflight

Run the local gate first:

```bash
npm ci
npm run verify
```

This must pass:

1. **ESLint** – no errors.
2. **Vitest** - 40 tests covering analytics, demo data, Confluence helpers, and manifest shape/handler paths.
3. **Vite build** – writes the Custom UI bundle to `static/contextflow/build`.

Then validate the Forge manifest:

```bash
forge lint
```

`forge lint` requires a registered app. Before `forge register`, it stops with:

> Invalid app details in the manifest.yml file. Register your app by running forge register.

That is an expected state in this repository, not a passing lint.

## First deployment

```bash
forge login
forge register
npm run build
forge deploy
forge install --site your-site.atlassian.net --product jira
```

Registration writes the real `app.id` into `manifest.yml`. Keep it for future deploys.

### Scopes and consent

The install consent screen lists:

| Scope | Used for |
| --- | --- |
| `read:jira-work` | Projects, JQL issue search, fields, versions |
| `read:jira-user` | Assignee/reporter names |
| `search:confluence` | Confluence CQL search (optional product) |
| `storage:app` | Document pins in Forge KVS |

There are **no write scopes** and no external egress. If a later release adds scopes, admins must approve the upgrade.

### Confluence is optional

`app.compatibility` marks Jira as required and Confluence as optional. This is deliberate:

- A Jira-only install still shows health, blockers, release risk, reports, and assistant answers.
- Context search reports **unavailable** instead of breaking the page.
- Installing on Confluence enables live search and pinning.

If you want judges to see the Confluence workflow, install on a site with Confluence and confirm that the test user can search at least one space with relevant pages.

## Promoting to production

```bash
forge deploy --environment production
forge install --upgrade --site your-site.atlassian.net --product jira
```

Production checklist:

- [ ] `npm run verify` passes on the exact commit being deployed.
- [ ] `forge lint` passes on the registered app.
- [ ] The manifest still has no placeholder id and no secrets.
- [ ] Jira project page opens for a non-admin user.
- [ ] Confluence search works for a non-admin user (if installed).
- [ ] Blockers render for a project with issue links.
- [ ] Release risk renders for a project with fix versions.
- [ ] Reports and assistant answers carry the estimate/demo labels.
- [ ] `forge logs` shows no repeated errors during a 10-minute smoke test.
- [ ] Privacy/security notes in `About` match what the app actually does.

## Distribution and the judge installation link

A successful `forge deploy` does not create a judge-usable link. The competition entry needs all of the following:

1. A **production** deployment (`forge deploy -e production`).
2. A free, unlicensed app that has **not** been submitted for Marketplace listing.
3. Public **support** and **privacy policy** URLs.
4. Developer Console → **Distribution** → **Edit** → **Sharing** (not “Sharing within organization”).
5. **Jira and Confluence** selected as installation products.
6. A private-window test with a non-owner Atlassian account on a clean site.

If both products are selected, the judge must install the app on Jira and again on Confluence. A Jira-only install still works, but the Context tab reports Confluence as unavailable.

Full step-by-step instructions, the sharing-form fields, and troubleshooting are in [DISTRIBUTION.md](DISTRIBUTION.md).

## Rovo deployment notes

The manifest declares one `rovo:agent` and three `action` modules. They call the same Forge functions as the dashboard:

- `cf-project-snapshot` → `rovoProjectSnapshot`
- `cf-search-documents` → `rovoSearchDocuments`
- `cf-release-risk` → `rovoReleaseRisk`

Operational requirements:

1. **Rovo activated** on the site.
2. App **installed and up to date** in the workspace.
3. The invoking user must be able to read the Jira project and any Confluence pages.
4. Actions use `api.asUser()`, matching Atlassian's recommendation for Rovo actions.

The agent is not a separate service. If an action fails, it returns a structured `{ error, code }` object rather than invented content. The prompt in `prompts/rovo-agent-prompt.md` tells the model to surface the failure and not guess.

**Not verified:** agent discovery, action invocation, model behaviour, and response quality have not been tested on a live Rovo-enabled site.

## Updating an installation

```bash
git pull
npm ci
npm run verify
npm run build
forge deploy
forge install --upgrade --site your-site.atlassian.net --product jira
```

If the update adds scopes or modules, the admin sees a new consent screen. Do not use `--confirm-scopes` in production unless you own the approval decision.

### Rollback

Forge keeps deployed versions. To roll back:

1. Check out the last known-good commit.
2. Run `npm ci && npm run verify && npm run build`.
3. `forge deploy` again.
4. `forge install --upgrade` on affected sites.

Database/KVS rollback is not automatic. Pins are additive metadata and remain compatible across versions.

## Data lifecycle and privacy

| Data | Stored? | Where | Notes |
| --- | --- | --- | --- |
| Jira issues/fields | No copy | Jira | Read per request as the user |
| Confluence page bodies | No | Confluence | Only search excerpts are returned |
| Document pins | Yes | Forge KVS | Page id, title, space, excerpt, URL, issue key, timestamp |
| User identity | No persistent profile | Forge runtime context | Account id is used only for authorization |
| Analytics/telemetry | No | — | No third-party analytics |
| External LLM | No | — | In-app assistant is deterministic |

Pin storage key: `cf.pins.<cloudId>.<PROJECT_KEY>`. Pins are shared by users of the same app installation and project. They are not per-user. Do not pin restricted pages into a project where unentitled users can read the pin metadata; the pin shows title/excerpt/URL, not page body.

Uninstalling the app stops access. Forge app data retention is governed by Atlassian's platform behaviour; this project does not implement a separate purge job.

## Operations and limits

- **Issue cap:** 300 issues per snapshot (3 pages × 100). `meta.truncated` is surfaced in the UI and Rovo output.
- **Confluence results:** 12 displayed; CQL limit is capped at 25 in the backend.
- **Rate limits:** Jira/Confluence apply tenant and user rate limits. Failures return a permission/API error; the UI shows a retryable error state.
- **Field discovery:** Story Points, Sprint, Flagged, and Epic Link are discovered from `/rest/api/3/field`, with documented fallbacks. A site with custom fields that do not match by name may produce missing points/sprint data; the UI reports reduced confidence rather than inventing values.
- **Sprint data:** derived from issue sprint fields, not the Jira Software board/sprint API. No extra Jira Software scopes are requested.
- **Logs:** use `forge logs` while reproducing. Avoid logging issue descriptions or page bodies; the backend currently does not do so.

## Marketplace / public listing (not prepared)

A Marketplace listing is a separate process: privacy policy, security questionnaire, support SLAs, data residency review, and Atlassian review. This repository contains no Marketplace assets beyond the app icon and prompt. If you pursue the **Best Marketplace published app** bonus, budget time for review and do not claim a listing exists until it does.

## Competition submission deployment

For Codegeist, judges need a working installation link and a public YouTube demo under five minutes. Follow [DISTRIBUTION.md](DISTRIBUTION.md) for the link and [VIDEO.md](VIDEO.md) for the recording. The minimum path:

1. Register the app and provision a Rovo-enabled Forge demo site.
2. `npm ci && npm run verify`, then `forge deploy -e production`.
3. Install the production deployment on Jira **and** Confluence on the demo site.
4. Publish the public privacy and support pages from `docs/site/`.
5. Enable **Distribution → Sharing**, select both products, and copy the installation link.
6. Test the link in a private window with a non-owner account on a clean site.
7. Seed a realistic Jira project and Confluence pages; run the live tests in [TESTING.md](TESTING.md).
8. Enable the Rovo agent in **Chat → Browse Agents** and record a real conversation.
9. Record the demo against the live site; upload it publicly to YouTube.
10. Put the install link, video, judge guide, privacy policy and support URLs in the Devpost form.
11. Keep demo mode available as a fallback if judges cannot install.

Do not describe the app as “live” or “Rovo-integrated” in the submission until those steps have actually been completed.
