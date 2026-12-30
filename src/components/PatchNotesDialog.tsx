import { Fragment, useEffect, useRef } from 'react';
import versioningMarkdown from '../../docs/versioning.md?raw';
import type { PatchNoteItem, PatchNoteRelease } from '../domain/patchNotes';
import { parsePatchNotes } from '../domain/patchNotes';

interface PatchNotesDialogProps {
  open: boolean;
  onClose: () => void;
  version: string;
  updated: string;
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function ReleaseItems({ items }: { items: PatchNoteItem[] }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>
          {renderInlineMarkdown(item.text)}
          {item.subitems.length > 0 && (
            <ul className="patch-notes-sublist">
              {item.subitems.map((subitem, subIndex) => (
                <li key={subIndex}>{renderInlineMarkdown(subitem)}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

function ReleaseSection({
  release,
  current,
}: {
  release: PatchNoteRelease;
  current: boolean;
}) {
  return (
    <section className={current ? 'docs-section patch-notes-current' : 'patch-notes-release'}>
      {current ? (
        <h3>
          <span className="patch-notes-version">{release.version}</span>{' '}
          {release.date && (
            <span className="patch-notes-date">{release.date}</span>
          )}{' '}
          <span>{release.title}</span>
        </h3>
      ) : (
        <h4>
          <span className="patch-notes-version">{release.version}</span>{' '}
          {release.date && (
            <span className="patch-notes-date">{release.date}</span>
          )}{' '}
          <span>{release.title}</span>
        </h4>
      )}
      <ReleaseItems items={release.items} />
    </section>
  );
}

export function PatchNotesDialog({
  open,
  onClose,
  version,
  updated,
}: PatchNotesDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const releases = parsePatchNotes(versioningMarkdown);
  const latest = releases[0] ?? null;
  const olderReleases = releases.slice(1);

  return (
    <div
      className="docs-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="docs-panel patch-notes-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="patch-notes-title"
      >
        <div className="docs-header">
          <div>
            <h2 id="patch-notes-title">Patch Notes</h2>
            <p>
              v{version} · Updated {updated}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button docs-close"
            aria-label="Close patch notes"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="docs-body patch-notes-body">
          {latest ? (
            <>
              <ReleaseSection release={latest} current />
              {olderReleases.length > 0 && (
                <details className="patch-notes-history">
                  <summary>
                    Previous releases ({olderReleases.length})
                  </summary>
                  <div className="patch-notes-history-list">
                    {olderReleases.map((release) => (
                      <ReleaseSection
                        key={release.version}
                        release={release}
                        current={false}
                      />
                    ))}
                  </div>
                </details>
              )}
            </>
          ) : (
            <p className="sim-placeholder">No patch notes available.</p>
          )}
        </div>
      </div>
    </div>
  );
}
