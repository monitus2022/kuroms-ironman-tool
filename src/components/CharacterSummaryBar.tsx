import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateDamageRange, calculateMagicianSpellPower, toNum } from '../domain/formula';
import type { AppState } from '../domain/types';
import { formatNumber } from '../format';

interface CharacterSummaryBarProps {
  state: AppState;
  onEdit: () => void;
}

export function CharacterSummaryBar({ state, onEdit }: CharacterSummaryBarProps) {
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  const isMagician = classDef.key === 'magician';
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const mainStat = toNum(character.stats[classDef.mainStat]);
  const weaponAttack = toNum(character.weaponAttack);
  const magicAttack = toNum(character.magicAttack);
  const masteryPercent = toNum(character.masteryPercent);
  const hasRangeInputs = mainStat > 0 && weaponAttack > 0 && masteryPercent > 0;
  const hasSpellPowerInputs =
    character.stats.int !== '' && character.magicAttack !== '';
  const range = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    weaponAttack,
    masteryPercent,
  );
  const spellPower = calculateMagicianSpellPower(mainStat, magicAttack);

  return (
    <section className="saved-character-bar" aria-label="Saved character summary">
      <div className="saved-character-info">
        <span className="saved-character-label">Using saved character</span>
        <span className="saved-character-detail">
          {classDef.name} · {weapon.name} ·{' '}
          {isMagician ? 'Spell power' : 'Range (estimated)'}{' '}
          {isMagician
            ? hasSpellPowerInputs
              ? formatNumber(spellPower, 0)
              : '—'
            : hasRangeInputs
              ? `${formatNumber(range.min, 0)} – ${formatNumber(range.max, 0)}`
              : '—'}
        </span>
      </div>
      <button type="button" className="edit-character-button" onClick={onEdit}>
        Edit character
      </button>
    </section>
  );
}
