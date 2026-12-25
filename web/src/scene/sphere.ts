import type { Position } from 'geojson';
import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2, Vector3 } from 'three';

const RAD = Math.PI / 180;

/** A place on the globe. Radius 1 is sea level. */
export const point = (lon: number, lat: number, r = 1, to = new Vector3()) =>
  to.set(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)).multiplyScalar(r);

type LonLat = [number, number];

/** Splits triangles until every side is short enough to follow the curve of the globe. */
function split(a: LonLat, b: LonLat, c: LonLat, most: number, out: LonLat[]) {
  const far = (p: LonLat, q: LonLat) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
  const [ab, bc, ca] = [far(a, b), far(b, c), far(c, a)];
  const top = Math.max(ab, bc, ca);
  if (top <= most) return void out.push(a, b, c);
  const mid = (p: LonLat, q: LonLat): LonLat => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  if (top === ab) { const m = mid(a, b); split(a, m, c, most, out); split(m, b, c, most, out); }
  else if (top === bc) { const m = mid(b, c); split(a, b, m, most, out); split(a, m, c, most, out); }
  else { const m = mid(c, a); split(a, b, m, most, out); split(m, b, c, most, out); }
}

/**
 * A raised piece of the globe made from map outlines: a curved top and, if `low` is given, walls down to it.
 * With `high`, a second position is stored so that the piece can grow (morph target 0).
 */
export function raised(polygons: Position[][][], top: number, { low, high, most = 2 }: { low?: number; high?: number; most?: number } = {}) {
  const at: number[] = [];
  const up: number[] = [];
  const grown: number[] = [];
  const v = new Vector3();
  const push = (p: LonLat, r: number, normal: Vector3, big: number) => {
    point(p[0], p[1], r, v);
    at.push(v.x, v.y, v.z);
    up.push(normal.x, normal.y, normal.z);
    point(p[0], p[1], big, v);
    grown.push(v.x, v.y, v.z);
  };
  const n = new Vector3();
  const sides: [LonLat, LonLat][] = [];
  for (const rings of polygons) {
    const loops = rings.map((ring) => {
      const open = ring.slice(0, -1).map((p) => new Vector2(p[0], p[1]));
      return open;
    });
    if (loops[0].length < 3) continue;
    if (ShapeUtils.isClockWise(loops[0])) loops[0].reverse();
    loops.slice(1).forEach((h) => ShapeUtils.isClockWise(h) || h.reverse());
    const all = loops.flat();
    const tris: LonLat[] = [];
    const xy = (i: number): LonLat => [all[i].x, all[i].y];
    for (const [a, b, c] of ShapeUtils.triangulateShape(loops[0], loops.slice(1))) split(xy(a), xy(b), xy(c), most, tris);
    for (const p of tris) push(p, top, point(p[0], p[1], 1, n), high ?? top);
    if (low !== undefined) for (const loop of loops) loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; sides.push([[p.x, p.y], [q.x, q.y]]); });
  }
  const faces = at.length / 3;
  if (low !== undefined) {
    const [a, b] = [new Vector3(), new Vector3()];
    for (const [p, q] of sides) {
      point(p[0], p[1], 1, a);
      point(q[0], q[1], 1, b);
      n.subVectors(b, a).cross(a).normalize();
      const h = high ?? top;
      push(p, low, n, low); push(q, low, n, low); push(q, top, n, h);
      push(p, low, n, low); push(q, top, n, h); push(p, top, n, h);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new Float32BufferAttribute(up, 3));
  if (high !== undefined) g.morphAttributes.position = [new Float32BufferAttribute(grown, 3)];
  g.addGroup(0, faces, 0);
  if (low !== undefined) g.addGroup(faces, at.length / 3 - faces, 1);
  return g;
}

/** The outline itself, as pairs of points. */
export function outline(polygons: Position[][][], r: number) {
  const at: number[] = [];
  const v = new Vector3();
  for (const ring of polygons.flat()) for (let i = 1; i < ring.length; i++) for (const p of [ring[i - 1], ring[i]]) { point(p[0], p[1], r, v); at.push(v.x, v.y, v.z); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  return g;
}
