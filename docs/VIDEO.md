# Demo video plan (public YouTube, under 5 minutes)

The video is 20% of the score and the only way judges see the intended journey before they install. It must show the app working end to end, say who it is for and why it matters, and fit under five minutes.

Target length: **4:30**. Hard limit: **under 5:00**. Judges are not required to watch beyond five minutes, so put the product on screen early.

## Published video

- **Public URL:** `https://youtu.be/los0N5-70A0`
- **Duration:** 4:58 (under the Devpost limit)
- **Source file:** `ContextFlow-demo-WITH-ROVO-SILENT.mp4`
- **Content:** live Jira/Confluence walkthrough with voice-over, followed by a silent Rovo/ContextFlow Analyst screen section.

## Hard requirements

- [x] Uploaded to **YouTube** and set to **Public** (not private/unlisted).
- [x] **Under 5 minutes.**
- [ ] Shows the app **working**, not just slides.
- [ ] Explains the problem, the audience, and why it matters.
- [ ] Shows any bonus-prize specifics you claim (for the Rovo bonus, show the agent actually answering).
- [ ] No copyrighted music you do not own.
- [ ] No real customer data, secrets, or personal information.
- [ ] English narration or English subtitles.

## Before recording

| Item | Check |
| --- | --- |
| Site | Forge demo site with Jira, Confluence and Rovo |
| App | Production deployment installed on **both** Jira and Confluence |
| Data | A Jira project with 20+ issues, due dates, issue links, fix versions, 2+ assignees |
| Confluence | 5–10 pages: ADR, requirements, runbook, release checklist, SSO decision |
| Rovo | Agent enabled and tested; keep a working prompt ready |
| Browser | Clean profile, 100% zoom, bookmarks hidden, notifications off |
| Text size | Use ContextFlow's topbar **A− / A+** control (default 115%). Do not use browser zoom below 100% — fractional zoom makes text soft. |
| Display | Set the captured display to **100% scaling**. Fractional Windows scaling (125%/150%) softens the capture even at 1080p. |
| Recorder | OBS or similar, 1920×1080 (or 2560×1440), 60 fps, high bitrate; capture the browser window natively, never record small and upscale. |
| Resolution | 1920×1080 or 2560×1440; 30/60 fps |
| Audio | USB mic or headset; test levels; no keyboard clatter |
| Cursor | Large/highlighted cursor if your recorder supports it |
| Captions | Generate and correct them; do not rely on auto-captions alone |
| Backups | Record a second take of the Rovo clip and the report download |

Use the **Demo** switch only for a short fallback if live data is unavailable. The main path should be live.

### Why text can look blurry

- **Browser zoom below 100%** is the usual cause. Chrome resamples the whole page, so 14px type turns soft. Keep zoom at 100% and use ContextFlow's **A− / A+** control instead.
- **Fractional display scaling** (Windows 125%/150%) does the same thing at the OS level. Capture on a display set to 100%.
- **Recording a small window and enlarging it later** always blurs. Record 1920×1080 natively; if you need a tighter shot, cut to a zoomed still or re-record the window at the larger size.
- **Low bitrate** smears small uppercase labels. Use "indistinguishable" / high-quality settings and at least ~12 Mbps at 1080p.
- **Link previews and notifications** can pop over the app mid-take. Use a clean browser profile with notifications off.

## Shot list and narration

### 0:00–0:20 — Problem

**Screen:** A Jira board or issue, then a Confluence page, then the ContextFlow entry point. Quick cuts.

**Narration:**
> "A blocker is in Jira. The decision behind it is in Confluence. The release risk is in someone's head. Teams rebuild this context late, manually, and differently every time. ContextFlow joins those sources without inventing data."

**On-screen text:** `Jira + Confluence + release risk — one evidence-based view`

### 0:20–0:40 — Entry point

**Screen:** Open a Jira project → **Project pages** → **ContextFlow**. Point to the project key, **Live** badge, and health estimate.

**Narration:**
> "ContextFlow is a Forge app on the Jira project page. It reads the project as the signed-in user, so it never shows more than that person can already see."

**On-screen text:** `Forge app · user-scoped · read-only`

### 0:40–1:25 — Overview

**Screen:** Scroll the metric cards, then the health factor breakdown. Hover/point to **Verified** and **Estimate** labels. Show the sprint pace and release card.

**Narration:**
> "The overview separates facts from estimates. These counts are verified from Jira: open, done, overdue, blocked, unassigned. The health score is an estimate, and every factor shows its weight and inputs — delivery progress, schedule pressure, blocker load, workload balance, sprint pace. If data is missing or the 300-issue cap is reached, the app says so instead of guessing."

**On-screen text:** `Verified counts · transparent estimate · missing data stays missing`

### 1:25–2:15 — Blockers

**Screen:** Open **Blockers**. Select a critical signal. Expand **Show all evidence and downstream**. Show the status, label, flag, and issue-link evidence. Use the severity filter. Open a downstream issue.

**Narration:**
> "A blocker is not a red badge. It is evidence: a blocked status, a blocker label, a flag, or an unresolved 'is blocked by' link. ContextFlow shows the evidence and then walks the 'blocks' links to count what is downstream. A done issue is never treated as blocked, even if it still has an old link."

**On-screen text:** `Evidence chain → downstream reachability`

### 2:15–3:00 — Context

**Screen:** Open **Context**. Search `SSO` or `release checklist`. Show the result count, title, space, excerpt and date. Open a result. Select an issue, press **Pin**, reload, show the pin persists. Press **Unpin**.

