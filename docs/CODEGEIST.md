# Codegeist 2026 — competition guide

ContextFlow is entered in **Atlassian Codegeist 2026: Build with context. Ship with confidence.** in the **Apps for Software Teams** category, targeting the **Best Agents (Rovo/Assignable agents)** bonus.

This page is the single source of truth for what the competition requires, what is already built, and what still has to happen before the deadline. It deliberately separates **repository work** from **entrant work** (deployment, video, Devpost, legal).

> Rules and dates can change. Verify the official pages before submitting:
> - Event: <https://codegeist2026.devpost.com/>
> - Rules: <https://codegeist2026.devpost.com/rules>
> - Forge distribution: <https://developer.atlassian.com/platform/forge/distribute-your-apps/>
> - Forge demo sites: <https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/>

## Key facts

| Item | Detail |
| --- | --- |
| Submission period | 27 October 2026 – **22 December 2026, 12:00 pm Pacific Time** |
| Deadline in other zones | 8:00 pm London · 9:00 pm CET · 1:30 am IST (23 Dec) · 4:00 am JST (23 Dec) |
| Judging period | 5 January 2027 – 3 February 2027 |
| Winners announced | On or around 15 February 2027 |
| Theme | Build with context. Ship with confidence. |
| Platform | Atlassian Forge |
| Categories | Apps for Software Teams · Apps for Business Teams · Apps for Specialized Industries |
| Technology requirement | A Forge app integrating at least one of Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, or Rovo |
| Judging | Stage 1 pass/fail on theme + required APIs; Stage 2 five equally weighted criteria (20% each) |
| Main prizes | 1st $15,000 (3, one per category) · 2nd $8,000 (3) · 3rd $5,000 (3) |
| Bonus prizes | $1,500 to 6 winners in each of: Best Agents, Best app with Atlassian MCP, Best apps with Teamwork Graph integration, Best Marketplace published app |
| Participation | Swag for the first **300** eligible submissions, max 4 per submission, while supplies last |
| Judge environment | Judges use **Forge demo sites** with enterprise Jira, Confluence, JSM and **Rovo** enabled. Judges are org admins. |
| Install link | Must be created from a **production** deployment via Developer Console → Distribution → **Sharing** |

**Chosen category:** Apps for Software Teams.
**Bonus targeted:** Best Agents (Rovo/assignable agents).
**Not pursued:** Marketplace published app, Atlassian MCP, Teamwork Graph.

## What the rules actually require

| Requirement | Current status | What is missing |
| --- | --- | --- |
| Forge app integrating Jira, Confluence, or Rovo | **Built** — `jira:projectPage`, Confluence search, `rovo:agent`, three `action` modules | Nothing in source |
| New or rebuilt after 27 Oct 2026 | **Assumed** — built for this entry | Disclose any pre-existing code in the Devpost form |
| Public YouTube demo under 5 minutes | **Published** — `https://youtu.be/los0N5-70A0` (4:58) | Paste the link into Devpost |
| Installation link + judge instructions | **Not produced** | Deploy to production, enable sharing, copy link, publish guide |
| Category and bonus selection | Drafted | Select in Devpost |
| Explanation of technology requirement | Drafted below | Paste into Devpost |
| App installable and runs consistently in a judge's environment | **Not verified** | Install-link smoke test on a clean demo site |
| No hardcoded demo path | **At risk** if only demo mode is shown | Demonstrate live Jira + Confluence, not only synthetic data |
| No third-party IP violations | **Reviewed** — MIT dependencies, original UI/data | Confirm before publishing the video/repo |

## What judges will actually do

This is the part most entrants miss. The judges do **not** run `forge install` or clone the repo to test the app.

1. They open the **installation link** from the Devpost page.
2. They install on a **Forge demo site** that has Jira, Confluence and **Rovo** enabled. They are org admins.
3. They open a Jira project → **Project pages** → **ContextFlow**.
4. They compare the journey in your video with what they can do themselves.
5. They may enable the Rovo agent in **Chat → Browse Agents**.
6. They score technological implementation, design, impact, innovation and presentation.

That means:

- The install link must work for a **non-owner Atlassian account**.
- The app must show **real data**, not only the synthetic demo workspace.
- Confluence must be installed too, or the Context tab will look broken.
- The Rovo agent must be discoverable and enabled, or the bonus claim is unverified.
- The video must show the same journey the judges can reproduce.

## Judging criteria → ContextFlow

