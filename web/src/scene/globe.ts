import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import {
  AdditiveBlending, BackSide, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, HemisphereLight, InstancedMesh, LineBasicMaterial, LineDashedMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  NormalBlending, PerspectiveCamera, Quaternion, Raycaster, RingGeometry, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { CrashPlace, District, Shapes } from '../data';
import { calm, landing, rubber, Spring } from '../spring';
import { outline, point, raised } from './sphere';

export type Layer = 'crashes' | 'districts';
export interface Insets { top: number; right: number; bottom: number; left: number }
interface Setup {
  land: Topology;
  map: Topology;
  places: CrashPlace[];
  districts: District[];
  onPick: (id: string | null) => void;
  /** Held for half a second, or clicked with the right button. */
  onHold: (id: string, x: number, y: number) => void;
  onAway: (away: boolean) => void;
  /** The page scrolls and moves the globe. A finger may only spin it sideways, so that it never traps the page. */
  story?: boolean;
}
/** One picture in the story. */
export interface Shot { lon: number; lat: number; d: number; pins: number; rise: number; insets: Insets }

const LOOK = {
  light: { sea: '#c9dde8', land: '#f3f2ec', top: '#8cc7ab', side: '#4f9878', line: '#eef8f2', other: '#dfe5dc', dash: '#8b9a92', pin: '#d8232f', stem: '#8f1820', halo: '#ffffff', haloA: 0.9, steps: ['#d3e8de', '#a3d0bc', '#63af90', '#1f8465', '#00523b'], sky: 2.5, ground: '#b9c6cc', sun: 1.25 },
  dark: { sea: '#0c1b26', land: '#22303a', top: '#2c7a5f', side: '#154534', line: '#0f3a2c', other: '#2f3d42', dash: '#7d8e88', pin: '#ff5b52', stem: '#c23a35', halo: '#37708f', haloA: 0.5, steps: ['#23443a', '#2b6552', '#35896d', '#5db594', '#a6e3c8'], sky: 2.1, ground: '#0a1218', sun: 1.5 },
};
const RAD = Math.PI / 180;
const FOV = 34;
const NEAREST = 0.14;
const FARTHEST = 3.3;
const FLOOR = 1.006;
const TALLEST = 0.036;
const CENTRE = { lon: 69.6, lat: 30.1 };
const rings = (f: Feature<Polygon | MultiPolygon>): Position[][][] => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
const between = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export type Globe = ReturnType<typeof createGlobe>;

export function createGlobe(canvas: HTMLCanvasElement, labels: HTMLElement, { land, map, places, districts, onPick, onHold, onAway, story }: Setup) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  const sharp = Math.min(devicePixelRatio, 2);
  let ratio = sharp; // while it moves
  let ratioNow = sharp;
  let slow = 0;
  renderer.setPixelRatio(sharp);
  /** Slower devices draw fewer pixels while the globe moves, and a sharp picture as soon as it rests. */
  const resolution = (want: number) => {
    if (want === ratioNow) return;
    ratioNow = want;
    renderer.setPixelRatio(want);
    renderer.setSize(size.w, size.h, false);
  };
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.01, 12);
  const lamp = new DirectionalLight('#ffffff', 1);
  const sky = new HemisphereLight('#ffffff', '#ffffff', 1);
  scene.add(camera, sky);
  camera.add(lamp);
  lamp.position.set(-1.4, 1.6, 1);
  scene.add(lamp.target);

  // ---- the Earth
  const paint = { sea: new MeshLambertMaterial(), land: new MeshLambertMaterial(), top: new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), side: new MeshLambertMaterial(), other: new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), line: new LineBasicMaterial(), thin: new LineBasicMaterial({ transparent: true }), dash: new LineDashedMaterial({ dashSize: 0.006, gapSize: 0.005 }) };
  const sea = new Mesh(new SphereGeometry(1, 112, 72), paint.sea);
  const shores = feature(land, land.objects[Object.keys(land.objects)[0]] as GeometryCollection) as unknown as { features: Feature<Polygon | MultiPolygon>[] };
  scene.add(sea, new Mesh(raised(shores.features.filter((f) => f.geometry).flatMap(rings), 1.0022, { most: 4 }), paint.land));

  const haze = new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false,
    uniforms: { tint: { value: new Color() }, strength: { value: 1 } },
    vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.0); p = q.xyz; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform vec3 tint; uniform float strength; varying vec3 n; varying vec3 p; void main(){ float f = clamp(dot(normalize(n), normalize(p)), 0.0, 1.0); gl_FragColor = vec4(tint, strength * pow(smoothstep(0.0, 0.52, f), 2.2)); }',
  });
  const air = new Mesh(new SphereGeometry(1.14, 72, 40), haze);
  scene.add(air);

  // ---- Pakistan
  const layer = (name: string) => (feature(map, map.objects[name] as GeometryCollection<{ id: string }>) as Shapes).features;
  for (const f of layer('provinces')) {
    if (f.properties.id === 'Disputed territory') {
      const edge = new LineSegments(outline(rings(f), 1.0045), paint.dash);
      edge.computeLineDistances();
      scene.add(new Mesh(raised(rings(f), 1.0036, { low: 1, most: 1 }), [paint.other, paint.other]), edge);
    } else {
      if (f.properties.id !== 'Punjab') scene.add(new Mesh(raised(rings(f), FLOOR, { low: 1, most: 1 }), [paint.top, paint.side]));
      scene.add(new LineSegments(outline(rings(f), FLOOR + 0.0003), paint.line));
    }
  }
  const most = Math.max(...districts.map((d) => d.rate));
  const sorted = districts.map((d) => d.rate).sort((a, b) => a - b);
  const breaks = [1, 2, 3, 4].map((i) => sorted[Math.floor((sorted.length * i) / 5)]);
  const blocks = layer('districts').map((f) => {
    const d = districts.find((k) => k.id === f.properties.id)!;
    const top = new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const side = new MeshLambertMaterial();
    const mesh = new Mesh(raised(rings(f), FLOOR, { low: 1, high: FLOOR + TALLEST, most: 1 }), [top, side]);
    mesh.frustumCulled = false;
    const edge = new LineSegments(outline(rings(f), 1), paint.thin);
    edge.frustumCulled = false;
    scene.add(mesh, edge);
    const box = rings(f).flat(2).reduce<[number, number, number, number]>((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);
    return { id: f.properties.id, tall: d.rate / most, step: breaks.filter((b) => d.rate >= b).length, top, side, mesh, edge, at: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] as [number, number] };
  });

  // ---- pins
  const pins = places.map((p) => {
    const killed = p.crashes.reduce((s, c) => s + c.killed, 0);
    return { id: p.id, at: p.at, ground: point(p.at[0], p.at[1], FLOOR), up: point(p.at[0], p.at[1]), tall: 0.009 + 0.0036 * Math.sqrt(killed), wide: 1 + 0.22 * (p.crashes.length - 1), head: new Vector3(), pop: new Spring(0, 0.4, 0.72) };
  });
  const headPaint = new MeshLambertMaterial();
  const stemPaint = new MeshBasicMaterial();
  const heads = new InstancedMesh(new SphereGeometry(1, 18, 12), headPaint, pins.length);
  const stems = new InstancedMesh(new CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), stemPaint, pins.length);
  for (const m of [heads, stems]) { m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(m); }
  const ringPaint = new MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false });
  const ring = new Mesh(new RingGeometry(0.72, 1, 48), ringPaint);
  ring.visible = false;
  scene.add(ring);

  // ---- state
  const now = { lon: new Spring(20, 0.5), lat: new Spring(12, 0.5), zoom: new Spring(Math.log(3.1), 0.5), x: new Spring(0, 0.45), y: new Spring(0, 0.45), rise: new Spring(0, 0.6, 0.86), show: new Spring(0, 0.5) };
  let look = LOOK.light;
  let mode: Layer = 'crashes';
  let chosen: string | null = null;
  let size = { w: 1, h: 1 };
  let free: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let atHome = !story;
  let base = CENTRE.lon as number; // where the story looks, before a finger spins it
  let spin = 0;
  let texts: { el: HTMLElement; at: Vector3; far: number; low: boolean; w: number; h: number }[] = [];
  const tag = document.createElement('span');
  tag.className = 'globe-tag';
  labels.append(tag);

  let frame = 0;
  let before = 0;
  let gone = false;
  const wake = () => {
    if (!frame && !gone) { before = 0; frame = requestAnimationFrame(tick); }
  };
  function tick(ms: number) {
    frame = 0;
    const dt = before ? (ms - before) / 1000 : 1 / 60;
    let busy = false;
    for (const s of Object.values(now)) busy = s.step(calm() ? 1e3 : dt) || busy;
    if (calm()) for (const s of Object.values(now)) s.jump(s.target);
    for (const p of pins) {
      p.pop.target = p.id === chosen ? 1 : 0;
      if (calm()) p.pop.jump(p.pop.target);
      busy = p.pop.step(dt, 1e-3) || busy;
    }
    if (before && dt < 0.25) {
      slow = Math.min(12, Math.max(-60, slow + (dt > 0.024 ? 1 : -0.5)));
      if (slow >= 12 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.78); slow = 0; }
    }
    resolution(busy ? ratio : sharp);
    draw();
    if (busy && !gone) { before = ms; frame = requestAnimationFrame(tick); }
  }

  const eye = new Vector3();
  const [n, north, m4, turn, scale, flat, spot] = [new Vector3(), new Vector3(), new Matrix4(), new Quaternion(), new Vector3(), new Vector3(0, 0, 1), new Vector3()];
  const Y = new Vector3(0, 1, 0);
  const distance = () => Math.exp(now.zoom.value);
  const tiltAt = (d: number) => 40 * RAD * (1 - between(1.35, 2.7, d));
  const perPixel = (d: number) => (2 * d * Math.tan((FOV * RAD) / 2)) / size.h;

  function aim() {
    const d = distance();
    const t = tiltAt(d);
    point(now.lon.value, now.lat.value, 1, n);
    north.set(0, 1, 0).addScaledVector(n, -n.y).normalize();
    camera.position.copy(n).addScaledVector(n, d * Math.cos(t)).addScaledVector(north, -d * Math.sin(t));
    camera.up.copy(north);
    camera.lookAt(n);
    camera.near = Math.max(0.01, d * 0.25);
    camera.aspect = size.w / size.h;
    camera.setViewOffset(size.w, size.h, -now.x.value, -now.y.value, size.w, size.h);
    camera.updateMatrixWorld();
    camera.getWorldPosition(eye);
  }

  const onScreen = (p: Vector3) => {
    spot.copy(p).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h, seen: p.dot(eye) > 0.995 };
  };

  function draw() {
    aim();
    const d = distance();
    const px = perPixel(d);
    const grown = now.show.value * (1 - between(2.0, 2.9, d));
    const lift = Math.min(1.15, Math.max(0.24, d * 0.95));
    pins.forEach((p, i) => {
      const s = Math.max(0, grown);
      const h = p.tall * lift * s * (1 + 0.25 * p.pop.value);
      p.head.copy(p.ground).addScaledVector(p.up, h);
      turn.setFromUnitVectors(Y, p.up);
      const r = 5.4 * Math.min(1.25, 0.72 + size.w / 1800) * px * p.wide * s * (1 + 0.55 * p.pop.value);
      heads.setMatrixAt(i, m4.compose(p.head, turn, scale.setScalar(Math.max(r, 1e-6))));
      const w = Math.max(0.95 * px * s, 1e-6);
      stems.setMatrixAt(i, m4.compose(p.ground, turn, scale.set(w, Math.max(h, 1e-6), w)));
    });
    heads.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
    heads.visible = stems.visible = grown > 0.01;

    const rise = now.rise.value;
    const base = new Color(look.top);
    const wall = new Color(look.side);
    for (const b of blocks) {
      const on = b.id === chosen && mode === 'districts';
      const h = Math.max(0, rise * b.tall);
      b.mesh.morphTargetInfluences![0] = h;
      b.edge.scale.setScalar(FLOOR + 0.0003 + TALLEST * h);
      const c = new Color(on ? '#f5b81a' : look.steps[b.step]);
      const k = Math.min(1, Math.max(0, rise));
      b.top.color.copy(base).lerp(c, k);
      b.side.color.copy(wall).lerp(c.clone().multiplyScalar(0.6), k);
      b.side.emissive.copy(b.side.color).multiplyScalar(0.4 * k);
    }
    paint.thin.opacity = 0.25 + 0.75 * Math.min(1, Math.max(0, rise));

    const pin = mode === 'crashes' ? pins.find((p) => p.id === chosen) : undefined;
    ring.visible = !!pin;
    if (pin) {
      ring.position.copy(pin.ground).addScaledVector(pin.up, 0.0006);
      ring.quaternion.setFromUnitVectors(flat, pin.up);
      ring.scale.setScalar(Math.max(1e-6, 15 * px * pin.pop.value));
    }
    renderer.render(scene, camera);

    const block = mode === 'districts' ? blocks.find((b) => b.id === chosen) : undefined;
    const over = pin ? onScreen(pin.head) : block ? onScreen(point(block.at[0], block.at[1], FLOOR + TALLEST * rise * block.tall)) : null;
    tag.style.opacity = over?.seen ? '1' : '0';
    if (over) tag.style.transform = `translate(${over.x.toFixed(1)}px, ${(over.y - (pin ? 16 : 6)).toFixed(1)}px) translate(-50%, -100%)`;

    // the more important towns come first, and a name gives way where another already stands
    const taken: [number, number, number, number][] = over ? [[over.x - 60, over.y - 52, over.x + 60, over.y + 4]] : [];
    for (const t of texts) {
      const s = onScreen(t.at);
      const area: [number, number, number, number] = [s.x - t.w / 2 - 4, s.y + 2, s.x + t.w / 2 + 4, s.y + t.h + 4];
      const show = s.seen && d < t.far && area[0] > free.left + 4 && area[2] < size.w - free.right - 4 && !(t.low && rise > 0.4) && !taken.some((k) => k[0] < area[2] && k[2] > area[0] && k[1] < area[3] && k[3] > area[1]);
      if (show) taken.push(area);
      t.el.style.opacity = show ? '1' : '0';
      t.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, 4px)`;
    }
  }

  // ---- where to look
  const room = () => ({ w: Math.max(80, size.w - free.left - free.right), h: Math.max(80, size.h - free.top - free.bottom) });
  /** Far enough for the whole country to fit between the header and the sheet. */
  const fit = () => {
    const { w, h } = room();
    return Math.min(2.1, Math.max(0.62, Math.max((0.3 * size.h) / w, (0.225 * size.h) / h) / (2 * Math.tan((FOV * RAD) / 2))));
  };
  const away = (is: boolean) => {
    if (is === !atHome) return;
    atHome = !is;
    onAway(is);
  };
  const settle = (response = 0.5) => {
    for (const s of [now.lon, now.lat, now.zoom]) s.tune(response);
  };
  function home(response = 0.7) {
    settle(response);
    // the shorter way round
    now.lon.value = ((now.lon.value - CENTRE.lon + 540) % 360) + CENTRE.lon - 180;
    now.lon.target = CENTRE.lon;
    now.lat.target = CENTRE.lat;
    now.zoom.target = Math.log(fit());
    away(false);
    wake();
  }
  function goTo(at: [number, number], near: number) {
    settle(0.62);
    now.lon.value = ((now.lon.value - at[0] + 540) % 360) + at[0] - 180;
    [now.lon.target, now.lat.target] = at;
    now.zoom.target = Math.log(Math.min(fit() * 0.72, Math.max(near, distance() < near ? distance() : near)));
    away(true);
    wake();
  }

  // ---- fingers, mouse and keys
  const ray = new Raycaster();
  const mouse = new Vector2();
  const cast = (x: number, y: number) => {
    aim();
    ray.setFromCamera(mouse.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
  };
  const under = (x: number, y: number): [number, number] | null => {
    cast(x, y);
    const o = ray.ray.origin;
    const b = o.dot(ray.ray.direction);
    const c = b * b - o.lengthSq() + 1;
    if (c < 0) return null;
    spot.copy(o).addScaledVector(ray.ray.direction, -b - Math.sqrt(c));
    return [Math.atan2(spot.x, spot.z) / RAD, Math.asin(Math.max(-1, Math.min(1, spot.y))) / RAD];
  };
  function find(x: number, y: number, reach: number): string | null {
    aim();
    if (mode === 'crashes') {
      let best: string | null = null;
      let near = reach;
      for (const p of pins) {
        const s = onScreen(p.head);
        const g = onScreen(p.ground);
        if (!s.seen) continue;
        const far = Math.min(Math.hypot(s.x - x, s.y - y), Math.hypot(g.x - x, g.y - y) + 6);
        if (far < near) { near = far; best = p.id; }
      }
      return best;
    }
    cast(x, y);
    const hit = ray.intersectObjects(blocks.map((b) => b.mesh), false)[0];
    return hit ? blocks.find((b) => b.mesh === hit.object)!.id : null;
  }
  const clampLat = (v: number) => Math.min(78, Math.max(-62, v));
  const pan = (dx: number, dy: number) => {
    const d = distance();
    const deg = perPixel(d) / RAD;
    now.lon.jump(now.lon.value - (dx * deg) / Math.max(0.35, Math.cos(now.lat.value * RAD)));
    now.lat.jump(clampLat(now.lat.value + (dy * deg) / Math.cos(tiltAt(d))));
  };
  const zoomTo = (want: number, about: [number, number] | null, instant: boolean) => {
    const d = distance();
    const [low, high] = [Math.log(NEAREST), Math.log(FARTHEST)];
    const z = Math.log(want);
    const next = z < low ? low + rubber(z - low, 0.5) : z > high ? high + rubber(z - high, 0.3) : z;
    if (about && want < d) {
      const k = 1 - Math.exp(next) / d;
      const lon = now.lon.value + (((about[0] - now.lon.value + 540) % 360) - 180) * k;
      const lat = clampLat(now.lat.value + (about[1] - now.lat.value) * k);
      if (instant) { now.lon.jump(lon); now.lat.jump(lat); } else { now.lon.target = lon; now.lat.target = lat; }
    }
    if (instant) now.zoom.jump(next); else now.zoom.target = Math.min(high, Math.max(low, z));
  };

  const down = new Map<number, { x: number; y: number }>();
  let from = { x: 0, y: 0, d: 1, gap: 0, t: 0 };
  let speed = { x: 0, y: 0, t: 0 };
  let moved = false;
  let second = false;
  let last = { x: 0, y: 0, t: -1e9 };
  let holding = 0;
  let held = false;
  const spotOf = (e: { clientX: number; clientY: number }) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const two = () => { const [a, b] = [...down.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const stopHold = () => { clearTimeout(holding); holding = 0; };

  const onDown = (e: PointerEvent) => {
    if (e.button > 0) return;
    const p = spotOf(e);
    canvas.setPointerCapture(e.pointerId);
    down.set(e.pointerId, p);
    if (!story) for (const s of [now.lon, now.lat, now.zoom]) s.jump(s.value); // caught in mid-air
    stopHold();
    if (down.size === 1) {
      moved = held = false;
      second = e.timeStamp - last.t < 320 && Math.hypot(p.x - last.x, p.y - last.y) < 36;
      from = { ...p, d: distance(), gap: 0, t: e.timeStamp };
      speed = { x: 0, y: 0, t: e.timeStamp };
      const id = second || story ? null : find(p.x, p.y, 26);
      if (id && e.pointerType !== 'mouse') holding = window.setTimeout(() => { held = true; onHold(id, p.x, p.y); }, 480);
    } else if (down.size === 2 && !story) {
      moved = true;
      const m = two();
      from = { x: m.x, y: m.y, d: distance(), gap: m.gap, t: e.timeStamp };
    }
    wake();
  };
  const onMove = (e: PointerEvent) => {
    const p = spotOf(e);
    const was = down.get(e.pointerId);
    if (!was) {
      if (e.pointerType === 'mouse') canvas.style.cursor = find(p.x, p.y, 14) ? 'pointer' : 'grab';
      return;
    }
    if (held) return;
    if (!moved && Math.hypot(p.x - from.x, p.y - from.y) < 7) return;
    if (!moved) { moved = true; stopHold(); }
    down.set(e.pointerId, p);
    if (story) {
      canvas.style.cursor = 'grabbing';
      spin -= ((p.x - was.x) * perPixel(distance())) / RAD;
      now.lon.target = base + spin;
      return wake();
    }
    if (down.size === 1 && second) zoomTo(from.d * Math.exp(-(p.y - from.y) * 0.009), null, true); // tap, then slide with one thumb
    else if (down.size === 1) {
      canvas.style.cursor = 'grabbing';
      pan(p.x - was.x, p.y - was.y);
      const dt = Math.max(1, e.timeStamp - speed.t) / 1000;
      const k = Math.min(1, dt / 0.05);
      speed = { x: speed.x + ((p.x - was.x) / dt - speed.x) * k, y: speed.y + ((p.y - was.y) / dt - speed.y) * k, t: e.timeStamp };
    } else if (down.size === 2) {
      const m = two();
      zoomTo((from.d * from.gap) / m.gap, null, true);
      pan(m.x - from.x, m.y - from.y);
      [from.x, from.y] = [m.x, m.y];
    }
    away(true);
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (!down.delete(e.pointerId)) return;
    stopHold();
    canvas.style.cursor = '';
    const p = spotOf(e);
    if (down.size) { // one finger stays: carry on from there
      const [q] = down.values();
      from = { ...q, d: distance(), gap: 0, t: e.timeStamp };
      speed = { x: 0, y: 0, t: e.timeStamp };
      second = false;
      return;
    }
    if (story) {
      if (!moved && e.type === 'pointerup') { const id = find(p.x, p.y, e.pointerType === 'mouse' ? 16 : 28); if (id) onPick(id); }
      return;
    }
    now.zoom.tune(0.4);
    now.zoom.target = Math.min(Math.log(FARTHEST), Math.max(Math.log(NEAREST), now.zoom.value));
    if (held || e.type === 'pointercancel') return wake();
    if (!moved) {
      if (second) {
        settle(0.45);
        zoomTo(distance() / 2, under(p.x, p.y), false);
        away(true);
        last.t = -1e9;
      } else {
        last = { x: p.x, y: p.y, t: e.timeStamp };
        onPick(find(p.x, p.y, e.pointerType === 'mouse' ? 16 : 28));
      }
    } else if (!second && e.timeStamp - speed.t < 60) {
      const deg = perPixel(distance()) / RAD;
      now.lon.tune(0.9);
      now.lat.tune(0.9);
      now.lon.target = landing(now.lon.value, (-speed.x * deg) / Math.max(0.35, Math.cos(now.lat.value * RAD)));
      now.lat.target = clampLat(landing(now.lat.value, speed.y * deg));
      now.lon.speed = (now.lon.target - now.lon.value) * 5;
      now.lat.speed = (now.lat.target - now.lat.value) * 5;
    }
    wake();
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const p = spotOf(e);
    settle(0.3);
    zoomTo(Math.exp(now.zoom.target) * Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.0022)), under(p.x, p.y), false);
    away(true);
    wake();
  };
  const onMenu = (e: MouseEvent) => {
    e.preventDefault();
    const p = spotOf(e);
    const id = find(p.x, p.y, 18);
    if (id && !held && !holding) onHold(id, p.x, p.y);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = distance() * 9;
    const go: Record<string, () => void> = {
      ArrowLeft: () => { now.lon.target -= step; }, ArrowRight: () => { now.lon.target += step; }, ArrowUp: () => { now.lat.target = clampLat(now.lat.target + step); }, ArrowDown: () => { now.lat.target = clampLat(now.lat.target - step); },
      '+': () => zoomTo(distance() / 1.5, null, false), '=': () => zoomTo(distance() / 1.5, null, false), '-': () => zoomTo(distance() * 1.5, null, false),
    };
    if (e.key === 'Home' || e.key === '0') { e.preventDefault(); return home(); }
    if (!go[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    settle(0.4);
    go[e.key]();
    away(true);
    wake();
  };
  const lost = (e: Event) => e.preventDefault();
  const back = () => { renderer.setSize(size.w, size.h, false); wake(); };
  const listen: [string, EventListener, AddEventListenerOptions?][] = [
    ['pointerdown', onDown as EventListener], ['pointermove', onMove as EventListener], ['pointerup', onUp as EventListener], ['pointercancel', onUp as EventListener], ['wheel', onWheel as EventListener, { passive: false }],
    ['contextmenu', onMenu as EventListener], ['keydown', onKey as EventListener], ['webglcontextlost', lost], ['webglcontextrestored', back],
  ];
  if (story) listen.splice(4, 3); // the wheel, the right button and the keys belong to the page
  for (const [k, f, o] of listen) canvas.addEventListener(k, f, o);

  const seen = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    size = { w: width, h: height };
    renderer.setSize(width, height, false);
    inset(free, true);
    draw();
  });

  function inset(next: Insets, now_ = false) {
    free = next;
    now.x.target = (free.left - free.right) / 2;
    now.y.target = (free.top - free.bottom) / 2;
    if (now_) { now.x.jump(now.x.target); now.y.jump(now.y.target); }
    if (atHome) now.zoom.target = Math.log(fit());
    wake();
  }

  const api = {
    /** Shows a picture of the story. Scrolling calls this all the time, so the springs only smooth the way. */
    shot(s: Shot, first = false) {
      if (Math.abs(s.lon - base) > 0.01) spin *= 0.9; // scrolling on undoes the spinning
      base = s.lon;
      free = s.insets;
      mode = s.rise > 0.5 ? 'districts' : 'crashes';
      settle(0.32);
      now.lon.target = s.lon + spin;
      now.lat.target = s.lat;
      now.zoom.target = Math.log(s.d);
      now.x.target = (free.left - free.right) / 2;
      now.y.target = (free.top - free.bottom) / 2;
      now.show.target = s.pins;
      now.rise.target = s.rise;
      if (first || calm()) for (const k of Object.values(now)) k.jump(k.target);
      wake();
    },
    mark(id: string | null, name: string) {
      chosen = id;
      tag.textContent = name;
      wake();
    },
    /** Distance at which a part of the globe this many degrees wide fits the free space. */
    reach: (wide: number, high: number, i: Insets) => Math.max((wide * RAD * size.h) / Math.max(80, size.w - i.left - i.right), (high * RAD * size.h) / Math.max(80, size.h - i.top - i.bottom)) / (2 * Math.tan((FOV * RAD) / 2)),
    inset,
    home,
    /** From far away in to Pakistan. */
    begin(quick: boolean) {
      if (quick || calm()) {
        now.lon.jump(CENTRE.lon); now.lat.jump(CENTRE.lat); now.zoom.jump(Math.log(fit())); now.show.jump(now.show.target); now.rise.jump(now.rise.target);
        wake();
      } else home(2.1);
    },
    theme(dark: boolean) {
      look = dark ? LOOK.dark : LOOK.light;
      paint.sea.color.set(look.sea); paint.land.color.set(look.land); paint.top.color.set(look.top); paint.side.color.set(look.side); paint.other.color.set(look.other);
      paint.line.color.set(look.line); paint.thin.color.set(look.line); paint.dash.color.set(look.dash);
      headPaint.color.set(look.pin); headPaint.emissive.set(look.pin).multiplyScalar(0.32); stemPaint.color.set(look.stem); ringPaint.color.set(look.pin); paint.side.emissive.set(look.side).multiplyScalar(0.3);
      haze.uniforms.tint.value.set(look.halo); haze.uniforms.strength.value = look.haloA; haze.blending = dark ? AdditiveBlending : NormalBlending;
      sky.intensity = look.sky; sky.groundColor.set(look.ground); lamp.intensity = look.sun;
      wake();
    },
    show(next: Layer) {
      mode = next;
      now.show.target = next === 'crashes' ? 1 : 0;
      now.rise.target = next === 'districts' ? 1 : 0;
      wake();
    },
    choose(id: string | null, name: string) {
      chosen = id;
      tag.textContent = name;
      if (id) {
        const at = mode === 'crashes' ? pins.find((p) => p.id === id)?.at : blocks.find((b) => b.id === id)?.at;
        if (at) goTo(at, mode === 'crashes' ? 0.62 : 0.6);
      }
      wake();
    },
    /** `low`: in Punjab, where the raised districts would hide it. */
    names(list: { text: string; at: [number, number]; far: number; low: boolean }[]) {
      texts.forEach((t) => t.el.remove());
      texts = list.map((k) => {
        const el = document.createElement('span');
        el.className = 'globe-name';
        el.textContent = k.text;
        labels.prepend(el);
        return { el, at: point(k.at[0], k.at[1], FLOOR), far: k.far, low: k.low, w: el.offsetWidth, h: el.offsetHeight };
      });
      wake();
    },
    zoom(by: number) {
      settle(0.42);
      zoomTo(Math.exp(now.zoom.target) / by, null, false);
      away(true);
      wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      stopHold();
      seen.disconnect();
      for (const [k, f] of listen) canvas.removeEventListener(k, f);
      texts.forEach((t) => t.el.remove());
      tag.remove();
      scene.traverse((o) => { const k = o as Mesh; k.geometry?.dispose(); if (k.material) [k.material].flat().forEach((x) => x.dispose()); });
      renderer.dispose();
    },
    /** For tests. */
    spot: (id: string) => { aim(); const p = pins.find((k) => k.id === id); return p ? onScreen(p.head) : null; },
    /** Milliseconds for each of n pictures, including the graphics card's part. */
    cost(n: number) {
      const gl = renderer.getContext();
      const px = new Uint8Array(4);
      const t = performance.now();
      for (let i = 0; i < n; i++) { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      return { ms: (performance.now() - t) / n, ratio, ...renderer.info.render };
    },
    view: () => ({ lon: now.lon.value, lat: now.lat.value, d: distance() }),
  };
  seen.observe(canvas);
  return api;
}