**Narration:**
> "This is the part Jira cannot answer: why does the work exist, and where is the decision documented? Context searches Confluence with the user's permissions. Results are keyword matches, not semantic search, and restricted pages stay hidden. Pin a page to an issue and the evidence stays attached to the work — page metadata only, never the page body."

**On-screen text:** `Confluence search · document-to-issue pins · permission-safe`

### 3:00–3:40 — Release

**Screen:** Open **Release**. Select fix version `2.4`. Show risk level, score, factors, forecast range, top risks, actions. Change the target date earlier; show the risk/action change.

**Narration:**
> "Release risk combines overdue work, unresolved blockers, dependency exposure, ownership gaps and scope pressure. The forecast uses the last 28 days of throughput and shows a range, not a promise. Change the target date and the gap and recommended actions update. This is a decision aid, not a commitment."

**On-screen text:** `Release risk · 28-day forecast · not a commitment`

### 3:40–4:10 — Report + assistant

**Screen:** Open **Reports**. Click **Release readiness**; the report generates immediately and scrolls into view. Show the source, scope, limitations and estimate disclaimer. Press **Download .md** (show the file). Open **Assistant**, ask `What is blocked?`; show citations.

**Narration:**
> "Every view can become a report: health, blockers and delays, release readiness, or a team update. The report carries its scope, source, limitations and the estimate disclaimer, so it can be shared without stripping the caveats. The in-app assistant is deterministic and cites the issue keys and page titles it used. It is not an LLM."

**On-screen text:** `Markdown reports · grounded assistant · citations`

### 4:10–4:30 — Rovo + architecture + close

**Option A — Rovo tested (use this):**

**Screen:** Open Rovo Chat → **ContextFlow Analyst**. Ask `Is release 2.4 at risk?` Show the answer with real issue keys and estimate labels. Cut back to the architecture line.

**Narration:**
> "The same services are exposed to a Rovo agent through three Forge actions: project snapshot, documentation search, and release risk. The agent answers from the same evidence, under the same permissions. No external backend, no external LLM, no write scopes. ContextFlow: build with context, ship with confidence."

**On-screen text:** `Rovo agent · 3 grounded actions · Best Agents bonus`

**Option B — Rovo not tested:**

**Screen:** Show the About/architecture view or the manifest's Rovo modules. Do not fake an agent answer.

**Narration:**
> "The Rovo agent and three actions are declared and wired to the same services, but I have not demonstrated a live Rovo conversation in this build, so I am not claiming the bonus as verified. What is verified is the Jira and Confluence path: user-scoped reads, no external backend, no write scopes. ContextFlow: build with context, ship with confidence."

**On-screen text:** `Rovo declared and wired · not live-demonstrated in this cut`

## YouTube metadata

**Title:**
`ContextFlow — evidence-based project intelligence for Jira & Confluence (Codegeist 2026)`

**Description:**
```text
ContextFlow is a Forge app for Jira project pages that turns Jira issues and Confluence pages into one evidence-based view: what is blocked, what it affects downstream, what the documentation says, and how risky the next release is.

Every count is verified from Jira/Confluence. Every score is a transparent estimate with visible inputs. Missing data is shown as missing. No external backend, no external LLM, no write scopes.

Built for Atlassian Codegeist 2026 — Apps for Software Teams.
Bonus entered: Best Agents (Rovo).

Install link and judge instructions: https://angelicamatsebula98-coder.github.io/contextflow/install/
Judge guide: https://angelicamatsebula98-coder.github.io/contextflow/judge.html
Source: https://github.com/angelicamatsebula98-coder/contextflow
Privacy: https://angelicamatsebula98-coder.github.io/contextflow/privacy.html
```

**Tags:**
`Atlassian, Forge, Jira, Confluence, Rovo, Codegeist, project management, release management, blockers, developer tools`

**Thumbnail:** ContextFlow app icon on the dark background, title `ContextFlow`, subtitle `Jira + Confluence evidence`. 1280×720.

**Chapters (optional):**
```text
0:00 Problem
0:20 Entry point
0:40 Overview
1:25 Blockers
2:15 Context
3:00 Release
3:40 Reports + assistant
4:10 Rovo + architecture
```

## Editing rules

- Cut dead time: page loads, typing, and "umms".
- Zoom to the evidence and the estimate labels; judges watch on laptops.
- Keep the cursor deliberate. Do not scroll while narrating a different panel.
- Use short on-screen labels; do not cover the UI.
- Add captions and correct product names: **Jira**, **Confluence**, **Forge**, **Rovo**, **ContextFlow**.
- Do not use music you do not have rights to. Silence is fine.
- Do not show real names, emails, customer projects, or tokens. Use the demo site/synthetic data.
- Do not claim "AI-powered" for the in-app assistant; it is rule-based. The Rovo agent is the generative path.

## Post-record checklist

- [x] Duration is under 5:00 (published cut is 4:58).
- [x] The app is visible in the first 30 seconds.
- [x] The live Jira + Confluence path is shown, not only demo mode.
- [x] Facts vs estimates are visibly distinguished.
- [ ] The report download is shown.
- [x] The Rovo clip is real (silent append from the original recording).
- [x] No secrets, real customer data, or unlicensed music.
- [x] YouTube visibility is **Public**.
- [ ] The video plays in a private window without signing in.
- [x] The link is pasted into the judge guide.
- [ ] The link is pasted into Devpost.
