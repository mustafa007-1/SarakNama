import { type Crash, isNight, toInputs, type Vehicle, VEHICLES } from './features';

/** Chance of a minor injury, a serious injury and death. They add up to 1. */
export type Chances = [minor: number, serious: number, died: number];
type Tree = number | [input: number, ifNot: Tree, ifSet: Tree];

export interface ModelFile {
  features: string[];
  /** How many people the records hold, and how many of them died */
  people: number;
  died: number;
  plain: { intercept: number[]; weights: number[][] };
  boosted: { base: number[]; trees: Tree[] };
  /** "vehicle bits - night" to [people, serious, died] */
  alike: Record<string, [number, number, number]>;
}

function softmax(z: number[]): Chances {
  const top = Math.max(...z);
  const e = z.map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum) as Chances;
}

/** Logistic regression: every input adds or takes away a fixed amount. */
export function plain(m: ModelFile, c: Crash): Chances {
  const x = toInputs(c);
  return softmax(m.plain.intercept.map((b, k) => x.reduce((sum, v, i) => sum + v * m.plain.weights[k][i], b)));
}

/** Boosted trees: many small yes/no questions, added up. The trees take turns: minor, serious, died. */
export function boosted(m: ModelFile, c: Crash): Chances {
  const x = toInputs(c);
  const z = [...m.boosted.base];
  m.boosted.trees.forEach((tree, i) => {
    let node = tree;
    while (typeof node !== 'number') node = x[node[0]] ? node[2] : node[1];
    z[i % 3] += node;
  });
  return softmax(z);
}

export interface Estimate {
  both: Chances;
  plain: Chances;
  boosted: Chances;
}

export function estimate(m: ModelFile, c: Crash): Estimate {
  const a = plain(m, c);
  const b = boosted(m, c);
  return { plain: a, boosted: b, both: a.map((v, i) => (v + b[i]) / 2) as Chances };
}

/** People in the records whose crash had exactly these vehicles, by day or by night. */
export function alike(m: ModelFile, c: Crash) {
  const bits = VEHICLES.reduce((sum, v, i) => sum + ((c.vehicles[v] ?? 0) > 0 ? 2 ** i : 0), 0);
  const found = m.alike[`${bits}-${isNight(c.hour) ? 1 : 0}`];
  return found ? { people: found[0], serious: found[1], died: found[2] } : null;
}

/** Whole numbers out of 1,000 that still add up to 1,000. */
export function perThousand(p: Chances): Chances {
  const raw = p.map((v) => v * 1000);
  const out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
  const missing = 1000 - out.reduce((a, b) => a + b, 0);
  for (let i = 0; i < missing; i++) out[order[i][1]]++;
  return out as Chances;
}

export interface Change {
  key: string;
  vehicle?: Vehicle;
  crash: Crash;
  died: number;
  serious: number;
}

/** The same crash with one thing different. Sorted by how far the chance of death moves. */
export function changes(m: ModelFile, c: Crash, limit = 5): Change[] {
  const now = estimate(m, c).both;
  const options: Omit<Change, 'died' | 'serious'>[] = [];
  const present = VEHICLES.filter((v) => (c.vehicles[v] ?? 0) > 0);
  for (const v of present) {
    if (present.length > 1) options.push({ key: 'without', vehicle: v, crash: { ...c, vehicles: { ...c.vehicles, [v]: 0 } } });
  }
  // Most crashes have two vehicles, so a truck takes the place of the second one instead of making it three.
  const second = present.length > 1 ? present.filter((v) => v !== 'motorbike')[0] : undefined;
  for (const v of ['truck', 'bus'] as const) {
    if (present.includes(v)) continue;
    if (second) options.push({ key: v === 'truck' ? 'truckFor' : 'busFor', vehicle: second, crash: { ...c, vehicles: { ...c.vehicles, [second]: 0, [v]: 1 } } });
    else options.push({ key: 'with', vehicle: v, crash: { ...c, vehicles: { ...c.vehicles, [v]: 1 } } });
  }
  options.push(isNight(c.hour) ? { key: 'byDay', crash: { ...c, hour: 13 } } : { key: 'byNight', crash: { ...c, hour: 1 } });
  if (c.age !== '50p') options.push({ key: 'older', crash: { ...c, age: '50p' } });
  if (c.age !== '20s') options.push({ key: 'younger', crash: { ...c, age: '20s' } });
  options.push(c.weather === 'rainy' ? { key: 'dry', crash: { ...c, weather: 'sunny' } } : { key: 'rain', crash: { ...c, weather: 'rainy' } });
  return options
    .map((o) => {
      const p = estimate(m, o.crash).both;
      return { ...o, died: p[2], serious: p[1] };
    })
    .sort((a, b) => Math.abs(Math.log(b.died / now[2])) - Math.abs(Math.log(a.died / now[2])))
    .slice(0, limit);
}
