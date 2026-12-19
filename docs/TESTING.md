# Testing

ContextFlow separates **verified facts** (issues, statuses, counts, links read from Jira/Confluence) from **heuristic estimates** (health, severity, release risk, forecast). The test suite enforces that separation where it can. Everything that requires a live Atlassian site is listed as an unexecuted manual plan.

## Automated checks

```bash
npm run lint
npm test
npm run build
# or all three:
npm run verify
```

### Last local result — 15 December 2026

| Check | Result |
| --- | --- |
| ESLint | Pass, 0 errors |
| Vitest | **40/40 pass** across 4 files |
| Vite build | Pass, 168 modules, output in `static/contextflow/build` |
| `forge lint` | Not successful: app is not registered |
| `forge deploy` / `forge install` | Not run |

### What the 40 tests cover

| File | Tests | Coverage |
| --- | --- | --- |
| `tests/analytics.test.js` | 20 | Date normalisation, clamping, done-status detection, blocker signal evidence, blocking-link propagation, done issues never blocked, verified-vs-estimate labels, overdue sorting, no-data health, blocker-factor scaling, release assessment, no-throughput forecast, fix-version scoping, out-of-scope refusal, assistant citations, documentation labelling, search-term extraction, report disclaimers, pinned context in reports |
| `tests/confluence-text.test.js` | 7 | CQL type restriction, title/text clauses, quote stripping, term limit, HTML stripping/entity decoding, excerpt truncation, relative URL joining |
| `tests/demo.test.js` | 6 | Determinism for a fixed date, synthetic labelling, unique keys/required fields, symmetric blocking links, relative dates, keyword ranking |
| `tests/manifest.test.js` | 7 | Valid YAML and module shape, **handler paths resolve to real exports**, Jira project page + resolver + runtime, Rovo agent/actions, least-privilege scopes, no placeholder app id, optional Confluence compatibility |

The manifest test is a deployment guard. Forge resolves `handler` paths relative to `src/`, so the manifest uses `backend/index.handler` (not `index.handler` or `src/backend/index.handler`). The test reads `src/backend/index.js` and verifies each export exists.

### Intentionally not unit-tested

- Forge resolver wrappers and API clients (`src/backend/jira.js`, `src/backend/confluence.js`) — they require the Forge runtime, `route`, and user credentials.
- React views and browser interaction — covered by manual preview checks, not DOM tests.
- Rovo model behaviour — not reproducible locally.
- Real Jira field discovery, permission boundaries, rate limits, and Confluence CQL semantics.

## Manual local preview checks (executed)

Environment: Windows, Node 26, Chrome, Vite dev server at `http://localhost:5175/ContextFlow`, synthetic demo workspace.

| Check | Result |
| --- | --- |
| App shell, navigation, project selector | Rendered; all seven views reachable |
| Overview | Metrics, health factors, sprint pace, release card rendered |
| Blockers | Signal list, evidence reasons, downstream counts rendered |
| Context search | Query returned synthetic pages; DEMO label present |
| Assistant | Grounded answer with citations and estimate label |
| Reports | Report generated with DEMO DATA and limitation text |
| Release | Reassessment returned a Critical risk result on the demo dataset |
| Console errors | None observed during the pass |
| Demo pinning | Disabled with a clear read-only explanation |

This pass was a functional and visual smoke test, not a full accessibility or cross-browser audit.

## Live installation test plan (manual, not executed)

Use a Jira project with at least 20 issues, due dates, issue links, fix versions, and two people. If you can, add five Confluence pages with decisions, a runbook, and a release checklist.

### A. Installation and identity

1. `forge register`, `forge deploy`, `forge install --site … --product jira`.
2. Open a Jira project → Project pages → **ContextFlow**.
3. Confirm the header shows **Live installation**, not **Demo workspace**.
4. Confirm the project selector defaults to the project you opened.
5. Sign in as a user who **cannot** browse a second project and confirm it is absent from the selector.
6. Remove `read:jira-work` in a scratch copy and confirm a clear permission error, not a blank page.

### B. Verified data

1. Compare the overview issue counts with a JQL query using the same scope:
   `project = KEY AND (statusCategory != Done OR resolved >= -90d)`.
2. Confirm open/done/overdue/blocked/unassigned counts match.
3. Create an overdue open issue; refresh; confirm overdue +1.
4. Resolve a blocked issue; refresh; confirm it is no longer counted as blocked.
5. Add a "blocks" link from a blocked issue to an open issue; confirm downstream impact increases.
6. When a project exceeds 300 issues, confirm the truncation warning appears.

### C. Confluence context

1. Install on Confluence and confirm the Context tab is not "unavailable".
2. Search for a phrase that exists in a page title; confirm title matches rank first.
3. Search for a generic term with no matches; confirm the empty state.
4. As a user without access to a restricted space, search for its content; confirm it is absent.
5. Pin a page to an issue; reload; confirm the pin persists.
6. Unpin; confirm it disappears after reload.
7. Confirm pinned metadata shows only title/space/URL/excerpt, never page body.

### D. Release risk and forecast

1. Select a fix version with mixed done/open work; confirm counts and risk factors.
2. Compare the forecast with recent throughput: the backend counts issues resolved in the last 28 days ÷ 4.
3. Confirm a project with no recent completions shows **no forecast** rather than a fabricated date.
4. Change target date earlier than the forecast; confirm risk rises and an action mentions the gap.
5. Confirm the UI labels risk and forecast as estimates.

### E. Reports and assistant

1. Generate each report type; confirm source, scope, demo/live label, limitations, and estimate disclaimer.
2. Ask "What is blocked?"; confirm issue keys and no invented owners/dates.
3. Ask about an issue outside the fetched scope; confirm the assistant refuses or says it cannot see it.
4. Ask a documentation question with Confluence unavailable; confirm the answer states that search is unavailable.
5. Confirm the assistant is described as rule-based, not an LLM.

