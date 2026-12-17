# Judge guide — test ContextFlow in about 10 minutes

ContextFlow is a **Forge app for Jira project pages** that combines Jira delivery data with Confluence documentation. It shows what is blocked, what it affects downstream, what the documentation says, and how risky the next release is.

- **Category:** Apps for Software Teams
- **Bonus entered:** Best Agents (Rovo/assignable agents)
- **Technology:** Atlassian Forge, Jira REST v3, Confluence REST v1, Forge KVS, Rovo agent + three actions
- **Data access:** read-only, always as the signed-in user
- **External services:** none — no external backend, no external LLM, no analytics

> ContextFlow is honest about uncertainty. Counts are verified from Jira/Confluence. Health, severity, release risk and forecast are transparent estimates. Missing data is shown as missing. Demo mode is synthetic and labelled.

## 1. Install

You need an Atlassian site with **Jira, Confluence and Rovo**. Codegeist judge demo sites include all three.

1. Open the installation link from the Devpost submission.
2. Choose your site.
3. Install on **Jira**.
4. Open the same installation link again and install on **Confluence**. This second install is required for live context search.
5. Approve the scopes:
   - `read:jira-work` — read projects, issues, fields, versions
   - `read:jira-user` — resolve assignee/reporter names
   - `search:confluence` — search pages visible to you
   - `storage:app` — store document-to-issue pins

No write scopes are requested. ContextFlow cannot change Jira or Confluence content.

## 2. Open the app

1. Open any Jira project.
2. Go to **Project pages** in the project sidebar.
3. Select **ContextFlow**.
4. If the app is not listed, open **Project settings → Apps → Project pages** and add **ContextFlow**.

The header shows the project key, a health estimate, and a **Live / Demo** switch.

## 3. If your project has little or no data

Use the **Demo** switch. It loads a synthetic 35-issue, 10-page workspace, labelled as demo on every screen. Demo mode is read-only; pinning is disabled because nothing is stored.

You can still test every view, report, search and assistant answer in demo mode. The live path is the same code with real API calls.

## 4. A 10-minute test path

### A. Overview (1 minute)

- Confirm the header shows **Live** for your project.
- Compare the issue counts with JQL:
  `project = YOUR_KEY AND (statusCategory != Done OR resolved >= -90d)`
- Open the health factor breakdown. Each factor shows its weight and inputs.
- Note which numbers are marked **Verified** and which are **Estimate**.

Expected: counts match the JQL scope; health is labelled as an estimate; no invented values.

### B. Blockers (2 minutes)

- Open **Blockers**.
- Select a signal. The card shows the evidence: status, label, flag, or an unresolved "is blocked by" link.
- Expand **Show all evidence and downstream**.
- Use the severity filter (for example **Critical**) and the owner filter.

Expected: only issues with a Jira signal are listed; done issues are not counted as blocked; downstream is a count of reachable "blocks" links, not a guess. If your project has no blockers, switch to Demo and open Blockers.

### C. Context (2 minutes)

- Open **Context**.
- Search for a phrase that exists in your Confluence, for example `SSO`, `release checklist`, `runbook`, or `billing`.
- Open a result. Confirm the title, space, excerpt and URL are real.
- Select a Jira issue and press **Pin**.
- Reload the page. The pin should still be attached to the issue.
- Press **Unpin** and reload. It should disappear.

Expected: keyword search under your permissions; restricted pages stay hidden; only title/space/excerpt/URL are stored, never the page body. In Demo mode, search returns synthetic pages and pinning is disabled.

### D. Release (2 minutes)

- Open **Release**.
- Select a fix version.
- Change the target date.
- Read the risk factors, top risks, forecast range and **"not a commitment"** note.

Expected: risk and forecast are labelled as estimates; an unknown or empty release does not produce a fake date. If your project has no fix versions, switch to Demo and select `2.4` or `2.5`.

### E. Reports (1 minute)

- Open **Reports**.
- Click any report card: Health, Blocker & delay, Release readiness, or Team update.
- The report generates immediately; the preview scrolls into view.
- Use **Generate report** to regenerate, **Copy**, or **Download .md**.

Expected: the report carries source, scope, demo/live label, limitations and the estimate disclaimer.

### F. Assistant (1 minute)

- Open **Assistant**.
- Ask: `What is blocked?`
- Ask: `Is the next release at risk?`
- Ask: `What does the documentation say about SSO?`

Expected: issue keys and page titles come from the data; estimates are labelled; missing data is stated, not invented. The in-app assistant is deterministic and rule-based, **not** an LLM.

### G. Rovo agent (2 minutes, bonus)

1. Open **Rovo Chat**.
2. Open the agent selector → **Browse Agents**.
3. Find **ContextFlow Analyst** and select **Enable**.
4. Ask:
   - `Which project blockers need attention?`
   - `Is release 2.4 at risk?`
   - `What documentation relates to our SSO decision?`

Expected: the agent calls the matching ContextFlow action (`cf-project-snapshot`, `cf-release-risk`, or `cf-search-documents`) and answers with real issue keys, page titles and estimate labels. If the agent is not available on your site, the rest of the app still works; the agent is the bonus path.

## 5. What to look for

| Criterion | What to check |
| --- | --- |
| Technological implementation | Real Forge modules, user-scoped APIs, KVS pins, deterministic analytics, Rovo actions — not a static mock |
| Design | All seven views, coherent layout, loading/empty/error states, keyboard focus, reduced motion |
| Potential impact | The blocker → downstream → documentation → release decision journey |
| Innovation | Evidence chains, downstream reachability, document-to-issue pins, verified-vs-estimated contract |
| Presentation | The video journey matches what you can do in the app |

## 6. Known limitations (please judge honestly)

- **300-issue cap** per snapshot; the UI warns when the cap is reached.
- **Scope** is open work plus work resolved in the last 90 days, not lifetime history.
- **Blocker detection** needs a Jira signal. A verbal blocker is invisible.
- **Confluence search** is keyword/CQL, not semantic. It returns at most 12 results.
- **Health, risk and forecast** are heuristics, not Atlassian measures or predictions.
- **In-app assistant** is rule-based, not generative.
- **Rovo** is declared and wired; if it does not appear on your site, the app still works.
- **Pins are shared per installation/project**, not per user. Do not pin restricted content into a broadly visible project.

## 7. Troubleshooting

| Symptom | Try |
| --- | --- |
| App not in Project pages | Project settings → Apps → Project pages → add ContextFlow |
| Context tab says "unavailable" | Install the app on Confluence; confirm you can search at least one space |
| Context search returns nothing | Use fewer, exact words; try `SSO`, `runbook`, `release checklist` |
| No live data | Switch to **Demo**; or use a project with more than a few issues |
| Rovo agent missing | Confirm Rovo is enabled; reinstall the app; Chat → Browse Agents → Enable |
| Blank page after install | Tell the submission contact; include the browser console error |

## 8. Contact

Use the support link in the Devpost submission. Please include the project key, the view, and the browser console error if something fails.
