import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, parseDecimal, calculateContributions } from '../simulador-inss-obra/engine.mjs';

// Fixtures independently calculated with Python Decimal/ROUND_HALF_UP.
// Source coefficients: official Manual do Sero v3.0, pp.73, 82, 85–87, 149.
// VAU=2000 is an explicitly hypothetical scenario, never a published VAU table.
const AS_OF = { asOfMonth: '2026-12' };
const baseline = {
  person: 'pf', uf: 'SP', destination: 'casa', category: 'nova',
  structure: 'alvenaria', area: '150', reference: 'demo',
};
const run = overrides => simulate({ ...baseline, ...overrides }, AS_OF);
const amounts = result => Object.fromEntries(result.contributions.map(row => [row.code, row.amountCents]));

test('PF150 and PJ150: independent amount, base and per-code fixtures', () => {
  const pf = run({});
  assert.equal(pf.kind, 'calculation');
  assert.equal(pf.equivalentArea, 133.5);
  assert.equal(pf.costCents, 26700000);
  assert.equal(pf.rmtCents, 2136000);
  assert.equal(pf.amountCents, 786048);
  assert.deepEqual(amounts(pf), {
    '1138-31': 427200, '1082-31': 170880, '1646-31': 64080,
    '1170-31': 53400, '1176-31': 4272, '1200-31': 12816,
    '1184-31': 32040, '1181-31': 21360,
  });
  const pj = run({ person: 'pj', accounting: 'indirect', taxRegime: 'standard', payrollRelief: 'no' });
  assert.equal(pj.socialPercent, 100);
  assert.equal(pj.rmtCents, 5340000);
  assert.equal(pj.amountCents, 1965120);
  assert.deepEqual(amounts(pj), {
    '1138-31': 1068000, '1082-31': 427200, '1646-31': 160200,
    '1170-31': 133500, '1176-31': 10680, '1200-31': 32040,
    '1184-31': 80100, '1181-31': 53400,
  });
});

test('manual page149: RMT48879.32 reproduces the published contributions', () => {
  const result = calculateContributions(4887932);
  assert.deepEqual(Object.fromEntries(result.map(r => [r.code, r.amountCents])), {
    '1138-31': 977586, '1082-31': 391035, '1646-31': 146638,
    '1170-31': 122198, '1176-31': 9776, '1200-31': 29328,
    '1184-31': 73319, '1181-31': 48879,
  });
  assert.equal(result.reduce((n, r) => n + r.amountCents, 0), 1798759);
});

test('PF social brackets apply to the whole amount, with exact inclusive boundaries', async t => {
  const fixtures = [
    ['100', 20, 712000, 262016], ['100.01', 40, 1424142, 524083],
    ['200', 40, 2848000, 1048064], ['200.01', 55, 3916196, 1441160],
    ['300', 55, 5874000, 2161632], ['300.01', 70, 7476249, 2751258],
    ['400', 70, 9968000, 3668224], ['400.01', 90, 12816320, 4716407],
  ];
  for (const [area, social, rmt, total] of fixtures) {
    await t.test(`${area} m²`, () => {
      const r = run({ area });
      assert.equal(r.socialPercent, social);
      assert.equal(r.rmtCents, rmt);
      assert.equal(r.amountCents, total);
    });
  }
});

test('area precision is retained; taxes round per revenue code', () => {
  const r = run({ area: '400.01' });
  assert.equal(r.equivalentArea, 356.0089);
  assert.equal(r.costCents, 71201780);
  assert.equal(r.amountCents, 4716407);
  // One final rounding of RMT×36.8% would incorrectly produce 4716406 cents.
  assert.notEqual(r.amountCents, Math.round(r.rmtCents * 0.368));
});

test('complementary areas: reduced cost but unreduced social-bracket area', async t => {
  const fixtures = [
    ['90', '20', '0', 110, 40, 90.1, 1441600, 530509],
    ['90', '0', '20', 110, 40, 85.1, 1361600, 501069],
    ['100', '0', '100', 200, 40, 114, 1824000, 671232],
    ['100', '0', '100.01', 200.01, 55, 114.0025, 2508055, 922964],
  ];
  for (const [area, covered, uncovered, gross, social, eq, rmt, total] of fixtures) {
    await t.test(`${area}+${covered} covered+${uncovered} uncovered`, () => {
      const r = run({ area, covered, uncovered });
      assert.equal(r.totalArea, gross);
      assert.equal(r.socialPercent, social);
      assert.equal(r.equivalentArea, eq);
      assert.equal(r.rmtCents, rmt);
      assert.equal(r.amountCents, total);
    });
  }
});

