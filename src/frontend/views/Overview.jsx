import React from 'react';
import Icon from '../components/Icons.jsx';
import { Badge, HealthRing, Meter, Panel, Stat } from '../components/ui.jsx';
import SignalCard from '../components/SignalCard.jsx';
import { formatDate, relativeTime, riskTone, safePercent } from '../utils.js';

export default function Overview({ snapshot, isDemo, onNavigate }) {
  const { metrics, health, sprint, releaseRisk, workload } = snapshot;
  const attention = snapshot.attention || [];
  const lowest = [...health.factors].sort((a, b) => a.score - b.score)[0];

  return (
    <div className="view view--overview">
      <div className="stat-grid">
        <Stat
          label="Open issues"
          value={metrics.open}
          hint={`${metrics.inProgress} in progress · ${metrics.todo} not started`}
          icon="grid"
          progress={metrics.completionRate}
          tone="info"
        />
        <Stat
          label="Blocker signals"
          value={metrics.blocked}
          hint={`${metrics.delayed} delayed · ${metrics.blockedRate}% of open work`}
          icon="blockers"
          tone={metrics.blocked ? 'danger' : 'ok'}
        />
        <Stat
          label="Overdue"
          value={metrics.overdue}
          hint={`${metrics.dueDateCoverage}% of issues have a due date`}
          icon="clock"
          tone={metrics.overdue ? 'warn' : 'ok'}
        />
        <Stat
          label="Unassigned"
          value={metrics.unassigned}
          hint={`${metrics.assigneeCoverage}% assignee coverage`}
          icon="users"
          tone={metrics.unassigned ? 'warn' : 'ok'}
        />
      </div>

      <div className="overview-grid">
        <Panel
          className="panel--health"
          title="ContextFlow Health"
          subtitle={
            <span className="inline-note">
              <Badge tone="warn" icon="spark">Estimate</Badge>
              {health.confidence} confidence
            </span>
          }
          actions={<button type="button" className="btn btn--ghost btn--sm" onClick={() => onNavigate('reports')}>Health report <Icon name="arrow" size={14} /></button>}
          footnote={health.note}
        >
          <div className="health__layout">
            <HealthRing score={health.score} category={health.category} confidence={health.confidence} />
            <div className="health__factors">
              {health.factors.map((factor) => (
                <Meter
                  key={factor.key}
                  label={factor.label}
                  value={factor.score}
                  weight={factor.weight}
                  tone={factor.score < 45 ? 'danger' : factor.score < 65 ? 'warn' : 'ok'}
                  evidence={factor.summary}
                />
              ))}
              <p className="health__scale">Factor scores run 0–100; 100 is healthiest. A low blocker load score means blockers weigh heavily on the estimate.</p>
            </div>
          </div>
          <ul className="fact-list">
            {health.facts.map((fact) => (
              <li key={fact}><Icon name="check" size={14} /> {fact}</li>
            ))}
          </ul>
          {lowest ? (
            <div className="callout callout--warn">
              <Icon name="alert" size={17} />
              <p><strong>Weakest factor:</strong> {lowest.label} ({lowest.score}/100). {lowest.evidence}.</p>
            </div>
          ) : null}
        </Panel>

        <Panel
          className="panel--attention"
          title="Attention queue"
          subtitle={`${attention.length} blocked or delayed issue${attention.length === 1 ? '' : 's'} ranked by impact`}
          actions={<button type="button" className="btn btn--ghost btn--sm" onClick={() => onNavigate('blockers')}>All blockers <Icon name="arrow" size={14} /></button>}
        >
          {attention.length ? (
            <div className="signal-stack">
              {attention.slice(0, 4).map((signal) => <SignalCard key={signal.key} signal={signal} compact />)}
            </div>
          ) : (
            <div className="calm-state">
              <span className="calm-state__icon"><Icon name="check" size={26} /></span>
              <h3>No blocker signals detected</h3>
              <p>No open issue has an unresolved blocker link, blocked status, blocker label or flag in the current scope.</p>
            </div>
          )}
        </Panel>
      </div>

      <div className="tri-grid">
        <Panel title="Sprint pulse" subtitle={sprint.available ? 'Active sprint derived from Jira sprint fields' : 'Sprint data'}>
          {sprint.available ? (
            <div className="sprint">
              <div className="sprint__head">
                <div>
                  <h3>{sprint.name}</h3>
                  <p>{sprint.goal || 'No sprint goal was set.'}</p>
                </div>
                <Badge tone={sprint.status === 'on-pace' ? 'ok' : sprint.status === 'slipping' ? 'warn' : 'danger'}>
                  {sprint.status.replace('-', ' ')}
                </Badge>
              </div>
              <div className="progress-cluster">
                <div>
                  <div className="progress-cluster__label"><span>Issue completion</span><strong>{sprint.completion}%</strong></div>
                  <div className="progress-cluster__track"><span style={{ width: `${safePercent(sprint.completion)}%` }} /></div>
                </div>
                <div>
                  <div className="progress-cluster__label"><span>Time elapsed</span><strong>{sprint.timeProgress}%</strong></div>
                  <div className="progress-cluster__track progress-cluster__track--muted"><span style={{ width: `${safePercent(sprint.timeProgress)}%` }} /></div>
                </div>
              </div>
              <div className="mini-stats">
                <span><strong>{sprint.done}</strong> done</span>
                <span><strong>{sprint.open}</strong> open</span>
                <span><strong>{sprint.blocked}</strong> blocked</span>
                <span><strong>{sprint.daysRemaining}</strong> days left</span>
              </div>
              <div className="callout callout--neutral">
                <Icon name="info" size={16} />
                <p>Pace delta is <strong>{sprint.paceDelta >= 0 ? '+' : ''}{sprint.paceDelta} points</strong> (completion minus elapsed time). Dates: {formatDate(sprint.startDate)} → {formatDate(sprint.endDate)}.</p>
              </div>
            </div>
          ) : (
            <div className="calm-state calm-state--small">
              <span className="calm-state__icon"><Icon name="clock" size={22} /></span>
              <h3>No active sprint in scope</h3>
              <p>{sprint.reason || 'Sprint fields were empty for the retrieved issues.'}</p>
            </div>
          )}
        </Panel>

        <Panel
          title="Release outlook"
          subtitle={`${releaseRisk.releaseName} · ${releaseRisk.confidence} confidence`}
          actions={<button type="button" className="btn btn--ghost btn--sm" onClick={() => onNavigate('release')}>Details <Icon name="arrow" size={14} /></button>}
        >
          <div className="risk-head">
            <div className={`risk-score risk-score--${riskTone(releaseRisk.level)}`}>
              <strong>{releaseRisk.score}</strong>
              <span>/100</span>
            </div>
            <div>
              <Badge tone={riskTone(releaseRisk.level)}>{releaseRisk.level} risk</Badge>
              <p className="risk-head__copy">
                {releaseRisk.scope.open} open of {releaseRisk.scope.total} scoped items.
                {releaseRisk.forecast.available
                  ? ` Forecast ${formatDate(releaseRisk.forecast.date)} at ${releaseRisk.forecast.throughputPerWeek}/week.`
                  : ' No recent throughput to forecast.'}
              </p>
            </div>
          </div>
          <div className="factor-list">
            {releaseRisk.factors.slice(0, 3).map((factor) => (
              <Meter key={factor.key} label={factor.label} value={factor.score} tone={factor.score >= 70 ? 'danger' : factor.score >= 45 ? 'warn' : 'ok'} />
            ))}
          </div>
          <div className="callout callout--neutral">
            <Icon name="spark" size={16} />
            <p>Risk score and forecast are transparent heuristics. Counts come from Jira; read the evidence before deciding.</p>
          </div>
        </Panel>

        <Panel title="Workload balance" subtitle="Open issue counts by assignee" footnote={`Balance score ${workload.balanceScore}/100 is an estimate from open issue distribution, not capacity or working hours.`}>
          <div className="workload">
            {workload.rows.slice(0, 6).map((row) => (
              <div className="workload__row" key={row.accountId || row.name}>
                <div className="workload__label">
                  <span className={row.name === 'Unassigned' ? 'workload__unassigned' : ''}>{row.name}</span>
                  <strong>{row.total}</strong>
                </div>
                <div className="workload__track">
                  <span style={{ width: `${Math.max(4, row.share)}%` }} className={row.name === 'Unassigned' ? 'is-unassigned' : row.overdue ? 'is-overdue' : ''} />
                </div>
                <div className="workload__meta">
                  <span>{row.share}% of open</span>
                  {row.overdue ? <span className="text-warn">{row.overdue} overdue</span> : null}
                  {row.blocked ? <span className="text-danger">{row.blocked} blocked</span> : null}
                </div>
              </div>
            ))}
          </div>
          <div className="balance">
            <div>
              <span className="balance__label">Balance score</span>
              <strong>{workload.balanceScore}<small>/100</small></strong>
            </div>
            <div className="balance__bar"><span style={{ width: `${safePercent(workload.balanceScore)}%` }} /></div>
          </div>
        </Panel>
      </div>

      <div className="provenance">
        <div>
          <Badge tone={isDemo ? 'warn' : 'ok'} icon={isDemo ? 'spark' : 'shield'}>
            {isDemo ? 'Synthetic demo workspace' : 'Live data visible to you'}
          </Badge>
          <span>Generated {relativeTime(snapshot.meta.generatedAt)} · Scope: {snapshot.meta.scope}</span>
        </div>
        <div className="provenance__quality">
          <span>Due dates {metrics.dataQuality.dueDateCoverage}%</span>
          <span>Assignees {metrics.dataQuality.assigneeCoverage}%</span>
          <span>Story points {metrics.dataQuality.storyPointCoverage}%</span>
        </div>
      </div>
    </div>
  );
}
