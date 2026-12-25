/** The website's copy of ml/features.py. model.test.ts checks that both give the same answers. */

export const VEHICLES = ['motorbike', 'car', 'rickshaw', 'van', 'bus', 'truck', 'tractor', 'bicycle', 'cart', 'train', 'other'] as const;
export const AGES = ['u20', '20s', '30s', '40s', '50p'] as const;
export const WEATHERS = ['sunny', 'overcast', 'rainy'] as const;
export const CAUSES = ['speed', 'careless', 'uturn', 'wrongturn', 'tyre', 'wheelie', 'other'] as const;

export type Vehicle = (typeof VEHICLES)[number];
export type Age = (typeof AGES)[number];
export type Weather = (typeof WEATHERS)[number];
export type Cause = (typeof CAUSES)[number];

export interface Crash {
  /** 0 to 23 */
  hour: number;
  /** 0 is Monday */
  weekday: number;
  /** 1 to 12 */
  month: number;
  weather: Weather;
  age: Age;
  female: boolean;
  cause: Cause;
  /** How many people the ambulance attended */
  people: number;
  vehicles: Partial<Record<Vehicle, number>>;
}

export const isNight = (hour: number) => hour < 6 || hour >= 18;
const season = (month: number) => Math.floor((month % 12) / 3);
const flag = (on: boolean) => (on ? 1 : 0);

export function toInputs(c: Crash): number[] {
  const has = (v: Vehicle) => (c.vehicles[v] ?? 0) > 0;
  const heavy = has('truck') || has('bus') || has('tractor');
  const block = Math.floor(c.hour / 3);
  return [
    ...Array.from({ length: 8 }, (_, i) => flag(block === i)),
    flag(c.weekday >= 5),
    ...Array.from({ length: 4 }, (_, i) => flag(season(c.month) === i)),
    ...WEATHERS.map((w) => flag(c.weather === w)),
    ...AGES.map((a) => flag(c.age === a)),
    flag(c.female),
    ...CAUSES.map((k) => flag(c.cause === k)),
    flag(c.people === 2),
    flag(c.people >= 3),
    ...VEHICLES.map((v) => flag(has(v))),
    flag((c.vehicles.motorbike ?? 0) >= 2),
    flag(has('motorbike') && heavy),
    flag(heavy && isNight(c.hour)),
  ];
}
