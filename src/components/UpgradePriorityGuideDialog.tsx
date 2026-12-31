import { Fragment, useEffect, useRef } from 'react';
import upgradePriorityMarkdown from '../../docs/guides/personal_upgrade_priority.md?raw';

interface UpgradePriorityGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

interface UpgradePriorityItem {
  text: string;
  subitems: string[];
}

type UpgradePriorityBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: UpgradePriorityItem[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

interface UpgradePrioritySection {
  title: string;
  blocks: UpgradePriorityBlock[];
}

interface ParsedUpgradePriorityGuide {
  title: string;
  subtitle: string;
  sections: UpgradePrioritySection[];
}

function parseUpgradePriorityGuide(
  markdown: string,
): ParsedUpgradePriorityGuide {
  let title = 'Upgrade Priority';
  let subtitle = '';
  const sections: UpgradePrioritySection[] = [];
  let currentSection: UpgradePrioritySection | null = null;
  let currentList: UpgradePriorityItem[] | null = null;
  let currentItem: UpgradePriorityItem | null = null;
  let currentTable: Extract<UpgradePriorityBlock, { type: 'table' }> | null =
    null;

  const flushList = () => {
    currentList = null;
    currentItem = null;
  };
  const flushTable = () => {
    currentTable = null;
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim()) {
      flushList();
      flushTable();
      continue;
    }
    if (line.startsWith('|') && line.endsWith('|')) {
      flushList();
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
      if (!currentTable) {
        currentTable = { type: 'table', headers: cells, rows: [] };
        currentSection?.blocks.push(currentTable);
      } else {
        currentTable.rows.push(cells);
      }
      continue;
    }
    flushTable();
    if (line.startsWith('# ')) {
      const heading = line.slice(2).trim();
      const separatorIndex = heading.indexOf(' - ');
      title = separatorIndex === -1 ? heading : heading.slice(0, separatorIndex).trim();
      subtitle =
        separatorIndex === -1 ? '' : heading.slice(separatorIndex + 3).trim();
      continue;
    }
    if (line.startsWith('## ')) {
      flushList();
      currentSection = { title: line.slice(3).trim(), blocks: [] };
      sections.push(currentSection);
      continue;
    }
    if (!currentSection) continue;
    if (line.startsWith('  - ')) {
      if (currentList && currentItem) {
        currentItem.subitems.push(line.slice(4).trim());
      }
      continue;
    }
    if (line.startsWith('- ')) {
      if (!currentList) {
        currentList = [];
        currentSection.blocks.push({ type: 'list', items: currentList });
      }
      currentItem = { text: line.slice(2).trim(), subitems: [] };
      currentList.push(currentItem);
      continue;
    }
    flushList();
    currentSection.blocks.push({ type: 'paragraph', text: line.trim() });
  }

  return { title, subtitle, sections };
}

function renderInlineMarkdown(text: string) {
  const parts = text
    .replace(/\s+>\s+/g, ' → ')
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean);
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

export function UpgradePriorityGuideDialog({
  open,
  onClose,
}: UpgradePriorityGuideDialogProps) {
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

  const guide = parseUpgradePriorityGuide(upgradePriorityMarkdown);

  return (
    <div
      className="docs-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="docs-panel upgrade-priority-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-priority-title"
      >
        <div className="docs-header">
          <div>
            <h2 id="upgrade-priority-title">{guide.title}</h2>
            {guide.subtitle && <p>{guide.subtitle}</p>}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button docs-close"
            aria-label="Close upgrade priority guide"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="docs-body upgrade-priority-body">
          {guide.sections.map((section) => (
            <section
              key={section.title}
              className="docs-section math-docs-section"
            >
              <h3>{section.title}</h3>
              {section.blocks.map((block, index) => {
                if (block.type === 'paragraph') {
                  return <p key={index}>{renderInlineMarkdown(block.text)}</p>;
                }
                if (block.type === 'table') {
                  return (
                    <div className="upgrade-priority-table-wrap" key={index}>
                      <table className="upgrade-priority-table">
                        <thead>
                          <tr>
                            {block.headers.map((header) => (
                              <th key={header} scope="col">
                                {renderInlineMarkdown(header)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {block.rows.map((row, rowIndex) => {
                            const mergeModeCells =
                              row.length >= 3 && row[1] === row[2];
                            return (
                              <tr key={rowIndex}>
                                <th scope="row">
                                  {renderInlineMarkdown(row[0] ?? '')}
                                </th>
                                {mergeModeCells ? (
                                  <td colSpan={2}>
                                    {renderInlineMarkdown(row[1])}
                                  </td>
                                ) : (
                                  row.slice(1).map((cell, cellIndex) => (
                                    <td key={cellIndex}>
                                      {renderInlineMarkdown(cell)}
                                    </td>
                                  ))
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                return (
                  <ul key={index}>
                    {block.items.map((item, itemIndex) => (
                      <li key={itemIndex}>
                        {renderInlineMarkdown(item.text)}
                        {item.subitems.length > 0 && (
                          <ul className="upgrade-priority-sublist">
                            {item.subitems.map((subitem, subIndex) => (
                              <li key={subIndex}>
                                {renderInlineMarkdown(subitem)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                );
              })}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
