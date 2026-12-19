# Devpost submission copy

Copy-paste starting points for the Codegeist 2026 Devpost form. Replace every `[[PLACEHOLDER]]` before submitting.

> Do not submit this text until the install link, video, privacy page and judge guide actually exist. The copy describes a deployed app; if it is not deployed, the submission is not ready.

## Project basics

| Field | Value |
| --- | --- |
| Project name | **ContextFlow** |
| Tagline | **Stop reconstructing project context from five tabs.** |
| Category | **Apps for Software Teams** |
| Bonus | **Best Agents — Rovo/Assignable agents** (select only if the agent was live-tested) |
| Platform | Atlassian Forge |
| Install link | `https://developer.atlassian.com/console/install/0782ac2a-5337-4d5f-9592-17d4c38e6deb?signature=AYABeLH4Zy3nLqTgfas1b3H7OeAAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBmQZeqYOkuO%2FtKc8DFc8%2BVAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDIKZOxZh8OVHsF0x7QIBEIA7lDGnWkwN6fjkpcQWKR3fkLaScEkacUXFUCGYVD3vKdSv3yyAzMUZmDdyVHSH%2FTTGbfKWYxY5QGLvZScAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN4mTsr2XE65xSf5l0CNCVAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMh2ShN1rT2piTInA2AgEQgDuDE4C4j%2FA8XtLrNiIeAtXQLgr33r36LylYozsq1lY%2BwzsPZKJGNgf5fxJeERirDquAozivaCqXwDhEJQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAStEQ%2F815onCW%2BKmiMBChCAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwUFg9b5fgrqtvuLUACARCAO1fDoI8LIwSMr4SnkTDOQjM%2FQj0a4i%2BTUXSAMvqqAlXAig7PWJw%2B5cRjyknc8lBbJ0KCCQ3%2BgjXNl88VAgAAAAAMAAAQAAAAAAAAAAAAAAAAAFRXhSULLO%2FR8BQ9BwkdYfP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL8ulgVZIjR2%2B3J8jSQZO6Nz9K3Q2jONpbRGxOVEZRWaRXThPGU0IKMvb7krqrPQBifTxk8PGO35Xad5sGsVLmbBZ4%3D&product=jira&product=confluence` |
| Short install link | `https://angelicamatsebula98-coder.github.io/contextflow/install/` |
| Demo video | `https://youtu.be/los0N5-70A0` |
| Source code | `https://github.com/angelicamatsebula98-coder/contextflow` |
| Judge guide | `https://angelicamatsebula98-coder.github.io/contextflow/judge.html` |
| Privacy policy | `https://angelicamatsebula98-coder.github.io/contextflow/privacy.html` |
| Support | `https://angelicamatsebula98-coder.github.io/contextflow/support.html` |

## Elevator pitch (short description)

> ContextFlow is a Forge app for Jira project pages that turns issues and Confluence pages into one evidence-based view: what is blocked, what it affects downstream, what the documentation says, and how risky the next release is. Every count is verified from Jira/Confluence; every score is a transparent estimate with visible inputs; missing data stays missing.

## About the project

### Inspiration

Delivery context is scattered. A blocker lives in a Jira status field. The decision behind it lives in a Confluence page. The downstream impact lives in issue links. The release risk lives in someone's head. Teams reconstruct all of this manually, late, and differently every time.

We wanted a tool that answers the questions a software team actually asks before a release — *what is blocked, what does it affect, what does the documentation say, and are we ready?* — without inventing data to make the answer look complete.

### What it does

ContextFlow adds a project page to Jira with seven views:

- **Overview** — verified counts plus a weighted health estimate with visible factor inputs.
- **Blockers** — evidence chains from status, labels, flags and "is blocked by" links, plus downstream reachability through "blocks" links.
- **Context** — Confluence search under the user's permissions, with document-to-issue pins stored in Forge KVS.
- **Release** — per-fix-version risk, a 28-day throughput forecast with a range, top risks and recommended actions.
- **Reports** — Markdown reports for health, blockers and delays, release readiness, and team updates, with source, scope, limitations and estimate disclaimers.
- **Assistant** — a deterministic, rule-based assistant that cites the issue keys and page titles it used. It is not an LLM.
- **About** — data handling, formulas, limitations and attribution.

The same analysis is exposed to a **Rovo agent** through three Forge actions: project snapshot, documentation search, and release risk.

