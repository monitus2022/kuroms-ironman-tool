export interface PatchNoteItem {
  text: string;
  subitems: string[];
}

export interface PatchNoteRelease {
  version: string;
  title: string;
  items: PatchNoteItem[];
}

/**
 * Parse the release section structure from docs/versioning.md so the in-app
 * patch notes stay sourced from the same changelog as the repository docs.
 */
export function parsePatchNotes(markdown: string): PatchNoteRelease[] {
  const releases: PatchNoteRelease[] = [];
  let current: PatchNoteRelease | null = null;
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    const headingMatch = /^##\s+(.+)$/.exec(line);
    if (headingMatch) {
      const heading = headingMatch[1].trim();
      const separatorIndex = heading.indexOf(' — ');
      const version =
        separatorIndex === -1 ? heading : heading.slice(0, separatorIndex).trim();
      const title =
        separatorIndex === -1 ? '' : heading.slice(separatorIndex + 3).trim();
      current = { version, title, items: [] };
      releases.push(current);
      continue;
    }
    if (!current) continue;
    const itemMatch = /^-\s+(.+)$/.exec(line);
    if (itemMatch) {
      current.items.push({ text: itemMatch[1].trim(), subitems: [] });
      continue;
    }
    const subItemMatch = /^\s+-\s+(.+)$/.exec(line);
    if (subItemMatch && current.items.length > 0) {
      current.items[current.items.length - 1].subitems.push(
        subItemMatch[1].trim(),
      );
    }
  }
  return releases;
}
