import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import {
  CharacterInfoLookupError,
  fetchCharacterInfo,
  formatCharacterGeneratedAt,
  formatCharacterPlaytime,
  getCharacterJobLabel,
  getEquipmentSlotLabel,
  getEquipmentStatEntries,
  normalizeCharacterIgn,
  type CharacterInfoCard,
  type CharacterInfoGearItem,
} from '../domain/characterInfo';
import type { AppState } from '../domain/types';
import {
  formatNumber,
  formatPercent,
  formatShortNumber,
} from '../format';
import { HelpHint } from './HelpHint';
import { VisualMeter } from './VisualMeter';

interface CharacterInfoTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

interface CachedLookup {
  card: CharacterInfoCard;
  fetchedAt: number;
}

const LOOKUP_CACHE_MS = 5 * 60 * 1000;
const lookupCache = new Map<string, CachedLookup>();

function getCachedCharacterInfo(ign: string): CharacterInfoCard | null {
  const entry = lookupCache.get(ign.trim().toLowerCase());
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > LOOKUP_CACHE_MS) {
    lookupCache.delete(ign.trim().toLowerCase());
    return null;
  }
  return entry.card;
}

function cacheCharacterInfo(ign: string, card: CharacterInfoCard): void {
  lookupCache.set(ign.trim().toLowerCase(), {
    card,
    fetchedAt: Date.now(),
  });
}