### How we built it

- **Forge** app with a `jira:projectPage` Custom UI, a resolver backend, and four Forge functions.
- **React 19 + Vite** frontend, plain JavaScript/JSX, original CSS and inline SVG icons.
- **Jira REST v3** through `api.asUser()`: project, JQL issue search, field discovery, versions, links, sprint fields.
- **Confluence REST v1 search** through `api.asUser()`: CQL keyword search with permission-aware health checks.
- **Forge KVS** for document pins, keyed by cloud id and project.
- **Shared deterministic analytics** for counts, blocker signals, health factors, release risk, forecast, reports and the assistant.
- **Rovo** `rovo:agent` plus three `action` modules that call the same backend services.
- **40 Vitest tests** covering analytics, demo data, CQL/HTML helpers, and manifest/handler correctness; ESLint and a production Vite build.

### Challenges

- **Keeping facts and estimates separate.** It is easy to compute a score and present it as truth. We made the distinction structural: verified counts and evidence are labelled as verified; health, severity, risk and forecast are labelled as estimates with visible inputs; missing or truncated data is surfaced.
- **Permission-safe context.** Every Jira and Confluence read runs as the signed-in user. The app cannot bypass permissions, and it degrades when Confluence is unavailable instead of fabricating results.
- **Blocker direction.** A "blocks" link and a "is blocked by" link mean different things. We normalise the direction, ignore done issues, and cap traversal so cycles and deep graphs do not hang the page.
- **Honest forecasting.** A forecast with no recent completions is worse than no forecast. The app shows "no forecast" and explains why instead of inventing a date.
- **Demo vs live.** The local preview uses synthetic data; the live path uses real APIs. We label demo data everywhere so it cannot be mistaken for a customer's data.

### Accomplishments

- A complete seven-view product, not a single-screen demo.
- A strict **verified vs estimated** contract carried through the UI, reports, assistant and Rovo output.
- Blocker **evidence chains** and **downstream reachability**, not just a filtered issue list.
- **Document-to-issue pins** that persist in Forge KVS and survive reloads.
- A **transparent release-risk model** with a range forecast and an explicit "not a commitment" note.
- **Read-only, user-scoped** access with no external backend, no external LLM and no write scopes.
- 40 automated tests, lint, build and a manual browser pass.

### What we learned

The hard part is not computing a score. It is keeping facts, estimates and missing data distinguishable when the output is used to make a release decision. A dashboard that looks confident but hides its inputs is worse than one that says "I do not have enough data."

We also learned how much of Forge distribution happens outside the code: production deployment, the Developer Console sharing form, public privacy/support URLs, installing on both Jira and Confluence, and enabling the Rovo agent. A working app with a broken install link is not a working entry.

### What's next

- Live Rovo testing on a Rovo-enabled enterprise demo site, with recorded action logs.
- More live-site validation across different custom-field and sprint configurations.
- A per-user or per-issue access check for pin metadata if shared pins become a concern.
- Marketplace hardening: privacy/security review, support process, data-residency review.
- Optional Teamwork Graph and Atlassian MCP integrations, if they add real value rather than badge-chasing.

## Built with

```text
Atlassian Forge
React 19
Vite
JavaScript / JSX
CSS
Forge KVS
Jira REST API v3
Confluence REST API v1
Rovo agent and actions
Vitest
ESLint
```

## "Try it out" links

