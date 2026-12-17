import React, { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { call } from '../api.js';
import { Badge, CopyButton, ErrorState, Panel, Skeleton } from '../components/ui.jsx';
import Markdown from '../components/Markdown.jsx';
import { formatDateTime } from '../utils.js';

const TYPES = [
  {
    id: 'health',
    icon: 'pulse',
    title: 'Project health report',
    description: 'Health estimate, verified facts, weakest factors, sprint state, release outlook and suggested decisions.',
    bestFor: 'Weekly project review'
  },
  {
    id: 'blocker',
    icon: 'blockers',
    title: 'Blocker & delay report',
    description: 'Every blocked or overdue issue with its cause, evidence chain, downstream impact and next action.',
    bestFor: 'Stand-up and escalation'
  },
  {
    id: 'release',
    icon: 'release',
    title: 'Release readiness report',
    description: 'Scope facts, weighted risk factors, throughput forecast range, top risks and recommended actions.',
    bestFor: 'Go/no-go decision'
  },
  {
    id: 'team',
    icon: 'users',
    title: 'Team update',
    description: 'Completed work, work in flight, blockers needing decisions, workload distribution and next steps.',
    bestFor: 'Stakeholder update'
  }
];

export default function Reports({ snapshot, isDemo, projectKey, notify }) {
  const [type, setType] = useState('health');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const previewRef = useRef(null);

  useEffect(() => {
    if (report && previewRef.current) {
      previewRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [report]);

  async function generate(nextType = type) {
    setType(nextType);
    setLoading(true);
    setError(null);
    const response = await call('generateReport', { projectKey, type: nextType, demo: isDemo });
    setLoading(false);
    if (!response.ok) {
      setError(response.error);
      notify({ tone: 'danger', title: 'Report generation failed', message: response.error.message });
      return;
    }
    setReport(response.data.report);
    notify({ tone: 'ok', title: 'Report ready', message: `${response.data.report.title} was generated from the visible data.` });
  }

  function download() {
    if (!report) return;
    const blob = new Blob([report.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `contextflow-${report.type}-${report.projectKey}-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    notify({ tone: 'ok', title: 'Download started', message: 'The report is a Markdown file you can paste into Confluence or Jira.' });
  }

  return (
    <div className="view">
      <div className="view-heading">
        <div>
          <h1>Smart reports</h1>
          <p>Generate an evidence-based Markdown report from the same verified data. Every estimate is labelled and limitations travel with the report.</p>
        </div>
        <Badge tone="warn" icon="spark">Facts separated from estimates</Badge>
      </div>

      <div className="report-types">
        {TYPES.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`report-type ${type === item.id ? 'is-active' : ''}`}
            onClick={() => generate(item.id)}
            aria-pressed={type === item.id}
            disabled={loading}
          >
            <span className="report-type__icon"><Icon name={item.icon} size={22} /></span>
            <span className="report-type__body">
              <strong>{item.title}</strong>
              <span>{item.description}</span>
              <em>Best for: {item.bestFor}</em>
            </span>
          </button>
        ))}
      </div>

      <div className="report-actions">
        <button type="button" className="btn btn--primary btn--lg" onClick={() => generate(type)} disabled={loading}>
          {loading ? <span className="spinner" aria-hidden="true" /> : <Icon name="spark" size={17} />}
          {loading ? 'Generating…' : 'Generate report'}
        </button>
        <span className="hint">
          Selecting a report generates it immediately. Built from {snapshot.issues.length} issues and {Object.keys(snapshot.pins || {}).length} pinned issue-context link{Object.keys(snapshot.pins || {}).length === 1 ? '' : 's'}.
        </span>
      </div>

      {error ? <ErrorState title="Report could not be generated" message={error.message} onRetry={() => generate(type)} /> : null}

      {loading ? (
        <Panel title="Generating report"><Skeleton lines={8} /></Panel>
      ) : report ? (
        <div ref={previewRef}>
        <Panel
          title={report.title}
          subtitle={`${report.projectKey} · generated ${formatDateTime(report.generatedAt)}`}
          actions={
            <div className="button-row">
              <CopyButton text={report.markdown} label="Copy Markdown" />
              <button type="button" className="btn btn--ghost" onClick={download}>
                <Icon name="download" size={15} /> Download .md
              </button>
            </div>
          }
          footnote="Markdown is intentionally used so the report can be pasted into Confluence, Jira comments, or version-controlled documentation without vendor lock-in."
        >
          <div className="report-preview">
            <Markdown text={report.markdown} />
          </div>
        </Panel>
        </div>
      ) : (
        <Panel title="Report preview">
          <div className="calm-state">
            <span className="calm-state__icon"><Icon name="reports" size={26} /></span>
            <h3>Select any report above to generate it</h3>
            <p>Reports include the data scope, source label, verified counts, heuristic estimates and data limitations. Selecting a card generates it immediately; nothing is invented.</p>
          </div>
        </Panel>
      )}

      <div className="explain-grid">
        <Panel title="What every report contains" subtitle="Consistent evidence structure">
          <ul className="check-list">
            <li><Icon name="check" size={15} /><div><strong>Source and freshness.</strong> Live or demo, generation time, and exactly which issues were in scope.</div></li>
            <li><Icon name="check" size={15} /><div><strong>Verified facts.</strong> Counts read from Jira: open, done, overdue, blocked, unassigned and coverage.</div></li>
            <li><Icon name="check" size={15} /><div><strong>Labelled estimates.</strong> Health, severity and forecasts are marked as heuristics with formulas.</div></li>
            <li><Icon name="check" size={15} /><div><strong>Data limitations.</strong> Truncation, missing due dates and the difference between evidence and opinion.</div></li>
          </ul>
        </Panel>
        <Panel title="Where to use it" subtitle="No copy-paste archaeology">
          <ul className="check-list">
            <li><Icon name="external" size={15} /><div><strong>Confluence.</strong> Paste the Markdown into a page; headings, lists and tables render natively.</div></li>
            <li><Icon name="external" size={15} /><div><strong>Jira comments.</strong> Use the blocker report for escalation with issue keys and causes.</div></li>
            <li><Icon name="external" size={15} /><div><strong>Release review.</strong> Attach the release report to the go/no-go decision, including its caveat.</div></li>
            <li><Icon name="shield" size={15} /><div><strong>No hidden writes.</strong> Generating a report only reads data and returns text. It never posts to Jira or Confluence.</div></li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
