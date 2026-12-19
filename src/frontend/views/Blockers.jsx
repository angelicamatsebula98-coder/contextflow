import React, { useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { EmptyState, Panel } from '../components/ui.jsx';
import SignalCard from '../components/SignalCard.jsx';
import { plural } from '../utils.js';

const SEVERITIES = ['all', 'critical', 'high', 'medium', 'low'];
const KINDS = ['all', 'blocked', 'delayed'];

export default function Blockers({ snapshot, onNavigate, isDemo, onSwitchToDemo }) {
  const [severity, setSeverity] = useState('all');
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('impact');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return snapshot.signals
      .filter((signal) => severity === 'all' || signal.severity === severity)
      .filter((signal) => kind === 'all' || signal.kind === kind)
      .filter((signal) => {
        if (!term) return true;
        return `${signal.key} ${signal.summary} ${signal.status} ${signal.assignee?.name || ''} ${signal.reasons.map((reason) => reason.label).join(' ')}`
          .toLowerCase()
          .includes(term);
      })
      .sort((a, b) => {
        if (sort === 'due') return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
        if (sort === 'key') return a.key.localeCompare(b.key);
        return b.score - a.score;
      });
  }, [snapshot.signals, severity, kind, query, sort]);

  const counts = useMemo(() => ({
    blocked: snapshot.signals.filter((signal) => signal.kind === 'blocked').length,
    delayed: snapshot.signals.filter((signal) => signal.kind === 'delayed').length,
    critical: snapshot.signals.filter((signal) => signal.severity === 'critical').length,
    verified: snapshot.signals.filter((signal) => signal.reasons.some((reason) => reason.kind === 'verified')).length
  }), [snapshot.signals]);

  return (
    <div className="view">
      <div className="view-heading">
        <div>
          <h1>Blocker intelligence</h1>
          <p>Detected from Jira status, labels, flags and issue links. Each signal carries its evidence chain and downstream impact.</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => onNavigate('context')}>
          <Icon name="search" size={15} /> Find context docs
        </button>
      </div>

      <div className="flow-summary">
        <div><span>Blocked</span><strong>{counts.blocked}</strong></div>
        <div><span>Overdue</span><strong>{counts.delayed}</strong></div>
        <div><span>Critical</span><strong>{counts.critical}</strong></div>
        <div><span>With verified evidence</span><strong>{counts.verified}</strong></div>
        <div className="flow-summary__note">
          <Icon name="info" size={15} />
          <span>“Blocked” means an unresolved blocker signal; “overdue” means the due date has passed. Both are computed from Jira fields, not guessed.</span>
        </div>
      </div>

      <Panel
        title={`${plural(filtered.length, 'signal')} in view`}
        subtitle={`${plural(snapshot.issues.length, 'issue')} analysed · ${snapshot.meta.truncated ? 'result cap reached' : 'complete visible scope'}`}
        actions={
          <div className="filter-row">
            <label className="field field--compact">
              <span className="sr-only">Filter signals by text</span>
              <Icon name="search" size={15} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter by key, owner or cause"
              />
            </label>
            <label className="field field--compact">
              <span className="sr-only">Sort signals</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="impact">Sort: impact score</option>
                <option value="due">Sort: due date</option>
                <option value="key">Sort: issue key</option>
              </select>
            </label>
          </div>
        }
      >
        <div className="chip-filters" role="group" aria-label="Filter by severity">
          {SEVERITIES.map((value) => (
            <button
              key={value}
              type="button"
              className={`chip-filter ${severity === value ? 'is-active' : ''}`}
              onClick={() => setSeverity(value)}
              aria-pressed={severity === value}
            >
              {value === 'all' ? 'All severities' : value}
              {value !== 'all' ? <span>{snapshot.signals.filter((signal) => signal.severity === value).length}</span> : null}
            </button>
          ))}
          <span className="chip-filters__divider" aria-hidden="true" />
          {KINDS.map((value) => (
            <button
              key={value}
              type="button"
              className={`chip-filter ${kind === value ? 'is-active' : ''}`}
              onClick={() => setKind(value)}
              aria-pressed={kind === value}
            >
              {value === 'all' ? 'Blocked & overdue' : value}
            </button>
          ))}
        </div>

        {filtered.length ? (
          <div className="signal-stack signal-stack--roomy">
            {filtered.map((signal) => <SignalCard key={signal.key} signal={signal} />)}
          </div>
        ) : (
          <EmptyState
            icon={snapshot.signals.length ? 'search' : 'check'}
            title={snapshot.signals.length ? 'No signals match these filters' : 'No blockers or overdue work detected'}
            message={snapshot.signals.length
              ? 'Clear the text filter or choose a different severity to widen the view.'
              : 'Every open issue in the visible scope is free of blocker signals and within its due date. This does not guarantee work outside the scope is unblocked. To see example blocker evidence, switch the app to Demo mode from the top bar.'}
            action={snapshot.signals.length ? (
              <button type="button" className="btn btn--ghost" onClick={() => { setSeverity('all'); setKind('all'); setQuery(''); }}>
                Clear filters
              </button>
            ) : (!isDemo && onSwitchToDemo ? (
              <button type="button" className="btn btn--ghost" onClick={onSwitchToDemo}>
                <Icon name="spark" size={16} /> View demo example
              </button>
            ) : null)}
          />
        )}
      </Panel>

      <div className="explain-grid">
        <Panel title="How detection works" subtitle="Deterministic rules, no LLM">
          <ul className="check-list">
            <li><Icon name="check" size={15} /><div><strong>Blocked status or label.</strong> Status text matches blocked/impeded/waiting, or labels contain blocked, blocker, impediment or external-dependency.</div></li>
            <li><Icon name="check" size={15} /><div><strong>Jira Flagged field.</strong> The issue is flagged as an impediment in Jira.</div></li>
            <li><Icon name="check" size={15} /><div><strong>Unresolved &ldquo;is blocked by&rdquo; link.</strong> The linked issue is not in a Done status category.</div></li>
            <li><Icon name="check" size={15} /><div><strong>Overdue due date.</strong> The Jira due date is before today and the issue is not done.</div></li>
          </ul>
        </Panel>
        <Panel title="How impact is estimated" subtitle="Transparent severity score">
          <p className="body-copy">Each signal receives a 0-100 impact score from visible evidence: blocked (+30), overdue (+18), downstream links (+12, +12 for 3+), high priority (+12), flag (+6), active sprint (+10), unassigned (+5), stale (+4). Severity bands are critical 65 or more, high 40 or more, medium 22 or more, otherwise low.</p>
          <div className="callout callout--warn">
            <Icon name="spark" size={16} />
            <p>The score is a prioritisation aid, not an Atlassian metric or a prediction of business impact. Downstream traversal is capped at 25 issues to keep the dashboard responsive.</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
