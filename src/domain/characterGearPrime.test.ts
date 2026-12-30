import { describe, expect, it } from 'vitest';
import type { AuditedGearItem, GearStatColumn } from './gearProgression';
import type { LookupRangeBasisDetails } from './gearRangeBasis';
import { calculateCharacterGearPrime } from './characterGearPrime';

const columns: GearStatColumn[] = [
  { key: 'dex', label: 'DEX', role: 'secondary' },
  { key: 'luk', label: 'LUK', role: 'primary' },
  { key: 'watk', label: 'Watt', role: 'attack' },
];

function basis(): LookupRangeBasisDetails {
  return {
    mainStat: 1000,
    secondaryStat: 100,
    weaponMultiplier: 3.6,
    gearAttack: 1000,
    watkMultiplier: 1.144,
    panelWatt: 1144,
  } as LookupRangeBasisDetails;
}

function gearItem(
  overrides: Partial<AuditedGearItem> = {},
): AuditedGearItem {
  return {
    position: 1,
    slot: 'weapon',
    slotIndex: null,
    slotLabel: 'Weapon',
    itemId: '1332225',
    name: 'Test Weapon',
    upgrades: 0,
    slotsLeft: 0,
    recognized: true,
    isSuperior: false,
    fusible: true,
    autoFused: false,
    primeUnknown: false,
    stats: [
      {
        key: 'dex',
        label: 'DEX',
        current: 10,
        baseMin: 0,
        baseMax: 0,
        primeUnfused: 20,
        primeFused: 30,
        gapUnfused: 10,
        gapFused: 20,
        breakdownUnfused: null,
        breakdownFused: null,
      },
      {
        key: 'luk',
        label: 'LUK',
        current: 100,
        baseMin: 0,
        baseMax: 0,
        primeUnfused: 200,
        primeFused: 300,
        gapUnfused: 100,
        gapFused: 200,
        breakdownUnfused: null,
        breakdownFused: null,
      },
      {
        key: 'watk',
        label: 'Watt',
        current: 1000,
        baseMin: 0,
        baseMax: 0,
        primeUnfused: 1100,
        primeFused: 1200,
        gapUnfused: 100,
        gapFused: 200,
        breakdownUnfused: null,
        breakdownFused: null,
      },
    ],
    fusion: null,
    rawGapUnfused: 210,
    rawGapFused: 420,
    rangeGainUnfused: null,
    rangeGainFused: null,
    percentileUnfused: null,
    percentileFused: null,
    currentSummary: '',
    ...overrides,
  };
}

describe('character overall gear prime', () => {
  it('compares current and full-prime magician spell power including the 10,000 INT breakpoint', () => {
    const mageColumns: GearStatColumn[] = [
      { key: 'int', label: 'INT', role: 'primary' },
      { key: 'luk', label: 'LUK', role: 'secondary' },
      { key: 'matk', label: 'Matt', role: 'attack' },
    ];
    const mageBasis = {
      kind: 'magician',
      mainStat: 9_950,
      secondaryStat: 100,
      gearAttack: 100,
      watkMultiplier: 1.144,
      spellPower: 9_950 + 5 * 100,
    } as LookupRangeBasisDetails;
    const estimate = calculateCharacterGearPrime(
      [
        gearItem({
          stats: [
            {
              key: 'int',
              label: 'INT',
              current: 10,
              baseMin: 0,
              baseMax: 0,
              primeUnfused: 110,
              primeFused: 120,
              gapUnfused: 100,
              gapFused: 110,
              breakdownUnfused: null,
              breakdownFused: null,
            },
            {
              key: 'luk',
              label: 'LUK',
              current: 100,
              baseMin: 0,
              baseMax: 0,
              primeUnfused: 200,
              primeFused: 250,
              gapUnfused: 100,
              gapFused: 150,
              breakdownUnfused: null,
              breakdownFused: null,
            },
            {
              key: 'matk',
              label: 'Matt',
              current: 10,
              baseMin: 0,
              baseMax: 0,
              primeUnfused: 30,
              primeFused: 40,
              gapUnfused: 20,
              gapFused: 30,
              breakdownUnfused: null,
              breakdownFused: null,
            },
          ],
        }),
      ],
      mageColumns,
      {},
      mageBasis,
    );
    expect(estimate).not.toBeNull();
    // Current: 9,950 INT + 5 × (100 × 1.144 buffed Matt) = 9,950 + 572 = 10,522.
    expect(estimate!.currentMaxRange).toBeCloseTo(10_522, 6);
    // Prime: INT 9,950 + 100 = 10,050 → excess 50.
    // Matt 100 + 20 = 120 raw × 1.144 = 137.28 buffed → 5 × 137.28 = 686.4.
    // S = 10,050 + 686.4 + 50 = 10,786.4. LUK is ignored by Kuro spell power.
    expect(estimate!.primeMaxRange).toBeCloseTo(10_786.4, 6);
    expect(estimate!.percent).toBeCloseTo((10_522 / 10_786.4) * 100, 6);
  });

  it('compares current max range with full-prime max range including Watt increases', () => {
    const estimate = calculateCharacterGearPrime(
      [gearItem()],
      columns,
      {},
      basis(),
    );
    expect(estimate).not.toBeNull();
    // Current: (1000 × 3.6 + 100) × 1144 / 100 = 42,328
    expect(estimate!.currentMaxRange).toBeCloseTo(42328, 6);
    // Prime: primary +100, secondary +10, gear attack +100 → panel Watt 1258.4
    // (1100 × 3.6 + 110) × 1258.4 / 100 = 51,216.88
    expect(estimate!.primeMaxRange).toBeCloseTo(51216.88, 6);
    expect(estimate!.percent).toBeCloseTo((42328 / 51216.88) * 100, 6);
    expect(estimate!.knownItemCount).toBe(1);
    expect(estimate!.unknownItemCount).toBe(0);
  });

  it('uses the selected fused or unfused prime per item', () => {
    const unfused = calculateCharacterGearPrime(
      [gearItem()],
      columns,
      { '1-weapon-x-1332225': false },
      basis(),
    );
    const fused = calculateCharacterGearPrime(
      [gearItem()],
      columns,
      { '1-weapon-x-1332225': true },
      basis(),
    );
    expect(unfused).not.toBeNull();
    expect(fused).not.toBeNull();
    expect(fused!.primeMaxRange).toBeGreaterThan(unfused!.primeMaxRange);
    expect(fused!.percent).toBeLessThan(unfused!.percent);
  });

  it('leaves prime-unknown items at current stats and reports the count', () => {
    const estimate = calculateCharacterGearPrime(
      [
        gearItem(),
        gearItem({
          position: 2,
          itemId: '9999999',
          name: 'Unknown Item',
          recognized: false,
          primeUnknown: true,
          stats: [],
        }),
      ],
      columns,
      {},
      basis(),
    );
    expect(estimate).not.toBeNull();
    expect(estimate!.knownItemCount).toBe(1);
    expect(estimate!.unknownItemCount).toBe(1);
  });

  it('returns null without a range basis or recognized prime data', () => {
    expect(calculateCharacterGearPrime([gearItem()], columns, {}, null)).toBeNull();
    expect(
      calculateCharacterGearPrime(
        [gearItem({ primeUnknown: true })],
        columns,
        {},
        basis(),
      ),
    ).toBeNull();
  });
});
