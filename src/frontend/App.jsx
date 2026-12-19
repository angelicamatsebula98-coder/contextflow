import React, { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './components/Icons.jsx';
import { call, isPreview } from './api.js';
import { Badge, ErrorState, LoadingDashboard, SourceTag } from './components/ui.jsx';
import Overview from './views/Overview.jsx';
import Blockers from './views/Blockers.jsx';
import ContextView from './views/ContextView.jsx';
import Release from './views/Release.jsx';
import Reports from './views/Reports.jsx';
import Assistant from './views/Assistant.jsx';
import About from './views/About.jsx';
import { healthTone, relativeTime, riskTone } from './utils.js';
import { FONT_SCALES, applyFontScale, readFontIndex } from './fontScale.js';

const NAV = [
  { id: 'overview', label: 'Overview', icon: 'pulse', hint: 'Project health, blockers and release outlook' },
  { id: 'blockers', label: 'Blockers', icon: 'blockers', hint: 'Evidence chains and downstream impact' },
  { id: 'context', label: 'Context', icon: 'search', hint: 'Search Confluence and pin documents to issues' },
  { id: 'release', label: 'Release', icon: 'release', hint: 'Release-risk intelligence and forecast' },
  { id: 'reports', label: 'Reports', icon: 'reports', hint: 'Generate evidence-based Markdown reports' },
  { id: 'assistant', label: 'Assistant', icon: 'assistant', hint: 'Ask grounded questions about the data' },
  { id: 'about', label: 'About', icon: 'info', hint: 'How it works, privacy, limitations' }
];

let toastId = 0;

function Toasts({ toasts, dismiss }) {
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tone}`} role={toast.tone === 'danger' ? 'alert' : 'status'}>
          <span className="toast__icon">
            <Icon name={toast.tone === 'danger' ? 'alert' : toast.tone === 'warn' ? 'info' : 'check'} size={16} />
          </span>
          <div className="toast__copy">
            <strong>{toast.title}</strong>
            {toast.message ? <span>{toast.message}</span> : null}
          </div>
          <button type="button" className="icon-btn" aria-label="Dismiss notification" onClick={() => dismiss(toast.id)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [projects, setProjects] = useState([]);
  const [projectKey, setProjectKey] = useState('');
  const [snapshot, setSnapshot] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');
  const [toasts, setToasts] = useState([]);
  const [fontIndex, setFontIndex] = useState(readFontIndex);
  const mainRef = useRef(null);

  useEffect(() => {
    applyFontScale(fontIndex);
  }, [fontIndex]);

  const notify = useCallback((toast) => {
    const id = ++toastId;
    setToasts((current) => [...current, { id, ...toast }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, toast.tone === 'danger' ? 7000 : 4500);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const loadSnapshot = useCallback(async (key, demo, { silent = false } = {}) => {
    if (!key && !demo) return;
    if (!silent) setLoading(true);
    setError(null);
    const response = await call('getSnapshot', { projectKey: key, demo });
    setLoading(false);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setSnapshot(response.data.snapshot);
    setIsDemo(Boolean(response.data.isDemo));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const contextResponse = await call('getContext');
      if (cancelled) return;
      const appContext = contextResponse.ok ? contextResponse.data : {};

      const projectsResponse = await call('getProjects');
      if (cancelled) return;
      const list = projectsResponse.ok ? projectsResponse.data.projects || [] : [];
      setProjects(list);

      const key = appContext.projectKey || projectsResponse?.data?.current || list[0]?.key || '';
      setProjectKey(key);
      if (!key) {
        setLoading(false);
        setError({
          code: 'no_project',
          message: 'ContextFlow could not determine which Jira project to analyse. Open it from a Jira project’s Apps section.'
        });
        return;
      }
      await loadSnapshot(key, false);
    })();
    return () => { cancelled = true; };
  }, [loadSnapshot]);

  useEffect(() => {
    // The app scrolls the window, not <main>, so reset both. Without the window
    // reset a tab change keeps the old scroll offset and can land past the
    // content the user just asked for.
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (mainRef.current) mainRef.current.scrollTo({ top: 0, left: 0 });
    const active = NAV.find((item) => item.id === tab);
    if (active) document.title = `ContextFlow · ${active.label}`;
  }, [tab]);

  function selectProject(event) {
    const next = event.target.value;
    setProjectKey(next);
    setSnapshot(null);
    setTab('overview');
    loadSnapshot(next, false);
  }

  function switchMode(demo) {
    if (demo === isDemo) return;
    if (!demo && isPreview) {
      notify({
        tone: 'warn',
        title: 'Live data needs the Forge runtime',
        message: 'This tab is a local preview with no Atlassian connection. Deploy and install ContextFlow on a Jira site to load live data.'
      });
      return;
    }
    setIsDemo(demo);
    setTab('overview');
    setSnapshot(null);
    loadSnapshot(demo ? 'ORBIT' : projectKey, demo);
  }

  function refresh() {
    loadSnapshot(isDemo ? 'ORBIT' : projectKey, isDemo, { silent: Boolean(snapshot) });
    notify({ tone: 'ok', title: 'Refreshing data', message: 'Re-reading the visible Jira and Confluence data.' });
  }

  const blockerCount = snapshot?.metrics?.blocked ?? 0;
  const riskLevel = snapshot?.releaseRisk?.level;
  const currentNav = NAV.find((item) => item.id === tab) || NAV[0];
  const fontPct = Math.round(FONT_SCALES[fontIndex] * 100);

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <aside className="rail" aria-label="ContextFlow sections">
        <div className="rail__brand">
          <span className="rail__mark" aria-hidden="true"><Icon name="pulse" size={22} /></span>
          <span className="rail__name">Context<span>Flow</span></span>
        </div>
        <nav className="rail__nav">
          {NAV.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`rail__item ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              title={item.hint}
            >
              <span className="rail__icon">
                <Icon name={item.icon} size={19} />
                {item.id === 'blockers' && blockerCount ? <span className="rail__dot rail__dot--danger">{blockerCount > 9 ? '9+' : blockerCount}</span> : null}
                {item.id === 'release' && riskLevel && riskLevel !== 'Low' ? <span className={`rail__dot rail__dot--${riskTone(riskLevel)}`} /> : null}
              </span>
              <span className="rail__label">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="rail__foot">
          {snapshot ? <SourceTag isDemo={isDemo} /> : null}
          <span className="rail__version">v1.0 · Forge</span>
        </div>
      </aside>

      <div className="shell">
        <header className="topbar">
          <div className="topbar__left">
            <div className="topbar__title">
              <span className="eyebrow">{currentNav.label}</span>
              <h1>{snapshot ? `${snapshot.project.name}` : 'ContextFlow'}</h1>
              {snapshot ? (
                <div className="topbar__meta">
                  <Badge tone="neutral">{snapshot.project.key}</Badge>
                  <Badge tone={healthTone(snapshot.health.category)}>{snapshot.health.category} · {snapshot.health.score}/100 est.</Badge>
                  <span className="topbar__time">
                    <Icon name="clock" size={13} /> updated {relativeTime(snapshot.meta.generatedAt)}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
          <div className="topbar__actions">
            <label className="field field--compact topbar__project">
              <span className="sr-only">Jira project</span>
              <select value={isDemo ? 'ORBIT' : projectKey} onChange={selectProject} disabled={isDemo || projects.length < 2}>
                {isDemo ? <option value="ORBIT">ORBIT · demo workspace</option> : null}
                {projects.map((project) => (
                  <option key={project.key} value={project.key}>{project.key} · {project.name}</option>
                ))}
                {!projects.length && projectKey ? <option value={projectKey}>{projectKey}</option> : null}
              </select>
            </label>
            <div className="segmented" role="group" aria-label="Data source">
              <button
                type="button"
                className={!isDemo ? 'is-active' : ''}
                onClick={() => switchMode(false)}
                aria-pressed={!isDemo}
                title={isPreview ? 'Live data requires the installed Forge app; this tab is a local preview.' : 'Load live Jira data visible to you'}
              >
                Live
              </button>
              <button type="button" className={isDemo ? 'is-active' : ''} onClick={() => switchMode(true)} aria-pressed={isDemo} title="Load the synthetic demo workspace">
                Demo
              </button>
            </div>
            <div className="text-zoom" role="group" aria-label={`Text size ${fontPct}%`} title={`Text size: ${fontPct}%`}>
              <button
                type="button"
                onClick={() => setFontIndex((index) => Math.max(0, index - 1))}
                disabled={fontIndex === 0}
                aria-label="Decrease text size"
                title="Smaller text"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => setFontIndex((index) => Math.min(FONT_SCALES.length - 1, index + 1))}
                disabled={fontIndex === FONT_SCALES.length - 1}
                aria-label="Increase text size"
                title="Larger text"
              >
                A+
              </button>
              <span className="sr-only" aria-live="polite">{fontPct}% text size</span>
            </div>
            <button type="button" className="icon-btn icon-btn--bordered" onClick={refresh} aria-label="Refresh data" disabled={loading}>
              <Icon name="refresh" size={17} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </header>

        {isPreview ? (
          <div className="mode-banner mode-banner--preview">
            <Icon name="info" size={16} />
            <span><strong>Local preview.</strong> No Forge runtime is connected. Every screen is using clearly-labelled synthetic demo data.</span>
          </div>
        ) : null}

        {isDemo && !isPreview ? (
          <div className="mode-banner mode-banner--demo">
            <Icon name="spark" size={16} />
            <span><strong>Demo workspace.</strong> All issues, people and documents are synthetic. Use this to explore Blockers, Release and Reports. Switch to <button type="button" className="link-inline" onClick={() => switchMode(false)}>live data</button> to analyse {projectKey || 'your project'}.</span>
          </div>
        ) : null}

        {loading && snapshot ? (
          <div className="top-progress" role="status" aria-label="Refreshing data"><span /></div>
        ) : null}

        <main className="main" id="main-content" ref={mainRef} tabIndex={-1}>
          {loading && !snapshot ? <LoadingDashboard /> : null}

          {!loading && !snapshot && error ? (
            <div className="fatal">
              <ErrorState
                title={error.code === 'permission_denied' ? 'You do not have access to this project' : 'ContextFlow could not load this project'}
                message={error.message}
                onRetry={() => loadSnapshot(isDemo ? 'ORBIT' : projectKey, isDemo)}
              />
              <div className="fatal__actions">
                <button type="button" className="btn btn--primary" onClick={() => switchMode(true)}>
                  <Icon name="spark" size={16} /> Explore the demo workspace
                </button>
                {error.status === 401 || error.status === 403 ? (
                  <p className="hint">ContextFlow never uses an admin token to bypass Jira permissions. Ask a project admin to grant browse access, then refresh.</p>
                ) : null}
              </div>
            </div>
          ) : null}

          {snapshot && tab === 'overview' ? <Overview snapshot={snapshot} isDemo={isDemo} onNavigate={setTab} /> : null}
          {snapshot && tab === 'blockers' ? <Blockers snapshot={snapshot} onNavigate={setTab} isDemo={isDemo} onSwitchToDemo={() => switchMode(true)} /> : null}
          {snapshot && tab === 'context' ? (
            <ContextView
              snapshot={snapshot}
              isDemo={isDemo}
              projectKey={isDemo ? 'ORBIT' : projectKey}
              notify={notify}
              onPinsChanged={(pins) => setSnapshot((current) => (current ? { ...current, pins } : current))}
            />
          ) : null}
          {snapshot && tab === 'release' ? (
            <Release snapshot={snapshot} isDemo={isDemo} projectKey={isDemo ? 'ORBIT' : projectKey} notify={notify} onSwitchToDemo={() => switchMode(true)} />
          ) : null}
          {snapshot && tab === 'reports' ? (
            <Reports snapshot={snapshot} isDemo={isDemo} projectKey={isDemo ? 'ORBIT' : projectKey} notify={notify} />
          ) : null}
          {snapshot && tab === 'assistant' ? (
            <Assistant snapshot={snapshot} isDemo={isDemo} projectKey={isDemo ? 'ORBIT' : projectKey} notify={notify} />
          ) : null}
          {tab === 'about' ? <About isDemo={isDemo} /> : null}

          {snapshot ? (
            <footer className="page-foot">
              <span>ContextFlow · built on Atlassian Forge · data shown with the signed-in user’s permissions</span>
              <span>{snapshot.meta.truncated ? 'Result cap reached — see warnings' : 'Complete visible scope'}</span>
            </footer>
          ) : null}

          {!loading && !snapshot && !error && tab !== 'about' ? (
            <div className="fatal">
              <ErrorState
                title="No project selected"
                message="Choose a Jira project from the project menu, or explore the demo workspace to see ContextFlow with synthetic data."
                onRetry={() => switchMode(true)}
              />
            </div>
          ) : null}
        </main>
      </div>

      <Toasts toasts={toasts} dismiss={dismiss} />
    </div>
  );
}