| Criterion (20% each) | How this entry addresses it | Evidence in the repo |
| --- | --- | --- |
| **Technological implementation** | A real Forge app: Custom UI, resolver backend, user-scoped Jira/Confluence REST, Forge KVS pins, deterministic analytics, three Rovo actions. Tests cover analytics, CQL helpers, demo data, and manifest/handler correctness. | `src/backend/*`, `src/shared/analytics.js`, `tests/*`, `manifest.yml` |
| **Design** | Coherent dark product experience across seven views, original CSS and inline SVG icon set, loading/empty/error states, responsive layout, keyboard navigation, visible focus, reduced motion. | `src/frontend/styles.css`, `views/`, `components/` |
| **Potential impact** | Targets a specific, recurring software-team problem: reconstructing blockage, context, and release risk across Jira and Confluence. Outputs are decision-ready and permission-safe. | README problem statement, Overview/Blockers/Release views |
| **Innovation / idea** | Not another dashboard: blocker **evidence chains** plus **downstream reachability**, document-to-issue **context pins**, and a strict **verified vs estimated** contract carried into reports, assistant, and Rovo output. | `detectSignals`, `analyzeRelease`, `generateReport`, `prompts/rovo-agent-prompt.md` |
| **Presentation** | Seven-view narrative supports a sub-5-minute demo: problem → blockers → context → release → report/assistant → architecture. | Demo script below; `docs/VIDEO.md` |

## Technology requirement statement (draft)

> ContextFlow is a Forge app installed as a Jira project page. It reads Jira issues, links, sprints, fields, and fix versions with `api.asUser()`, searches Confluence with CQL under the same user permissions, and stores document pins in Forge KVS. The same services are exposed to a declared Rovo agent through three Forge action modules. The app has no external backend, no external AI service, and requests only read scopes plus app storage.

## What is implemented

- [x] Forge manifest: `jira:projectPage`, `rovo:agent`, three `action` modules, four functions, resources, optional Confluence compatibility, CSP inline styles.
- [x] Read-only scopes: `read:jira-work`, `read:jira-user`, `search:confluence`, `storage:app`.
- [x] User-scoped Jira client with JQL pagination, field discovery, sprint/version handling.
- [x] Confluence CQL search, permission-aware health check, KVS pins.
- [x] Transparent health, blocker, workload, sprint, release-risk, and forecast logic.
- [x] Seven-view React Custom UI with demo mode, toasts, loading/empty/error states.
- [x] Grounded rule-based assistant with citations and refusal behaviour.
- [x] Markdown reports with scope, source, limitations, estimate disclaimer.
- [x] Rovo agent prompt and three grounded actions.
- [x] 40 automated tests, ESLint, production build.
- [x] Setup, deployment, testing, limitations, attribution, privacy, security, distribution, judge, video and Devpost docs, plus publishable `docs/site/` privacy, support, judge and landing pages.
- [x] Square 512×512 app icon rendered from the original ContextFlow SVG.
- [x] Local preview at `http://localhost:5175/ContextFlow` with the built-in text-size control (default 115%, 100–145%).

## What is **not** done (must be before submission)

These are ordered. Do not skip ahead.

### 1. Register and deploy

- [x] **Register the Forge app** (`forge register`) and keep the real `app.id`.
- [x] **Provision a Forge demo site** (`forge site provision`) so Rovo is available. Demo site: `one-atlas-ozmc.atlassian.net`. A free Cloud Developer Bundle site often has **no Rovo Chat**.
- [x] **Build and deploy to production** (`npm run build`, `forge deploy -e production`). The Developer Console will not offer an installation link for a development-only deployment.
- [x] **Run `forge lint`** successfully against the registered app.
- [x] **Install on the demo site** with `forge install -e production -d -p Jira --confirm-scopes` and again for `-p Confluence`. Both installed, version 2, up to date.

### 2. Produce the judge path

- [ ] **Publish a privacy policy and support page** at public HTTPS URLs. The Developer Console sharing form requires both.
- [ ] **Enable distribution sharing** in Developer Console → Distribution → Edit → **Sharing** (not "Sharing within organization"), fill in app details, select **Jira and Confluence**, save, copy the installation link.
- [ ] **Test the installation link in a private/incognito window** with a non-owner Atlassian account on a clean demo site.
- [ ] **Install on both Jira and Confluence** and confirm the Context tab can search.
- [ ] **Enable the Rovo agent** in Chat → Browse Agents → ContextFlow Analyst → Enable.
- [ ] **Seed a realistic Jira project** with at least 20 issues, due dates, issue links, fix versions, and two assignees; add 5–10 Confluence pages (ADR, requirements, runbook, release checklist).
- [ ] **Run the live test plan** in `docs/TESTING.md` and record the actual results.
- [ ] **Record a Rovo conversation** and capture `forge logs` evidence.

### 3. Produce the submission assets

