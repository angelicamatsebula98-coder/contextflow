# Setup

This guide takes you from a clean checkout to a running local preview and then a Jira Cloud installation.

> ContextFlow has been built and tested locally, but the Forge registration/install steps below have **not** been executed by the author. Treat them as the documented path, not as a verified deployment.

## 1. Prerequisites

| Tool | Version | Why |
| --- | --- | --- |
| Node.js | **22.23.4+ or 24.22.1+** | Forge CLI 16.x requires a supported LTS release. Node 26 also runs the local build/tests, but the CLI prints an unsupported-version warning. |
| npm | Bundled with Node | Installs dependencies and runs scripts. |
| Forge CLI | Latest (`@forge/cli`) | Register, deploy, install, tunnel, logs. |
| Atlassian site | Jira Cloud | Required to install the project-page app. |
| Confluence | Optional | Needed for live context search. Without it, the rest of the dashboard still works. |
| Rovo | Optional | Needed to chat with the declared Rovo agent. Rovo must be activated on the site. |

Check versions:

```bash
node --version
npm --version
```

If PowerShell blocks `npm` because of `npm.ps1`, use `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

## 2. Install dependencies

```bash
cd ContextFlow
npm install
```

This installs React, Vite, the Forge runtime packages, the Forge CLI, ESLint, and Vitest. `package-lock.json` is committed for reproducible installs.

## 3. Run the local preview

```bash
npm run dev
```

Open `http://localhost:5175/ContextFlow`.

What you are seeing:

- The **same React views and analytics code** used by the Forge app.
- A **synthetic demo workspace**: 35 issues, two fix versions, one active sprint, ten Confluence pages.
- Explicit **DEMO WORKSPACE** labelling on the dashboard, search results, assistant answers, and reports.
- Pinning is disabled, because local preview state is not persisted.

What you are **not** seeing:

- A Forge runtime, a real Jira site, or real Confluence search.
- The Forge bridge. `@forge/bridge` is loaded lazily only when the page is embedded in an Atlassian iframe. Opening the preview directly therefore never evaluates the bridge module (which would otherwise throw and blank the page).

Useful scripts:

```bash
npm run lint       # ESLint
npm test           # Vitest, one run
npm run test:watch # Vitest, watch mode
npm run build      # writes static/contextflow/build
npm run verify     # lint + test + build
```

## 4. Register the Forge app

Install the CLI globally (or use `npx @forge/cli@latest` for every command):

```bash
npm install -g @forge/cli@latest
forge --version
```

Log in:

```bash
forge login
```

Register the app. The manifest intentionally has **no `app.id`**; a placeholder id would point Forge at a different, non-existent app. `forge register` creates the app and writes the real id into `manifest.yml`.

```bash
forge register
```

If you already created the app in the developer console, use:

```bash
forge register --non-interactive <app-name>
```

Commit the resulting `app.id` to your own repository if you plan to redeploy. Do not copy it into a public template.

## 5. Build and deploy

Forge serves the Custom UI from the built resource directory `static/contextflow/build`, so build before deploying:

```bash
npm run build
forge deploy
```

`forge deploy` deploys to the **development** environment by default and bundles the backend functions from `src/`.

To deploy another environment:

```bash
forge deploy --environment staging
forge deploy --environment production
```

## 6. Install on your site

```bash
forge install --site your-site.atlassian.net --product jira
```

The CLI will ask you to confirm the scopes:

- `read:jira-work` – read projects, issues, fields, versions
- `read:jira-user` – resolve assignee/reporter display names
- `search:confluence` – Confluence full-text search (only if Confluence is installed)
- `storage:app` – store document pins in Forge KVS

Then open a Jira project. The app appears under **Project pages** in the project sidebar. If it is not visible, open **Project settings → Apps → Project pages** and add **ContextFlow**.

### Optional: enable Confluence context search

The manifest declares Confluence as an **optional** compatible product:

```yaml
app:
  compatibility:
    jira:
      required: true
    confluence:
      required: false
```

To use live document search and pinning:

1. Install the app on Confluence as well. If the CLI prompts for a product, choose Confluence, or run the install again with `--product confluence`.
2. Confirm the Confluence scopes.
3. Make sure the signed-in user can search the relevant Confluence spaces.

If Confluence is not installed, or the user lacks access, the Context view returns a clear **unavailable** or **permission denied** state. The Jira dashboard does not fail.

## 7. Optional: local tunnel

`forge tunnel` runs your local code against the installed app, which is useful while iterating:

```bash
forge tunnel
```

Then reload the Jira project page. Rebuild the frontend (`npm run build`) after frontend changes unless your tunnel workflow rebuilds it. Use `forge logs` to inspect backend output.

## 8. Configure Rovo (optional)

The manifest declares:

- `rovo:agent` — **ContextFlow Analyst**
- three `action` modules — project snapshot, documentation search, release risk

After deploying and installing, the agent becomes available where Rovo agents are enabled. Rovo must be activated on the site. The agent prompt is loaded from `prompts/rovo-agent-prompt.md`; the icon from `static/contextflow/assets/contextflow-agent.svg`.

The author has **not** run a live Rovo conversation. See [TESTING.md](TESTING.md#rovo-test-plan-manual-not-executed) for the test plan.

## 9. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Invalid app details in the manifest.yml file. Register your app…` | Expected before registration. Run `forge register`. |
| `npm : File …npm.ps1 cannot be loaded because running scripts is disabled` | Use `npm.cmd`, or set `Set-ExecutionPolicy -Scope Process Bypass` for the current shell. |
| Forge CLI warns the Node version is unsupported | Use Node 22.23.4+ or 24.22.1+ for the CLI. The app runtime is separately set to `nodejs24.x` in `manifest.yml`. |
| App page is blank in Jira | Run `npm run build` before `forge deploy`. Check the browser console and `forge logs`. |
| Local preview is blank | Make sure you opened the Vite URL directly, not an old iframe/tunnel URL. The bridge is only loaded when `window.self !== window.top`. |
| Confluence tab says unavailable | Install on Confluence, confirm `search:confluence`, and check the user's Confluence access. The Jira dashboard intentionally degrades instead of failing. |
| `cannot find associated file` on deploy | Handler paths are relative to `src/`. This project uses `backend/index.handler`, not `src/backend/index.handler`. |
| Context search returns nothing | Search is literal CQL keyword matching. Try fewer, more specific words (for example `SSO certificate`). |
| Project selector is empty | The user cannot browse any Jira projects, or the app lacks `read:jira-work`. |
| Scopes changed after an update | Re-run `forge install --upgrade` and confirm the new scopes. |

## Command reference

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite preview with synthetic demo data |
| `npm run build` | Build the Custom UI into `static/contextflow/build` |
| `npm run verify` | Lint + test + build |
| `npm run zip` | Create the submission ZIP in `dist/` |
| `forge lint` | Validate the manifest and scopes (requires registration) |
| `forge deploy` | Deploy to the current/default environment |
| `forge install` | Install on a site |
| `forge install --upgrade` | Upgrade an existing installation |
| `forge tunnel` | Run local code against the installed app |
| `forge logs` | Stream backend logs |
| `forge settings set usage-analytics false` | Disable CLI usage analytics (already applied locally) |
