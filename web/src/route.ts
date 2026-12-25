import { useSyncExternalStore } from 'react';
import { AGES, CAUSES, type Crash, VEHICLES, type Vehicle, WEATHERS } from './model/features';

export const PAGES = ['home', 'globe', 'check', 'brake', 'map', 'patterns', 'data'] as const;
export type Page = (typeof PAGES)[number];

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
window.addEventListener('hashchange', tell);
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

/** The tabs. The globe and the flat map belong to Home. */
export const TABS = ['home', 'check', 'brake', 'patterns', 'data'] as const;

/** The address holds the page and its choices: #/check?v=motorbike,truck&h=22 */
export function useRoute(): { page: Page; query: string } {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  return { page: (PAGES as readonly string[]).includes(path) ? (path as Page) : 'home', query };
}

/** Changes the choices without adding a step to the Back button. */
export function setQuery(page: Page, query: string) {
  history.replaceState(null, '', `#/${page}${query ? `?${query}` : ''}`);
  tell();
}

export const USUAL: Crash = { hour: 17, weekday: 1, month: 4, weather: 'sunny', age: '20s', female: false, cause: 'speed', people: 1, vehicles: { motorbike: 1, car: 1 } };
const MONTHS = [1, 4, 7, 10];

export function crashToQuery(c: Crash) {
  const v = VEHICLES.filter((k) => (c.vehicles[k] ?? 0) > 0).map((k) => (c.vehicles[k]! > 1 ? `${k}2` : k));
  return `v=${v.join(',')}&h=${c.hour}&d=${c.weekday >= 5 ? 'end' : 'week'}&m=${c.month}&w=${c.weather}&a=${c.age}&s=${c.female ? 'f' : 'm'}&c=${c.cause}&p=${Math.min(3, c.people)}`;
}

/** Anything missing or wrong in the address falls back to the usual crash. */
export function queryToCrash(query: string): Crash {
  const q = new URLSearchParams(query);
  const one = <X extends string>(key: string, list: readonly X[], other: X) => (list.includes(q.get(key) as X) ? (q.get(key) as X) : other);
  const whole = (key: string, low: number, high: number, other: number) => {
    const n = Number(q.get(key));
    return q.get(key) && Number.isInteger(n) && n >= low && n <= high ? n : other;
  };
  const vehicles: Crash['vehicles'] = {};
  for (const part of (q.get('v') ?? '').split(',')) {
    const name = part.replace(/2$/, '') as Vehicle;
    if ((VEHICLES as readonly string[]).includes(name)) vehicles[name] = part.endsWith('2') && name === 'motorbike' ? 2 : 1;
  }
  const month = whole('m', 1, 12, USUAL.month);
  return {
    hour: whole('h', 0, 23, USUAL.hour), weekday: q.get('d') === 'end' ? 5 : USUAL.weekday, month: MONTHS[Math.floor((month % 12) / 3)],
    weather: one('w', WEATHERS, USUAL.weather), age: one('a', AGES, USUAL.age), female: q.get('s') === 'f', cause: one('c', CAUSES, USUAL.cause), people: whole('p', 1, 3, USUAL.people),
    vehicles: Object.keys(vehicles).length ? vehicles : USUAL.vehicles,
  };
}

/** What the globe shows: #/globe?show=districts&at=Lahore */
export const homeQuery = ({ layer, at }: { layer: 'crashes' | 'districts'; at: string | null }) => [layer === 'districts' && 'show=districts', at && `at=${encodeURIComponent(at)}`].filter(Boolean).join('&');
export function readHome(query: string): { layer: 'crashes' | 'districts'; at: string | null } {
  const q = new URLSearchParams(query);
  return { layer: q.get('show') === 'districts' ? 'districts' : 'crashes', at: q.get('at') };
}
