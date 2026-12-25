import { beforeAll, expect, it, vi } from 'vitest';

let r: typeof import('./route');
beforeAll(async () => {
  vi.stubGlobal('window', { addEventListener: () => {} });
  r = await import('./route');
});

it('a shared link opens the same crash', () => {
  const c = { ...r.USUAL, hour: 0, weekday: 5, month: 10, weather: 'rainy' as const, age: '50p' as const, female: true, cause: 'tyre' as const, people: 3, vehicles: { motorbike: 2, truck: 1 } };
  expect(r.queryToCrash(r.crashToQuery(c))).toEqual(c);
  expect(r.queryToCrash(r.crashToQuery(r.USUAL))).toEqual(r.USUAL);
});

it('a broken link opens the usual crash instead of failing', () => {
  for (const q of ['', 'h=99&m=x&v=rocket&w=hail&a=5&p=-1', 'h=3.5', '%%%']) expect(r.queryToCrash(q)).toEqual(r.USUAL);
});

it('a shared pin or district opens again', () => {
  expect(r.readHome(r.homeQuery({ layer: 'districts', at: 'Dera Ghazi Khan' }))).toEqual({ layer: 'districts', at: 'Dera Ghazi Khan' });
  expect(r.readHome(r.homeQuery({ layer: 'crashes', at: 'babusar' }))).toEqual({ layer: 'crashes', at: 'babusar' });
  expect(r.readHome('show=%%%')).toEqual({ layer: 'crashes', at: null });
});
