import { Fragment, useEffect, useRef, useState } from 'react';
import { isMagicianClassKey } from './data/classes';
import { getSupportStatus } from './domain/gameRegistry';
import { BossTab } from './components/BossTab';
import { CharacterInfoTab, type CharacterInfoLookupRequest } from './components/CharacterInfoTab';
import { CharacterOnboardingCard } from './components/CharacterOnboardingCard';
import { CharacterPanel } from './components/CharacterPanel';
import { CharacterSummaryBar } from './components/CharacterSummaryBar';
import { DamageBonusesPanel } from './components/DamageBonusesPanel';
import { DpmModeBar } from './components/DpmModeBar';
import { FarmingTab } from './components/FarmingTab';
import { ForRegularsTab } from './components/ForRegularsTab';
import { HyperPricesTab } from './components/HyperPricesTab';
import { IronmanGuideDialog } from './components/IronmanGuideDialog';
import { MathDocsDialog } from './components/MathDocsDialog';
import { NotFoundPage } from './components/NotFoundPage';
import { PatchNotesDialog } from './components/PatchNotesDialog';
import { RangeQuickCalculatorCard } from './components/RangeQuickCalculatorCard';
import { RankingsTab } from './components/RankingsTab';
import { UpgradePriorityGuideDialog } from './components/UpgradePriorityGuideDialog';
import { UserGuideDialog } from './components/UserGuideDialog';
import { ScsTab } from './components/ScsTab';
import type { AppState, DpmMode, FarmingDpmMode, TabKey } from './domain/types';
import {
  createDefaultState,
  isCharacterSetupReady,
  loadState,
  saveState,
} from './state';
import {
  applyTheme,
  readStoredTheme,
  saveTheme,
  type ThemeMode,
} from './theme';
import {
  getSiteTitle,
  readStoredSiteMode,
  saveSiteMode,
  type SiteMode,
} from './siteMode';
import {
  getDefaultRoute,
  getRoutePath,
  resolveAppLocation,
  type AppRoute,
} from './routing';

const APP_VERSION = '3.5.7';
const APP_UPDATED = '2027-01-02';

interface NavTabDef {
  key: TabKey;
  label: string;
  navLabel?: string;
  tag?: string;
}

const IRONMAN_TABS: NavTabDef[] = [
  { key: 'scs', label: 'SCS Optimizer' },
  { key: 'farming', label: 'Farming Calculator', navLabel: 'Farming' },
  { key: 'boss', label: 'Bossing', navLabel: 'Bossing' },
  { key: 'characterInfo', label: 'Character Lookup' },
  { key: 'rankings', label: 'Ironman Ranking' },
  { key: 'character', label: 'My Character' },
];

const REGULAR_TABS: NavTabDef[] = [
  { key: 'scs', label: 'SCS Optimizer' },
  { key: 'regulars', label: 'SCS Market Comparison', navLabel: 'SCS Market' },
  { key: 'hyperPrices', label: 'Hyper Prices' },
  { key: 'farming', label: 'Farming Calculator', navLabel: 'Farming' },
  { key: 'characterInfo', label: 'Character Lookup' },
  { key: 'rankings', label: 'Player Ranking' },
  { key: 'character', label: 'My Character' },
];

