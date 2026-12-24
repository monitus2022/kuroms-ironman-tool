import mtCountImage from '../../assets/mt_count.png';
import { castsPerMinuteFromMeter } from '../domain/calculator';
import type { Mode, SignatureCastMode, Skill, SkillSet } from '../domain/types';
import { formatNumber } from '../format';
import { createExtraSkill } from '../state';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';

interface SkillEditorProps {
  mode: Mode;
  skills: SkillSet;
  signatureTargets: number;
  onChange: (skills: SkillSet) => void;
}

export function SkillEditor({
  mode,
  skills,
  signatureTargets,
  onChange,
}: SkillEditorProps) {
  const updateFixed = (key: 'signature' | 'fma', patch: Partial<Skill>) => {
    onChange({ ...skills, [key]: { ...skills[key], ...patch } });
  };

  const updateExtra = (id: string, patch: Partial<Skill>) => {
    onChange({
      ...skills,
      extras: skills.extras.map((skill) => (skill.id === id ? { ...skill, ...patch } : skill)),
    });
  };

  const addExtra = () => {
    onChange({ ...skills, extras: [...skills.extras, createExtraSkill(mode)] });
  };

  const removeExtra = (id: string) => {
    onChange({ ...skills, extras: skills.extras.filter((skill) => skill.id !== id) });
  };

  const updateCastMode = (signatureCastMode: SignatureCastMode) => {
    onChange({ ...skills, signatureCastMode });
  };

  const signatureLabel = mode === 'farming' ? 'MT skill' : 'ST skill';
  const meterCastsPerMinute = castsPerMinuteFromMeter(
    skills.meterSignatureCasts,
    skills.meterFmaCasts,
  );
  const signatureShort = mode === 'farming' ? 'MT' : 'ST';
  const castHint = `Open the in-game damage rank widget with the F12 key, then press "SWITCH" on the meter to show Skill/Casts (example below). You can enter the two meter counts and let the app calculate it, or calculate it yourself and enter Casts / min:`;
  const castFormulaDetails = (
    <div
      className="hint-formula"
      aria-label={`${signatureShort} casts divided by FMA casts times 60 divided by 10`}
    >
      <div className="hint-formula-equation">
        <span className="math-fraction">
          <span className="math-numerator">{signatureShort} casts</span>
          <span className="math-denominator">FMA casts</span>
        </span>
        <span className="math-operator">×</span>
        <span className="math-fraction">
          <span className="math-numerator">60</span>
          <span className="math-denominator">10</span>
        </span>
        <span className="math-operator">=</span>
        <span className="math-result">casts / min</span>
      </div>
      <div className="hint-formula-example">
        Example: 3942 / 284 × 60 / 10 ≈ <strong>83.28</strong>
      </div>
    </div>
  );
  const skillHint =
    mode === 'farming'
      ? 'MT targets are 6 + Hyper 1 Spread (8 at Spread Lv 2), and Hyper 3 FMA targets default to 15. Extra active skills get the Hyper 3 extra line (scaled by Hyper 3 Extra Lines), but not Hyper 1 MT Reinforce. Casts/min default to Meter counts (MT casts ÷ Hyper 3 FMA casts × 6), or you can calculate it yourself and enter Casts / min.'
      : 'In boss mode all target counts are forced to 1. Hyper 3 FMA also receives Boss Damage; it is unaffected by Hyper 1 ST Reinforce and the extra line. Casts/min default to Meter counts (ST casts ÷ Hyper 3 FMA casts × 6), or you can calculate it yourself and enter Casts / min.';

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title">
          <h2>Skills</h2>
          <HelpHint text={skillHint} />
        </div>
        <span className="badge">{mode === 'farming' ? 'Farming rotation' : 'Boss rotation'}</span>
      </div>

      <div className="table-wrap">
        <table className="skills-table">
          <thead>
            <tr>
              <th>Skill</th>
              <th>Damage %</th>
              <th>Hits</th>
              {mode === 'farming' && <th>Targets</th>}
              <th>
                Casts / min{' '}
                <HelpHint
                  text={castHint}
                  details={castFormulaDetails}
                  image={mtCountImage}
                  imageAlt="In-game Damage Statistic widget showing Skill/Casts for the signature skill and Hyper 3 FMA"
                />
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <input
                  type="text"
                  aria-label={`${signatureLabel} name`}
                  value={skills.signature.name}
                  placeholder={signatureLabel}
                  onChange={(event) => updateFixed('signature', { name: event.target.value })}
                />
              </td>
              <td>
                <NumInput
                  aria-label={`${signatureLabel} damage percent`}
                  value={skills.signature.damagePercent}
                  min={0}
                  step="any"
                  placeholder="e.g. 441"
                  onValueChange={(value) => updateFixed('signature', { damagePercent: value })}
                />
              </td>
              <td>
                <NumInput
                  aria-label={`${signatureLabel} hits`}
                  value={skills.signature.hits}
                  min={0}
                  step="any"
                  placeholder="e.g. 4"
                  onValueChange={(value) => updateFixed('signature', { hits: value })}
                />
              </td>
              {mode === 'farming' && (
                <td>
                  <output
                    className="derived-value"
                    title="Base 6 targets + Hyper 1 Spread (max Lv 2 = 8 targets)"
                  >
                    {signatureTargets}
                  </output>
                </td>
              )}
              <td>
                <div className="cast-input">
                  <select
                    className="cast-mode-select"
                    aria-label={`${signatureLabel} casts per minute input method`}
                    title="Enter the two counts from the in-game damage meter, or switch to Casts / min to enter your own calculation."
                    value={skills.signatureCastMode}
                    onChange={(event) =>
                      updateCastMode(event.target.value as SignatureCastMode)
                    }
                  >
                    <option value="meter">Meter counts</option>
                    <option value="manual">Casts / min</option>
                  </select>
                  {skills.signatureCastMode === 'meter' ? (
                    <div className="meter-cast-inputs">
                      <div className="meter-cast-fields">
                        <label className="meter-cast-field">
                          <span>{mode === 'farming' ? 'MT casts' : 'ST casts'}</span>
                          <NumInput
                            aria-label={`${signatureLabel} cast count from damage meter`}
                            value={skills.meterSignatureCasts}
                            min={0}
                            step="any"
                            placeholder="Count"
                            onValueChange={(value) =>
                              onChange({ ...skills, meterSignatureCasts: value })
                            }
                          />
                        </label>
                        <label className="meter-cast-field">
                          <span>FMA casts</span>
                          <NumInput
                            aria-label="Hyper 3 FMA cast count from damage meter"
                            value={skills.meterFmaCasts}
                            min={0}
                            step="any"
                            placeholder="Count"
                            onValueChange={(value) =>
                              onChange({ ...skills, meterFmaCasts: value })
                            }
                          />
                        </label>
                      </div>
                      <output
                        className="derived-value meter-cast-result"
                        title={`${mode === 'farming' ? 'MT' : 'ST'} casts ÷ FMA casts × 6 = ${mode === 'farming' ? 'MT' : 'ST'} casts ÷ FMA casts × 60 ÷ 10 (Hyper 3 FMA has a 10s cooldown)`}
                      >
                        = {formatNumber(meterCastsPerMinute, 2)} / min
                      </output>
                    </div>
                  ) : (
                    <NumInput
                      aria-label={`${signatureLabel} casts per minute`}
                      value={skills.signature.castsPerMinute}
                      min={0}
                      step="any"
                      placeholder="e.g. 85.71"
                      onValueChange={(value) => updateFixed('signature', { castsPerMinute: value })}
                    />
                  )}
                </div>
              </td>
              <td />
            </tr>

            <tr>
              <td>
                <input
                  type="text"
                  aria-label="Hyper 3 FMA name"
                  value={skills.fma.name}
                  placeholder="Hyper 3 FMA"
                  onChange={(event) => updateFixed('fma', { name: event.target.value })}
                />
              </td>
              <td>
                <NumInput
                  aria-label="Hyper 3 FMA damage percent"
                  value={skills.fma.damagePercent}
                  min={0}
                  step="any"
                  placeholder="e.g. 436"
                  onValueChange={(value) => updateFixed('fma', { damagePercent: value })}
                />
              </td>
              <td>
                <NumInput
                  aria-label="Hyper 3 FMA hits"
                  value={skills.fma.hits}
                  min={0}
                  step="any"
                  placeholder="e.g. 10"
                  onValueChange={(value) => updateFixed('fma', { hits: value })}
                />
              </td>
              {mode === 'farming' && (
                <td>
                  <NumInput
                    aria-label="Hyper 3 FMA targets"
                    value={skills.fma.targets}
                    min={0}
                    step="any"
                    onValueChange={(value) => updateFixed('fma', { targets: value })}
                  />
                </td>
              )}
              <td>
                <NumInput
                  aria-label="Hyper 3 FMA casts per minute"
                  value={skills.fma.castsPerMinute}
                  min={0}
                  step="any"
                  title="Hyper 3 has a 10-second cooldown by default, so 6 casts/minute."
                  onValueChange={(value) => updateFixed('fma', { castsPerMinute: value })}
                />
              </td>
              <td />
            </tr>

            {skills.extras.map((skill) => (
              <tr key={skill.id}>
                <td>
                  <input
                    type="text"
                    aria-label="Extra skill name"
                    value={skill.name}
                    placeholder="Extra skill"
                    onChange={(event) => updateExtra(skill.id, { name: event.target.value })}
                  />
                </td>
                <td>
                  <NumInput
                    aria-label={`${skill.name} damage percent`}
                    value={skill.damagePercent}
                    min={0}
                    step="any"
                    placeholder="Damage %"
                    onValueChange={(value) => updateExtra(skill.id, { damagePercent: value })}
                  />
                </td>
                <td>
                  <NumInput
                    aria-label={`${skill.name} hits`}
                    value={skill.hits}
                    min={0}
                    step="any"
                    placeholder="Hits"
                    onValueChange={(value) => updateExtra(skill.id, { hits: value })}
                  />
                </td>
                {mode === 'farming' && (
                  <td>
                    <NumInput
                      aria-label={`${skill.name} targets`}
                      value={skill.targets}
                      min={0}
                      step="any"
                      onValueChange={(value) => updateExtra(skill.id, { targets: value })}
                    />
                  </td>
                )}
                <td>
                  <NumInput
                    aria-label={`${skill.name} casts per minute`}
                    value={skill.castsPerMinute}
                    min={0}
                    step="any"
                    placeholder="Casts/min"
                    onValueChange={(value) => updateExtra(skill.id, { castsPerMinute: value })}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="icon-button"
                    title="Remove extra skill"
                    onClick={() => removeExtra(skill.id)}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="skill-footer">
        <button type="button" className="secondary-button" onClick={addExtra}>
          + Extra skill
        </button>
      </div>
    </section>
  );
}
