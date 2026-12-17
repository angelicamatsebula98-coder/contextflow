import { describe, expect, it } from 'vitest';
import {
  buildCql,
  decodeEntities,
  joinConfluenceUrl,
  stripHtml
} from '../src/shared/confluence-text.js';

describe('Confluence CQL builder', () => {
  it('always restricts results to pages and blog posts', () => {
    expect(buildCql('')).toBe('type in (page, blogpost) ORDER BY lastmodified DESC');
    expect(buildCql('   ')).toBe('type in (page, blogpost) ORDER BY lastmodified DESC');
    expect(buildCql('SSO')).toContain('type in (page, blogpost)');
  });

  it('builds one title/text clause per meaningful term', () => {
    const cql = buildCql('SSO release checklist');
    expect(cql).toContain('(text ~ "SSO" OR title ~ "SSO")');
    expect(cql).toContain('(text ~ "release" OR title ~ "release")');
    expect(cql).toContain('(text ~ "checklist" OR title ~ "checklist")');
    expect(cql).toContain(' ORDER BY lastmodified DESC');
  });

  it('strips quotes and unsupported punctuation from user input', () => {
    const cql = buildCql('SSO" OR title ~ "*"');
    expect(cql).not.toContain('""');
    expect(cql).not.toContain('*');
    expect(cql.match(/"/g)).toHaveLength(12);
  });

  it('limits the number of terms', () => {
    const cql = buildCql('one two three four five six seven eight nine ten');
    expect(cql.match(/\(text ~/g)).toHaveLength(8);
  });
});

describe('Confluence text helpers', () => {
  it('strips tags, decodes entities and collapses whitespace', () => {
    expect(stripHtml('<p>SSO &amp; <strong>billing</strong>&nbsp;notes</p>')).toBe('SSO & billing notes');
    expect(decodeEntities('&lt;safe&gt; &#39;quoted&#39;')).toBe("<safe> 'quoted'");
  });

  it('truncates long excerpts with a single ellipsis character', () => {
    const text = stripHtml('a'.repeat(300), 20);
    expect(text).toHaveLength(20);
    expect(text.endsWith('…')).toBe(true);
  });

  it('joins relative Confluence URLs against a wiki base', () => {
    expect(joinConfluenceUrl('/spaces/ENG/pages/1/ADR', 'https://example.atlassian.net/wiki'))
      .toBe('https://example.atlassian.net/wiki/spaces/ENG/pages/1/ADR');
    expect(joinConfluenceUrl('spaces/ENG/pages/1/ADR', 'https://example.atlassian.net/wiki/'))
      .toBe('https://example.atlassian.net/wiki/spaces/ENG/pages/1/ADR');
    expect(joinConfluenceUrl('https://other.example/page', null)).toBe('https://other.example/page');
    expect(joinConfluenceUrl('/spaces/ENG', null)).toBeNull();
    expect(joinConfluenceUrl('/spaces/ENG', 'not-a-url')).toBeNull();
  });
});
