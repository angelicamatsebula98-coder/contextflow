// Pure text helpers for Confluence CQL and excerpts. Kept separate from the
// Forge API client so they can be unit-tested without a Forge runtime.

export function decodeEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export function stripHtml(value, maxLength = 320) {
  const text = decodeEntities(String(value || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

export function buildCql(query) {
  const raw = String(query || '').trim();
  const terms = raw
    .replace(/[\\"']/g, ' ')
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 1)
    .slice(0, 8);
  if (!terms.length) {
    return 'type in (page, blogpost) ORDER BY lastmodified DESC';
  }
  const clauses = terms.map((term) => {
    const safe = term.replace(/[^\p{L}\p{N}_-]/gu, '');
    return safe ? `(text ~ "${safe}" OR title ~ "${safe}")` : null;
  }).filter(Boolean);
  if (!clauses.length) {
    return 'type in (page, blogpost) ORDER BY lastmodified DESC';
  }
  return `type in (page, blogpost) AND (${clauses.join(' AND ')}) ORDER BY lastmodified DESC`;
}

export function joinConfluenceUrl(relative, base) {
  if (!relative) return null;
  const text = String(relative);
  if (/^https?:\/\//i.test(text)) return text;
  if (!base) return null;
  const origin = String(base).match(/^(https:\/\/[^/]+)/i)?.[1];
  if (!origin) return null;
  const trimmed = String(base).replace(/\/$/, '');
  return `${trimmed}${text.startsWith('/') ? '' : '/'}${text}`;
}
