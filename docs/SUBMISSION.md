# Submission checklist — Codegeist 2026

This is the short, prioritized path from “working repository” to “submitted entry”. The detailed rules and judging map are in [CODEGEIST.md](CODEGEIST.md). Distribution specifics are in [DISTRIBUTION.md](DISTRIBUTION.md).

> **Current state (17 Dec 2026):** the app is implemented, lint-clean, tested (40/40), built, **deployed to production v2.8.0**, and installed on Jira + Confluence at `one-atlas-ozmc.atlassian.net` (app id `ari:cloud:ecosystem::app/0782ac2a-5337-4d5f-9592-17d4c38e6deb`). Live checks passed on the real `CLSD` project: all seven tabs loaded with real data, Confluence search returned 12 real results, pinning to `CLSD-1` persisted in Forge storage, and **ContextFlow Analyst answered a grounded Rovo Chat question with real issue keys**. Public pages are live at `https://angelicamatsebula98-coder.github.io/contextflow/`. Still outstanding: Developer Console **Sharing** install link, demo video, screenshots, and the Devpost submission.

## Definition of done

The submission is ready only when all of these are true:

- [x] A **production** Forge deployment exists.
- [ ] Developer Console → Distribution → **Sharing** is enabled (not “Sharing within organization”).
- [ ] The app is free/unlicensed and **not** submitted for Marketplace listing.
- [ ] The installation link works in a **private window** with a **non-owner** Atlassian account.
- [x] The app installs on **Jira and Confluence** (live UI exercised on `CLSD`); the Context tab searched real Confluence pages and pinning persisted.
- [x] The Rovo agent is enabled and answered a grounded question on `one-atlas-ozmc.atlassian.net` (17 Dec 2026). Best Rovo Agents bonus may be claimed.
- [x] Public **privacy policy**, **support**, **judge guide**, and **terms** URLs load while signed out.
- [x] A **public YouTube** demo under **5:00** shows the app working end to end: `https://youtu.be/los0N5-70A0`.
- [ ] Devpost has the category, bonus, video, description, technology answer, install link, and judge instructions.
- [ ] The submission is saved and confirmed before **22 December 2026, 12:00 pm PT**.

## Phase 0 — lock the local build

- [x] Source implemented: seven views, resolvers, Jira/Confluence clients, KVS pins, analytics, reports, assistant, Rovo agent/actions.
- [x] `npm run verify` passes: 0 lint errors, 40/40 tests, production build.
- [x] Local preview exercised at `http://localhost:5175/ContextFlow` with the built-in text-size control (default 115%, 100–145%).
- [x] Public pages drafted in `docs/site/` and a 512×512 icon rendered.
- [ ] Re-run `npm run verify` on the exact commit that will be deployed. (Re-run clean on 13 Dec 2026: 0 lint errors, 40/40 tests, 168 modules.)
- [ ] Confirm no real secrets, customer data, or personal data are in the repo or ZIP.

## Phase 1 — register and deploy

Do this first. Nothing judge-facing works without it.

```powershell
npm install -g @forge/cli@latest
forge login
cd C:\xampp\htdocs\ContextFlow
forge register
npm run verify
npm run build
forge deploy -e production
```

- [x] `forge register` wrote a real `app.id` into `manifest.yml`; keep it.
- [x] `forge lint` passes against the registered app.
- [x] `forge deploy -e production` succeeds.
- [x] `forge site provision` created the demo site **`one-atlas-ozmc.atlassian.net`** (needed for testing/video, not for judges).
- [x] Installed on the demo site for both products (production, version 2):

```powershell
forge install -e production -d -p Jira --confirm-scopes --non-interactive
forge install -e production -d -p Confluence --confirm-scopes --non-interactive
```

- [ ] Open a Jira project → **Project pages** → **ContextFlow** and confirm the live header, project selector, and Context tab.
- [ ] If the app page is blank, rebuild and redeploy; the frontend bundle is `static/contextflow/build`.

## Phase 2 — publish the public pages

The sharing form requires a public support URL and privacy policy URL.

- [ ] Choose a host: GitHub Pages, Netlify Drop, Cloudflare Pages, or your own site.
- [ ] Upload `docs/site/` as the site root.
- [x] Replace every placeholder with the live URLs:
  - Install: `https://angelicamatsebula98-coder.github.io/contextflow/install/`
  - Demo video: `https://youtu.be/los0N5-70A0`
  - Repository: `https://github.com/angelicamatsebula98-coder/contextflow`
  - Judge guide: `https://angelicamatsebula98-coder.github.io/contextflow/judge.html`
  - Privacy: `https://angelicamatsebula98-coder.github.io/contextflow/privacy.html`
  - Support: `https://angelicamatsebula98-coder.github.io/contextflow/support.html`
- [ ] Check for leftovers: `Select-String -Path docs\site\*.html -Pattern '\[\['`.
- [ ] Confirm the privacy and support URLs return HTTP 200 in a private window.
- [ ] Confirm the support mailbox is real and monitored.

Detailed hosting steps: [docs/site/README.md](site/README.md).

## Phase 3 — enable sharing and test like a judge

1. Open <https://developer.atlassian.com/console/myapps/>.
2. Select ContextFlow → **Distribution** → **Edit**.
3. Select **Sharing**, not “Sharing within organization”.
4. Fill in app name, description, company, support URL, privacy policy URL, and the data question.
5. Select **Jira and Confluence**.
6. Save and copy the **installation link**.

