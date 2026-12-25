import { useEffect, useState } from 'react';
import { BossTab } from './components/BossTab';
import { CharacterPanel } from './components/CharacterPanel';
import { CopySimulationInputButton } from './components/CopySimulationInputButton';
import { CharacterSummaryBar } from './components/CharacterSummaryBar';
import { DamageBonusesPanel } from './components/DamageBonusesPanel';
import { DpmModeBar } from './components/DpmModeBar';
import { FarmingTab } from './components/FarmingTab';
import { MathDocsDialog } from './components/MathDocsDialog';
import { UserGuideDialog } from './components/UserGuideDialog';
import { ScsTab } from './components/ScsTab';
import { getClassDef, getWeaponWithMultiplier } from './data/classes';
import { calculateDamageRange, toNum } from './domain/formula';
import { buildSimulationInputSnapshot } from './domain/snapshot';
import type { AppState, DpmMode, Mode, TabKey } from './domain/types';
import { loadState, saveState } from './state';

const APP_VERSION = '2.3.0';
const APP_UPDATED = '2026-12-25';

const TABS: Array<{ key: TabKey; label: string; tag?: string }> = [
  { key: 'scs', label: 'SCS Optimizer' },
  { key: 'farming', label: 'Farming Calculator' },
  { key: 'boss', label: 'Boss Calculator', tag: 'Beta' },
  { key: 'character', label: 'My Character' },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<TabKey>('scs');
  const [docsOpen, setDocsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const farmingDpmMode = state.farming.dpmMode;
  const bossDpmMode = state.boss.dpmMode;
  const calculatorMode: Mode | null =
    tab === 'boss' ? 'boss' : tab === 'farming' ? 'farming' : null;
  const simulationInput = (() => {
    if (!calculatorMode) return null;
    const { character } = state;
    const classDef = getClassDef(character.classKey);
    const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
    const range = calculateDamageRange(
      character.stats,
      classDef,
      weapon.multiplier,
      toNum(character.weaponAttack),
      toNum(character.masteryPercent),
    );
    return buildSimulationInputSnapshot(state, calculatorMode, range);
  })();

  const setFarmingDpmMode = (dpmMode: DpmMode) => {
    setState((prev) => ({
      ...prev,
      farming: { ...prev.farming, dpmMode },
    }));
  };

  const setBossDpmMode = (dpmMode: DpmMode) => {
    setState((prev) => ({
      ...prev,
      boss: { ...prev.boss, dpmMode },
    }));
  };

  useEffect(() => {
    saveState(state);
  }, [state]);

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>KuroMS Ironman Tool</h1>
          <p>SCS scroll planning, damage range, farming yield, and boss kill-time calculators for KuroMS Ironman.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="docs-button" onClick={() => setDocsOpen(true)}>
            How the math works
          </button>
          {simulationInput && <CopySimulationInputButton inputSnapshot={simulationInput} />}
          <span className="badge">Saved locally in this browser</span>
        </div>
      </header>

      <nav className="tabs" aria-label="Calculator sections">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={[
              'tab',
              tab === item.key ? 'active' : '',
              item.key === 'character' ? 'my-character-tab' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={item.tag ? `${item.label} (${item.tag})` : undefined}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            {item.tag && <span className="tab-tag">{item.tag}</span>}
          </button>
        ))}
        <button
          type="button"
          className="quick-start-tab"
          aria-haspopup="dialog"
          onClick={() => setGuideOpen(true)}
        >
          Quick Start
        </button>
      </nav>

      <main className="workspace">
        {tab === 'character' && (
          <>
            <CharacterPanel state={state} setState={setState} />
            <DamageBonusesPanel state={state} setState={setState} />
          </>
        )}

        {tab === 'farming' && (
          <>
            <DpmModeBar
              label="Farming mode"
              mode={farmingDpmMode}
              helpText={'Calculate DPM uses your saved My Character stats and bonuses with the skills below. "Let me input my DPM" hides character inputs and uses the DPM you enter manually from the game.'}
              onChange={setFarmingDpmMode}
            />
            {farmingDpmMode === 'calculate' && (
              <CharacterSummaryBar state={state} onEdit={() => setTab('character')} />
            )}
          </>
        )}

        {tab === 'boss' && (
          <>
            <DpmModeBar
              label="Boss mode"
              mode={bossDpmMode}
              helpText={'Calculate DPM uses your saved My Character stats and bonuses with the skills below. "Let me input my DPM" hides character inputs and Skills and uses the DPM you enter manually from the game.'}
              onChange={setBossDpmMode}
            />
            {bossDpmMode === 'calculate' && (
              <CharacterSummaryBar state={state} onEdit={() => setTab('character')} />
            )}
          </>
        )}

        {tab === 'scs' && (
          <CharacterSummaryBar state={state} onEdit={() => setTab('character')} />
        )}

        {tab !== 'character' && (
          <div className="panel-grid">
            {tab === 'farming' && <FarmingTab state={state} setState={setState} />}
            {tab === 'boss' && <BossTab state={state} setState={setState} />}
            {tab === 'scs' && <ScsTab state={state} setState={setState} />}
          </div>
        )}
      </main>

      <UserGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} />
      <MathDocsDialog open={docsOpen} onClose={() => setDocsOpen(false)} />

      <footer className="app-footer">
        <p className="app-version">
          KuroMS Ironman Tool v{APP_VERSION} · Updated {APP_UPDATED}
        </p>
        <p className="app-footer-links">
          <a
            className="app-footer-github-link"
            href="https://github.com/monitus2022/kuroms-ironman-tool"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View source on GitHub"
            title="View source on GitHub"
          >
            <svg
              className="app-footer-github-icon"
              viewBox="0 0 16 16"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fill="currentColor"
                d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.55.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"
              />
            </svg>
          </a>
          <span className="app-footer-author">Site made by IGN:Eclair</span>
        </p>
        <p>
          All game terms and related copyrights belong to Nexon, the creator of the original
          MapleStory.
        </p>
      </footer>
    </div>
  );
}