test('equivalence brackets depend on main area only, per destination', () => {
  const withComplement = run({ area: '1000', uncovered: '1' });
  assert.equal(withComplement.equivalence, 89);
  assert.equal(withComplement.equivalentArea, 890.25);
  assert.equal(withComplement.amountCents, 11794032);
  const cases = [
    ['casa', '1000', 89], ['casa', '1000.01', 85],
    ['multifamiliar', '1000', 90], ['multifamiliar', '1000.01', 86],
    ['comercial', '3000', 86], ['comercial', '3000.01', 83],
    ['galpao', '100', 95], ['galpao', '3000.01', 95],
  ];
  for (const [destination, area, expected] of cases) {
    assert.equal(run({ destination, area }).equivalence, expected, `${destination}:${area}`);
  }
  assert.equal(run({ area: '1000' }).amountCents, 11790720);
  assert.equal(run({ area: '1000.01' }).amountCents, 11260913);
});

test('category and material reductions affect remuneration, not tax rates', () => {
  assert.equal(run({ category: 'reforma' }).rmtCents, 747600);
  assert.equal(run({ category: 'demolicao' }).rmtCents, 213600);
  assert.equal(run({ structure: 'mista' }).rmtCents, 1602000);
  assert.equal(run({ category: 'acrescimo', area: '50' }).amountCents, 131008);
  assert.equal(run({ category: 'acrescimo' }).amountCents, 786048);
});

test('employee remuneration deducts from RMT; excess creates no refund', () => {
  const r = run({ remuneration: '5.000,00' });
  assert.equal(r.rmtCents, 2136000);
  assert.equal(r.baseCents, 1636000);
  assert.equal(r.amountCents, 602048);
  for (const remuneration of ['21.360,00', '30.000,00']) {
    const zero = run({ remuneration });
    assert.equal(zero.baseCents, 0);
    assert.equal(zero.amountCents, 0);
    assert.equal(zero.appliedRemunerationCents, 2136000);
    assert.ok(zero.contributions.every(row => row.amountCents === 0));
  }
  assert.ok(run({ remuneration: '30.000,00' }).warnings.some(w => /não representa crédito/.test(w)));
});

test('adjustment eligibility is only signalled; it does not zero the residual', () => {
  assert.equal(run({ remuneration: '10.679,99' }).adjustmentPossible, false);
  const threshold = run({ remuneration: '10.680,00' });
  assert.equal(threshold.adjustmentPossible, true);
  assert.equal(threshold.amountCents, 393024);
  assert.equal(run({ person: 'pj', accounting: 'indirect', taxRegime: 'standard', remuneration: '30.000' }).adjustmentPossible, false);
});

test('PJ Simples keeps patronal, segurados and GILRAT, excluding third parties', () => {
  const r = run({ person: 'pj', accounting: 'indirect', taxRegime: 'simples', payrollRelief: 'no' });
  assert.equal(r.kind, 'calculation');
  assert.equal(r.totalRate, 31);
  assert.equal(r.rmtCents, 5340000);
  assert.equal(r.amountCents, 1655400);
  assert.deepEqual(amounts(r), { '1138-31': 1068000, '1082-31': 427200, '1646-31': 160200 });
});

test('PJ regular accounting returns guidance and no numeric zero estimate', () => {
  const r = simulate({ person: 'pj', accounting: 'regular' }, AS_OF);
  assert.equal(r.kind, 'regular-accounting');
  assert.equal(r.amountCents, null);
  assert.equal(r.rmtCents, undefined);
  assert.match(r.explanation, /não significa.*INSS.*zero/i);
});

test('unsupported and unconfirmed cases produce review, not generic tax figures', () => {
  const cases = [
    { person: 'pj', accounting: 'indirect', taxRegime: 'unknown' },
    { person: 'pj', accounting: 'indirect', taxRegime: 'standard', payrollRelief: 'yes' },
    { person: 'pj', accounting: 'indirect', taxRegime: 'simples', payrollRelief: 'unknown' },
    { destination: 'other' }, { specialCase: true },
  ];
  for (const input of cases) {
    const r = run(input);
    assert.equal(r.kind, 'review');
    assert.equal(r.amountCents, null);
    assert.equal(r.rmtCents, undefined);
  }
  const unknownAccounting = run({ person: 'pj', accounting: 'unknown', taxRegime: 'standard' });
  assert.equal(unknownAccounting.kind, 'calculation');
  assert.ok(unknownAccounting.warnings.some(w => /contabilidade ainda não foi confirmada/.test(w)));
});

