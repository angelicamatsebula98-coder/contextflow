import React, { useState } from 'react';
import Icon from './Icons.jsx';
import { Avatar, Badge } from './ui.jsx';
import { formatDate, severityTone } from '../utils.js';

export default function SignalCard({ signal, defaultOpen = false, compact = false, action }) {
  const [open, setOpen] = useState(defaultOpen);
  const tone = severityTone(signal.severity);
  return (
    <article className={`signal signal--${tone} ${compact ? 'signal--compact' : ''}`}>
      <div className="signal__bar" aria-hidden="true" />
      <div className="signal__main">
        <div className="signal__row">
          <div className="signal__identity">
            <Badge tone={tone}>{signal.severity}</Badge>
            <a
              className="signal__key"
              href={signal.url || undefined}
              target={signal.url ? '_blank' : undefined}
              rel={signal.url ? 'noreferrer' : undefined}
              aria-disabled={!signal.url}
            >
              {signal.key}
            </a>
            {signal.flagged ? <Badge tone="danger" icon="alert">Flagged</Badge> : null}
            {signal.kind === 'delayed' ? <Badge tone="warn">Overdue</Badge> : <Badge tone="danger">Blocked</Badge>}
          </div>
          <div className="signal__owner">
            <Avatar name={signal.assignee?.name || 'Unassigned'} size={24} />
            <span>{signal.assignee?.name || 'Unassigned'}</span>
          </div>
        </div>
        <h3 className="signal__summary">{signal.summary}</h3>
        <div className="signal__meta">
          <span><Icon name="dot" size={12} /> {signal.status}</span>
          <span>{signal.priority} priority</span>
          <span><Icon name="clock" size={13} /> {signal.dueDate ? `Due ${formatDate(signal.dueDate)}` : 'No due date'}</span>
          {signal.downstreamCount ? (
            <span className="signal__impact"><Icon name="link" size={13} /> {signal.downstreamCount} downstream</span>
          ) : null}
        </div>
        <ul className="signal__reasons">
          {signal.reasons.slice(0, open ? undefined : 2).map((reason) => (
            <li key={reason.code}>
              <Badge tone={reason.kind === 'verified' ? 'ok' : 'neutral'}>
                {reason.kind === 'verified' ? 'Verified' : 'Heuristic'}
              </Badge>
              <span>{reason.label}</span>
            </li>
          ))}
        </ul>
        {(signal.reasons.length > 2 || signal.downstream.length) ? (
          <button
            type="button"
            className="link-btn"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Hide evidence' : `Show all evidence${signal.downstream.length ? ` and ${signal.downstream.length} downstream` : ''}`}
            <Icon name="chevron" size={14} className={open ? 'rotate-180' : ''} />
          </button>
        ) : null}
        {open ? (
          <div className="signal__details">
            <div>
              <h4>Evidence chain</h4>
              <ul>
                {signal.reasons.map((reason) => (
                  <li key={`full-${reason.code}`}>
                    <strong>{reason.kind === 'verified' ? 'Verified' : 'Heuristic'}:</strong> {reason.evidence}
                  </li>
                ))}
              </ul>
            </div>
            {signal.downstream.length ? (
              <div>
                <h4>Downstream impact</h4>
                <ul className="chip-list">
                  {signal.downstream.map((item) => (
                    <li key={item.key} className="chip">
                      <strong>{item.key}</strong>
                      <span>{item.status}</span>
                      <span className="chip__depth">depth {item.depth}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      {action ? <div className="signal__action">{action}</div> : null}
    </article>
  );
}