function lookupErrorMessage(error: unknown, ign: string): string {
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

function formatNullableNumber(value: number | null, digits = 0): string {
  return value === null ? '—' : formatNumber(value, digits);
}

function GearItemCard({ item }: { item: CharacterInfoGearItem }) {
  const statEntries = getEquipmentStatEntries(item.stats);
  const metaParts = [
    item.upgrades !== null ? `${formatNumber(item.upgrades, 0)} upgrades` : null,
    item.slotsLeft !== null
      ? `${formatNumber(item.slotsLeft, 0)} slots left`
      : null,
    item.hammers !== null && item.hammers > 0
      ? `${formatNumber(item.hammers, 0)} hammers`
      : null,
    item.gems !== null && item.gems > 0
      ? `${formatNumber(item.gems, 0)} gems`
      : null,
    item.itemLevel !== null
      ? `Item Lv ${formatNumber(item.itemLevel, 0)}`
      : null,
  ].filter((part): part is string => part !== null);

  return (
    <article className="character-info-gear-item">
      <div className="character-info-gear-head">
        <strong>{item.name}</strong>
        <small>{getEquipmentSlotLabel(item.slot, item.slotIndex)}</small>
      </div>
      {statEntries.length > 0 ? (
        <div className="character-info-gear-stats">
          {statEntries.map((entry) => (
            <span className="character-info-stat-chip" key={entry.key}>
              <strong>
                {entry.value > 0 ? '+' : ''}
                {formatNumber(entry.value, 2)}
              </strong>{' '}
              {entry.label}
            </span>
          ))}
        </div>
      ) : (
        <p className="character-info-gear-empty-stats">No item stats listed</p>
      )}
      {metaParts.length > 0 && (
        <p className="character-info-gear-meta">{metaParts.join(' · ')}</p>
      )}
    </article>
  );
}

function GearGrid({ items }: { items: CharacterInfoGearItem[] }) {
  return (
    <div className="character-info-gear-grid">
      {items.map((item, index) => (
        <GearItemCard
          key={`${item.position ?? 'x'}-${item.itemId ?? item.name}-${index}`}
          item={item}
        />
      ))}
    </div>
  );
}

function CharacterInfoResult({ card }: { card: CharacterInfoCard }) {
  const jobLabel = getCharacterJobLabel(card.job);
  const expPercent =
    card.expPercent !== null && Number.isFinite(card.expPercent)
      ? Math.min(100, Math.max(0, card.expPercent))
      : null;
  const gear = card.equipment.gear;
  const cosmetic = card.equipment.cosmetic;
  const pet = card.equipment.pet;

  return (
    <>
      <section className="card character-info-profile-card">
        <div className="character-info-profile-head">
          <div>
            <span className="character-info-eyebrow">KuroMS Character</span>
            <h2>{card.name}</h2>
            <p className="character-info-subtitle">
              {jobLabel} ·{' '}
              {card.guildName ? `Guild ${card.guildName}` : 'No guild'}
              {card.mapName ? ` · ${card.mapName}` : ''}
            </p>
          </div>
          <div className="character-info-level-box">
            <span>Level</span>
            <strong>{formatNumber(card.level, 0)}</strong>
            {card.maxLevel !== null && (
              <small>/ {formatNumber(card.maxLevel, 0)}</small>
            )}
          </div>
        </div>

        <div className="result-grid character-info-profile-stats">
          <div className="stat-box accent">
            <span>EXP progress</span>
            <strong>
              {expPercent === null ? '—' : formatPercent(expPercent, 2)}
            </strong>
            {expPercent !== null && (
              <VisualMeter
                className="visual-meter-sm"
                value={expPercent}
                tone="accent"
                label="Character EXP progress"
                valueText={formatPercent(expPercent, 2)}
              />
            )}
            <small className="stat-sub">
              {card.expRemaining !== null
                ? `${formatNumber(card.expRemaining, 0)} EXP remaining to next level`
                : 'Remaining EXP not listed'}
            </small>
          </div>
          <div className="stat-box">
            <span>Fame &amp; rank</span>
            <strong>
              {card.fame === null ? '—' : `${formatNumber(card.fame, 0)} fame`}
            </strong>
            <small className="stat-sub">
              {card.rank === null
                ? 'Rank —'
                : `Rank #${formatNumber(card.rank, 0)}`}
            </small>
          </div>
          <div className="stat-box">
            <span>Ironman bosses killed</span>
            <strong>{formatNullableNumber(card.ironman.bossesKilled)}</strong>
            <small className="stat-sub">
              {card.ironman.deaths === null
                ? 'Deaths —'
                : `Deaths: ${formatNumber(card.ironman.deaths, 0)}`}
            </small>
          </div>
          <div className="stat-box">
            <span>Playtime</span>
            <strong>{formatCharacterPlaytime(card.ironman.playtimeMs)}</strong>
            <small className="stat-sub">
              Started {card.ironman.startDate || '—'}
            </small>
          </div>
          <div className="stat-box">
            <span>Average EXP / day</span>
            <strong>
              {card.grinding.avgPerDay === null
                ? '—'
                : formatShortNumber(card.grinding.avgPerDay)}
            </strong>
            <small className="stat-sub">
              {card.grinding.avgPerDay === null
                ? 'Grinding estimate unavailable'
                : `${formatNumber(card.grinding.avgPerDay, 0)} EXP`}
            </small>
          </div>
          <div className="stat-box">
            <span>Days to max level</span>
            <strong>{formatNullableNumber(card.grinding.etaDays)}</strong>
            <small className="stat-sub">
              {card.grinding.etaDays === null
                ? 'ETA unavailable'
                : `${formatNumber(card.grinding.etaDays, 0)} day${
                    card.grinding.etaDays === 1 ? '' : 's'
                  } at current pace`}
            </small>
          </div>
          <div className="stat-box">
            <span>Last full week EXP</span>
            <strong>
              {card.grinding.lastFullWeekExp === null
                ? '—'
                : formatShortNumber(card.grinding.lastFullWeekExp)}
            </strong>
            <small className="stat-sub">
              {card.grinding.lastFullWeekExp === null
                ? 'Weekly EXP unavailable'
                : `${formatNumber(card.grinding.lastFullWeekExp, 0)} EXP`}
            </small>
          </div>
          <div className="stat-box">
            <span>Character created</span>
            <strong>{card.created || '—'}</strong>
            <small className="stat-sub">From public character card</small>
          </div>
        </div>
        <p className="character-info-source">
          Public KuroMS character card · Generated{' '}
          {formatCharacterGeneratedAt(card.generatedAt)}
        </p>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title">
            <h2>Character Stats</h2>
            <HelpHint text="These are the stat values supplied by the public KuroMS character card, shown as-is. Equipment item stats below are item-only: skill buffs, passives, set effects, and other bonuses are not included, so do not add equipment stats up as your final character panel." />
          </div>
          <span className="badge">From character card</span>
        </div>
        <div className="result-grid character-info-base-stats">
          <div className="stat-box">
            <span>STR</span>
            <strong>{formatNullableNumber(card.stats.str)}</strong>
          </div>
          <div className="stat-box">
            <span>DEX</span>
            <strong>{formatNullableNumber(card.stats.dex)}</strong>
          </div>
          <div className="stat-box">
            <span>INT</span>
            <strong>{formatNullableNumber(card.stats.int)}</strong>
          </div>
          <div className="stat-box">
            <span>LUK</span>
            <strong>{formatNullableNumber(card.stats.luk)}</strong>
          </div>
          <div className="stat-box">
            <span>Max HP</span>
            <strong>{formatNullableNumber(card.stats.maxHp)}</strong>
          </div>
          <div className="stat-box">
            <span>Max MP</span>
            <strong>{formatNullableNumber(card.stats.maxMp)}</strong>
          </div>
        </div>
        <p className="character-info-caution">
          Equipment stats below are item-only. Skill buffs, passives, set bonuses,
          and other effects are not included, so equipment stats do not add up to
          final character stats.
        </p>
      </section>

      <section className="card character-info-equipment-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Equipped Gear</h2>
            <HelpHint text="Item names, slots, item stats, upgrades, remaining slots, hammers, item level, and gems come directly from the public character card equipment list. Item stats are shown per item and exclude skill buffs, passives, set effects, and other bonuses." />
          </div>
          <span className="badge">
            {gear.length} gear item{gear.length === 1 ? '' : 's'}
          </span>
        </div>
        {gear.length > 0 ? (
          <GearGrid items={gear} />
        ) : (
          <p className="sim-placeholder">
            No equipped gear was returned for this character.
          </p>
        )}

        {cosmetic.length > 0 && (
          <details className="character-info-more">
            <summary>Cosmetic items ({cosmetic.length})</summary>
            <GearGrid items={cosmetic} />
          </details>
        )}
        {pet.length > 0 && (
          <details className="character-info-more">
            <summary>Pet equipment ({pet.length})</summary>
            <GearGrid items={pet} />
          </details>
        )}
      </section>
    </>
  );
}

export function CharacterInfoTab({ state, setState }: CharacterInfoTabProps) {
  const savedIgn = state.characterInfo.ign;
  const [card, setCard] = useState<CharacterInfoCard | null>(() => {
    const normalized = normalizeCharacterIgn(savedIgn);
    return normalized ? getCachedCharacterInfo(normalized) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const autoLoadedRef = useRef(false);

  const runLookup = async (rawIgn: string, persist: boolean) => {
    const normalized = normalizeCharacterIgn(rawIgn);
    if (!normalized) {
      setError('Enter a character IGN first.');
      return;
    }
    if (persist) {
      setState((prev) => ({
        ...prev,
        characterInfo: { ...prev.characterInfo, ign: normalized },
      }));
    }
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    setCard(null);
    try {
      const result = await fetchCharacterInfo(normalized);
      if (requestId !== requestIdRef.current) return;
      cacheCharacterInfo(normalized, result);
      setCard(result);
    } catch (lookupError) {
      if (requestId !== requestIdRef.current) return;
      setError(lookupErrorMessage(lookupError, normalized));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (autoLoadedRef.current) return;
    autoLoadedRef.current = true;
    const normalized = normalizeCharacterIgn(savedIgn);
    if (normalized && !getCachedCharacterInfo(normalized)) {
      void runLookup(normalized, false);
    }
    // Auto-load the persisted IGN once when this tab is first opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runLookup(state.characterInfo.ign, true);
  };

  const canSubmit = !loading && normalizeCharacterIgn(state.characterInfo.ign) !== '';

  return (
    <div className="tab-content character-info-tab">
      <section className="card character-info-search-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Character Info</h2>
            <HelpHint text="Looks up a public KuroMS character card by IGN. This page is read-only and never changes your saved My Character stats or calculator results. The saved IGN is remembered in this browser." />
          </div>
          <span className="badge">KuroMS Lookup</span>
        </div>

        <form className="character-info-search-form" onSubmit={handleSubmit}>
          <label className="field character-info-search-field">
            <span>KuroMS IGN</span>
            <input
              type="text"
              value={state.characterInfo.ign}
              placeholder="e.g. EclairFarron"
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              onChange={(event) =>
                setState((prev) => ({
                  ...prev,
                  characterInfo: {
                    ...prev.characterInfo,
                    ign: event.target.value,
                  },
                }))
              }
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
          Looks up the public KuroMS character card for this IGN. This page is
          read-only; it does not change My Character or calculator results.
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
      </section>

      {card ? (
        <CharacterInfoResult card={card} />
      ) : (
        !loading &&
        !error && (
          <section className="card character-info-empty-card">
            <p className="sim-placeholder">
              Enter a KuroMS IGN above to load that character&apos;s public
              profile, stat sheet, and equipped gear.
            </p>
          </section>
        )
      )}
    </div>
  );
}
