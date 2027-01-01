import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import {
  CharacterInfoLookupError,
  fetchCharacterInfo,
  fetchCharacterInfoById,
  normalizeCharacterIgn,
  type CharacterInfoCard,
} from '../domain/characterInfo';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import { CharacterComparePanel } from './CharacterComparePanel';
import { CharacterInfoResult } from './CharacterInfoResult';
import { HelpHint } from './HelpHint';

export interface CharacterInfoLookupRequest {
  ign: string;
  id: number;
  playerId?: number;
}

interface CharacterInfoTabProps {
  state: AppState;
  mode: SiteMode;
  setState: Dispatch<SetStateAction<AppState>>;
  lookupRequest?: CharacterInfoLookupRequest | null;
  onLookupRequestConsumed?: () => void;
}

interface CachedLookup {
  card: CharacterInfoCard;
  fetchedAt: number;
}

const LOOKUP_CACHE_MS = 5 * 60 * 1000;
const lookupCache = new Map<string, CachedLookup>();

export function getCachedCharacterInfo(ign: string): CharacterInfoCard | null {
  const entry = lookupCache.get(ign.trim().toLowerCase());
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > LOOKUP_CACHE_MS) {
    lookupCache.delete(ign.trim().toLowerCase());
    return null;
  }
  return entry.card;
}

export function cacheCharacterInfo(ign: string, card: CharacterInfoCard): void {
  lookupCache.set(ign.trim().toLowerCase(), {
    card,
    fetchedAt: Date.now(),
  });
}

export function lookupErrorMessage(error: unknown, ign: string): string {
  if (!(error instanceof CharacterInfoLookupError)) {
    return 'Could not load this character. Try again in a moment.';
  }
  if (error.kind === 'empty') return 'Enter a character IGN first.';
  if (error.kind === 'not-found') {
    return `No KuroMS character found for "${ign}". Check the IGN and try again.`;
  }
  if (error.kind === 'timeout') {
    return 'The character lookup timed out. Try again in a moment.';
  }
  if (error.kind === 'network') {
    return 'Could not reach the character lookup service. Check your connection and try again.';
  }
  if (error.kind === 'server') {
    return `The character lookup service returned${
      error.status !== null ? ` HTTP ${error.status}` : ' an error'
    }. Try again later.`;
  }
  return 'The character lookup service returned an unexpected response. Try again later.';
}

