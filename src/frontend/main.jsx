import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { applyFontScale, readFontIndex } from './fontScale.js';
import './styles.css';

// Apply the saved text size before the first paint so a reload never flashes
// the default size for a recording.
applyFontScale(readFontIndex());

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('ContextFlow render error', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fatal fatal--crash" role="alert">
          <h1>ContextFlow hit an unexpected UI error</h1>
          <p>Your Atlassian data was not changed. Reload the page to continue.</p>
          <pre>{String(this.state.error?.message || this.state.error)}</pre>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Reload page</button>
        </div>
      );
    }
    return this.props.children;
  }
}

const container = document.getElementById('root');
createRoot(container).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
