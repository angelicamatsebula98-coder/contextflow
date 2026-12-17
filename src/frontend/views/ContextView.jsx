import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { call } from '../api.js';
import { Badge, EmptyState, Panel, Skeleton } from '../components/ui.jsx';
import { formatDate, relativeTime, truncate } from '../utils.js';

function statusTone(status) {
  if (status === 'connected') return 'ok';
  if (status === 'demo') return 'warn';
  if (status === 'permission_denied') return 'warn';
  return 'danger';
}

export default function ContextView({ snapshot, isDemo, projectKey, notify, onPinsChanged }) {
  const [query, setQuery] = useState('');
  const [pages, setPages] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(snapshot.meta.confluence?.status || 'unknown');
  const [message, setMessage] = useState(snapshot.meta.confluence?.message || '');
  const [pinTarget, setPinTarget] = useState('');
  const [pinning, setPinning] = useState(null);
  const [pins, setPins] = useState(snapshot.pins || {});
  const [searched, setSearched] = useState(false);
  const resultsRef = useRef(null);

  useEffect(() => {
    if (searched && !searching && pages.length && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [searched, searching, pages]);

  const openIssues = useMemo(
    () => snapshot.issues.filter((issue) => !issue.done).slice(0, 60),
    [snapshot.issues]
  );

  const suggestions = useMemo(() => {
    // Suggest terms that actually exist in the page library. Deriving chips from
    // issue summaries produced words like "complete" that match no document.
    const topics = ['SSO decision', 'billing retry', 'release checklist', 'certificate rotation'];
    for (const release of snapshot.releases.slice(0, 2)) {
      if (release.name) topics.push(`release ${release.name}`);
    }
    return [...new Set(topics)].slice(0, 6);
  }, [snapshot.releases]);

  const pinnedCount = Object.values(pins).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);

  async function runSearch(term) {
    const value = String(term ?? query).trim();
    if (!value) {
      setError({ message: 'Enter a topic, page title or phrase to search Confluence.' });
      return;
    }
    if (value.length > 200) {
      setError({ message: 'Search terms must be 200 characters or fewer.' });
      return;
    }
    setSearching(true);
    setError(null);
    setSearched(true);
    const response = await call('searchContext', { projectKey, query: value, demo: isDemo });
    setSearching(false);
    if (!response.ok) {
      setError(response.error);
      setPages([]);
      return;
    }
    setPages(response.data.pages || []);
    setStatus(response.data.status);
    setMessage(response.data.message || '');
  }

  async function handlePin(page) {
    const target = pinTarget.trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]{0,19}-\d{1,9}$/.test(target)) {
      notify({ tone: 'warn', title: 'Choose an issue', message: 'Enter or pick an issue key such as ORBIT-101 before pinning.' });
      return;
    }
    setPinning(page.id);
    const response = await call('pinDocument', { projectKey, issueKey: target, page, demo: isDemo });
    setPinning(null);
    if (!response.ok) {
      notify({ tone: 'danger', title: 'Could not pin document', message: response.error.message });
      return;
    }
    setPins(response.data.pins || {});
    if (onPinsChanged) onPinsChanged(response.data.pins || {});
    notify({ tone: 'ok', title: 'Document pinned', message: `${truncate(page.title, 70)} is now linked to ${target}.` });
  }

  async function handleUnpin(issueKey, page) {
    const response = await call('unpinDocument', { projectKey, issueKey, pageId: page.id, demo: isDemo });
    if (!response.ok) {
      notify({ tone: 'danger', title: 'Could not unpin document', message: response.error.message });
      return;
    }
    setPins(response.data.pins || {});
    if (onPinsChanged) onPinsChanged(response.data.pins || {});
    notify({ tone: 'ok', title: 'Document unpinned', message: `${page.title} was removed from ${issueKey}.` });
  }

  const pinnedEntries = Object.entries(pins).filter(([, list]) => Array.isArray(list) && list.length);

  return (
    <div className="view">
      <div className="view-heading">
        <div>
          <h1>Context search</h1>
          <p>Find the Confluence decisions, requirements and runbooks behind the work — then pin them to a Jira issue as shared evidence.</p>
        </div>
        <Badge tone={statusTone(status)} icon="database">
          Confluence: {status === 'connected' ? 'connected' : status === 'demo' ? 'demo pages' : status.replace('_', ' ')}
        </Badge>
      </div>

      {message ? (
        <div className={`status-banner status-banner--${statusTone(status)}`} role="status">
          <Icon name={status === 'connected' ? 'check' : 'info'} size={16} />
          <span>{message}</span>
        </div>
      ) : null}

      <Panel
        title="Search Confluence"
        subtitle="Full-text search with your permissions. Matches are keyword-based, not semantic."
        actions={<Badge tone="neutral" icon="shield">as signed-in user</Badge>}
      >
        <form
          className="search-bar"
          onSubmit={(event) => { event.preventDefault(); runSearch(); }}
          role="search"
        >
          <label className="field field--grow">
            <span className="sr-only">Search Confluence pages</span>
            <Icon name="search" size={17} />
            <input
              type="search"
              value={query}
              maxLength={200}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. SSO decision, release checklist, billing retry policy"
            />
          </label>
          <button type="submit" className="btn btn--primary" disabled={searching}>
            {searching ? <span className="spinner" aria-hidden="true" /> : <Icon name="search" size={16} />}
            {searching ? 'Searching…' : 'Search'}
          </button>
        </form>
        <div className="suggestion-row">
          <span>Try:</span>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="chip-filter chip-filter--small"
              onClick={() => { setQuery(suggestion); runSearch(suggestion); }}
            >
              {suggestion}
            </button>
          ))}
        </div>

        {error ? (
          <div className="inline-error" role="alert">
            <Icon name="alert" size={16} /> {error.message}
          </div>
        ) : null}

        {searching ? (
          <div className="result-grid">
            {Array.from({ length: 3 }).map((_, index) => (
              <div className="doc-card doc-card--skeleton" key={index}><Skeleton lines={3} /></div>
            ))}
          </div>
        ) : pages.length ? (
          <>
            <div className="result-meta" aria-live="polite" ref={resultsRef}>
              <span>{pages.length} result{pages.length === 1 ? '' : 's'} shown</span>
              <span>{isDemo ? 'Synthetic pages — not from Confluence' : 'Source: Confluence search API'}</span>
            </div>
            <div className="pin-target">
              <label className="field field--compact">
                <span>Pin to issue</span>
                <input
                  list="cf-issue-keys"
                  value={pinTarget}
                  onChange={(event) => setPinTarget(event.target.value.toUpperCase())}
                  placeholder="ORBIT-101"
                  aria-describedby="pin-help"
                />
              </label>
              <datalist id="cf-issue-keys">
                {openIssues.map((issue) => <option key={issue.key} value={issue.key}>{issue.summary}</option>)}
              </datalist>
              <span id="pin-help" className="hint">Choose the issue this document should support, then pin it below.</span>
            </div>
            <div className="result-grid">
              {pages.map((page) => (
                <article className="doc-card" key={page.id}>
                  <div className="doc-card__top">
                    <span className="doc-card__icon"><Icon name="reports" size={17} /></span>
                    <div className="doc-card__space">
                      <Badge tone="neutral">{page.space || page.spaceName || 'Confluence'}</Badge>
                      {page.isDemo ? <Badge tone="warn">demo</Badge> : null}
                    </div>
                  </div>
                  <h3>
                    {page.url ? (
                      <a href={page.url} target="_blank" rel="noreferrer">{page.title} <Icon name="external" size={13} /></a>
                    ) : page.title}
                  </h3>
                  <p>{page.excerpt || 'No plain-text excerpt was returned for this page.'}</p>
                  <div className="doc-card__foot">
                    <span><Icon name="clock" size={13} /> {page.updatedLabel || (page.updated ? formatDate(page.updated) : 'Update date unavailable')}</span>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={pinning === page.id || isDemo}
                      title={isDemo ? 'Pinning is disabled in demo mode.' : 'Pin this page to the chosen issue'}
                      onClick={() => handlePin(page)}
                    >
                      {pinning === page.id ? <span className="spinner spinner--sm" aria-hidden="true" /> : <Icon name="pin" size={14} />}
                      {pinning === page.id ? 'Pinning…' : 'Pin'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : searched && !error ? (
          <EmptyState
            icon="search"
            title={status === 'demo' || isDemo ? 'No demo page matched' : 'No visible Confluence pages matched'}
            message={
              status === 'connected'
                ? 'Try a shorter phrase, a page title, or confirm the page is in a space you can read. ContextFlow never bypasses Confluence permissions.'
                : status === 'demo' || isDemo
                  ? `No synthetic demo page contains “${query.trim()}”. Try SSO decision, billing retry, certificate rotation, or release checklist.`
                  : 'Confluence search is unavailable for this installation. The Jira dashboard continues to work.'
            }
          />
        ) : (
          <EmptyState
            icon="database"
            title="Search the context around your delivery data"
            message="Use a decision title, a requirement phrase or a ticket keyword. Results are pages and blog posts visible to you."
          />
        )}
      </Panel>

      <div className="context-grid">
        <Panel
          title="Pinned context"
          subtitle={`${pinnedCount} document link${pinnedCount === 1 ? '' : 's'} across ${pinnedEntries.length} issue${pinnedEntries.length === 1 ? '' : 's'}`}
          footnote={isDemo ? 'Demo mode is read-only: pins are not written to Forge storage.' : 'Pins are stored in Forge app storage, scoped to this site and project.'}
        >
          {pinnedEntries.length ? (
            <div className="pin-groups">
              {pinnedEntries.map(([issueKey, list]) => (
                <div className="pin-group" key={issueKey}>
                  <div className="pin-group__head">
                    <Badge tone="info" icon="link">{issueKey}</Badge>
                    <span>{list.length} linked document{list.length === 1 ? '' : 's'}</span>
                  </div>
                  <ul>
                    {list.map((page) => (
                      <li key={page.id}>
                        <div>
                          {page.url ? <a href={page.url} target="_blank" rel="noreferrer">{page.title}</a> : <span>{page.title}</span>}
                          <small>{page.space ? `${page.space} · ` : ''}pinned {relativeTime(page.pinnedAt)}</small>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Unpin ${page.title} from ${issueKey}`}
                          onClick={() => handleUnpin(issueKey, page)}
                        >
                          <Icon name="close" size={15} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon="pin"
              title="Nothing pinned yet"
              message="Search Confluence above, choose an issue, then pin the page that explains the decision or requirement."
            />
          )}
        </Panel>

        <Panel title="Why pin context?" subtitle="The evidence layer">
          <ul className="check-list">
            <li><Icon name="link" size={15} /><div><strong>Connect docs to delivery.</strong> Requirements, ADRs and runbooks stay next to the issue they explain.</div></li>
            <li><Icon name="search" size={15} /><div><strong>Grounded answers.</strong> The assistant cites pinned pages and can search Confluence when you ask about documentation.</div></li>
            <li><Icon name="reports" size={15} /><div><strong>Better reports.</strong> Generated reports include a “Linked Confluence context” section.</div></li>
            <li><Icon name="shield" size={15} /><div><strong>Permissions respected.</strong> Search uses the signed-in user; ContextFlow never uses an admin token to reveal restricted pages.</div></li>
          </ul>
          <div className="callout callout--neutral">
            <Icon name="info" size={16} />
            <p>Pin links only store the page id, title, space, excerpt and URL. Page bodies are never copied into app storage.</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
