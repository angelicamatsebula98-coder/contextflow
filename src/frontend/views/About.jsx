import React from 'react';
import Icon from '../components/Icons.jsx';
import { Badge, Panel } from '../components/ui.jsx';

export default function About({ isDemo }) {
  return (
    <div className="view">
      <div className="view-heading">
        <div>
          <h1>How ContextFlow works</h1>
          <p>An evidence layer for software teams: delivery data from Jira, decisions from Confluence, and a clear line between facts and estimates.</p>
        </div>
        <Badge tone={isDemo ? 'warn' : 'ok'} icon={isDemo ? 'spark' : 'shield'}>
          {isDemo ? 'Demo workspace' : 'Live installation'}
        </Badge>
      </div>

      <div className="about-hero">
        <div>
          <span className="about-hero__eyebrow">Built for Atlassian Codegeist 2026</span>
          <h2>Stop reconstructing project context from five tabs.</h2>
          <p>
            ContextFlow reads the Jira issues you can already see, detects blockers and downstream impact with deterministic rules,
            finds the Confluence pages behind the work, and turns the result into release intelligence, reports and grounded answers.
          </p>
        </div>
        <div className="about-hero__stats">
          <div><strong>0</strong><span>invented live values</span></div>
          <div><strong>1</strong><span>permission model</span></div>
          <div><strong>100%</strong><span>Forge-hosted</span></div>
        </div>
      </div>

      <div className="tri-grid">
        <Panel title="1 · Read" subtitle="The signed-in user’s permissions">
          <ul className="check-list">
            <li><Icon name="shield" size={15} /><div>Every Jira request uses <code>api.asUser()</code>. ContextFlow cannot read a project or issue the user cannot browse.</div></li>
            <li><Icon name="database" size={15} /><div>Issues are fetched with a documented JQL scope: all open work plus work completed in the last 90 days.</div></li>
            <li><Icon name="search" size={15} /><div>Confluence search uses the same user context, so restricted pages stay restricted.</div></li>
            <li><Icon name="info" size={15} /><div>Field ids for Story Points, Sprint and Flagged are discovered from Jira metadata instead of hard-coded per site.</div></li>
          </ul>
        </Panel>
        <Panel title="2 · Compute" subtitle="Deterministic analysis">
          <ul className="check-list">
            <li><Icon name="blockers" size={15} /><div>Blockers come from statuses, labels, flags and unresolved “blocked by” links. Downstream reachability walks “blocks” links.</div></li>
            <li><Icon name="pulse" size={15} /><div>Health combines progress, schedule pressure, blocker load, workload balance and sprint pace with visible weights.</div></li>
            <li><Icon name="release" size={15} /><div>Release risk combines overdue rate, blockers, dependency exposure, ownership gaps and scope pressure.</div></li>
            <li><Icon name="timeline" size={15} /><div>Forecasts use completed issues from the last 28 days and show a three-point range. No data means no forecast.</div></li>
          </ul>
        </Panel>
        <Panel title="3 · Explain" subtitle="Facts, estimates, uncertainty">
          <ul className="check-list">
            <li><Icon name="check" size={15} /><div>Counts and issue fields are labelled <strong>verified</strong> because they are read directly from Jira.</div></li>
            <li><Icon name="spark" size={15} /><div>Scores, severities and forecasts are labelled <strong>estimate</strong> with their inputs and weights.</div></li>
            <li><Icon name="assistant" size={15} /><div>The in-app assistant is rule-based. It cites issue keys and page titles and refuses to guess when data is missing.</div></li>
            <li><Icon name="reports" size={15} /><div>Reports carry the scope, source, limitations and the estimate disclaimer with them.</div></li>
          </ul>
        </Panel>
      </div>

      <div className="about-grid">
        <Panel title="Data handling & privacy" subtitle="What is read, what is stored">
          <dl className="privacy-list">
            <div><dt>Jira</dt><dd>Project metadata, issue fields, sprint values, fix versions and links, read as the signed-in user. Not copied out of Atlassian.</dd></div>
            <div><dt>Confluence</dt><dd>Search titles, spaces, URLs and short excerpts. Page bodies are not stored.</dd></div>
            <div><dt>Forge storage</dt><dd>Only document-to-issue pins: page id, title, space, excerpt, URL, timestamp. Scoped to site and project.</dd></div>
            <div><dt>No external service</dt><dd>No third-party analytics, no external LLM, no data sent outside the Atlassian platform.</dd></div>
          </dl>
        </Panel>
        <Panel title="Honest limitations" subtitle="Read before judging the numbers">
          <ul className="limit-list">
            <li><strong>Heuristics, not predictions.</strong> Health and risk scores are transparent formulas, not trained models. They cannot see capacity, holidays, rework or unlogged dependencies.</li>
            <li><strong>Scope limits.</strong> Up to 300 issues are fetched per analysis. The UI warns when the cap is reached; later issues may be missing.</li>
            <li><strong>Missing fields weaken estimates.</strong> Due-date, assignee and story-point coverage are shown so you can judge confidence.</li>
            <li><strong>Blocker detection is signal-based.</strong> A blocker is only detected when Jira contains a status, label, flag or link. Verbal blockers are invisible.</li>
            <li><strong>Confluence matching is keyword search.</strong> It is not semantic search and does not summarise page bodies.</li>
            <li><strong>Rovo is a manifest integration.</strong> The agent and actions are defined and call the same services, but this build does not include a live Rovo conversation test.</li>
            <li><strong>Demo data is synthetic.</strong> When demo mode is on, a fixed synthetic workspace is used and every relevant surface is labelled.</li>
          </ul>
        </Panel>
      </div>

      <div className="about-grid about-grid--three">
        <Panel title="Accessibility" subtitle="Designed in, not bolted on">
          <ul className="check-list">
            <li><Icon name="check" size={15} /><div>Keyboard-operable navigation, filters and accordions with visible focus rings.</div></li>
            <li><Icon name="check" size={15} /><div>Semantic headings, table roles, form labels and <code>aria-live</code> regions for results and answers.</div></li>
            <li><Icon name="check" size={15} /><div>Status is never conveyed by colour alone; every badge has text.</div></li>
            <li><Icon name="check" size={15} /><div>Reduced-motion support and a skip link.</div></li>
          </ul>
        </Panel>
        <Panel title="Built with" subtitle="Dependencies and attribution">
          <ul className="plain-list">
            <li><strong>Atlassian Forge</strong> — Custom UI, resolvers, KVS storage, Rovo action & agent modules.</li>
            <li><strong>React 19</strong> and <strong>Vite 8</strong> — MIT licensed.</li>
            <li><strong>Vitest</strong> — MIT licensed, used for deterministic analytics tests.</li>
            <li>All icons are original inline SVG authored for ContextFlow. No third-party icon set or stock artwork is bundled.</li>
            <li>Typography uses the operating system UI font stack; no external font request is made.</li>
          </ul>
        </Panel>
        <Panel title="Competition checklist" subtitle="Codegeist 2026 · Apps for Software Teams">
          <ul className="check-list">
            <li><Icon name="check" size={15} /><div>Forge app integrating Jira and Confluence.</div></li>
            <li><Icon name="check" size={15} /><div>Installable project-page app with resolver backend.</div></li>
            <li><Icon name="check" size={15} /><div>Setup and test instructions in the repository README.</div></li>
            <li><Icon name="check" size={15} /><div>Loading, empty, error and permission-denied states.</div></li>
            <li><Icon name="check" size={15} /><div>Rovo agent/action bonus integration declared in the manifest.</div></li>
            <li><Icon name="check" size={15} /><div>Demo video and live install link must be produced by the entrant before submission.</div></li>
          </ul>
        </Panel>
      </div>

      <div className="closing">
        <Icon name="spark" size={20} />
        <p>
          ContextFlow does not replace Jira or Confluence. It makes the evidence inside them usable in the moment a team has to decide:
          what is blocked, what it affects, what changed, and what the documentation actually says.
        </p>
      </div>
    </div>
  );
}
