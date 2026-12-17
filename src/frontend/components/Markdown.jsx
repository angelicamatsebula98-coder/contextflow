import React from 'react';

function inline(text, keyPrefix) {
  const parts = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match;
  let index = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-i${index++}`;
    if (token.startsWith('**')) parts.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith('`')) parts.push(<code key={key}>{token.slice(1, -1)}</code>);
    else {
      const linkMatch = token.match(/\[([^\]]+)\]\(([^)]+)\)/);
      if (linkMatch) parts.push(<a key={key} href={linkMatch[2]} target="_blank" rel="noreferrer">{linkMatch[1]}</a>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function Markdown({ text }) {
  const lines = String(text || '').split(/\r?\n/);
  const blocks = [];
  let list = null;
  let table = null;

  function flushList() {
    if (list) {
      const Tag = list.ordered ? 'ol' : 'ul';
      blocks.push(<Tag key={`list-${blocks.length}`}>{list.items.map((item, index) => <li key={index}>{inline(item, `l${blocks.length}-${index}`)}</li>)}</Tag>);
      list = null;
    }
  }
  function flushTable() {
    if (table) {
      const [head, ...rows] = table;
      blocks.push(
        <div className="md-table" key={`table-${blocks.length}`}>
          <table>
            <thead><tr>{head.map((cell, index) => <th key={index}>{inline(cell, `th${index}`)}</th>)}</tr></thead>
            <tbody>
              {rows.filter((row) => !row.every((cell) => /^-+$/.test(cell.trim()))).map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell, `td${rowIndex}-${cellIndex}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      table = null;
    }
  }

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^\|/.test(line)) {
      flushList();
      const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
      table = table || [];
      table.push(cells);
      continue;
    }
    flushTable();
    if (!line.trim()) {
      flushList();
      continue;
    }
    if (/^#{1,4}\s/.test(line)) {
      flushList();
      const level = line.match(/^#+/)[0].length;
      const content = line.replace(/^#{1,4}\s+/, '');
      const Tag = `h${Math.min(4, level + 1)}`;
      blocks.push(<Tag key={`h-${blocks.length}`}>{inline(content, `h${blocks.length}`)}</Tag>);
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      flushList();
      blocks.push(<hr key={`hr-${blocks.length}`} />);
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushList();
      blocks.push(<blockquote key={`q-${blocks.length}`}>{inline(line.replace(/^>\s?/, ''), `q${blocks.length}`)}</blockquote>);
      continue;
    }
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) {
      if (!list || list.ordered) flushList();
      list = list || { ordered: false, items: [] };
      list.items.push(bullet[1]);
      continue;
    }
    const ordered = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ordered) {
      if (!list || !list.ordered) flushList();
      list = list || { ordered: true, items: [] };
      list.items.push(ordered[1]);
      continue;
    }
    flushList();
    blocks.push(<p key={`p-${blocks.length}`}>{inline(line, `p${blocks.length}`)}</p>);
  }
  flushList();
  flushTable();
  return <div className="markdown">{blocks}</div>;
}
