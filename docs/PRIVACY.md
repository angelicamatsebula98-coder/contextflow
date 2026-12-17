# ContextFlow privacy policy

**Effective date:** 17 December 2026
**Last updated:** 17 December 2026

ContextFlow is an independent competition entry for Atlassian Codegeist 2026. It is **not** an Atlassian product and is not affiliated with Atlassian beyond using the Forge platform.

This policy explains what ContextFlow accesses, what it stores, and what it does not do. It is written for the version submitted to Codegeist 2026.

> This is a product privacy notice, not legal advice. Have it reviewed before a public Marketplace release.

## 1. What ContextFlow is

ContextFlow is a Forge app that appears as a Jira project page. It reads Jira work items and searches Confluence pages that the signed-in user is allowed to see. It turns that data into project health, blocker, context, release-risk and report views.

## 2. Data ContextFlow accesses

When you open ContextFlow, the app reads the following **as you**, using Atlassian's `api.asUser()`:

| Source | Data | Purpose |
| --- | --- | --- |
| Jira | Projects, issues, statuses, priorities, assignees/reporters (display name and account id), due dates, labels, components, fix versions, sprint fields, story points, issue links | Build the project snapshot, blocker evidence and release risk |
| Confluence | Search results: page id, title, space, excerpt, URL, last-updated timestamp | Show context results for a search |
| Forge context | Account id, cloud id, site URL, project key/id | Authorize the request and scope data to the current site/project |

ContextFlow does **not** fetch or store:

- issue descriptions or comments;
- Confluence page bodies;
- attachments, changelogs, worklogs, or development-panel data;
- user profiles, email addresses, or avatars as a stored profile;
- analytics, telemetry, or advertising identifiers.

## 3. How data is used

Data is used only to render the app for the current request:

- Jira data is combined into counts, blocker signals, health factors, release risk and a forecast.
- Confluence search results are displayed and may be pinned to a Jira issue.
- Reports are generated in the browser/Forge function and returned to the user.

No data is sent to an external service. ContextFlow has no external backend, no external AI model, and no third-party analytics.

## 4. What ContextFlow stores

ContextFlow stores **document pins** in Atlassian Forge KVS. A pin records that a Confluence page is relevant to a Jira issue.

Stored fields:

- Jira issue key (for example `ORBIT-131`);
- Confluence page id;
- page title;
- space key and space name;
- a short plain-text excerpt (up to 360 characters);
- page URL;
- the time the pin was created.

Storage key:

```text
cf.pins.<cloudId>.<PROJECT_KEY>
```

Pins are **shared by users of the same app installation and project**. They are not per-user. Any user who can open the project page can see the pin metadata. Do not pin restricted content into a broadly visible project.

ContextFlow does **not** store:

- full page bodies;
- issue descriptions or comments;
- user profiles;
- analytics events;
- credentials, API tokens, or secrets.

## 5. Legal basis and permissions

ContextFlow relies on the permissions granted when a site admin installs the app and when a user accesses it. The app requests:

| Scope | Why |
| --- | --- |
| `read:jira-work` | Read projects, issues, fields, versions and links |
| `read:jira-user` | Resolve assignee/reporter display names |
| `search:confluence` | Search Confluence pages visible to the user |
| `storage:app` | Store document pins in Forge KVS |

There are **no write scopes**. The app cannot create, edit, transition, comment on, or delete Jira issues or Confluence pages.

Every Jira and Confluence read uses the signed-in user's permissions. The app cannot see more than that user can see.

## 6. Rovo agent

The manifest declares a Rovo agent (`ContextFlow Analyst`) and three Forge actions. When a user chats with the agent, Atlassian's Rovo service processes the conversation under Atlassian's terms and privacy policy. ContextFlow's actions return the same project and documentation data described above, scoped to the invoking user.

ContextFlow does not operate an external LLM and does not send data to a non-Atlassian model.

## 7. Retention and deletion

- **Pins** remain in Forge KVS until a user unpins them, the app is uninstalled, or Atlassian's platform retention rules remove them.
- **Reports and snapshots** are generated per request and are not stored by ContextFlow. A downloaded report is stored wherever the user saves it.
- **Jira/Confluence data** remains in Jira/Confluence; ContextFlow does not copy it into a separate database.

To delete pins, use the unpin control in the Context view, or uninstall the app. Uninstalling stops access to the app; Forge app data retention is governed by Atlassian's platform behaviour. ContextFlow does not implement a separate purge job.

## 8. Security

- Read-only Jira and Confluence access.
- User-scoped requests (`api.asUser()`), not an admin/app token.
- No external egress, no third-party scripts, no external fonts or images.
- No secrets in the frontend or repository.
- Input validation for project keys, issue keys, search text, target dates and pin payloads.
- CSP allows inline styles only; no external scripts.
- Pin URLs must be `http(s)` and payload sizes are capped.

See `docs/SECURITY.md` for the full security model.

## 9. International transfers

ContextFlow runs on Atlassian Forge. Atlassian's infrastructure and data residency terms govern where the app executes and where Forge KVS data is stored. ContextFlow does not add a separate international transfer.

## 10. Children

ContextFlow is a workplace/project-management tool and is not directed at children. It is not intended for use by anyone below the age of majority.

## 11. Changes

If the data handling changes, this policy will be updated and the effective date changed. A material change should be reflected in the app's About view and the submission.

## 12. Contact

For privacy questions, support, or deletion requests:

- **Support page:** [[SUPPORT_URL]]
- **Email:** nothandomatsebulat@gmail.com
- **Repository / issue tracker:** https://github.com/angelicamatsebula98-coder/contextflow

If you are a site administrator, you can also uninstall ContextFlow from your Atlassian site, which stops the app's access.