| Label | URL |
| --- | --- |
| Install ContextFlow | `https://developer.atlassian.com/console/install/0782ac2a-5337-4d5f-9592-17d4c38e6deb?signature=AYABeLH4Zy3nLqTgfas1b3H7OeAAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBmQZeqYOkuO%2FtKc8DFc8%2BVAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDIKZOxZh8OVHsF0x7QIBEIA7lDGnWkwN6fjkpcQWKR3fkLaScEkacUXFUCGYVD3vKdSv3yyAzMUZmDdyVHSH%2FTTGbfKWYxY5QGLvZScAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN4mTsr2XE65xSf5l0CNCVAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMh2ShN1rT2piTInA2AgEQgDuDE4C4j%2FA8XtLrNiIeAtXQLgr33r36LylYozsq1lY%2BwzsPZKJGNgf5fxJeERirDquAozivaCqXwDhEJQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAStEQ%2F815onCW%2BKmiMBChCAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwUFg9b5fgrqtvuLUACARCAO1fDoI8LIwSMr4SnkTDOQjM%2FQj0a4i%2BTUXSAMvqqAlXAig7PWJw%2B5cRjyknc8lBbJ0KCCQ3%2BgjXNl88VAgAAAAAMAAAQAAAAAAAAAAAAAAAAAFRXhSULLO%2FR8BQ9BwkdYfP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL8ulgVZIjR2%2B3J8jSQZO6Nz9K3Q2jONpbRGxOVEZRWaRXThPGU0IKMvb7krqrPQBifTxk8PGO35Xad5sGsVLmbBZ4%3D&product=jira&product=confluence` |
| Install ContextFlow (short) | `https://angelicamatsebula98-coder.github.io/contextflow/install/` |
| Watch the demo | `https://youtu.be/los0N5-70A0` |
| Judge guide | `https://angelicamatsebula98-coder.github.io/contextflow/judge.html` |
| Source code | `https://github.com/angelicamatsebula98-coder/contextflow` |
| Privacy policy | `https://angelicamatsebula98-coder.github.io/contextflow/privacy.html` |

## How the technology requirement is met

> ContextFlow is a Forge app installed as a Jira project page. It reads Jira projects, issues, links, fields, sprint values and fix versions through `api.asUser()`. It searches Confluence with CQL through `api.asUser()`, under the same user permissions, and stores document pins in Forge KVS. The same services are exposed to a declared Rovo agent through three Forge `action` modules. The app has no external backend, no external AI service, and requests only read scopes plus app storage.

## Judge testing instructions (short version)

> 1. Open the installation link and install ContextFlow on **Jira**.
> 2. Open the same link again and install it on **Confluence**. Live context search needs both.
> 3. Open a Jira project → **Project pages** → **ContextFlow**.
> 4. If the project has little data, use the **Demo** switch; it is labelled synthetic.
> 5. Test Overview → Blockers → Context → Release → Reports → Assistant.
> 6. For the Rovo bonus: **Chat → Browse Agents → ContextFlow Analyst → Enable**, then ask `Is release 2.4 at risk?`
>
> Full guide: `https://angelicamatsebula98-coder.github.io/contextflow/judge.html`

## Bonus write-up — Best Agents (only if tested)

> ContextFlow declares a `rovo:agent` named **ContextFlow Analyst** and three reusable `action` modules:
>
> - `cf-project-snapshot` — verified Jira counts, top blockers, overdue issues, release risk and a transparent health estimate for a project.
> - `cf-search-documents` — Confluence search under the invoking user's permissions, returning titles, spaces, excerpts and URLs.
> - `cf-release-risk` — release readiness, forecast, evidence and recommended actions for a fix version or the whole project.
>
> The actions call the same backend services as the dashboard and use `api.asUser()`. The prompt forbids invented issue keys, people, dates and page titles, and tells the agent to label estimates and surface missing data. The agent is read-only: there is no create, edit or transition action.
>
> **Evidence:** `Live Rovo Chat test on 17 Dec 2026, recorded in the demo video`, `the agent answer cites CLSD-6, CLSD-5 and CLSD-3 from the installed app`.

If the agent was not tested, do **not** select the bonus. Replace this section with:

> The Rovo agent and three actions are declared and wired to the same services, but a live Rovo conversation was not demonstrated before submission. The bonus is not claimed as verified.

## Gallery captions

| Image | Caption |
| --- | --- |
| Overview | Verified Jira counts plus a transparent health estimate with factor inputs. |
| Blockers | Evidence chains and downstream reachability, not a flat issue list. |
| Context | Confluence search under the user's permissions, with document-to-issue pins. |
| Release | Per-version risk, a 28-day forecast range and recommended actions. |
| Reports | Markdown reports with source, scope, limitations and estimate disclaimers. |
| Assistant | Grounded answers with citations to the issues and pages used. |
| Rovo | The ContextFlow Analyst agent calling a grounded action. |

## Final checks

- [ ] Every `[[PLACEHOLDER]]` is replaced.
- [ ] The install link works in a private window with a non-owner account.
- [ ] The video is public and under 5 minutes.
- [ ] The category is **Apps for Software Teams**.
- [ ] The bonus is selected only if the Rovo agent was tested.
- [ ] The privacy policy and support links load.
- [ ] The repository is public or judges have access.
- [ ] The submission is saved and confirmed on Devpost before 22 December 2026, 12:00 pm PT.