function MagicianUnsupportedNotice({ tool }: { tool: string }) {
  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title">
          <h2>{tool} is not yet available for Magician</h2>
        </div>
      </div>
      <p className="sim-placeholder">
        My Character and SCS Optimizer support Magician Spell Power, but {tool}
        remains unavailable for Magician until the full Magician damage pipeline
        is supported.
      </p>
    </section>
  );
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [route, setRoute] = useState<AppRoute>(() => {
    const resolved = resolveAppLocation(
      window.location.pathname,
      readStoredSiteMode(),
    );
    if (resolved.needsReplace) {
      window.history.replaceState(
        window.history.state,
        '',
        resolved.canonicalPath,
      );
    }
    return resolved.route;
  });
  const [notFound, setNotFound] = useState(
    () =>
      resolveAppLocation(window.location.pathname, readStoredSiteMode())
        .notFound === true,
  );
  const mode = route.mode;
  const tab = route.tab;
  const [docsOpen, setDocsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [ironmanGuideOpen, setIronmanGuideOpen] = useState(false);
  const [upgradePriorityOpen, setUpgradePriorityOpen] = useState(false);
  const [patchNotesOpen, setPatchNotesOpen] = useState(false);
  const [guidesMenuOpen, setGuidesMenuOpen] = useState(false);
  const [guidesMenuPosition, setGuidesMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => readStoredTheme());
  const [characterLookupRequest, setCharacterLookupRequest] =
    useState<CharacterInfoLookupRequest | null>(null);
  const characterLookupRequestIdRef = useRef(0);
  const guidesMenuRef = useRef<HTMLDivElement>(null);
  const guidesButtonRef = useRef<HTMLButtonElement>(null);
  const guidesMenuPinnedRef = useRef(false);

  const closeGuidesMenu = () => {
    guidesMenuPinnedRef.current = false;
    setGuidesMenuOpen(false);
  };

  const isRegular = mode === 'regular';
  const siteTitle = getSiteTitle(mode);
  const tabs = isRegular ? REGULAR_TABS : IRONMAN_TABS;
  // Regular mode does not calculate DPM, but supports manual DPM and manual KPM.
  const regularFarmingMode: FarmingDpmMode =
    state.farming.dpmMode === 'kpm' ? 'kpm' : 'manual';
  const farmingDpmMode: FarmingDpmMode = isRegular
    ? regularFarmingMode
    : state.farming.dpmMode;
  const bossDpmMode: DpmMode = isRegular ? 'manual' : state.boss.dpmMode;
  const effectiveState = isRegular
    ? {
        ...state,
        farming: { ...state.farming, dpmMode: regularFarmingMode },
        boss: { ...state.boss, dpmMode: 'manual' as const },
      }
    : state;
  const isMagicianCharacter = isMagicianClassKey(state.character.classKey);
  const calculatedDpmSupported =
    getSupportStatus('calculated-dpm', state.character.classKey) !== 'unsupported';
  const needsCharacterSetup =
    (tab === 'farming' && farmingDpmMode === 'calculate') ||
    (tab === 'boss' && bossDpmMode === 'calculate');
  const characterSetupReady =
    state.character.setupComplete || isCharacterSetupReady(state.character);
  const showCharacterOnboarding =
    !isMagicianCharacter &&
    tab !== 'character' &&
    needsCharacterSetup &&
    !characterSetupReady;
  const setFarmingDpmMode = (dpmMode: FarmingDpmMode) => {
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

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveSiteMode(mode);
    document.title = notFound ? `Page not found — ${siteTitle}` : siteTitle;
  }, [mode, siteTitle, notFound]);

  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveAppLocation(
        window.location.pathname,
        readStoredSiteMode(),
      );
      if (resolved.needsReplace) {
        window.history.replaceState(
          window.history.state,
          '',
          resolved.canonicalPath,
        );
      }
      setRoute(resolved.route);
      setNotFound(resolved.notFound === true);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const applyRoute = (
    nextRoute: AppRoute,
    options?: { replace?: boolean; scroll?: boolean },
  ) => {
    const nextPath =
      getRoutePath(nextRoute.mode, nextRoute.tab) ??
      getRoutePath(nextRoute.mode, getDefaultRoute(nextRoute.mode).tab);
    if (!nextPath) return;
    if (options?.replace) {
      window.history.replaceState(window.history.state, '', nextPath);
    } else if (window.location.pathname !== nextPath) {
      window.history.pushState(window.history.state, '', nextPath);
    }
    setRoute(nextRoute);
    setNotFound(false);
    if (options?.scroll) window.scrollTo(0, 0);
  };

  const navigateToTab = (nextTab: TabKey) => {
    if (!getRoutePath(mode, nextTab)) return;
    applyRoute({ mode, tab: nextTab });
  };

  const switchMode = (nextMode: SiteMode) => {
    if (nextMode === mode) return;
    applyRoute(getDefaultRoute(nextMode), { scroll: true });
    closeGuidesMenu();
  };

  const openGuidesMenu = () => {
    const rect = guidesButtonRef.current?.getBoundingClientRect();
    if (rect) {
      setGuidesMenuPosition({
        top: rect.bottom + 4,
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 280)),
      });
    }
    setGuidesMenuOpen(true);
  };

  const toggleGuidesMenu = () => {
    if (guidesMenuOpen && guidesMenuPinnedRef.current) {
      closeGuidesMenu();
    } else {
      openGuidesMenu();
      guidesMenuPinnedRef.current = true;
    }
  };

  useEffect(() => {
    if (!guidesMenuOpen) return;
    const closeMenu = () => {
      guidesMenuPinnedRef.current = false;
      setGuidesMenuOpen(false);
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !guidesMenuRef.current?.contains(event.target)
      ) {
        closeMenu();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
        guidesButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
    };
  }, [guidesMenuOpen]);

  const openCharacterLookup = (ign: string, playerId?: number) => {
    characterLookupRequestIdRef.current += 1;
    setCharacterLookupRequest({
      ign,
      id: characterLookupRequestIdRef.current,
      ...(playerId !== undefined ? { playerId } : {}),
    });
    navigateToTab('characterInfo');
    window.scrollTo(0, 0);
  };

  const toggleTheme = () => {
    setTheme((previous) => {
      const next: ThemeMode = previous === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      return next;
    });
  };

  const resetMyCharacter = () => {
    if (
      !window.confirm(
        isRegular
          ? 'Reset all My Character inputs (character and quick range what-if fields) to defaults?'
          : 'Reset all My Character inputs (character, quick range what-if, and damage bonus fields) to defaults?',
      )
    ) {
      return;
    }
    const defaults = createDefaultState();
    setState((prev) => ({
      ...prev,
      character: defaults.character,
      bonuses: defaults.bonuses,
    }));
  };

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>{siteTitle}</h1>
          <p>
            {isRegular
              ? 'Track Hyper ETC prices, plan scrolls, and review your character. Everything saved locally in this browser.'
              : 'Plan scrolls and review your character. Everything saved locally in this browser.'}
          </p>
          <button
            type="button"
            className="app-version-link"
            aria-haspopup="dialog"
            aria-expanded={patchNotesOpen}
            title="View patch notes"
            onClick={() => setPatchNotesOpen(true)}
          >
            <span>
              v{APP_VERSION} · Updated {APP_UPDATED}
            </span>
            <span className="app-version-link-action">Patch notes</span>
          </button>
        </div>
        <div className="header-actions">
          <div
            className="site-mode-switch"
            role="group"
            aria-label="Tool mode"
          >
            <button
              type="button"
              className={`site-mode-switch-button${!isRegular ? ' active' : ''}`}
              aria-pressed={!isRegular}
              title="Switch to KuroMS Ironman Tool"
              onClick={() => switchMode('ironman')}
            >
              Ironman
            </button>
            <button
              type="button"
              className={`site-mode-switch-button${isRegular ? ' active' : ''}`}
              aria-pressed={isRegular}
              title="Switch to KuroMS Regular Tool"
              onClick={() => switchMode('regular')}
            >
              Regular
            </button>
          </div>
          <button
            type="button"
            className="docs-button"
            onClick={() => setGuideOpen(true)}
          >
            Quick Start
          </button>
          <button
            type="button"
            className="docs-button theme-toggle-button"
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? (
              <svg
                className="theme-toggle-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <circle cx="12" cy="12" r="4" fill="currentColor" />
                <path
                  d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                className="theme-toggle-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
                  fill="currentColor"
                />
              </svg>
            )}
          </button>
        </div>
      </header>

      <nav className="app-nav" aria-label="Main sections">
        {tabs.map((item) => {
          const tabButton = (
            <button
              key={item.key}
              type="button"
              className={[
                'nav-item',
                !notFound && tab === item.key ? 'active' : '',
                item.key === 'character' ? 'nav-item-personal' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-current={!notFound && tab === item.key ? 'page' : undefined}
              aria-label={item.tag ? `${item.label} (${item.tag})` : item.label}
              onClick={() => navigateToTab(item.key)}
            >
              {item.navLabel ?? item.label}
              {item.tag && <span className="tab-tag">{item.tag}</span>}
            </button>
          );
          if (item.key !== 'character') return tabButton;
          return (
            <Fragment key="nav-guides-and-character">
              <div
                className="nav-guides"
                ref={guidesMenuRef}
                onMouseEnter={openGuidesMenu}
                onMouseLeave={() => {
                  if (!guidesMenuPinnedRef.current) setGuidesMenuOpen(false);
                }}
              >
                <button
                  ref={guidesButtonRef}
                  type="button"
                  className="nav-item nav-guides-button"
                  aria-haspopup="menu"
                  aria-expanded={guidesMenuOpen}
                  aria-controls="nav-guides-menu"
                  onClick={toggleGuidesMenu}
                >
                  Guides
                  <svg
                    className="nav-guides-chevron"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="m6 9 6 6 6-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                {guidesMenuOpen && guidesMenuPosition && (
                  <div
                    className="nav-guides-menu"
                    id="nav-guides-menu"
                    role="menu"
                    aria-label="Guides"
                    style={{
                      top: guidesMenuPosition.top,
                      left: guidesMenuPosition.left,
                    }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="nav-guides-menu-item"
                      onClick={() => {
                        closeGuidesMenu();
                        setIronmanGuideOpen(true);
                      }}
                    >
                      <strong>Ironman Guide</strong>
                      <span>Should you play Ironman?</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="nav-guides-menu-item"
                      onClick={() => {
                        closeGuidesMenu();
                        setUpgradePriorityOpen(true);
                      }}
                    >
                      <strong>Upgrade Priority</strong>
                      <span>Lv40 skills, Hypers, Legion, and Hyper Stats</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="nav-guides-menu-item"
                      onClick={() => {
                        closeGuidesMenu();
                        setDocsOpen(true);
                      }}
                    >
                      <strong>How the math works</strong>
                      <span>Formulas and calculation details</span>
                    </button>
                  </div>
                )}
              </div>
              {tabButton}
            </Fragment>
          );
        })}
      </nav>

      <main className="workspace">
        {notFound ? (
          <NotFoundPage
            mode={mode}
            path={window.location.pathname}
            onNavigate={navigateToTab}
            onSwitchMode={switchMode}
          />
        ) : (
          <>
        {showCharacterOnboarding && (
          <CharacterOnboardingCard
            state={state}
            setState={setState}
            badgeLabel="Character stats required for DPM"
          />
        )}

        {tab === 'character' && (
          <>
            <CharacterPanel
              state={state}
              setState={setState}
              mode={mode}
              onReset={resetMyCharacter}
            />
            <RangeQuickCalculatorCard
              state={state}
              setState={setState}
              mode={mode}
            />
            {!isRegular && !isMagicianCharacter && (
              <DamageBonusesPanel state={state} setState={setState} />
            )}
          </>
        )}

        {tab === 'farming' && (
          <>
            <DpmModeBar
              label="Farming mode"
              mode={farmingDpmMode}
              helpText={
                isRegular
                  ? '"Let me input my DPM" uses the total DPM you enter from the game. "Let me input KPM" uses kills per minute from Kuro Widget (F9 to toggle on) → Progress → Start tracking. Regular mode does not calculate DPM.'
                  : '"Let me input my DPM" uses the total DPM you enter from the game. Calculate DPM uses your saved My Character stats and bonuses with the skills below. "Let me input KPM" uses kills per minute from Kuro Widget (F9 to toggle on) → Progress → Start tracking.'
              }
              choices={
                isRegular
                  ? [
                      { value: 'manual', label: 'Let me input my DPM' },
                      { value: 'kpm', label: 'Let me input KPM' },
                    ]
                  : [
                      { value: 'manual', label: 'Let me input my DPM' },
                      { value: 'calculate', label: 'Calculate DPM' },
                      { value: 'kpm', label: 'Let me input KPM' },
                    ]
              }
              onChange={setFarmingDpmMode}
            />
            {!isRegular &&
              !isMagicianCharacter &&
              farmingDpmMode === 'calculate' &&
              !showCharacterOnboarding && (
                <CharacterSummaryBar
                  state={state}
                  onEdit={() => navigateToTab('character')}
                />
              )}
          </>
        )}

        {tab === 'boss' && !isRegular && (
          <>
            <DpmModeBar
              label="Boss mode"
              mode={bossDpmMode}
              helpText={'"Let me input my DPM" (default) uses the total DPM you enter from the game and hides character inputs and Skills. Calculate DPM uses your saved My Character stats and bonuses with the skills below.'}
              onChange={setBossDpmMode}
            />
            {bossDpmMode === 'calculate' &&
              !isMagicianCharacter &&
              !showCharacterOnboarding && (
                <CharacterSummaryBar
                  state={state}
                  onEdit={() => navigateToTab('character')}
                />
              )}
          </>
        )}

        {tab === 'scs' && state.character.setupComplete && (
          <CharacterSummaryBar
            state={state}
            onEdit={() => navigateToTab('character')}
          />
        )}

        {tab !== 'character' && (
          <div className="panel-grid">
            {tab === 'farming' &&
              (!calculatedDpmSupported && farmingDpmMode === 'calculate' ? (
                <MagicianUnsupportedNotice tool="Calculate DPM" />
              ) : (
                <FarmingTab state={effectiveState} setState={setState} />
              ))}
            {tab === 'boss' &&
              !isRegular &&
              (!calculatedDpmSupported && bossDpmMode === 'calculate' ? (
                <MagicianUnsupportedNotice tool="Calculate DPM" />
              ) : (
                <BossTab state={effectiveState} setState={setState} />
              ))}
            {tab === 'scs' && (
              <ScsTab
                state={effectiveState}
                setState={setState}
                manualOnly={isRegular}
                mode={mode}
              />
            )}
            {tab === 'characterInfo' && (
              <CharacterInfoTab
                state={state}
                mode={mode}
                setState={setState}
                lookupRequest={characterLookupRequest}
                onLookupRequestConsumed={() => setCharacterLookupRequest(null)}
              />
            )}
            {tab === 'rankings' && (
              <RankingsTab mode={mode} onLookupCharacter={openCharacterLookup} />
            )}
            {tab === 'regulars' && isRegular && (
              <ForRegularsTab state={effectiveState} setState={setState} />
            )}
            {tab === 'hyperPrices' && isRegular && <HyperPricesTab />}
          </div>
        )}
          </>
        )}
      </main>

      <UserGuideDialog
        open={guideOpen}
        mode={mode}
        onClose={() => setGuideOpen(false)}
        onNavigate={(nextTab) => {
          navigateToTab(nextTab);
          setGuideOpen(false);
          window.scrollTo(0, 0);
        }}
        onOpenMathDocs={() => {
          setGuideOpen(false);
          setDocsOpen(true);
        }}
        onOpenIronmanGuide={() => {
          setGuideOpen(false);
          setIronmanGuideOpen(true);
        }}
      />
      <IronmanGuideDialog
        open={ironmanGuideOpen}
        onClose={() => setIronmanGuideOpen(false)}
      />
      <UpgradePriorityGuideDialog
        open={upgradePriorityOpen}
        onClose={() => setUpgradePriorityOpen(false)}
      />
      <MathDocsDialog open={docsOpen} onClose={() => setDocsOpen(false)} />
      <PatchNotesDialog
        open={patchNotesOpen}
        onClose={() => setPatchNotesOpen(false)}
        version={APP_VERSION}
        updated={APP_UPDATED}
      />

      <footer className="app-footer">
        <p className="app-footer-row app-footer-links">
          <span className="app-footer-author">Site made by IGN: Eclair</span>
          <span className="app-footer-separator" aria-hidden="true">
            ·
          </span>
          <a
            className="app-footer-github-link"
            href="https://github.com/monitus2022/kuroms-ironman-tool"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${siteTitle} source on GitHub`}
            title="View source on GitHub"
          >
            <svg
              className="app-footer-github-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fill="currentColor"
                d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
              />
            </svg>
            <span>GitHub</span>
          </a>
        </p>
        <p className="app-footer-row app-footer-feedback">
          <span>Have feedback or a suggestion? Contact</span>
          <a
            className="app-footer-discord-link"
            href="https://discord.com/users/nostalgiaday"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contact nostalgiaday on Discord"
            title="Message nostalgiaday on Discord"
          >
            <svg
              className="app-footer-discord-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fill="currentColor"
                d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3835-.4053-.8742-.6171-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"
              />
            </svg>
            <span>nostalgiaday on Discord</span>
          </a>
        </p>
        <p className="app-footer-copyright">
          All game terms and related copyrights belong to Nexon, the creator of the original
          MapleStory.
        </p>
      </footer>
    </div>
  );
}
