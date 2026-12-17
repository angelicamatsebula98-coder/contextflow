# Limitations

ContextFlow is designed to be **honest about what it knows**. This page lists the technical, product, and competition limitations that matter when judging or operating it.

## 1. Facts vs estimates

| Kind | Examples | Guarantee |
| --- | --- | --- |
| **Verified** | Issue counts, statuses, due dates, assignees, fix versions, issue links, page titles/URLs | Read from Jira/Confluence at request time with the user's permissions. Not cached as truth. |
| **Estimate** | Health score/category, blocker severity, release risk score/level, throughput forecast, workload balance | Transparent heuristic. Inputs, weights, evidence, and confidence are shown. |
| **Synthetic** | Everything in demo mode | Fixed demo dataset, labelled as demo on every surface that could be mistaken for live data. |

No score is an Atlassian measure. No score is a prediction from a trained model. No missing value is filled with a plausible-looking guess.

## 2. Data scope and volume

- **300-issue cap per snapshot.** The backend fetches up to 3 pages × 100 issues. When the cap is reached, `meta.truncated` is true and the UI warns that later issues may be missing.
- **Scope is not lifetime history.** JQL is:
  `project = KEY AND (statusCategory != Done OR resolved >= -90d)`
  Therefore "completion" is completion **within the fetched scope**, not the project's lifetime completion rate. Old resolved issues are excluded by design to keep the request bounded.
- **One project at a time.** Cross-project portfolio analysis is not implemented.
- **No issue descriptions or comments are fetched.** Blocker detection cannot see a blocker mentioned only in a comment or description.
- **No attachments, changelogs, worklogs, or dev-panel data.**
- **No custom JQL editor.** The scope is fixed and documented.
- **Field discovery is heuristic.** Story Points, Sprint, Flagged, and Epic Link are matched by field name and fall back to common ids. Unusual custom-field setups may produce missing data and lower confidence.
- **Sprint data comes from issue fields, not the board API.** There is no velocity, capacity, or burndown calculation. The active sprint is inferred from the sprint values on fetched issues.
- **Links to issues outside the fetched scope** can still be counted as downstream keys, but their details may be unavailable.

## 3. Health score

The health score is a weighted heuristic:

| Factor | Weight | Basis |
| --- | --- | --- |
| Delivery progress | 25 | completion rate in scope |
| Schedule pressure | 25 | overdue rate, due-soon share, due-date coverage |
| Blocker load | 20 | blocked share + absolute blocked count |
| Workload balance | 15 | distribution of open issues across assignees |
| Sprint stability | 15 | completion vs elapsed time; removed and weights renormalised when no sprint |

Limitations:

- It cannot see capacity, holidays, leave, rework, or unlogged dependencies.
- Workload balance counts **issues**, not effort, points, or hours.
- Low due-date coverage deliberately caps schedule confidence but still produces a score.
- The category thresholds (`Healthy`/`Stable`/`Watch`/`At risk`) are product choices, not industry standards.
- The score is sensitive to the 90-day scope. A project with lots of recently resolved work can look healthier than its current open work deserves.
- With fewer than 10 issues or low due-date coverage, confidence is reported as low, but the number is still shown.

## 4. Blocker detection and downstream impact

A blocker is detected when at least one Jira signal exists:

- status text/category indicating blocked,
- a label such as `blocked`/`impediment`,
- the Flagged field,
- an unresolved "is blocked by" issue link,
- explicit textual signals in the summary (where implemented).

Limitations:

- **Verbal blockers are invisible.** If the team knows it is blocked but Jira does not, ContextFlow will not guess.
- A "blocks" link is treated as a dependency direction. Incorrect or stale links produce incorrect impact.
- Downstream traversal follows `blocks` links breadth-first, capped at 30 visited nodes per blocked issue. Deep or cyclic graphs are bounded.
- The impact count is a count of reachable keys, not a schedule-impact simulation.
- Cross-project links are counted only if Jira returns them on the fetched issue.
- Detection thresholds and severity weights are heuristics; different teams may disagree with the ordering.

## 5. Release risk and forecast

Release risk combines overdue rate, blockers, dependency exposure, ownership gaps, and scope pressure. The forecast:

- counts issues resolved in the **last 28 days**,
- divides by 4 to estimate throughput per week,
- divides open scope by throughput to estimate weeks remaining,
- shows a range of roughly 75%–135% of the estimate.

Limitations:

- **No forecast without recent completions.** The app says so instead of inventing a date.
- Assumes throughput stays constant; it cannot model scope growth, hiring, holidays, or incidents.
- Uses issue counts, not story points or effort.
- A small sample (for example 2 completed issues in 28 days) produces a volatile forecast. The confidence remains low/medium, but the date is still shown with its caveat.
- Fix-version due dates come from Jira; a missing release date weakens schedule exposure.
- The risk score is a heuristic, not a probability of shipping.
- The "Critical/High/Medium/Low" levels are product thresholds, not Atlassian definitions.

## 6. Confluence context search

- Uses the Confluence **v1 search API** (`/wiki/rest/api/search`) with **CQL**.
- **Keyword matching, not semantic search.** It does not embed, rerank with a model, or answer from page bodies.
- Builds one `title ~`/`text ~` clause per meaningful term (up to 8) and ANDs them. Too many terms narrow results quickly.
- Returns at most **12 pages** in the UI (backend caps the request at 25).
- Returns titles, spaces, URLs, timestamps, and short plain-text excerpts. **Page bodies are not fetched or stored.**
- Search runs as the user. Restricted pages stay restricted.
- The project key is **not** ANDed into CQL, because most pages do not literally contain the key. This improves recall but means results are not strictly project-scoped; the UI labels them as Confluence matches, not project documentation.
- The health check performs a separate search request, so opening the Context tab/search can make two Confluence calls.
- Confluence may be unavailable (not installed, no permission, outage). The Jira dashboard degrades; context search does not fabricate results.

