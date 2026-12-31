import { describe, expect, it } from 'vitest';
import versioningMarkdown from '../../docs/versioning.md?raw';
import { parsePatchNotes } from './patchNotes';

describe('patch notes parser', () => {
  it('parses release headings, bullets, and nested bullets from versioning markdown', () => {
    const releases = parsePatchNotes(
      [
        '# Versioning',
        '',
        'Intro text.',
        '',
        '## v2.7.0 — Progression timeline',
        '',
        '- Added **timeline** support',
        '- Added `Sort by` control',
        '  - Nested detail',
        '',
        '## v2.6.10 — UX fixes',
        '',
        '- Fixed lookup persistence',
      ].join('\n'),
    );

    expect(releases).toEqual([
      {
        version: 'v2.7.0',
        date: null,
        title: 'Progression timeline',
        items: [
          { text: 'Added **timeline** support', subitems: [] },
          { text: 'Added `Sort by` control', subitems: ['Nested detail'] },
        ],
      },
      {
        version: 'v2.6.10',
        date: null,
        title: 'UX fixes',
        items: [{ text: 'Fixed lookup persistence', subitems: [] }],
      },
    ]);
  });

  it('parses the repository changelog with the current release first', () => {
    const releases = parsePatchNotes(versioningMarkdown);
    expect(releases.length).toBeGreaterThan(10);
    expect(releases[0].version).toBe('v3.4.8');
    expect(releases[0].date).toBe('2026-12-31');
    expect(releases[0].items.length).toBeGreaterThan(0);
    expect(
      releases.every((release) =>
        /^\d{4}-\d{2}-\d{2}$/.test(release.date ?? ''),
      ),
    ).toBe(true);
    expect(
      releases.some((release) => release.version === 'v1.0.0'),
    ).toBe(true);
  });
});
