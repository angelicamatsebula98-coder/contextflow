export function formatDate(value, fallback = 'Not set') {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value, fallback = 'Not available') {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

export function relativeTime(value) {
  if (!value) return 'unknown';
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return 'unknown';
  const diff = Date.now() - time;
  const minutes = Math.round(diff / 60000);
  if (Math.abs(minutes) < 60) return minutes <= 0 ? 'just now' : `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  return `${months}mo ago`;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function severityTone(severity) {
  if (severity === 'critical') return 'danger';
  if (severity === 'high') return 'warn';
  if (severity === 'medium') return 'info';
  return 'neutral';
}

export function riskTone(level) {
  if (level === 'Critical') return 'danger';
  if (level === 'High') return 'warn';
  if (level === 'Medium') return 'info';
  return 'ok';
}

export function healthTone(category) {
  if (category === 'Healthy') return 'ok';
  if (category === 'Stable') return 'info';
  if (category === 'Watch') return 'warn';
  if (category === 'At risk') return 'danger';
  return 'neutral';
}

export function truncate(value, max = 120) {
  const text = String(value || '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function safePercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(100, Math.round(number)));
}
