import type { TabKey } from '../domain/types';
import type { SiteMode } from '../siteMode';

interface HomeTool {
  id: string;
  title: string;
  scope: 'both' | SiteMode;
  description: string;
  tab: TabKey;
}

const HOME_TOOLS: HomeTool[] = [
  {
    id: 'scs',
    title: 'SCS Optimizer',
    scope: 'both',
    description:
      'Plan Superior Chaos Scrolls with the Quick Roll Calculator, threshold and batch planner, progression impact, simulation, and Deep Dive.',
    tab: 'scs',
  },
  {
    id: 'character',
    title: 'My Character',
    scope: 'both',
    description:
      'Enter final-panel stats and attack buffs for Range/Power or Magician Spell Power, SCS tools, and Calculate DPM.',
    tab: 'character',
  },
  {
    id: 'farming',
    title: 'Farming Calculator',
    scope: 'both',
    description:
      'Estimate EXP, PP, and ETC drops per hour from manual DPM/KPM or Calculate DPM, with overkill comparison, target time, and leveling projection.',
    tab: 'farming',
  },
  {
    id: 'characterInfo',
    title: 'Character Lookup',
    scope: 'both',
    description:
      'Read-only public card lookup with Full Progression Path, Gear Audit, Check Prime for each stage, Equipment Stats, and Overall Prime %.',
    tab: 'characterInfo',
  },
  {
    id: 'boss',
    title: 'Bossing',
    scope: 'ironman',
    description:
      'Pick a boss preset, choose HP scaling, and compare manual or calculated DPM against the boss time limit.',
    tab: 'boss',
  },
  {
    id: 'rankings-ironman',
    title: 'Ironman Ranking',
    scope: 'ironman',
    description:
      'Combined Hardcore, Fallen, and optional Group Ironman leaderboard with filters and infographics.',
    tab: 'rankings',
  },
  {
    id: 'hyperPrices',
    title: 'Hyper Prices',
    scope: 'regular',
    description:
      'Hyper 1/2/3 Perfect Pitch prices for all 40 jobs with category filters, expandable listings, and cached refresh.',
    tab: 'hyperPrices',
  },
  {
    id: 'regulars',
    title: 'SCS Market',
    scope: 'regular',
    description:
      'Compare SCS market prices against self-generation PP cost, savings, and the expected time to farm the PP.',
    tab: 'regulars',
  },
  {
    id: 'rankings-regular',
    title: 'Player Ranking',
    scope: 'regular',
    description:
      'Combined Regular, Hardcore, and Fallen player leaderboard with filters and infographics.',
    tab: 'rankings',
  },
];

function scopeLabel(scope: HomeTool['scope']): string {
  if (scope === 'both') return 'Both modes';
  return scope === 'ironman' ? 'Ironman' : 'Regular';
}

export function HomePage({
  mode,
  onNavigate,
}: {
  mode: SiteMode;
  onNavigate: (mode: SiteMode, tab: TabKey) => void;
}) {
  return (
    <div className="home-page">
      <section className="card home-hero">
        <div className="card-header">
          <div className="card-title">
            <h2>KuroMS Toolkit</h2>
          </div>
          <span className="badge">Ironman &amp; Regular</span>
        </div>
        <p>
          A fan-made toolkit for KuroMS Ironman and Regular players. Pick a tool
          below, use the navigation above, or switch modes in the header. Guides
          and Quick Start are always available in the header.
        </p>
      </section>

      <section className="home-tools-section" aria-labelledby="home-tools-title">
        <div className="home-section-heading">
          <h2 id="home-tools-title">Tools</h2>
          <p>Each tool is read-only or saved locally in this browser.</p>
        </div>
        <div className="home-tool-grid">
          {HOME_TOOLS.map((tool) => {
            const targetMode: SiteMode =
              tool.scope === 'both' ? mode : tool.scope;
            return (
              <article key={tool.id} className="card home-tool-card">
                <div className="home-tool-card-head">
                  <h3>{tool.title}</h3>
                  <span className={`badge home-scope-badge is-${tool.scope}`}>
                    {scopeLabel(tool.scope)}
                  </span>
                </div>
                <p>{tool.description}</p>
                <button
                  type="button"
                  className="secondary-button home-tool-button"
                  onClick={() => onNavigate(targetMode, tool.tab)}
                  aria-label={`Open ${tool.title}${tool.scope === 'both' ? '' : ` in ${scopeLabel(tool.scope)} mode`}`}
                >
                  Open {tool.title}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card home-links-card" aria-labelledby="home-links-title">
        <div className="card-header">
          <div className="card-title">
            <h2 id="home-links-title">Useful KuroMS links</h2>
          </div>
        </div>
        <div className="home-link-grid">
          <a
            href="https://playkuro.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <strong>KuroMS Website</strong>
            <span>Official website and announcements</span>
          </a>
          <a
            href="https://playkuro.com/database/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <strong>KuroMS Database</strong>
            <span>Item, monster, and game database</span>
          </a>
        </div>
      </section>
    </div>
  );
}
