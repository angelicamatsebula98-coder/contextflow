import React, { useEffect, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { call } from '../api.js';
import { Badge, Meter, Panel, Skeleton } from '../components/ui.jsx';
import { formatDate, formatDateTime, riskTone } from '../utils.js';

export default function Release({ snapshot, isDemo, projectKey, notify, onSwitchToDemo }) {
  const releases = snapshot.releases || [];
  const [releaseName, setReleaseName] = useState(releases[0]?.name || '');
  const [targetDate, setTargetDate] = useState(releases[0]?.dueDate || '');
  const [risk, setRisk] = useState(snapshot.releaseRisk);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setRisk(snapshot.releaseRisk);
    setReleaseName(snapshot.releases?.[0]?.name || '');
    setTargetDate(snapshot.releases?.[0]?.dueDate || '');
  }, [snapshot]);

  async function assess(overrides = {}) {
    const nextRelease = overrides.releaseName !== undefined ? overrides.releaseName : releaseName;
    const nextTarget = overrides.targetDate !== undefined ? overrides.targetDate : targetDate;
    if (nextTarget && !/^\d{4}-\d{2}-\d{2}$/.test(nextTarget)) {
      setError({ message: 'Target date must use YYYY-MM-DD.' });
      return;
    }
    setLoading(true);
    setError(null);
    const response = await call('getReleaseRisk', {
      projectKey,
      releaseName: nextRelease || null,
      targetDate: nextTarget || null,
      demo: isDemo
    });
    setLoading(false);
    if (!response.ok) {
      setError(response.error);
      notify({ tone: 'danger', title: 'Release assessment failed', message: response.error.message });
      return;
    }
    setRisk(response.data.releaseRisk);
    notify({ tone: 'ok', title: 'Assessment refreshed', message: `${response.data.releaseRisk.releaseName}: ${response.data.releaseRisk.level} risk (estimate).` });
  }

  const tone = riskTone(risk.level);

  return (
    <div className="view">
      <div className="view-heading">
        <div>
          <h1>Release-risk intelligence</h1>
          <p>Assess readiness from overdue work, unresolved blockers, dependency exposure and a clearly-labelled throughput forecast.</p>
        </div>
        <Badge tone="warn" icon="spark">Scores are estimates</Badge>
      </div>

      <Panel
        title="Assessment scope"
        subtitle={`Choose a fix version and an optional target date. Counts are recomputed from the ${isDemo ? 'synthetic demo' : 'live Jira'} issues in scope each time you reassess.`}
      >
        <div className="release-controls">
          <label className="field">
            <span>Fix version</span>
            <select value={releaseName} onChange={(event) => {
              const value = event.target.value;
              const match = releases.find((release) => release.name === value);
              const nextTarget = value ? (match?.dueDate || targetDate) : '';
              setReleaseName(value);
              setTargetDate(nextTarget);
              assess({ releaseName: value, targetDate: nextTarget });
            }}>
              <option value="">All scoped work</option>
              {releases.map((release) => (
                <option key={release.name} value={release.name}>
                  {release.name}{release.released ? ' (released)' : ''} · {release.progress}% complete
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Target date (optional)</span>
            <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
          </label>
          <button type="button" className="btn btn--primary" onClick={assess} disabled={loading}>
            {loading ? <span className="spinner" aria-hidden="true" /> : <Icon name="refresh" size={16} />}
            {loading ? 'Assessing…' : 'Reassess'}
          </button>
        </div>
        <div className="chip-list chip-list--static">
          {releases.length ? releases.map((release) => (
            <span className="chip" key={release.name}>
              <strong>{release.name}</strong>
              <span>{release.progress}% done</span>
              <span>{release.open} open</span>
              {release.dueDate ? <span>due {formatDate(release.dueDate)}</span> : null}
            </span>
          )) : (
            <span className="hint">
              No fix versions were returned by Jira for this project.
              {snapshot.meta.source !== 'demo' && onSwitchToDemo ? (
                <> <button type="button" className="link-inline" onClick={onSwitchToDemo}>View demo example</button></>
              ) : null}
            </span>
          )}
        </div>
        {error ? <div className="inline-error" role="alert"><Icon name="alert" size={16} /> {error.message}</div> : null}
      </Panel>

      {loading ? (
        <div className="loading-dashboard__split">
          <div className="skeleton-card skeleton-card--tall"><Skeleton lines={5} /></div>
          <div className="skeleton-card skeleton-card--tall"><Skeleton lines={5} /></div>
        </div>
      ) : (
        <>
          <div className="release-hero">
            <div className={`release-hero__score release-hero__score--${tone}`}>
              <span className="release-hero__label">Risk score</span>
              <strong>{risk.score}</strong>
              <span className="release-hero__unit">/100 estimate</span>
              <Badge tone={tone}>{risk.level} risk</Badge>
            </div>
            <div className="release-hero__copy">
              <h2>{risk.releaseName}</h2>
              <p>
                {risk.scope.open} open of {risk.scope.total} scoped items. {risk.scope.overdue} overdue, {risk.scope.blocked} blocked,
                {' '}{risk.scope.unassigned} unassigned, {risk.scope.downstreamExposed} downstream items reachable from blocking links.
              </p>
              <p className="muted">
                {risk.targetDate ? `Target date ${formatDate(risk.targetDate)}. ` : 'No target date supplied. '}
                Confidence is {risk.confidence}. Generated {formatDateTime(risk.generatedAt)}.
              </p>
              <div className="release-hero__facts">
                <span><strong>{risk.scope.total}</strong> scoped</span>
                <span><strong>{risk.scope.open}</strong> open</span>
                <span><strong>{risk.scope.overdue}</strong> overdue</span>
                <span><strong>{risk.scope.blocked}</strong> blocked</span>
                <span><strong>{risk.scope.downstreamExposed}</strong> downstream</span>
              </div>
            </div>
          </div>

          <div className="release-grid">
            <Panel title="Risk factors" subtitle="Weighted heuristic inputs — every score shows its evidence">
              <div className="factor-list factor-list--roomy">
                {risk.factors.map((factor) => (
                  <Meter
                    key={factor.key}
                    label={factor.label}
                    value={factor.score}
                    weight={factor.weight}
                    tone={factor.score >= 70 ? 'danger' : factor.score >= 45 ? 'warn' : 'ok'}
                    evidence={factor.evidence}
                  />
                ))}
              </div>
            </Panel>

            <Panel title="Throughput forecast" subtitle={<Badge tone="warn" icon="spark">Estimate, not a commitment</Badge>}>
              {risk.forecast.available ? (
                <div className="forecast">
                  <div className="forecast__headline">
                    <Icon name="timeline" size={22} />
                    <div>
                      <strong>{risk.forecast.weeksRemaining} weeks</strong>
                      <span>remaining at {risk.forecast.throughputPerWeek} issues/week</span>
                    </div>
                  </div>
                  <dl className="fact-grid">
                    <div><dt>Point estimate</dt><dd>{formatDate(risk.forecast.date)}</dd></div>
                    <div><dt>Range</dt><dd>{formatDate(risk.forecast.range.earliest)} to {formatDate(risk.forecast.range.latest)}</dd></div>
                    <div>
                      <dt>Gap vs target</dt>
                      <dd className={risk.forecast.gapDays > 0 ? 'text-danger' : 'text-ok'}>
                        {risk.forecast.gapDays === null ? 'No target supplied'
                          : risk.forecast.gapDays > 0 ? `${risk.forecast.gapDays} days late`
                            : `${Math.abs(risk.forecast.gapDays)} days early`}
                      </dd>
                    </div>
                  </dl>
                  <p className="muted">{risk.forecast.note}</p>
                </div>
              ) : (
                <div className="calm-state calm-state--small">
                  <span className="calm-state__icon"><Icon name="clock" size={22} /></span>
                  <h3>No throughput forecast</h3>
                  <p>Jira returned no completed issues in the last 28 days, so forecasting would be misleading. ContextFlow shows no date rather than inventing one.</p>
                </div>
              )}
              <h3 className="subhead">Verified evidence</h3>
              <ul className="evidence-list">
                {risk.evidence.map((line) => <li key={line}><Icon name="check" size={14} /> {line}</li>)}
              </ul>
            </Panel>
          </div>

          <div className="release-grid release-grid--even">
            <Panel title="Recommended actions" subtitle="Decision support, ranked from visible evidence">
              <ol className="action-list">
                {risk.actions.map((action) => <li key={action}>{action}</li>)}
              </ol>
            </Panel>
            <Panel title="Top risks" subtitle={`${risk.topRisks.length} issue${risk.topRisks.length === 1 ? '' : 's'} driving this assessment`}>
              {risk.topRisks.length ? (
                <div className="risk-table" role="table" aria-label="Top release risks">
                  <div className="risk-table__head" role="row">
                    <span role="columnheader">Issue</span>
                    <span role="columnheader">Status</span>
                    <span role="columnheader">Signal</span>
                    <span role="columnheader">Due</span>
                  </div>
                  {risk.topRisks.map((item) => (
                    <div className="risk-table__row" role="row" key={item.key}>
                      <span role="cell">
                        {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.key}</a> : item.key}
                        <small>{item.summary}</small>
                      </span>
                      <span role="cell">{item.status}</span>
                      <span role="cell">
                        {item.blocked ? <Badge tone="danger">blocked</Badge> : null}
                        {item.overdueDays ? <Badge tone="warn">{item.overdueDays}d late</Badge> : null}
                      </span>
                      <span role="cell">{item.dueDate ? formatDate(item.dueDate) : '—'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="body-copy">No blocked or overdue items remain in this release scope.</p>
              )}
            </Panel>
          </div>

          <div className="callout callout--danger callout--wide">
            <Icon name="alert" size={18} />
            <p><strong>Read this before deciding:</strong> the score, level and forecast are deterministic heuristics built only from the Jira fields shown. They do not account for team capacity, holidays, rework, scope changes or dependencies Jira does not know about. A low score is not approval to ship.</p>
          </div>
        </>
      )}
    </div>
  );
}
