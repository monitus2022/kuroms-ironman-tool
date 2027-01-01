import { useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  formatCharacterGeneratedAt,
  formatCharacterPlaytime,
  getCharacterJobLabel,
  type CharacterInfoCard,
} from '../domain/characterInfo';
import { resolveLookupRangeBasis } from '../domain/gearRangeBasis';
import type { SiteMode } from '../siteMode';
import type { AppState, CharacterLookupSettings } from '../domain/types';
import {
  getCharacterLookupKey,
  getCharacterLookupSettings,
} from '../state';
import { formatNumber, formatPercent, formatShortNumber } from '../format';
import {
  CharacterPortrait,
  formatNullableNumber,
} from './CharacterInfoEquipment';
import { GearProgressionPanel } from './GearProgressionPanel';
import { VisualMeter } from './VisualMeter';

export function CharacterInfoResult({
  card,
  state,
  setState,
  mode,
}: {
  card: CharacterInfoCard;
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  mode: SiteMode;
}) {
  const lookupKey = getCharacterLookupKey(card.name || state.characterInfo.ign);
  const lookupSettings = getCharacterLookupSettings(state, lookupKey);
  const {
    hasEchoOfHero,
    hasCallOfTheWild,
    hasEmpressPrayer,
    mapleWarriorLevel,
    fusedSelections,
  } = lookupSettings;
  const rangeBasisResolution = useMemo(
    () =>
      resolveLookupRangeBasis(card, {
        mode,
        mapleWarriorLevel,
        buffs: {
          hasEchoOfHero,
          hasCallOfTheWild,
          hasEmpressPrayer,
        },
      }),
    [
      card,
      mode,
      mapleWarriorLevel,
      hasEchoOfHero,
      hasCallOfTheWild,
      hasEmpressPrayer,
    ],
  );
  const rangeBasis = rangeBasisResolution.basis;
  const rangeWeights = rangeBasis?.weights ?? null;
  const showTimeline =
    state.characterInfo.showGearProgressionTimeline !== false;
  const updateLookupSettings = (
    updater: (current: CharacterLookupSettings) => CharacterLookupSettings,
  ) => {
    setState((prev) => {
      const current = getCharacterLookupSettings(prev, lookupKey);
      return {
        ...prev,
        characterInfo: {
          ...prev.characterInfo,
          lookupByIgn: {
            ...prev.characterInfo.lookupByIgn,
            [lookupKey]: updater(current),
          },
        },
      };
    });
  };
  const updateRangeBuff = (
    buff: 'hasEchoOfHero' | 'hasCallOfTheWild' | 'hasEmpressPrayer',
    checked: boolean,
  ) => {
    updateLookupSettings((current) => ({ ...current, [buff]: checked }));
  };
  const updateMapleWarriorLevel = (level: number) => {
    updateLookupSettings((current) => ({
      ...current,
      mapleWarriorLevel: level,
    }));
  };
  const toggleFused = (key: string, fused: boolean) => {
    updateLookupSettings((current) => ({
      ...current,
      fusedSelections: {
        ...current.fusedSelections,
        [key]: fused,
      },
    }));
  };
  const jobLabel = getCharacterJobLabel(card.job);
  const showIronmanStats = card.ironman.mode !== null && card.ironman.mode !== 0;
  const expPercent =
    card.expPercent !== null && Number.isFinite(card.expPercent)
      ? Math.min(100, Math.max(0, card.expPercent))
      : null;
  return (
    <>
      <section className="card character-info-profile-card">
        <div className="character-info-profile-head">
          <div className="character-info-profile-identity">
            <CharacterPortrait playerId={card.id} />
            <div>
              <span className="character-info-eyebrow">KuroMS Character</span>
              <h2>{card.name}</h2>
              <p className="character-info-subtitle">
                {jobLabel} ·{' '}
                {card.guildName ? `Guild ${card.guildName}` : 'No guild'}
                {card.mapName ? ` · ${card.mapName}` : ''}
              </p>
            </div>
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
          {showIronmanStats && (
            <>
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
            </>
          )}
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

    <GearProgressionPanel
        card={card}
        mode={mode}
        rangeBasis={rangeBasis}
        rangeWeights={rangeWeights}
        rangeBasisUnavailableReason={rangeBasisResolution.unavailableReason}
        showTimeline={showTimeline}
        onShowTimelineChange={(nextShow) =>
          setState((prev) => ({
            ...prev,
            characterInfo: {
              ...prev.characterInfo,
              showGearProgressionTimeline: nextShow,
            },
          }))
        }
        rangeBuffs={{
          hasEchoOfHero,
          hasCallOfTheWild,
          hasEmpressPrayer,
        }}
        onRangeBuffChange={updateRangeBuff}
        mapleWarriorLevel={mapleWarriorLevel}
        onMapleWarriorLevelChange={updateMapleWarriorLevel}
        fusedSelections={fusedSelections}
        onToggleFused={toggleFused}
      />
    </>
  );
}