### F. States and resilience

1. **Loading:** throttle the network; skeletons appear, no layout jump.
2. **Empty:** project with zero issues; health shows "No data", not a 0% "healthy" claim.
3. **Error:** revoke access or force a 500; confirm the error panel and retry.
4. **Confluence denied:** confirm Jira views still work.
5. **Validation:** submit empty/overlong context search; tools stay usable.
6. **Notifications:** pin/unpin/report actions show a toast or inline confirmation.

### G. Accessibility

- Tab through nav, project selector, filters, search, pin controls, report actions. Focus is always visible.
- The skip link moves focus to main content.
- Every badge has text; colour is never the only signal.
- `aria-live` announces search result counts and assistant answers.
- Run axe DevTools or Lighthouse; aim for no serious/critical issues.
- Test at 200% zoom and at 360 px width.
- Enable reduced motion; confirm animations are suppressed.

## Rovo test plan (manual, not executed)

Prerequisites: Rovo activated, app deployed and installed, test user can read the project and pages.

1. Open Rovo Chat and find **ContextFlow Analyst**.
2. Ask "Which project blockers need attention?" Confirm `cf-project-snapshot` is invoked, issue keys exist, and estimates are labelled.
3. Ask "Is release 2.4 at risk?" Confirm `cf-release-risk` is invoked and the answer includes the forecast caveat.
4. Ask "What does the documentation say about SSO?" Confirm `cf-search-documents` is invoked and page titles/links are real.
5. Ask about a project key the user cannot access; confirm a permission error and no invented data.
6. Ask for a count that is not in the action output; confirm the agent says it does not have it.
7. Inspect `forge logs` for action errors and payload shape.

Record the exact agent responses for the submission. Until then, describe Rovo as **declared and wired**, not as verified.

## Installation-link and submission-asset test plan (manual, not executed)

This is the path a judge takes. Do not test while signed in as the app owner.

### A. Distribution

1. Deploy to `production` and open Developer Console → **Distribution** → **Edit**.
2. Select **Sharing** (not “Sharing within organization”), not Marketplace.
3. Confirm the app is free and has no licence in the manifest.
4. Fill in the support URL, privacy policy URL, app description and data question.
5. Select **Jira and Confluence** and save.
6. Copy the installation link and open it in a **private/incognito** window.
7. Sign in with a **different Atlassian account** that is not the app owner.
8. Install on a clean site with Jira, Confluence and Rovo.
9. Run the link again and install on the second product.
10. Confirm the install screen shows the icon, description, support/privacy links, and only the four scopes.

### B. Public assets

1. Open every page in `docs/site/` in a private window while signed out.
2. Confirm there is no `[[PLACEHOLDER]]` left: `Select-String -Path docs\site\*.html -Pattern '\[\['`.
3. Confirm the privacy and support URLs return HTTP 200 and do not redirect to a login.
4. Confirm the support mailbox is real and monitored.
5. Confirm the judge guide names the test path and the Rovo enablement step.
6. Confirm the video is **Public** (not unlisted/private), under 5:00, and plays while signed out.
7. Confirm the video shows the same journey the judge guide describes.
8. Confirm the repository is public, or judges have explicit access, and it contains the MIT licence.

### C. Devpost

1. Open the submission preview and click every link.
2. Confirm the category is **Apps for Software Teams**.
3. Confirm the Rovo bonus is selected only if a live agent conversation was recorded.
4. Confirm the technology-requirement answer names Jira, Confluence, Forge and Rovo.
5. Confirm no text claims live testing that did not happen.
6. Re-open the submission in a private window and confirm it is saved and submitted.

## Security and permission checks

- [ ] Every Jira/Confluence request in `src/backend` uses `api.asUser()`; no `asApp()` reads of customer content.
- [ ] No tokens, API keys, or secrets in `src/frontend`, `static/`, or `manifest.yml`.
- [ ] Mapped Jira people expose account id, display name and active state only — no email addresses.
- [ ] No external egress declarations; no `fetch` to non-Atlassian domains.
- [ ] JQL project key comes from validated input/context (`assertProjectKey`) and is quoted.
- [ ] Search text is trimmed and capped; CQL strips quotes and unsupported punctuation.
- [ ] Pin payloads are size-capped and URLs must be `http(s)`.
- [ ] Demo mode never reads or writes live KVS pins.
- [ ] CSP allows only inline styles (`'unsafe-inline'`), no external scripts.

## Verification matrix

| Item | Status |
| --- | --- |
| Source complete | ✅ |
| Installable manifest shape | ✅ (unit-tested shape; not CLI-validated end-to-end) |
| Handler paths relative to `src/` | ✅ (unit-tested against exports) |
| Lint / tests / build | ✅ 40/40 tests, clean build |
| Local UI preview | ✅ |
| `forge lint` clean | ✅ |
| Forge deploy / install | ✅ production v2.9.0, installed on Jira + Confluence |
| Production deployment + sharing link | ✅ deployed; sharing link live |
| Public privacy/support/judge/terms pages | ✅ live at `angelicamatsebula98-coder.github.io/contextflow/` |
| Demo video and gallery | ⏳ video live at `https://youtu.be/los0N5-70A0`; Devpost gallery pending |
| Live Jira API | ✅ real `CLSD` data, all seven tabs |
| Live Confluence API | ✅ keyword search returned 12 real pages; pin persisted |
| Live Rovo conversation | ✅ ContextFlow Analyst answered with real issue keys (17 Dec 2026) |
| Screen-reader audit | ❌ not performed |
| Marketplace listing | ❌ not pursued (competition distribution via sharing link) |