export function CharacterInfoTab({
  state,
  mode,
  setState,
  lookupRequest = null,
  onLookupRequestConsumed,
}: CharacterInfoTabProps) {
  const savedIgn = state.characterInfo.ign;
  const [viewMode, setViewMode] = useState<'single' | 'compare'>('single');
  const [ignInput, setIgnInput] = useState(savedIgn);
  const [card, setCard] = useState<CharacterInfoCard | null>(() => {
    const normalized = normalizeCharacterIgn(savedIgn);
    return normalized ? getCachedCharacterInfo(normalized) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const autoLoadedRef = useRef(false);

  const [compareIgn1, setCompareIgn1] = useState(savedIgn);
  const [compareIgn2, setCompareIgn2] = useState('');
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareErrors, setCompareErrors] = useState<{
    p1: string | null;
    p2: string | null;
  }>({ p1: null, p2: null });
  const [compareCards, setCompareCards] = useState<{
    p1: CharacterInfoCard | null;
    p2: CharacterInfoCard | null;
  }>({ p1: null, p2: null });
  const compareRequestIdRef = useRef(0);

  const runLookup = async (
    rawIgn: string,
    persist: boolean,
    playerId?: number,
  ) => {
    const normalized = normalizeCharacterIgn(rawIgn);
    if (!normalized) {
      setError('Enter a character IGN first.');
      return;
    }
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const result =
        playerId !== undefined
          ? await fetchCharacterInfoById(playerId)
          : await fetchCharacterInfo(normalized);
      if (requestId !== requestIdRef.current) return;
      cacheCharacterInfo(normalized, result);
      setCard(result);
      if (persist) {
        setIgnInput(normalized);
        setState((prev) => ({
          ...prev,
          characterInfo: { ...prev.characterInfo, ign: normalized },
        }));
      }
    } catch (lookupError) {
      if (requestId !== requestIdRef.current) return;
      setError(lookupErrorMessage(lookupError, normalized));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  const runCompare = async () => {
    const n1 = normalizeCharacterIgn(compareIgn1);
    const n2 = normalizeCharacterIgn(compareIgn2);
    if (!n1 || !n2) {
      setCompareErrors({
        p1: n1 ? null : 'Enter a Player 1 IGN.',
        p2: n2 ? null : 'Enter a Player 2 IGN.',
      });
      return;
    }
    const requestId = compareRequestIdRef.current + 1;
    compareRequestIdRef.current = requestId;
    setCompareLoading(true);
    setCompareErrors({ p1: null, p2: null });
    setCompareCards({ p1: null, p2: null });

    if (n1.toLowerCase() === n2.toLowerCase()) {
      try {
        const result = await fetchCharacterInfo(n1);
        if (requestId !== compareRequestIdRef.current) return;
        cacheCharacterInfo(n1, result);
        setCompareCards({ p1: result, p2: result });
      } catch (lookupError) {
        if (requestId !== compareRequestIdRef.current) return;
        setCompareErrors({
          p1: lookupErrorMessage(lookupError, n1),
          p2: null,
        });
      } finally {
        if (requestId === compareRequestIdRef.current) setCompareLoading(false);
      }
      return;
    }

    try {
      const [r1, r2] = await Promise.allSettled([
        fetchCharacterInfo(n1),
        fetchCharacterInfo(n2),
      ]);
      if (requestId !== compareRequestIdRef.current) return;
      const nextCards: {
        p1: CharacterInfoCard | null;
        p2: CharacterInfoCard | null;
      } = { p1: null, p2: null };
      const nextErrors: { p1: string | null; p2: string | null } = {
        p1: null,
        p2: null,
      };
      if (r1.status === 'fulfilled') {
        cacheCharacterInfo(n1, r1.value);
        nextCards.p1 = r1.value;
      } else {
        nextErrors.p1 = lookupErrorMessage(r1.reason, n1);
      }
      if (r2.status === 'fulfilled') {
        cacheCharacterInfo(n2, r2.value);
        nextCards.p2 = r2.value;
      } else {
        nextErrors.p2 = lookupErrorMessage(r2.reason, n2);
      }
      setCompareCards(nextCards);
      setCompareErrors(nextErrors);
    } finally {
      if (requestId === compareRequestIdRef.current) setCompareLoading(false);
    }
  };

  useEffect(() => {
    if (autoLoadedRef.current) return;
    autoLoadedRef.current = true;
    if (lookupRequest) return;
    const normalized = normalizeCharacterIgn(savedIgn);
    if (normalized && !getCachedCharacterInfo(normalized)) {
      void runLookup(normalized, false);
    }
    // Auto-load the persisted IGN once when this tab is first opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lookupRequest) return;
    const normalized = normalizeCharacterIgn(lookupRequest.ign);
    if (!normalized) return;
    setViewMode('single');
    setIgnInput(normalized);
    setCompareIgn1(normalized);
    setError(null);
    void runLookup(normalized, true, lookupRequest.playerId);
    onLookupRequestConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupRequest?.id]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runLookup(ignInput, true);
  };

  const handleCompareSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runCompare();
  };

  const canSubmit = !loading && normalizeCharacterIgn(ignInput) !== '';
  const canCompare =
    !compareLoading &&
    normalizeCharacterIgn(compareIgn1) !== '' &&
    normalizeCharacterIgn(compareIgn2) !== '';

  return (
    <div className="tab-content character-info-tab">
      <section className="card character-info-search-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Character Lookup</h2>
            <HelpHint text="Looks up a public KuroMS character card by IGN for Gear Progression and Gear Audit (including Equipment Stats), or compares two public characters by gear slot in Compare two mode. This page is read-only and never changes your saved My Character stats or calculator results. The last successfully loaded single IGN is remembered in this browser." />
          </div>
          <span className="badge">KuroMS Lookup</span>
        </div>

        <div
          className="character-info-mode-tabs"
          role="group"
          aria-label="Character Lookup mode"
        >
          <button
            type="button"
            className={`character-info-mode-tab${viewMode === 'single' ? ' active' : ''}`}
            aria-pressed={viewMode === 'single'}
            onClick={() => setViewMode('single')}
          >
            Single lookup
          </button>
          <button
            type="button"
            className={`character-info-mode-tab${viewMode === 'compare' ? ' active' : ''}`}
            aria-pressed={viewMode === 'compare'}
            onClick={() => {
              setViewMode('compare');
              if (!normalizeCharacterIgn(compareIgn1) && normalizeCharacterIgn(savedIgn)) {
                setCompareIgn1(savedIgn);
              }
            }}
          >
            Compare two
          </button>
        </div>

        {viewMode === 'single' ? (
          <>
            <form className="character-info-search-form" onSubmit={handleSubmit}>
              <label className="field character-info-search-field">
                <span>KuroMS IGN</span>
                <input
                  type="text"
                  value={ignInput}
                  placeholder="e.g. EclairFarron"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  onChange={(event) => setIgnInput(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="json-button character-info-search-button"
                disabled={!canSubmit}
              >
                {loading ? 'Looking up…' : 'Look up character'}
              </button>
            </form>

            <p className="field-note character-info-search-note">
              Looks up the public KuroMS character card for this IGN. This page
              is read-only; it does not change My Character or calculator results.
            </p>
            <p className="character-info-group-note" role="note">
              <strong>Group Ironman:</strong> Group Ironman characters are not shared
              in the public character lookup, so their IGNs cannot be found here.
              KuroMS also does not expose public guild or gear information for them.
            </p>

            {error && (
              <p className="special-rule character-info-error" role="alert">
                {error}
              </p>
            )}
            {loading && (
              <p className="hint character-info-loading" role="status">
                Loading public character card…
              </p>
            )}
          </>
        ) : (
          <>
            <form
              className="character-info-search-form character-info-compare-form"
              onSubmit={handleCompareSubmit}
            >
              <label className="field character-info-search-field">
                <span>Player 1 IGN</span>
                <input
                  type="text"
                  value={compareIgn1}
                  placeholder="e.g. EclairFarron"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  onChange={(event) => setCompareIgn1(event.target.value)}
                />
              </label>
              <label className="field character-info-search-field">
                <span>Player 2 IGN</span>
                <input
                  type="text"
                  value={compareIgn2}
                  placeholder="e.g. Eclair"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  onChange={(event) => setCompareIgn2(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="json-button character-info-search-button"
                disabled={!canCompare}
              >
                {compareLoading ? 'Comparing…' : 'Compare characters'}
              </button>
            </form>

            <p className="field-note character-info-search-note">
              Compares two public KuroMS character cards side by side, read-only,
              with effective mode range settings and each character&apos;s own
              fused states.
            </p>
            <p className="character-info-group-note" role="note">
              <strong>Group Ironman:</strong> Group Ironman characters are not shared
              in the public character lookup, so their IGNs cannot be found here.
              KuroMS also does not expose public guild or gear information for them.
            </p>

            {compareErrors.p1 && (
              <p className="special-rule character-info-error" role="alert">
                Player 1: {compareErrors.p1}
              </p>
            )}
            {compareErrors.p2 && (
              <p className="special-rule character-info-error" role="alert">
                Player 2: {compareErrors.p2}
              </p>
            )}
            {compareLoading && (
              <p className="hint character-info-loading" role="status">
                Loading both character cards…
              </p>
            )}
          </>
        )}
      </section>

      {viewMode === 'single' ? (
        card ? (
          <CharacterInfoResult card={card} state={state} setState={setState} mode={mode} />
        ) : (
          !loading &&
          !error && (
            <section className="card character-info-empty-card">
              <p className="sim-placeholder">
                Enter a KuroMS IGN above to load that character&apos;s public
                profile, gear progression review, and equipment stat sheet.
              </p>
            </section>
          )
        )
      ) : compareLoading ? null : compareCards.p1 && compareCards.p2 ? (
        <CharacterComparePanel
          leftCard={compareCards.p1}
          rightCard={compareCards.p2}
          state={state}
          mode={mode}
        />
      ) : compareErrors.p1 || compareErrors.p2 ? (
        <section className="card character-info-empty-card">
          <p className="sim-placeholder">
            Fix the lookup error above and compare both characters again.
          </p>
        </section>
      ) : (
        <section className="card character-info-empty-card">
          <p className="sim-placeholder">
            Enter two KuroMS IGNs above to compare equipped gear side by side by
            slot.
          </p>
        </section>
      )}
    </div>
  );
}