test('small house is not automatically exempt', () => {
  const r = run({ area: '70' });
  assert.equal(r.kind, 'calculation');
  assert.ok(r.amountCents > 0);
  assert.ok(r.warnings.some(w => /não garante isenção/.test(w)));
});

test('Brazilian numeric inputs parse without silently removing arbitrary text', () => {
  const accepted = [['150', 150], ['100,01', 100.01], ['100.01', 100.01],
    ['1.500', 1500], ['1.500,25', 1500.25], ['  R$ 1.234,50  ', 1234.5], ['0', 0], [150.25, 150.25]];
  for (const [raw, expected] of accepted) assert.equal(parseDecimal(raw), expected, `${raw}`);
  const rejected = ['', 'abc150', '150m²', '-1', '1e3', '1,234', '1.2345', '1,500.25',
    'Infinity', 'NaN', '150 000', null, undefined, NaN, Infinity, -1, 1.001];
  for (const raw of rejected) assert.ok(Number.isNaN(parseDecimal(raw)), `reject ${raw}`);
  assert.equal(parseDecimal('', { optional: true }), 0);
  assert.ok(Number.isNaN(parseDecimal('abc', { optional: true })));
});

test('invalid inputs never become a calculated tax amount', () => {
  const cases = [
    { person: 'empresa' }, { uf: 'ZZ' }, { destination: 'industrial' },
    { category: 'bad' }, { structure: 'bad' }, { area: '' }, { area: '0' },
    { area: '-1' }, { area: '1000000.01' }, { area: '1,001' },
    { covered: '-1' }, { uncovered: '20m2' }, { remuneration: '-1' },
    { remuneration: '1000000000000.01' }, { reference: 'official' },
    { person: 'pj', accounting: 'bad' }, { person: 'pj', taxRegime: 'bad' },
    { person: 'pj', payrollRelief: 'bad' },
  ];
  for (const input of cases) {
    const r = run(input);
    assert.equal(r.kind, 'invalid', JSON.stringify(input));
    assert.ok(r.errors.length > 0);
    assert.equal(r.amountCents, undefined);
  }
  for (const invalidBase of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => calculateContributions(invalidBase), RangeError);
  }
});

test('demo VAU is explicitly fictional and not a hidden UF-specific estimate', () => {
  const sp = run({ uf: 'SP' });
  const am = run({ uf: 'AM', vau: '9999' });
  assert.equal(sp.input.vau, 2000);
  assert.equal(am.input.vau, 2000);
  assert.equal(sp.amountCents, am.amountCents);
  assert.equal(sp.demo, true);
  assert.ok(sp.warnings.some(w => /fictício/.test(w) && /tabela oficial/.test(w)));
});

test('manual VAU requires explicit provenance confirmation and a valid past/current month', () => {
  const manual = { reference: 'manual', vau: '2.500,00', referenceMonth: '2026-12', vauConfirmed: true };
  const r = run(manual);
  assert.equal(r.kind, 'calculation');
  assert.equal(r.demo, false);
  assert.equal(r.rmtCents, 2670000);
  assert.equal(r.amountCents, 982560);
  assert.ok(r.warnings.some(w => /sem validação automática/.test(w)));
  const historical = run({ ...manual, referenceMonth: '2026-11' });
  assert.equal(historical.kind, 'calculation');
  assert.ok(historical.warnings.some(w => /cenário histórico/.test(w)));
  for (const invalid of [
    { vauConfirmed: false }, { vau: '' }, { vau: '0' }, { vau: '100000.01' },
    { referenceMonth: '' }, { referenceMonth: '2021-05' }, { referenceMonth: '2027-01' },
    { referenceMonth: '2026-13' }, { referenceMonth: '12/2026' },
  ]) {
    const result = run({ ...manual, ...invalid });
    assert.equal(result.kind, 'invalid', JSON.stringify(invalid));
    assert.ok(result.errors.length > 0);
  }
});
