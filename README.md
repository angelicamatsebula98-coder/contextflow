# Publishing the public pages

The Atlassian Developer Console sharing form requires a public **support URL** and **privacy policy URL**. Devpost also needs public **judge instructions**. This directory contains static pages that can be hosted anywhere.

## Files

| File | Use |
| --- | --- |
| `index.html` | Submission landing page (optional but useful) |
| `privacy.html` | Privacy policy for the sharing form and Devpost |
| `support.html` | Support contact page for the sharing form |
| `judge.html` | Judge installation and test instructions |
| `styles.css` | Shared styling for all pages |
| `contextflow-icon-512.png` | Square 512×512 app icon for the Developer Console and Devpost |

There are no external fonts, scripts, images, or trackers. The pages work from any static host.

## Before publishing

Replace every placeholder in the HTML:

| Placeholder | Replace with |
| --- | --- |
| `[[INSTALLATION_LINK]]` | The installation link from Developer Console → Distribution → Sharing |
| Demo video | `https://youtu.be/los0N5-70A0` (already filled) |
| `[[JUDGE_GUIDE_URL]]` | The public URL of `judge.html` |
| `[[REPOSITORY_URL]]` | The public repository or issue tracker |
| `[[SUPPORT_EMAIL]]` | A real, monitored support mailbox |
| `[[EFFECTIVE_DATE]]` | The date the policy is published, for example `12 December 2026` |

Check for leftovers:

```powershell
Select-String -Path docs\site\*.html -Pattern '\[\['
```

The install link, video and repository may not exist yet. Do not publish a page that still shows a placeholder as if it were a working link. Publish after deployment, or publish the privacy/support pages early and update the rest later.

## Option A — GitHub Pages

1. Create a public repository for ContextFlow.
2. Push the project, including `docs/site/`.
3. In the repository: **Settings → Pages**.
4. Source: **Deploy from a branch**.
5. Branch: `main`; folder: `/docs`.
6. Save and wait for the deployment.
7. The site is at `https://<user>.github.io/<repo>/site/` when the `/docs` folder is used, or move the page files to the repository root if you want shorter URLs.

If you publish the whole `docs/` folder, Markdown files are not rendered by GitHub Pages by default. Link to the HTML pages, not the `.md` files.

## Option B — Netlify Drop or Cloudflare Pages

1. Open Netlify Drop or Cloudflare Pages.
2. Upload the `docs/site/` directory as the site root.
3. Copy the generated HTTPS URL.
4. Add the custom domain if you have one.

This is the fastest path to two public HTTPS URLs for the sharing form.

## Option C — Notion, Google Docs, or your own site

The sharing form only needs public URLs. A public Notion page works for support and privacy, but static HTML looks more finished and is easier to keep consistent. If you use Notion, publish the pages to the web and confirm they open in a private window.

## Verify like a judge

- [ ] Open every page in a **private/incognito** window while signed out.
- [ ] No page asks for an Atlassian login unless it is the installation link.
- [ ] The privacy and support URLs return HTTP 200, not a redirect to a login.
- [ ] The support email is real and monitored.
- [ ] The install link opens the installation screen, not a 404 or “not permitted”.
- [ ] The judge guide names the exact test path and the Rovo enablement step.
- [ ] No placeholder `[[...]]` remains.
- [ ] No real customer data, secrets, or personal information appears.
- [ ] The pages are readable on a phone-width viewport.

## Keep the pages current

After rotating the installation link or re-recording the video, update the pages and re-test. A stale link is worse than no link: judges may treat it as a broken entry.