- [ ] Installation link copied.
- [ ] Link opens in a private/incognito window while signed in as a **different** Atlassian account.
- [ ] Install screen shows the icon, description, support/privacy links, and only the four documented scopes.
- [ ] Install on Jira; run the link again and install on Confluence.
- [ ] Live Jira counts match the documented JQL scope.
- [ ] Confluence search returns real pages and respects permissions.
- [ ] Pin a document, reload, confirm it persists; unpin and confirm it disappears.
- [ ] Release risk and forecast show estimates and the “not a commitment” note.
- [ ] Reports generate, copy, and download with source/scope/limitations.
- [ ] Assistant answers cite real issue keys/page titles.
- [x] Rovo agent appears in **Chat → Browse Agents**, is enabled, and answered a grounded question (17 Dec 2026).
- [ ] `forge logs` shows no repeated errors during the smoke test.

If any check fails, fix it before recording the video. A broken install link is an automatic loss on functionality.

## Phase 4 — seed the live data

- [ ] Jira project with at least 20 issues, due dates, issue links, fix versions, and two assignees.
- [ ] At least one intentionally blocked issue with evidence (status/label/flag/“is blocked by”).
- [ ] At least one overdue issue and one unassigned issue.
- [ ] Five to ten Confluence pages: ADR, requirements, runbook, release checklist, SSO decision.
- [ ] A fix version with mixed done/open work.
- [ ] If possible, a restricted space or page to prove permission-safe search.

## Phase 5 — record the video

Target **4:30**, hard limit **under 5:00**, public on YouTube. Full script and narration: [VIDEO.md](VIDEO.md).

- [ ] App visible in the first 30 seconds.
- [ ] Live Jira + Confluence path shown, not only demo mode.
- [ ] Verified counts vs estimates visibly explained.
- [ ] Blockers → evidence → downstream shown.
- [ ] Context search → pin → reload shown.
- [ ] Release risk + forecast + target-date change shown.
- [ ] Report download shown.
- [ ] Assistant citations shown.
- [ ] Rovo clip is real, or the video explicitly says it is not demonstrated.
- [ ] No real customer data, secrets, or unlicensed music.
- [ ] YouTube visibility is **Public**, not unlisted/private.
- [ ] The video plays while signed out in a private window.

## Phase 6 — prepare the submission assets

- [x] 512×512 app icon: `docs/site/contextflow-icon-512.png` (also in `static/contextflow/assets/`).
- [ ] 5–7 screenshots for the Devpost gallery: Overview, Blockers, Context, Release, Reports, Assistant, Rovo.
- [ ] Public judge guide: publish `docs/site/judge.html` or paste the short version into Devpost.
- [ ] Public repository, or explicit judge access. Include the MIT licence and recent commits.
- [ ] Devpost text: use [DEVPOST.md](DEVPOST.md), replace every placeholder.
- [ ] Technology-requirement answer names Forge, Jira, Confluence, KVS and Rovo.
- [ ] Decide the bonus: **Best Agents** only if the Rovo agent was live-tested.

## Phase 7 — submit

- [ ] Create/open the Devpost project for Codegeist 2026.
- [ ] Select category **Apps for Software Teams**.
- [ ] Select the Rovo bonus only if verified.
- [ ] Paste the public YouTube URL, install link, judge guide, privacy policy, support URL, and repository.
- [ ] Paste the description, built-with list, and technology explanation.
- [ ] Upload the icon and gallery screenshots with captions.
- [ ] Save, then re-open the submission preview in a private window and click every link.
- [ ] Submit **by 19 December** for swag and buffer; hard deadline **22 December 2026, 12:00 pm PT**.

## Eligibility and legal

- [ ] Entrant is at least the age of majority in their country.
- [ ] Entrant is not resident in an excluded country/territory (Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar, or OFAC-designated locations).
- [ ] Every team member is eligible and has a Devpost account.
- [ ] Project was newly created for the hackathon, or rebuilt on Forge after 27 October 2026.
- [ ] No funding, contract, or commercial licence from Atlassian or Devpost was used.
- [ ] Open-source dependencies comply with their licences; see [ATTRIBUTION.md](ATTRIBUTION.md).
- [ ] No unlicensed music, stock imagery, or copied third-party text is in the video/repo.
- [ ] The submission grants Atlassian the non-exclusive judging/promotion licence in the rules.
- [ ] Tax/payment details are ready (for example W-8BEN for non-US winners).
- [ ] Privacy policy is accurate and public.

## Do not do these

| Trap | Why |
| --- | --- |
| Submit the app for Marketplace listing before the deadline | Marketplace-submitted apps cannot be shared via installation link. |
| Add a licence or price to the manifest | Licensed/paid apps cannot be shared via installation link. |
| Use “Sharing within organization” | External judges cannot install it. |
| Test only as the app owner | Owner/admin sessions hide consent and permission failures. |
| Claim Rovo without a live test | The bonus is unverified and judges can see through it. |
| Ship only demo mode | It looks like a mock; show live Jira and Confluence. |
| Exceed 5:00 | Judges are not required to watch beyond five minutes. |
| Submit on 22 December | Network, timezone, and swag risks. Submit early. |

## Fast links

- Rules: <https://codegeist2026.devpost.com/rules>
- Devpost: <https://codegeist2026.devpost.com/>
- Developer Console: <https://developer.atlassian.com/console/myapps/>
- Forge distribution: <https://developer.atlassian.com/platform/forge/distribute-your-apps/>
- Forge demo sites: <https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/>
- Distribution guide: [DISTRIBUTION.md](DISTRIBUTION.md)
- Judge guide: [JUDGE-GUIDE.md](JUDGE-GUIDE.md)
- Video plan: [VIDEO.md](VIDEO.md)
- Devpost copy: [DEVPOST.md](DEVPOST.md)
- Privacy: [PRIVACY.md](PRIVACY.md)
- Security: [SECURITY.md](SECURITY.md)
