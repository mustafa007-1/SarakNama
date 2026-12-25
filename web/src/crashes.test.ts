import { readFileSync } from 'node:fs';
import { geoContains, geoDistance } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { expect, it } from 'vitest';
import type { CrashPlace, Shapes } from './data';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'));
const { places, checked } = read('crashes.json') as { places: CrashPlace[]; checked: string };
const map = read('map.json') as Topology;
const land = (['provinces', 'districts'] as const).flatMap((k) => (feature(map, map.objects[k] as GeometryCollection<{ id: string }>) as Shapes).features).filter((f) => f.properties.id !== 'Disputed territory');

it('puts every pin inside Pakistan', () => {
  // geoContains wants rings the other way round for shapes that d3 reads as "everything but"
  const inside = (at: [number, number]) => land.some((f) => geoContains(f, at)) || land.some((f) => geoContains({ ...f, geometry: { ...f.geometry, coordinates: JSON.parse(JSON.stringify(f.geometry.coordinates), (_, v) => (Array.isArray(v) && Array.isArray(v[0]) && typeof v[0][0] === 'number' ? v.reverse() : v)) } } as typeof f, at));
  expect(places.filter((p) => !inside(p.at)).map((p) => p.id)).toEqual([]);
});

it('has a name in both languages, a date, a toll of ten or more and a report for every crash', () => {
  expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
  for (const p of places) {
    expect(p.en && p.ur, p.id).toBeTruthy();
    expect(p.crashes.map((c) => c.date), p.id).toEqual(p.crashes.map((c) => c.date).sort().reverse());
    for (const c of p.crashes) {
      expect(c.date, p.id).toMatch(/^20\d\d-\d\d-\d\d$/);
      expect(c.date <= checked, p.id).toBe(true);
      expect(c.killed, p.id).toBeGreaterThanOrEqual(10);
      expect(new URL(c.source).protocol, p.id).toBe('https:');
    }
  }
});

it('keeps pins far enough apart to tap once zoomed in', () => {
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) expect(geoDistance(a.at, b.at) * 6371, `${a.id} and ${b.id}`).toBeGreaterThan(8);
});
