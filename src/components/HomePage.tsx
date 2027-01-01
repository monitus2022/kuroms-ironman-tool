import type { TabKey } from '../domain/types';
import type { SiteMode } from '../siteMode';

interface HomeTool {
  id: string;
  title: string;
  scope: 'both' | SiteMode;
  description: string;
  tab: TabKey;
}

interface HomeGroup {
  id: string;
  title: string;
  description: string;
  tools: HomeTool[];
}

const HOME_GROUPS: HomeGroup[] = [
  {
    id: 'plan',
    title: 'Plan & Calculate',
    description: 'Plan scrolls, configure your character, and estimate farming or bossing results.',
    tools: [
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
        id: 'boss',
        title: 'Bossing',
        scope: 'ironman',
        description:
          'Pick a boss preset, choose HP scaling, and compare manual or calculated DPM against the boss time limit.',
        tab: 'boss',
      },
    ],
  },
  {
    id: 'lookup',
    title: 'Lookup & Rankings',
    description: 'Inspect public characters, plan gear upgrades, and compare leaderboards.',
    tools: [
      {
        id: 'characterInfo',
        title: 'Character Lookup',
        scope: 'both',
        description:
          'Read-only public card lookup with Full Progression Path, Gear Audit, Check Prime for each stage, Equipment Stats, and Overall Prime %.',
        tab: 'characterInfo',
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
        id: 'rankings-regular',
        title: 'Player Ranking',
        scope: 'regular',
        description:
          'Combined Regular, Hardcore, and Fallen player leaderboard with filters and infographics.',
        tab: 'rankings',
      },
    ],
  },
  {
    id: 'market',
    title: 'Market & Prices',
    description: 'Regular-mode market tools for scroll prices and Hyper ETC listings.',
    tools: [
      {
        id: 'regulars',
        title: 'SCS Market',
        scope: 'regular',
        description:
          'Compare SCS market prices against self-generation PP cost, savings, and the expected time to farm the PP.',
        tab: 'regulars',
      },
      {
        id: 'hyperPrices',
        title: 'Hyper Prices',
        scope: 'regular',
        description:
          'Hyper 1/2/3 Perfect Pitch prices for all 40 jobs with category filters, expandable listings, and cached refresh.',
        tab: 'hyperPrices',
      },
    ],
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

      <div className="home-groups">
        {HOME_GROUPS.map((group) => (
          <section
            key={group.id}
            className="card home-group-card"
            aria-labelledby={`home-group-${group.id}`}
          >
            <div className="card-header">
              <div className="card-title">
                <h2 id={`home-group-${group.id}`}>{group.title}</h2>
              </div>
            </div>
            <p className="home-group-description">{group.description}</p>
            <ul className="home-tool-list">
              {group.tools.map((tool) => {
                const targetMode: SiteMode =
                  tool.scope === 'both' ? mode : tool.scope;
                return (
                  <li key={tool.id} className="home-tool-row">
                    <div className="home-tool-main">
                      <div className="home-tool-heading">
                        <strong>{tool.title}</strong>
                        <span className={`badge home-scope-badge is-${tool.scope}`}>
                          {scopeLabel(tool.scope)}
                        </span>
                      </div>
                      <p>{tool.description}</p>
                    </div>
                    <button
                      type="button"
                      className="secondary-button home-tool-button"
                      onClick={() => onNavigate(targetMode, tool.tab)}
                      aria-label={`Open ${tool.title}${tool.scope === 'both' ? '' : ` in ${scopeLabel(tool.scope)} mode`}`}
                    >
                      Open
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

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