## 7. In-app assistant

- **Deterministic and rule-based, not an LLM.** It recognises intents and patterns (blockers, release, health, documentation, issue lookup) and renders answers from the computed snapshot.
- It can decline or state that it lacks data, but it cannot reason generally or answer arbitrary questions.
- Citations are issue keys/page titles from the snapshot/results; it does not synthesise new sources.
- Documentation questions trigger Confluence search only when the question matches documentation intent and meaningful terms remain.
- It does not read issue descriptions, comments, or page bodies.
- The Rovo agent is the generative path, and it is separately limited and untested (below).

## 8. Rovo integration

- The manifest declares `rovo:agent` and three `action` modules. They are wired to the same backend functions.
- **No live Rovo conversation has been tested.** Agent discovery, action selection, prompt adherence, and response quality are unverified.
- Rovo must be activated on the site; availability varies by plan/rollout.
- App-based agents only access data in the workspace where the app is installed.
- Actions use `api.asUser()`; if the invoking user lacks project/space access, the action should fail with a permission error rather than broaden access.
- Inputs come from an LLM and are treated as untrusted: the project key is validated, search text is capped/sanitised, and no write action exists.
- Rovo action output is capped by platform limits; large projects may be summarised rather than fully enumerated.
- The agent prompt forbids invented keys/people/dates, but prompt compliance is ultimately model behaviour, not a hard guarantee. The backend returns structured evidence to reduce the risk.

## 9. Permissions, storage, and privacy

- The app is **read-only** for Jira and Confluence. It cannot change issues, pages, or links.
- All customer-content reads use `api.asUser()`. The app cannot see more than the signed-in user.
- **Pins are shared per installation/project, not per user.** Any user who can open the project page can see pin metadata (title, space, excerpt, URL) for that project. Do not pin restricted content into a broadly visible project.
- Pin storage key: `cf.pins.<cloudId>.<PROJECT_KEY>`. There is no automatic purge UI beyond unpinning. Uninstalling the app stops access; platform data-retention rules apply.
- No external services, analytics, or external LLM. No secrets in the frontend.
- The app has no admin configuration surface, no audit log, and no export beyond copying/downloading a generated report.
- Error messages may include Jira/Confluence API text; they are shown to the user but not written to external logs by this code.

## 10. Platform and UI

- Target module: **`jira:projectPage`** with Forge Custom UI. There is no global page, issue panel, Confluence macro, or Marketplace listing.
- The local preview is **not** a Forge runtime. It uses synthetic data and a preview adapter; it cannot prove live API behaviour.
- `@forge/bridge` is loaded lazily because evaluating it outside an Atlassian iframe throws. In a broken embedded context, the app shows a bridge error instead of silently falling back to demo data.
- CSP allows inline styles (`'unsafe-inline'`) because the Custom UI stylesheet is inlined. No external scripts/fonts/images are loaded.
- The design uses an original dark theme and inline SVG icons. It has not been tested in Safari, Firefox, or on mobile devices.
- Accessibility was designed in (skip link, focus styles, text badges, `aria-live`, reduced motion) but **not audited with a screen reader or automated axe run**.
- Large projects can make the first snapshot slower; there is no incremental loading per view, only a snapshot refresh.
- There is no offline mode, no caching of Jira issue data, and no background sync.

## 11. Competition-specific limitations

These are not code defects, but they affect how the entry can honestly be presented:

- **No deployment or installation link has been produced.** There is no production deployment, no Developer Console sharing link, and no live Jira/Confluence test yet. Those are entrant deliverables, not repository deliverables.
- **Public pages are drafted, not published.** `docs/site/` contains privacy, support and judge pages, but they still contain placeholders and have no public HTTPS URLs. The Developer Console sharing form requires both a support URL and a privacy policy URL.
- **No demo video or gallery screenshots exist yet.** A public YouTube video under five minutes and a Devpost gallery are required for a complete entry.
- **No Rovo test.** The bonus category requires a working agent; declaring it is not the same as demonstrating it.
- **No Marketplace listing.** The Marketplace bonus is not pursued in this build.
- **No MCP or Teamwork Graph integration.** Those bonus categories are out of scope.
- **Demo data is synthetic.** Judges must be told when they are seeing demo mode.
- **Judge environment differences.** Field names, sprint configuration, permissions, Confluence availability, and Rovo activation can all change what judges see.
- **Deadline risk.** Registration, deployment, site setup, demo recording, and Devpost submission must be completed before **22 December 2026, 12:00 pm PT**. The repository does not do those for you.
- **No legal/privacy review.** The drafted privacy policy is a product notice, not legal advice. A public Marketplace release would require legal review, a security questionnaire, a support process, and Atlassian review.

## 12. What would improve confidence most

1. Deploy to a real Jira + Confluence site and run the live test plan in [TESTING.md](TESTING.md).
2. Publish the privacy, support and judge pages, enable Developer Console sharing, and test the installation link in a private window with a non-owner account.
3. Test with a non-admin user and a restricted Confluence space.
4. Run a real Rovo conversation and record the outputs.
5. Run axe/Lighthouse and a screen-reader pass.
6. Validate field discovery against several real sites with different custom fields.
7. Add resolver integration tests with mocked Forge APIs.
8. Add a per-user or per-issue access check for pins if shared pin metadata is a concern.
