import React, { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icons.jsx';
import { call } from '../api.js';
import { Badge, EmptyState } from '../components/ui.jsx';

const STARTERS = [
  'Which blockers need attention?',
  'Is the next release at risk?',
  'Show overdue work',
  'Who has the most open work?',
  'What documentation covers SSO?'
];

function CitationList({ label, items, icon }) {
  if (!items?.length) return null;
  return (
    <div className="citation-group">
      <span className="citation-group__label">{label}</span>
      <div className="citation-list">
        {items.map((item) => (
          <a
            key={`${label}-${item.key || item.id || item.title}`}
            className="citation"
            href={item.url || undefined}
            target={item.url ? '_blank' : undefined}
            rel={item.url ? 'noreferrer' : undefined}
            aria-disabled={!item.url}
          >
            <Icon name={icon} size={13} />
            <span>{item.key || item.title}</span>
            {item.status ? <small>{item.status}</small> : null}
            {item.space ? <small>{item.space}</small> : null}
          </a>
        ))}
      </div>
    </div>
  );
}

function AnswerCard({ answer }) {
  return (
    <div className="answer">
      <div className="answer__head">
        <span className="answer__avatar"><Icon name="spark" size={16} /></span>
        <div>
          <span className="answer__label">Grounded answer</span>
          <h3>{answer.headline}</h3>
        </div>
      </div>
      <p className="answer__body">{answer.answer}</p>

      {answer.facts?.length ? (
        <div className="answer__section">
          <span className="answer__section-title"><Icon name="shield" size={14} /> Verified from data</span>
          <ul className="check-list check-list--tight">
            {answer.facts.map((fact, index) => <li key={`fact-${index}`}><Icon name="check" size={13} /><div>{fact}</div></li>)}
          </ul>
        </div>
      ) : null}

      {answer.estimates?.length ? (
        <div className="answer__section">
          <span className="answer__section-title"><Icon name="spark" size={14} /> Estimates & interpretation</span>
          <ul className="estimate-list">
            {answer.estimates.map((estimate, index) => <li key={`estimate-${index}`}>{estimate}</li>)}
          </ul>
        </div>
      ) : null}

      <CitationList label="Jira issues" items={answer.citations?.issues} icon="link" />
      <CitationList label="Confluence pages" items={answer.citations?.pages} icon="reports" />

      {answer.note ? <p className="answer__note"><Icon name="info" size={14} /> {answer.note}</p> : null}
    </div>
  );
}

export default function Assistant({ snapshot, isDemo, projectKey, notify }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const transcriptRef = useRef(null);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [messages, loading]);

  async function ask(question) {
    const value = String(question || '').trim();
    if (!value) {
      setError('Type a question about this project.');
      return;
    }
    if (value.length > 500) {
      setError('Questions must be 500 characters or fewer.');
      return;
    }
    setError(null);
    setInput('');
    setMessages((current) => [...current, { role: 'user', text: value }]);
    setLoading(true);
    const response = await call('askAssistant', { projectKey, question: value, demo: isDemo });
    setLoading(false);
    if (!response.ok) {
      setMessages((current) => [...current, { role: 'error', text: response.error.message }]);
      notify({ tone: 'danger', title: 'Assistant unavailable', message: response.error.message });
      return;
    }
    setMessages((current) => [...current, { role: 'assistant', answer: response.data.answer }]);
  }

  return (
    <div className="view view--assistant">
      <div className="view-heading">
        <div>
          <h1>Grounded assistant</h1>
          <p>Ask natural-language questions. Answers are assembled deterministically from the Jira and Confluence records shown elsewhere in ContextFlow.</p>
        </div>
        <Badge tone="info" icon="shield">Rule-based · not an LLM</Badge>
      </div>

      <div className="assistant-shell">
        <div className="assistant-transcript" ref={transcriptRef} aria-live="polite" aria-label="Assistant conversation">
          <div className="assistant-intro">
            <span className="assistant-intro__icon"><Icon name="assistant" size={24} /></span>
            <div>
              <h2>Evidence first, answers second</h2>
              <p>
                I can explain health, blockers, overdue work, sprint pace, workload, release risk and related documentation for
                {' '}<strong>{snapshot.project.key}</strong>. I quote the issue keys and page titles I used, and I say when data is missing.
              </p>
              <p className="muted">
                This assistant is deterministic pattern matching over the same computed snapshot — it is not Rovo and does not call a generative model.
                {' '}{isDemo ? 'You are in the synthetic demo workspace.' : 'Answers use live data visible to your account.'}
              </p>
            </div>
          </div>

          {messages.length === 0 ? (
            <div className="starter-grid">
              {STARTERS.map((starter) => (
                <button type="button" key={starter} className="starter" onClick={() => ask(starter)}>
                  <Icon name="arrow" size={14} />
                  <span>{starter}</span>
                </button>
              ))}
            </div>
          ) : null}

          {messages.map((message, index) => {
            if (message.role === 'user') {
              return (
                <div className="message message--user" key={index}>
                  <span className="message__label">You</span>
                  <p>{message.text}</p>
                </div>
              );
            }
            if (message.role === 'error') {
              return (
                <div className="message message--error" role="alert" key={index}>
                  <Icon name="alert" size={16} />
                  <p>{message.text}</p>
                </div>
              );
            }
            return (
              <div className="message message--assistant" key={index}>
                <AnswerCard answer={message.answer} />
                {message.answer.suggestions?.length ? (
                  <div className="follow-ups">
                    <span>Follow up:</span>
                    {message.answer.suggestions.map((suggestion) => (
                      <button type="button" key={suggestion} className="chip-filter chip-filter--small" onClick={() => ask(suggestion)}>
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}

          {loading ? (
            <div className="message message--assistant">
              <div className="thinking" role="status">
                <span className="thinking__dots" aria-hidden="true"><i /><i /><i /></span>
                <span>Reading the computed snapshot and citations…</span>
              </div>
            </div>
          ) : null}
        </div>

        <form
          className="assistant-input"
          onSubmit={(event) => { event.preventDefault(); ask(input); }}
        >
          <label className="field field--grow">
            <span className="sr-only">Ask a question about this project</span>
            <input
              value={input}
              onChange={(event) => { setInput(event.target.value); setError(null); }}
              maxLength={500}
              placeholder="Ask about blockers, releases, workload or documentation…"
              aria-describedby="assistant-help"
              disabled={loading}
            />
          </label>
          <button type="submit" className="btn btn--primary" disabled={loading || !input.trim()}>
            <Icon name="send" size={16} /> Ask
          </button>
          {messages.length ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => { setMessages([]); setError(null); }}
              disabled={loading}
            >
              Clear
            </button>
          ) : null}
        </form>
        <div className="assistant-footer" id="assistant-help">
          <span>{input.length}/500 characters</span>
          <span>No question or answer is stored by ContextFlow.</span>
        </div>
        {error ? <div className="inline-error" role="alert"><Icon name="alert" size={16} /> {error}</div> : null}
      </div>

      <div className="explain-grid">
        <div className="assistant-note">
          <h3><Icon name="info" size={17} /> What this assistant will not do</h3>
          <ul>
            <li>It will not invent issues, people, dates or estimates that are not in the computed snapshot.</li>
            <li>It will not claim the release will ship; it explains current evidence and risk estimates.</li>
            <li>It will not bypass Confluence permissions or summarise pages you cannot open.</li>
          </ul>
        </div>
        <div className="assistant-note">
          <h3><Icon name="spark" size={17} /> Rovo bonus integration</h3>
          <p>
            The same analysis services are exposed as Rovo actions and a “ContextFlow Analyst” agent in the manifest.
            The agent prompt requires verified facts, labelled estimates and explicit uncertainty. Rovo itself is not simulated here.
          </p>
        </div>
      </div>

      {!messages.length ? (
        <EmptyState
          compact
          icon="assistant"
          title="Example questions"
          message="“Which blockers need attention?” · “Is release 2.4 at risk?” · “What documentation covers SSO?” · “Who is overloaded?”"
        />
      ) : null}
    </div>
  );
}
