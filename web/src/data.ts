import { useCallback, useEffect, useState } from 'react';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { Topology } from 'topojson-specification';
import type { ModelFile } from './model/predict';

export interface Group {
  n: number;
  /** null when the group is too small to publish */
  serious: number | null;
  died: number | null;
}
export interface Segment extends Group {
  emergencies: number;
  hour: Group[];
  weekday: Group[];
  month: Group[];
  age: Group[];
  cause: Group[];
  weather: Group[];
  vehicle: Group[];
  response: { median: number; within7: number };
  grid: number[][];
}
export interface Patterns {
  from: string;
  to: string;
  vehicles: string[];
  causes: string[];
  ages: string[];
  weathers: string[];
  segments: Record<string, Segment>;
}
export interface District {
  id: string;
  people: number;
  crashes: number;
  calls: number;
  perDay: number;
  rate: number;
  share: number;
  since2004: number;
}
export interface Districts {
  from: string;
  to: string;
  days: number;
  punjab: Omit<District, 'id'>;
  districts: District[];
}
export interface National {
  rescue: { year: string; crashes: number; deaths: number; partial?: boolean }[];
  police2024: { id: string; fatal: number; nonfatal: number }[];
  yearly: { year: string; at: number; killed: number; injured: number }[];
}
export interface NewsCrash {
  date: string;
  killed: number;
  injured: number | null;
  kind: 'fall' | 'collision' | 'fire' | 'overturn' | 'water' | 'train' | null;
  source: string;
}
export interface CrashPlace {
  id: string;
  en: string;
  ur: string;
  /** longitude, latitude; the area, not the spot */
  at: [number, number];
  /** newest first */
  crashes: NewsCrash[];
}
interface Score {
  value: number;
  low: number;
  high: number;
}
export type Measure = 'auc_died' | 'auc_serious' | 'deaths_in_top_tenth' | 'log_loss';
export interface Scores {
  learn: { people: number };
  test: { people: number; from: string; to: string; serious: number; died: number };
  scores: Record<'plain' | 'trees' | 'both', Record<Measure, Score>> & { average: { log_loss: Score } };
  importance: Record<string, [died: number, serious: number]>;
  calibration: { died: { people: number; said: number; was: number }[] };
}
export type Shapes = FeatureCollection<Polygon | MultiPolygon, { id: string }>;

interface Files {
  'model.json': ModelFile;
  'patterns.json': Patterns;
  'districts.json': Districts;
  'national.json': National;
  'scores.json': Scores;
  'map.json': Topology;
  'land.json': Topology;
  'crashes.json': { checked: string; places: CrashPlace[] };
}

const kept = new Map<string, Promise<unknown>>();
function load<K extends keyof Files>(name: K): Promise<Files[K]> {
  let p = kept.get(name);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}data/${name}`).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json();
    });
    p.catch(() => kept.delete(name)); // so that "try again" asks again
    kept.set(name, p);
  }
  return p as Promise<Files[K]>;
}

export type Loaded<X> = { data: X; failed: false } | { data: null; failed: boolean; retry: () => void };

/** Several data files at once. Null until all of them have arrived. */
export function useFiles<K extends keyof Files>(...names: K[]): Loaded<{ [P in K]: Files[P] }> {
  const [data, setData] = useState<{ [P in K]: Files[P] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const key = names.join();
  useEffect(() => {
    let live = true;
    setFailed(false);
    const list = key.split(',') as K[];
    Promise.all(list.map(load)).then(
      (all) => live && setData(Object.fromEntries(list.map((n, i) => [n, all[i]])) as unknown as { [P in K]: Files[P] }),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [key, tries]);
  const retry = useCallback(() => setTries((t) => t + 1), []);
  return data ? { data, failed: false } : { data: null, failed, retry };
}
