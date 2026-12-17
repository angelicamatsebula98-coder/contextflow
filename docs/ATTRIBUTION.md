# Attribution

ContextFlow includes original work and open-source dependencies. This page records third-party assets and licenses so the entry can be judged and redistributed responsibly.

## Original work

| Asset | Author / origin | License |
| --- | --- | --- |
| ContextFlow application code, UI, analytics, report templates, assistant logic | Created for this Codegeist 2026 entry | MIT (repository `LICENSE`) |
| Dark design system and all CSS | Original, authored for ContextFlow | MIT |
| All interface icons (`src/frontend/components/Icons.jsx`) | Original inline SVG, authored for ContextFlow | MIT |
| Rovo agent prompt (`prompts/rovo-agent-prompt.md`) | Original | MIT |
| Rovo agent icon (`static/contextflow/assets/contextflow-agent.svg`) | Original SVG, authored for ContextFlow | MIT |
| App icon (`static/contextflow/assets/contextflow-icon-512.png`, `docs/site/contextflow-icon-512.png`) | Original, rendered from the ContextFlow SVG | MIT |
| Demo dataset (`src/shared/demo.js`) | Original synthetic data; names, issues, and pages are fictional | MIT |

No stock photography, icon fonts, illustration packs, or copied dashboard templates are bundled.

## Runtime dependencies

| Package | Version | License | Use |
| --- | --- | --- | --- |
| `react` | 19.x | MIT | Custom UI |
| `react-dom` | 19.x | MIT | Custom UI rendering |
| `@forge/api` | 8.x | Atlassian Forge package license (see package `LICENSE.txt`) | Jira/Confluence product fetch, `route`, resolver runtime |
| `@forge/bridge` | 7.x | Atlassian Forge package license | `invoke()` bridge in the Atlassian iframe |
| `@forge/kvs` | 2.x | Atlassian Forge package license | Document-pin storage |
| `@forge/resolver` | 2.x | Atlassian Forge package license | Backend resolver definitions |

`@forge/bridge` may bundle transitive dependencies (including an iframe-resizer implementation). Their licenses are distributed with the installed packages under `node_modules`; no separate vendored copy is committed.

## Build and development dependencies

| Package | License | Use |
| --- | --- | --- |
| `vite` | MIT | Build/dev server |
| `@vitejs/plugin-react` | MIT | React transform |
| `vitest` | MIT | Test runner |
| `eslint`, `@eslint/js`, `eslint-plugin-react`, `globals` | MIT | Linting |
| `yaml` | ISC | Manifest parsing in tests |
| `@forge/cli` | Atlassian Forge package license | Register/deploy/install/tunnel/lint |

License texts are available in each package under `node_modules/<package>/LICENSE*` and in the upstream repositories. Dependency versions are pinned by `package-lock.json`.

## Typography and imagery

- **Typography:** operating-system UI font stack (`-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`, sans-serif). No web font is downloaded; no font files are bundled.
- **Imagery:** no raster images, stock photos, or third-party logos are used in the UI. The only image asset is the original ContextFlow agent SVG.
- **Demo identities:** names such as "Maya Chen" and "Idris Bello" are fictional and not based on real people.

## Platform and event marks

Atlassian, Jira, Confluence, Forge, Rovo, and related marks are trademarks of Atlassian Pty Ltd. Codegeist and Devpost are names/marks of their respective owners. ContextFlow is an independent competition entry and is not endorsed by or affiliated with Atlassian beyond participation in the event.

## Data sources at runtime

- **Jira Cloud REST API v3** — project, issue search, fields, versions.
- **Confluence Cloud REST API v1** — CQL search and excerpts.
- **Forge Key Value Store** — document pins.
- No external API, analytics service, CDN, or LLM is called by the app.

The demo dataset is not derived from any customer data.

## Reporting an attribution issue

If you believe an asset is uncredited or incorrectly licensed, open an issue in the repository with the file path and the license evidence. Replace or remove the asset before any public distribution until the claim is resolved.
