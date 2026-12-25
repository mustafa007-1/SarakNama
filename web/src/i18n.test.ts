import { expect, it } from 'vitest';
import { both, hourName, type Key } from './i18n';

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

it('has every sentence in both languages, with the same gaps to fill', () => {
  expect(Object.keys(both.ur).sort()).toEqual(Object.keys(both.en).sort());
  for (const k of Object.keys(both.en) as Key[]) expect(holes(both.ur[k]), k).toBe(holes(both.en[k]));
});

it('names the hours correctly', () => {
  expect([0, 9, 12, 23].map((h) => hourName(h, 'en'))).toEqual(['12 am', '9 am', '12 pm', '11 pm']);
});
