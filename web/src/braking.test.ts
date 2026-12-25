import { describe, expect, it } from 'vitest';
import { at, brake, type Drive, safeSpeed } from './braking';

const d: Drive = { kmh: 72, vehicle: 'car', surface: 'dry', driver: 'alert', gap: 60 };

describe('stopping distance', () => {
  it('matches the sum done by hand: 20 m/s, 1 s, grip 0.7', () => {
    const r = brake(d);
    expect(r.thinking).toBeCloseTo(20, 6);
    expect(r.braking).toBeCloseTo(400 / (2 * 0.7 * 9.81), 6);
    expect(r.stops).toBe(true);
    expect(r.hitKmh).toBe(0);
  });
  it('hits at full speed when the gap is shorter than the reaction', () => {
    expect(brake({ ...d, gap: 15 }).hitKmh).toBeCloseTo(72, 6);
  });
  it('hits more slowly the longer it has braked', () => {
    const near = brake({ ...d, gap: 30 }).hitKmh;
    const far = brake({ ...d, gap: 45 }).hitKmh;
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
  });
  it('moves to exactly the stopping point and stays there', () => {
    expect(at(d, 60).x).toBeCloseTo(brake(d).total, 6);
    expect(at(d, 60).speed).toBeCloseTo(0, 6);
    const hit = { ...d, gap: 40 };
    let t = 0;
    while (at(hit, t).x < 40) t += 0.0005;
    expect(at(hit, t).speed * 3.6).toBeCloseTo(brake(hit).hitKmh, 0);
  });
  it('needs more road when wet, tired or heavy', () => {
    for (const worse of [{ surface: 'wet' }, { driver: 'phone' }, { vehicle: 'truck' }] as Partial<Drive>[]) {
      expect(brake({ ...d, ...worse }).total).toBeGreaterThan(brake(d).total);
      expect(safeSpeed({ ...d, ...worse })).toBeLessThan(safeSpeed(d));
    }
  });
});
