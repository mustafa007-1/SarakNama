import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Crash } from './features';
import { toInputs } from './features';
import fixtures from './fixtures.json';
import { alike, boosted, changes, estimate, type ModelFile, perThousand, plain } from './predict';

const model = JSON.parse(readFileSync('public/data/model.json', 'utf8')) as ModelFile;
const cases = fixtures as unknown as { input: Crash; plain: number[]; trees: number[] }[];

describe('the browser gives the same answers as the Python models', () => {
  it('has one input per trained feature', () => {
    expect(toInputs(cases[0].input)).toHaveLength(model.features.length);
  });
  it.each(cases.map((c, i) => [i, c] as const))('case %i', (_, c) => {
    plain(model, c.input).forEach((v, k) => expect(v).toBeCloseTo(c.plain[k], 4));
    boosted(model, c.input).forEach((v, k) => expect(v).toBeCloseTo(c.trees[k], 4));
  });
});

describe('what the page shows', () => {
  const usual: Crash = { hour: 17, weekday: 1, month: 4, weather: 'sunny', age: '20s', female: false, cause: 'speed', people: 1, vehicles: { motorbike: 1, car: 1 } };
  it('always adds up to 1,000 people', () => {
    for (const c of cases) expect(perThousand(estimate(model, c.input).both).reduce((a, b) => a + b, 0)).toBe(1000);
    expect(perThousand([1 / 3, 1 / 3, 1 / 3])).toEqual([334, 333, 333]);
  });
  it('rates a crash with a truck as deadlier, as the records do', () => {
    const truck = estimate(model, { ...usual, vehicles: { motorbike: 1, truck: 1 } }).both[2];
    expect(truck).toBeGreaterThan(estimate(model, usual).both[2] * 3);
  });
  it('finds real cases with the same vehicles', () => {
    expect(alike(model, usual)!.people).toBeGreaterThan(1000);
    expect(alike(model, { ...usual, vehicles: { train: 1, cart: 1, tractor: 1 } })).toBeNull();
  });
  it('changes exactly one thing at a time and never empties the road', () => {
    for (const o of changes(model, usual, 20)) {
      const moved = (Object.keys(usual) as (keyof Crash)[]).filter((k) => JSON.stringify(usual[k]) !== JSON.stringify(o.crash[k]));
      expect(moved).toHaveLength(1);
      expect(Object.values(o.crash.vehicles).some((n) => (n ?? 0) > 0)).toBe(true);
    }
  });
});
