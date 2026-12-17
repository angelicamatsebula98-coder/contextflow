import React, { useId, useState } from 'react';
import Icon from './Icons.jsx';
import { safePercent } from '../utils.js';

export function Badge({ tone = 'neutral', children, icon, className = '', title }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()} title={title}>
      {icon ? <Icon name={icon} size={12} strokeWidth={2} /> : null}
      {children}
    </span>
  );
}

export function Panel({ title, subtitle, actions, children, className = '', id, footnote }) {
  return (
    <section className={`panel ${className}`.trim()} id={id}>
      {(title || actions) && (
        <header className="panel__head">
          <div>
            {title ? <h2 className="panel__title">{title}</h2> : null}
            {subtitle ? <p className="panel__subtitle">{subtitle}</p> : null}
          </div>
          {actions ? <div className="panel__actions">{actions}</div> : null}
        </header>
      )}
      <div className="panel__body">{children}</div>
      {footnote ? <footer className="panel__foot">{footnote}</footer> : null}
    </section>
  );
}

export function Stat({ label, value, hint, icon, tone = 'neutral', progress, testId }) {
  return (
    <div className={`stat stat--${tone}`} data-testid={testId}>
      <div className="stat__top">
        <span className="stat__label">{label}</span>
        {icon ? <span className="stat__icon"><Icon name={icon} size={17} /></span> : null}
      </div>
      <div className="stat__value">{value}</div>
      {typeof progress === 'number' ? (
        <div className="stat__bar" aria-hidden="true">
          <span style={{ width: `${safePercent(progress)}%` }} />
        </div>
      ) : null}
      {hint ? <div className="stat__hint">{hint}</div> : null}
    </div>
  );
}

export function HealthRing({ score, category, confidence, size = 136, label = 'ContextFlow Health' }) {
  const gradientId = useId().replace(/[:]/g, '');
  const radius = (size - 18) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = safePercent(score);
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="health" style={{ '--ring-size': `${size}px` }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${value} out of 100, ${category}`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="55%" stopColor="var(--violet)" />
            <stop offset="100%" stopColor="var(--rose)" />
          </linearGradient>
        </defs>
        <circle className="health__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth="9" fill="none" />
        <circle
          className="health__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth="9"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="health__center">
        <strong>{value}</strong>
        <span>/100</span>
      </div>
      <div className="health__meta">
        <span className="health__category">{category}</span>
        <span className={`health__confidence health__confidence--${confidence}`}>confidence: {confidence}</span>
      </div>
    </div>
  );
}

export function Meter({ value, label, tone = 'neutral', weight, evidence }) {
  return (
    <div className="meter">
      <div className="meter__head">
        <span className="meter__label">{label}</span>
        <span className="meter__score">{safePercent(value)}<small>/100</small></span>
      </div>
      <div className={`meter__track meter__track--${tone}`}>
        <span style={{ width: `${safePercent(value)}%` }} />
      </div>
      {evidence || weight ? (
        <div className="meter__foot">
          {weight ? <span>weight {weight}%</span> : null}
          {evidence ? <span className="meter__evidence">{evidence}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

export function Avatar({ name, size = 28 }) {
  const initials = String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';
  const hue = [...String(name || '')].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 360;
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: `hsl(${hue} 55% 22%)`, borderColor: `hsl(${hue} 65% 38%)`, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function EmptyState({ icon = 'search', title, message, action, compact = false }) {
  return (
    <div className={`empty ${compact ? 'empty--compact' : ''}`} role="status">
      <span className="empty__icon"><Icon name={icon} size={compact ? 20 : 26} /></span>
      <div>
        <h3>{title}</h3>
        {message ? <p>{message}</p> : null}
      </div>
      {action ? <div className="empty__action">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, retryLabel = 'Try again' }) {
  return (
    <div className="error-state" role="alert">
      <span className="error-state__icon"><Icon name="alert" size={22} /></span>
      <div className="error-state__copy">
        <h3>{title}</h3>
        <p>{message || 'The request did not complete. Your data was not changed.'}</p>
      </div>
      {onRetry ? (
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          <Icon name="refresh" size={15} /> {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export function Skeleton({ lines = 3, className = '' }) {
  return (
    <div className={`skeleton ${className}`.trim()} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <span key={index} className="skeleton__line" style={{ width: `${92 - index * 12}%` }} />
      ))}
    </div>
  );
}

export function LoadingDashboard() {
  return (
    <div className="loading-dashboard" role="status" aria-label="Loading ContextFlow dashboard">
      <span className="sr-only">Loading dashboard from Jira and Confluence…</span>
      <div className="loading-dashboard__grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton-card"><Skeleton lines={2} /></div>
        ))}
      </div>
      <div className="loading-dashboard__split">
        <div className="skeleton-card skeleton-card--tall"><Skeleton lines={6} /></div>
        <div className="skeleton-card skeleton-card--tall"><Skeleton lines={6} /></div>
      </div>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy', copiedLabel = 'Copied', className = '' }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  function legacyCopy() {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  }

  async function handleCopy() {
    try {
      let ok = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch {
          ok = legacyCopy();
        }
      } else {
        ok = legacyCopy();
      }
      if (!ok) throw new Error('copy rejected');
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
      window.setTimeout(() => setFailed(false), 2500);
    }
  }
  return (
    <button type="button" className={`btn btn--ghost ${className}`.trim()} onClick={handleCopy}>
      <Icon name={copied ? 'check' : 'copy'} size={15} />
      {failed ? 'Copy failed' : copied ? copiedLabel : label}
    </button>
  );
}

export function SourceTag({ isDemo }) {
  return isDemo
    ? <Badge tone="warn" icon="spark">Demo data — synthetic</Badge>
    : <Badge tone="ok" icon="shield">Live Jira data</Badge>;
}
