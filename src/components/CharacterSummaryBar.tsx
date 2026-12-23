import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateDamageRange, toNum } from '../domain/formula';
import type { AppState } from '../domain/types';
import { formatNumber } from '../format';

interface CharacterSummaryBarProps {
  state: AppState;
  onEdit: () => void;
}

export function CharacterSummaryBar({ state, onEdit }: CharacterSummaryBarProps) {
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

  return (
    <section className="saved-character-bar" aria-label="Saved character summary">
      <div className="saved-character-info">
        <span className="saved-character-label">Using saved character</span>
        <span className="saved-character-detail">
          {classDef.name} · {weapon.name} · Range (estimated){' '}
          {formatNumber(range.min, 0)} – {formatNumber(range.max, 0)}
        </span>
      </div>
      <button type="button" className="edit-character-button" onClick={onEdit}>
        Edit character
      </button>
    </section>
  );
}
