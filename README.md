# ContextFlow

**Evidence-based project intelligence for Jira and Confluence.**

ContextFlow is a Forge app built for **Atlassian Codegeist 2026 / Apps for Software Teams**. It turns the issues a team already tracks in Jira and the decisions buried in Confluence into one focused answer: _what is blocked, what does it affect, what does the documentation say, and is the release actually ready?_

> **Honest status (19 Dec 2026):** the app is implemented, lint-clean, tested (40/40), built, deployed to production v2.9.0, installed on Jira + Confluence, and verified on a real Jira project. Confluence search, pinning, all seven tabs, and a grounded Rovo Chat answer were tested with signed-in data. The public site, sharing link and public demo video are live. The Devpost submission is still outstanding. See [Verification status](#verification-status).

---

## The problem

Delivery context is scattered. A blocker lives in a status field, its consequences live in issue links, the decision behind it lives in a Confluence page, and the release risk lives in someone's head. Teams reconstruct all of this manually, late, and differently every time.

ContextFlow joins those sources **without inventing data**:

- **Verified facts** are read from Jira and Confluence through the signed-in user's permissions.
- **Estimates** are transparent, weighted heuristics. Every score exposes its inputs and is labelled as an estimate.
- **Missing data is shown as missing**, not guessed.

## Features

| Area | What it does |
| --- | --- |
| **Project health** | Verified counts plus a weighted health score (progress, schedule pressure, blocker load, workload balance, sprint pace). Factor weights and evidence are always visible. |
| **Blocker intelligence** | Detects blockers from status, labels, flags, and unresolved "blocked by" links. Walks "blocks" links to show downstream impact, not just a flat list. |
| **Context search** | Full-text Confluence search (CQL) scoped by the user's permissions. Links pages to issues and stores document pins in Forge KVS. |
| **Release risk** | Combines overdue work, blockers, dependency exposure, ownership gaps, and scope pressure. Adds a 28-day throughput forecast with a three-point range and an explicit "not a commitment" note. |
| **Smart reports** | Generates Markdown reports for health, blockers, release, and team views. Reports carry scope, source, limitations, and the estimate disclaimer. |
| **Grounded assistant** | A deterministic, rule-based in-app assistant over the computed snapshot. It cites issue keys and page titles, distinguishes facts from estimates, and declines when data is missing. It is **not** an LLM. |
| **Rovo integration** | Declares a `rovo:agent` plus three `action` modules that call the same live analysis services. The agent prompt forbids invented issue keys, people, dates, and page titles. Live-tested in Rovo Chat on 17 Dec 2026. |
| **Demo mode** | A fixed, synthetic 35-issue / 10-page workspace, labelled everywhere it appears. Read-only: pinning is disabled because nothing is stored. |

## Screens

Seven views ship in the project-page app:

1. **Overview** – health, metrics, sprint pace, release outlook
2. **Blockers** – evidence chains, downstream impact, filters
3. **Context** – Confluence search, page previews, pin to issue
4. **Release** – per-version risk, forecast, top risks, actions
5. **Reports** – generated Markdown with copy/download
6. **Assistant** – grounded Q&A with citations
7. **About** – data handling, formulas, limitations, attribution

## Quick start (local preview)

Requirements: **Node.js 22.23.4+ or 24.22.1+** (Forge CLI requirement; Node 26 also runs the tests), and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5175/ContextFlow`. No Atlassian site is needed. The preview uses **synthetic demo data** and labels it as such. It is a UI preview, not a Forge runtime: the Forge bridge is loaded only when the app is embedded in an Atlassian iframe.

```bash
npm run lint    # ESLint
npm test        # Vitest (40 tests)
npm run build   # production Custom UI bundle
npm run verify  # lint + test + build
```

## Deploy to a Jira Cloud site

```bash
npm install -g @forge/cli@latest
forge login
forge register          # adds app.id to manifest.yml
npm run build
forge deploy
forge install --site your-site.atlassian.net --product jira
```

Then open a Jira project → **Project pages** → **ContextFlow**.

Confluence is optional in the manifest. Install the app into Confluence as well if you want live context search; without it, the Jira dashboard still works and the Context tab reports that Confluence is unavailable.

Full instructions: [docs/SETUP.md](docs/SETUP.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Competition submission

Codegeist judges install from a link, not from this repository. The submission path is:

1. Deploy to the **production** environment.
2. Publish a public **privacy policy** and **support** page.
3. Enable **Distribution → Sharing** in the Atlassian Developer Console.
4. Select **Jira and Confluence**, copy the installation link, and test it in a private window.
5. Install on both products, then enable the Rovo agent in **Chat → Browse Agents**.
6. Public YouTube demo is live at `https://youtu.be/los0N5-70A0`; complete the Devpost form.

Start with [docs/SUBMISSION.md](docs/SUBMISSION.md) for the prioritized checklist, then [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md) for the install link, then [docs/CODEGEIST.md](docs/CODEGEIST.md) for the rules and judging map. The judge-facing page is published at `https://angelicamatsebula98-coder.github.io/contextflow/judge.html`.

## Architecture

```
Jira project page (Forge Custom UI · React 19)
        │  invoke()
        ▼
Forge resolver functions (src/backend/index.js)
        ├── Jira REST v3  ── api.asUser().requestJira()      read-only
        ├── Confluence REST v1 search ── api.asUser().requestConfluence()
        └── Forge KVS ── document-to-issue pins (per cloud + project)
        │
        ▼
Shared deterministic analytics (src/shared/analytics.js)
        ├── metrics + blocker signals
        ├── health score + factor evidence
        ├── release risk + throughput forecast
        ├── report generation
        └── grounded assistant (rule-based)
```

- **No external services.** No third-party analytics, no external LLM, no data leaves Atlassian.
- **User-scoped.** Every Jira and Confluence read uses `api.asUser()`. The app cannot see more than the signed-in user.
- **Least privilege.** Scopes: `read:jira-work`, `read:jira-user`, `search:confluence`, `storage:app`. No write scopes.
- **Secrets.** There are none in the frontend; there are no API tokens to store.
- **Stored data.** Only pin metadata: page id, title, space, excerpt, URL, timestamp.

## Project structure

```
manifest.yml                 Forge modules, Rovo agent/actions, scopes, CSP
src/backend/
  index.js                   resolvers + Rovo action handlers
  jira.js                    user-scoped Jira client, field discovery
  confluence.js              CQL search, health check, KVS pins
src/shared/
  analytics.js               metrics, signals, health, risk, reports, assistant
  demo.js                    labelled synthetic dataset + demo search
  confluence-text.js         pure CQL/HTML/URL helpers
src/frontend/
  App.jsx                    shell, navigation, project selector, demo toggle
  api.js                     lazy Forge bridge + local preview adapter
  views/                     seven views
  components/                UI primitives, icons, Markdown renderer
  styles.css                 original dark design system
tests/                       analytics, demo, Confluence helpers, manifest
prompts/                     Rovo agent grounding prompt
static/                      Custom UI build output + agent icon
docs/                        setup, deployment, testing, limitations, rules
scripts/make-zip.ps1         reproducible submission archive
```

## Verification status

Local checks first run on **13 December 2026** and re-run on **17 December 2026** on Windows with Node 26; live checks completed on **17 December 2026**:

| Check | Result |
| --- | --- |
| `npm run lint` | Pass, 0 errors |
| `npm test` | Pass, 40/40 tests |
| `npm run build` | Pass, Vite 8.4.1, 168 modules |
| Local preview in Chrome | 7 views rendered, no console errors; demo search, assistant, report, release reassessment exercised |
| `forge settings set usage-analytics false` | Pass |
| `forge register` | Pass on 12 Dec 2026; app id `ari:cloud:ecosystem::app/0782ac2a-5337-4d5f-9592-17d4c38e6deb` |
| `forge lint` (full) | Pass, no issues. The CSP style value was corrected to `unsafe-inline`. |
| `forge deploy -e production` | Success on 12 Dec 2026 (v2); redeployed 15 Dec as v2.7.0, 17 Dec as v2.8.0 (Confluence search fix) and v2.9.0 (updated verification wording) |
| `forge install` | Installed on Jira and Confluence at `one-atlas-ozmc.atlassian.net`, production, up to date. |
| Live Jira / Confluence API calls | Verified on 17 Dec 2026: all seven tabs loaded real `CLSD` data; Confluence search returned 12 real pages; pin to `CLSD-1` persisted. |
| Live Rovo agent conversation | Verified on 17 Dec 2026: ContextFlow Analyst answered with real issue keys (`CLSD-6`, `CLSD-5`, `CLSD-3`) and labelled estimates. |
| Assistive-technology audit | **Not performed.** Accessibility was designed and code-reviewed, not audited with a screen reader. |

## Known limitations (short version)

- Health, risk, and forecast values are **heuristics**, not predictions or Atlassian measures.
- Analysis is capped at **300 issues** per refresh. The UI warns when the cap is reached.
- The scope is all open work plus work resolved in the last 90 days, so "completion" is scope completion, not lifetime project completion.
- Blocker detection needs a Jira signal (status, label, flag, link). A verbal blocker is invisible.
- Confluence matching is **keyword search**, not semantic search, and returns at most 12 results.
- The in-app assistant is pattern-based, not generative.
- Rovo is live-tested, but model behaviour is still probabilistic; the actions remain read-only and grounded.

Full list: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Documentation

- [Setup](docs/SETUP.md) – prerequisites, local preview, registration, install
- [Deployment](docs/DEPLOYMENT.md) – environments, promotion, Rovo, operations
- [Distribution](docs/DISTRIBUTION.md) – production deploy, sharing, installation link, troubleshooting
- [Judge guide](docs/JUDGE-GUIDE.md) – one-screen install and test path
- [Testing](docs/TESTING.md) – automated tests, manual plans, verification matrix
- [Limitations](docs/LIMITATIONS.md) – technical and competition limitations
- [Codegeist 2026](docs/CODEGEIST.md) – rules summary, judging map, submission checklist
- [Submission checklist](docs/SUBMISSION.md) – prioritized path from repository to Devpost
- [Privacy](docs/PRIVACY.md) and [Security](docs/SECURITY.md) – data handling and threat model
- [Video](docs/VIDEO.md) – shot list, narration, YouTube metadata
- [Devpost](docs/DEVPOST.md) – copy-paste submission answers
- [Public site](docs/site/README.md) – publishable privacy, support and judge pages
- [Attribution](docs/ATTRIBUTION.md) – dependencies, artwork, data

## License

MIT. See [LICENSE](LICENSE). Atlassian, Jira, Confluence, Forge, and Rovo are trademarks of Atlassian Pty Ltd. This project is an independent competition entry, not an Atlassian product.