- [x] **Record a public YouTube demo under 5 minutes** — `https://youtu.be/los0N5-70A0` (4:58).
- [ ] **Capture 5–7 screenshots** for the Devpost gallery (Overview, Blockers, Context, Release, Reports, Assistant, Rovo).
- [ ] **Prepare an app icon** (square PNG/JPG, at least 512×512) for the Developer Console and Devpost.
- [ ] **Write the Devpost text** using `docs/DEVPOST.md`.
- [ ] **Publish the judge testing instructions** at a public URL (GitHub Pages, Notion, or the repo's `docs/JUDGE-GUIDE.md`).
- [ ] **Make the repository public** or grant judge access. Include recent commits and the MIT licence.

### 4. Submit

- [ ] **Complete the Devpost form** (category, bonus, video, description, technology explanation, install link, judge instructions).
- [ ] **Submit early** — swag is first-come, first-served for the first 300 eligible submissions.
- [ ] **Re-open the submission** in a private window and confirm every link works.
- [ ] **Do not submit the app for Marketplace listing** before the deadline. A Marketplace-submitted or licensed app **cannot** be shared via installation link. If you want the Marketplace bonus, clone the app and share the unlicensed clone.

## Things most teams forget

| Trap | Why it matters | What to do |
| --- | --- | --- |
| **`forge install` is not an install link** | Judges cannot use your CLI or development environment. | Deploy to production and use Developer Console → Distribution → Sharing. |
| **"Sharing within organization" is not enough** | External judges cannot install it. | Choose **Sharing**, not "Sharing within organization". |
| **Developement-only deployments have no install link** | The Distribution page will not offer a link. | `forge deploy -e production` first. |
| **Paid or licensed apps cannot be shared** | The link is disabled. | Keep the app free and unlicensed. |
| **Marketplace submission locks sharing** | You cannot share an app submitted for Marketplace listing via install link. | Do not submit for listing before the deadline, or clone the app. |
| **The sharing form needs public URLs** | It requires a support contact and privacy policy URL. | Publish `docs/site/privacy.html` and `docs/site/support.html` on HTTPS. |
| **Confluence is optional in the manifest** | A Jira-only install makes the Context tab say "unavailable". | Select Jira **and** Confluence in the sharing form and install on both. |
| **Rovo is not visible on many free dev sites** | You cannot test the agent and the bonus claim is unverified. | `forge site provision` for an enterprise demo site with Rovo. |
| **The Rovo agent is not automatically enabled** | It will not appear in Chat until enabled. | Chat → Browse Agents → ContextFlow Analyst → Enable. |
| **Judges penalise a single hardcoded demo path** | Demo mode alone can look like a mock. | Show live Jira and Confluence in the video and judge guide. |
| **The demo site expires** | Demo sites last 90 days. | Judges install into their own sites; the link is site-agnostic. Record the video before expiry. |
| **Install link not tested in incognito** | Cached admin sessions hide permission/consent failures. | Test in a private window with a second account. |
| **Video over 5 minutes** | Judges are not required to watch beyond 5 minutes. | Use the 4:30 script and cut ruthlessly. |
| **Copyrighted music** | The video can be muted or disqualified. | Use no music or a licensed track. |
| **Real customer data in the video** | Privacy and confidentiality risk. | Use the demo site or synthetic data; blur names if needed. |
| **No repo access** | Judges may want to inspect the code. | Public repo or explicit judge access. |
| **Submitting on the last day** | Network/power failures, timezone mistakes, swag exhaustion. | Submit by 19 December. |
| **Eligibility/tax surprises** | Prize payment can require W-8BEN and bank details. | Confirm age of majority, country eligibility, team members, tax status. |
| **No app icon/screenshots** | The sharing form and Devpost gallery look unfinished. | Use the provided icon and capture screenshots. |

## Eligibility and legal checklist

- [ ] The entrant is at least the age of majority in their country of residence.
- [ ] The entrant is not resident in an excluded country/territory (Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar, or OFAC-designated locations).
- [ ] Every team member is eligible and has a Devpost account.
- [ ] The project was newly created for this hackathon, or was updated/rebuilt on Forge after 27 October 2026 with a Forge manifest and at least one Forge module.
- [ ] The project was not developed with funding, contracts, or commercial licences from Atlassian or Devpost.
- [ ] Open-source dependencies comply with their licences; see `docs/ATTRIBUTION.md`.
- [ ] No third-party article text, stock imagery, or copied dashboard layout is bundled.
- [ ] The submission grants Atlassian the non-exclusive judging/promotion licence described in the rules.
- [ ] Tax forms (for example W-8BEN for non-US winners) and payment details are ready.
- [ ] The privacy policy is accurate and publicly reachable.

## Submission timeline (from 11 December)

| Date | Task | Owner |
| --- | --- | --- |
| 11 Dec | Register app; provision demo site; deploy production; run `forge lint` | Entrant |
| 12 Dec | Publish privacy/support pages; enable sharing; copy install link | Entrant |
| 13 Dec | Install link smoke test in incognito; install Jira + Confluence; enable Rovo | Entrant |
| 14 Dec | Seed Jira project + Confluence pages; run live test plan | Entrant |
| 15 Dec | Fix live issues; capture screenshots; prepare app icon | Entrant + agent |
| 16 Dec | Record 4:30 video; capture Rovo clip; edit and caption | Entrant |
| 17 Dec | Upload public YouTube video; write Devpost text | Entrant |
| 18 Dec | Final install-link test; judge-guide dry run | Entrant |
| 19 Dec | **Submit on Devpost** (early, for swag and buffer) | Entrant |
| 20–21 Dec | Buffer: fix broken links, re-record if needed | Entrant |
| 22 Dec, 12:00 pm PT | Hard deadline | — |

## Demo script (target 4:30)

Record against a live Forge demo site with realistic data. If a live site is genuinely unavailable, label demo mode clearly, but expect a lower presentation score.

| Time | Scene | What to show / say |
| --- | --- | --- |
| 0:00–0:20 | Problem | "A blocker is in Jira, the decision is in Confluence, and the release risk is in someone's head. Teams rebuild this context late." |
| 0:20–0:40 | Entry point | Open a Jira project → ContextFlow. Point out the live/demo badge and the selected project. |
| 0:40–1:25 | Overview | Health score with factor weights; verified counts; sprint pace; release card. Say which numbers are facts and which are estimates. |
| 1:25–2:15 | Blockers | Show a blocked issue, its evidence (status/link/label), and downstream impact. Filter by severity/owner. Explain why a done issue is never treated as blocked. |
| 2:15–3:00 | Context | Search Confluence for an SSO/runbook phrase. Open a page result, pin it to an issue, reload to show persistence. Mention keyword search and user permissions. |
| 3:00–3:40 | Release | Select fix version, show risk factors, forecast range, top risks, and the "not a commitment" note. Change the target date to show the gap/action. |
| 3:40–4:10 | Report + assistant | Generate a release report with source/limitations. Ask "What is blocked?" and show citations + estimate labels. |
| 4:10–4:30 | Rovo + architecture + honesty | Show the Rovo agent answering a grounded question, or state clearly that it is declared but not demonstrated. End on: all reads are `api.asUser()`, no external services, no write scopes, health/forecast are transparent heuristics. |

If the Rovo agent is tested successfully, add a 20-second clip of a grounded answer and mention the Best Agents bonus. If it is not tested, say it is declared and wired but not demonstrated. Honesty scores better than a broken claim.

Full shot list and narration: `docs/VIDEO.md`.

## Submission copy (starting point)

**Tagline:** Stop reconstructing project context from five tabs.

**Short description:**
> ContextFlow is a Forge app for Jira project pages that turns issues and Confluence pages into one evidence-based view: what is blocked, what it affects downstream, what the documentation says, and how risky the next release is. Every count is verified from Jira/Confluence; every score is a transparent estimate with visible inputs.

**Built with:** Atlassian Forge, React, Vite, JavaScript, Forge KVS, Jira REST v3, Confluence REST v1, Rovo agent/actions.

**What we learned:** the hard part is not computing a score; it is keeping facts, estimates, and missing data distinguishable when the output is used to make a release decision.

Full Devpost answers: `docs/DEVPOST.md`.

## Related documents

- `docs/SUBMISSION.md` — prioritized checklist from repository to Devpost
- `docs/DISTRIBUTION.md` — production deploy, sharing, installation link, troubleshooting
- `docs/JUDGE-GUIDE.md` — one-screen judge instructions
- `docs/PRIVACY.md` — privacy policy source
- `docs/SECURITY.md` — security model and data flow
- `docs/VIDEO.md` — video script, narration, YouTube metadata
- `docs/DEVPOST.md` — copy-paste submission answers
- `docs/TESTING.md` — automated, live, Rovo and install-link test plans
- `docs/LIMITATIONS.md` — honest technical and competition limitations
- `docs/site/` — publishable privacy, support and landing pages

## Final pre-submit check

- [ ] The install link works in a private browser window with a non-owner account.
- [ ] The app is installed on **both** Jira and Confluence.
- [ ] The Rovo agent appears and answers a grounded question (or the submission does not claim the bonus).
- [ ] The judge instructions fit on one screen and name the test project.
- [ ] The video is public, under 5 minutes, and shows the app working end to end.
- [ ] The video does not claim live Rovo if it was not tested.
- [ ] The video contains no real customer data and no unlicensed music.
- [ ] The repository contains no secrets, tokens, or personal data.
- [ ] Demo mode is labelled wherever it appears.
- [ ] The Devpost category is **Apps for Software Teams**.
- [ ] The Rovo bonus is selected only if the agent was actually tested.
- [ ] The submission is completed before **22 December 2026, 12:00 pm PT**.
