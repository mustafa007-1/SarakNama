import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { at, brake, type Drive } from '../braking';
import { type Crash, isNight, type Vehicle, VEHICLES, type Weather } from '../model/features';
import { glow, painted } from './art';
import { HEAD, makeVehicle, type Model, TAIL } from './vehicles';

/*
  A Pakistani highway that moves past the camera. Traffic keeps to the left, so our side of the road is at x < 0.
  The world scrolls towards +z; the vehicles we watch stay in front of the camera.
*/
export interface SignText {
  big: string;
  small: string;
  rtl: boolean;
}
export interface RoadScene {
  travel(crash: Pick<Crash, 'hour' | 'weather' | 'vehicles'>): void;
  braking(drive: Drive, hour: number): void;
  /** Runs the emergency stop. Calls back when the vehicle has stopped or hit. */
  play(done: () => void): void;
  sign(text: SignText): void;
  dispose(): void;
}

const FAST = -2.7;
const SLOW = -6.3;
const SHOULDER = -8.9;
const RAILS = -17.5;
const LOOP = 240; // scenery repeats after this many metres
const GANTRIES = LOOP / 2;
const CRUISE = 12;

interface Look {
  top: string;
  low: string;
  sun: string;
  sunPower: number;
  sky: number;
  ground: string;
}
// hour -> how the sky looks. Hours in between are mixed.
const SKY: [number, Look][] = [
  [0, { top: '#060b18', low: '#16223a', sun: '#8fa8d8', sunPower: 0.5, sky: 0.5, ground: '#22301f' }],
  [4.6, { top: '#0a1226', low: '#2a3350', sun: '#8fa8d8', sunPower: 0.5, sky: 0.5, ground: '#26351f' }],
  [6, { top: '#35568a', low: '#f0a873', sun: '#ffb27a', sunPower: 1.5, sky: 0.9, ground: '#56693a' }],
  [8, { top: '#4a86c5', low: '#cfe0e6', sun: '#fff0d2', sunPower: 2.7, sky: 1.25, ground: '#728743' }],
  [13, { top: '#3f82cc', low: '#cde2ec', sun: '#fff9ea', sunPower: 3.1, sky: 1.35, ground: '#7a8d45' }],
  [17, { top: '#4a80bb', low: '#c9dce4', sun: '#ffe3ac', sunPower: 2.6, sky: 1.15, ground: '#76853f' }],
  [18.3, { top: '#3a4d86', low: '#f09a5c', sun: '#ff9b5c', sunPower: 1.3, sky: 0.8, ground: '#4d5a33' }],
  [19.4, { top: '#0e1732', low: '#3a3553', sun: '#8fa8d8', sunPower: 0.5, sky: 0.55, ground: '#293621' }],
  [24, { top: '#060b18', low: '#16223a', sun: '#8fa8d8', sunPower: 0.5, sky: 0.5, ground: '#22301f' }],
];

function lookAt(hour: number, weather: Weather): Look {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.max(0, SKY.findIndex(([t]) => t > h) - 1);
  const [t0, a] = SKY[i];
  const [t1, b] = SKY[i + 1];
  const k = (h - t0) / (t1 - t0);
  const mix = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), k);
  const num = (x: number, y: number) => x + (y - x) * k;
  const cloud = weather === 'sunny' ? 0 : weather === 'overcast' ? 0.62 : 0.78;
  const grey = (c: THREE.Color) => {
    const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    return `#${c.lerp(new THREE.Color(l * 0.82, l * 0.86, l * 0.9), cloud).getHexString()}`;
  };
  return {
    top: grey(mix(a.top, b.top)), low: grey(mix(a.low, b.low)), sun: `#${mix(a.sun, b.sun).getHexString()}`,
    sunPower: num(a.sunPower, b.sunPower) * (1 - cloud * 0.75), sky: num(a.sky, b.sky) * (1 + cloud * 0.12), ground: grey(mix(a.ground, b.ground)),
  };
}

export function createScene(canvas: HTMLCanvasElement, still: boolean): RoadScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  let ratio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.75 : 2);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#cde2ec', 60, 330);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 900);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = room.texture;
  pmrem.dispose();

  // ---------- light and sky ----------
  const hemi = new THREE.HemisphereLight('#ffffff', '#6f7d4e', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 36, bottom: -36, near: 1, far: 160 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  const skyColors = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunShow: { value: 1 } };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(700, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyColors,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top, low, sunColor, sunDir; uniform float sunShow;
        void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.);
          vec3 c = mix(low, top, pow(h, .52)); float s = max(dot(n, sunDir), 0.);
          c += sunColor * (smoothstep(.9992, .9996, s) * 1.6 + pow(s, 90.) * .35 + pow(s, 9.) * .13) * sunShow;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  scene.add(dome);
  const starGeo = new THREE.BufferGeometry();
  let seed = 5;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a: number, b: number) => a + random() * (b - a);
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 420 }, () => {
    const a = random() * Math.PI * 2;
    const h = between(0.08, 1);
    const r = Math.sqrt(1 - h * h * 0.9);
    return [Math.cos(a) * r * 600, h * 520, Math.sin(a) * r * 600];
  }).flat(), 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dfe7ff', size: 1.7, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  scene.add(stars);

  // ---------- ground and road ----------
  const flat = (w: number, l: number, material: THREE.Material, x: number, y: number, z = -LOOP / 2 + 40) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const LONG = 700;
  const ground = new THREE.MeshLambertMaterial({ color: '#7a8d45' });
  flat(900, 900, ground, 0, -0.06, -260);
  const asphaltPic = painted(256, 256, (c, w, h) => {
    c.fillStyle = '#4a5054';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const v = 54 + Math.floor(random() * 58);
      c.fillStyle = `rgba(${v},${v + 4},${v + 7},.5)`;
      c.fillRect(random() * w, random() * h, 1.6, 1.6);
    }
  });
  asphaltPic.wrapS = asphaltPic.wrapT = THREE.RepeatWrapping;
  asphaltPic.repeat.set(3, LONG / 6);
  const asphalt = new THREE.MeshStandardMaterial({ map: asphaltPic, roughness: 0.92, envMapIntensity: 0.5 });
  for (const x of [-5.1, 5.1]) flat(9.4, LONG, asphalt, x, 0, -LONG / 2 + 60);
  const dust = new THREE.MeshLambertMaterial({ color: '#a59468' });
  flat(5, LONG, dust, -12, -0.03, -LONG / 2 + 60);
  flat(5, LONG, dust, 12, -0.03, -LONG / 2 + 60);
  const white = new THREE.MeshStandardMaterial({ color: '#f2f4ef', roughness: 0.7 });
  const amber = new THREE.MeshStandardMaterial({ color: '#efb30f', roughness: 0.7 });
  for (const s of [-1, 1]) {
    flat(0.14, LONG, amber, s * 0.86, 0.012, -LONG / 2 + 60);
    flat(0.14, LONG, white, s * 9.4, 0.012, -LONG / 2 + 60);
  }

  // ---------- things that scroll past ----------
  const moving = new THREE.Group();
  scene.add(moving);
  /** Copies of one shape, repeated so the loop has no visible seam. */
  const many = (geo: THREE.BufferGeometry, material: THREE.Material, spots: { x: number; y?: number; z: number; s?: number | [number, number, number]; r?: number; c?: string }[], shadow = true) => {
    const mesh = new THREE.InstancedMesh(geo, material, spots.length * 2);
    const o = new THREE.Object3D();
    spots.forEach((p, i) => {
      for (let copy = 0; copy < 2; copy++) {
        o.position.set(p.x, p.y ?? 0, p.z - copy * LOOP);
        o.rotation.y = p.r ?? 0;
        if (Array.isArray(p.s)) o.scale.set(...p.s);
        else o.scale.setScalar(p.s ?? 1);
        o.updateMatrix();
        mesh.setMatrixAt(i * 2 + copy, o.matrix);
        if (p.c) mesh.setColorAt(i * 2 + copy, new THREE.Color(p.c));
      }
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    moving.add(mesh);
    return mesh;
  };
  const row = (step: number, f: (z: number, i: number) => { x: number; y?: number; z: number; s?: number | [number, number, number]; r?: number; c?: string }[]) =>
    Array.from({ length: Math.round(LOOP / step) }, (_, i) => f(40 - i * step, i)).flat();

  // lane dashes and the black-and-yellow kerb of the median
  many(new THREE.BoxGeometry(0.15, 0.012, 3), white, row(9, (z) => [{ x: -4.6, y: 0.008, z }, { x: 4.6, y: 0.008, z }]), false);
  many(new THREE.BoxGeometry(0.22, 0.26, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), row(1, (z, i) => [-0.62, 0.62].map((x) => ({ x, y: 0.13, z, c: i % 2 ? '#1d2022' : '#f0b616' }))), false);
  flat(1.06, LONG, new THREE.MeshLambertMaterial({ color: '#5d7a3a' }), 0, 0.22, -LONG / 2 + 60);
  many(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshLambertMaterial({ color: '#3f6b35' }), row(4, (z, i) => [{ x: 0, y: 0.5, z, s: 0.8 + ((i * 7) % 5) * 0.09 }]));

  // street lamps
  const steel = new THREE.MeshStandardMaterial({ color: '#8d989b', roughness: 0.5, metalness: 0.5 });
  const lampZ = Array.from({ length: LOOP / 40 }, (_, i) => 30 - i * 40);
  many(new THREE.CylinderGeometry(0.07, 0.11, 9, 8), steel, lampZ.map((z) => ({ x: 0, y: 4.6, z })));
  many(new THREE.BoxGeometry(4.4, 0.09, 0.09), steel, lampZ.map((z) => ({ x: 0, y: 9.05, z })), false);
  const lampHead = new THREE.MeshBasicMaterial({ color: '#dfe5e6' });
  many(new THREE.BoxGeometry(0.9, 0.09, 0.26), lampHead, lampZ.flatMap((z) => [{ x: -2.2, y: 8.98, z }, { x: 2.2, y: 8.98, z }]), false);
  const glowPic = glow();
  const pool = new THREE.MeshBasicMaterial({ map: glowPic, color: '#ffc873', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  many(new THREE.PlaneGeometry(17, 19).rotateX(-Math.PI / 2), pool, lampZ.flatMap((z) => [{ x: -4.4, y: 0.03, z }, { x: 4.4, y: 0.032, z }]), false);
  const lampSpritesGeo = new THREE.BufferGeometry();
  lampSpritesGeo.setAttribute('position', new THREE.Float32BufferAttribute(lampZ.flatMap((z) => [0, LOOP].flatMap((d) => [-2.2, 8.85, z - d, 2.2, 8.85, z - d])), 3));
  const lampSprites = new THREE.Points(lampSpritesGeo, new THREE.PointsMaterial({ map: glowPic, color: '#ffd592', size: 3.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  moving.add(lampSprites);

  // shisham trees, wheat, poles
  const trunk = new THREE.MeshLambertMaterial({ color: '#6b5138' });
  const leaves = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const treeSpots = Array.from({ length: 46 }, () => {
    const side = random() < 0.5 ? -1 : 1;
    return { x: side * (side < 0 ? between(24, 75) : between(16, 75)), z: 40 - random() * LOOP, s: between(0.8, 1.55), g: ['#4d7a3b', '#3d6b36', '#5e8440'][Math.floor(random() * 3)] };
  });
  many(new THREE.CylinderGeometry(0.16, 0.26, 3, 7), trunk, treeSpots.map((t) => ({ x: t.x, y: 1.5 * t.s, z: t.z, s: t.s })));
  for (const [dx, dy, dz, s] of [[0, 4.2, 0, 1.9], [0.9, 3.6, 0.5, 1.35], [-0.8, 3.7, -0.4, 1.45]])
    many(new THREE.IcosahedronGeometry(1, 2), leaves, treeSpots.map((t) => ({ x: t.x + dx * t.s, y: dy * t.s, z: t.z + dz * t.s, s: [s * t.s, s * t.s * 0.8, s * t.s] as [number, number, number], c: t.g })));
  const crops = [...Array(22)].map((_, i) => ({ x: (i % 2 ? 1 : -1) * between(34, 90), y: 0.1, z: 40 - random() * LOOP, s: [between(16, 34), 0.5, between(18, 40)] as [number, number, number], c: ['#c9a94c', '#8fa34a', '#b7a24d', '#6f9145'][i % 4] }));
  many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), crops, false);
  const poleZ = Array.from({ length: LOOP / 48 }, (_, i) => 20 - i * 48);
  many(new THREE.CylinderGeometry(0.1, 0.15, 8, 7), trunk, poleZ.map((z) => ({ x: 14.6, y: 4, z })));
  many(new THREE.BoxGeometry(1.8, 0.1, 0.1), trunk, poleZ.map((z) => ({ x: 14.6, y: 7.5, z })), false);
  const wires: number[] = [];
  for (let z = 20 + 48; z > 20 - 2 * LOOP; z -= 48)
    for (const dx of [-0.8, 0.8])
      for (let k = 0; k < 8; k++)
        for (const q of [k, k + 1]) wires.push(14.6 + dx, 7.55 - Math.sin((q / 8) * Math.PI) * 0.8, z - (q / 8) * 48);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  moving.add(new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: '#2b3033', transparent: true, opacity: 0.6 })));

  // kilometre stones
  const stone = new THREE.Shape();
  stone.moveTo(-0.3, 0);
  stone.lineTo(-0.3, 0.55);
  stone.absarc(0, 0.55, 0.3, Math.PI, 0, true);
  stone.lineTo(0.3, 0);
  const capShape = new THREE.Shape();
  capShape.absarc(0, 0.55, 0.305, Math.PI, 0, true);
  many(new THREE.ExtrudeGeometry(stone, { depth: 0.16, bevelEnabled: false }), white, row(60, (z) => [{ x: -10.4, z, s: 1.5 }]));
  many(new THREE.ExtrudeGeometry(capShape, { depth: 0.18, bevelEnabled: false }), amber, row(60, (z) => [{ x: -10.4, z: z - 0.01, s: 1.5 }]), false);

  // a brick kiln with its chimney, and a village mosque
  const brick = new THREE.MeshLambertMaterial({ color: '#a4532f' });
  const plaster = new THREE.MeshLambertMaterial({ color: '#efeadb' });
  const jade = new THREE.MeshLambertMaterial({ color: '#1f7d5b' });
  many(new THREE.CylinderGeometry(0.8, 1.7, 24, 14), brick, [{ x: -62, y: 12, z: -70 }, { x: 78, y: 12, z: -165 }]);
  many(new THREE.CylinderGeometry(12, 15, 2.6, 20), brick, [{ x: -62, y: 1.3, z: -70 }, { x: 78, y: 1.3, z: -165 }]);
  const mosque = { x: 38, z: -72 };
  many(new THREE.BoxGeometry(11, 4.4, 8), plaster, [{ ...mosque, y: 2.2 }]);
  many(new THREE.SphereGeometry(2.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), jade, [{ ...mosque, y: 4.4 }]);
  for (const dx of [-5.4, 5.4]) {
    many(new THREE.CylinderGeometry(0.45, 0.6, 11, 10), plaster, [{ x: mosque.x + dx, y: 5.5, z: mosque.z + 3.8 }]);
    many(new THREE.ConeGeometry(0.62, 1.7, 10), jade, [{ x: mosque.x + dx, y: 11.8, z: mosque.z + 3.8 }]);
  }

  // the motorway sign over our side of the road
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1280;
  signCanvas.height = 420;
  const signPic = new THREE.CanvasTexture(signCanvas);
  signPic.colorSpace = THREE.SRGBColorSpace;
  signPic.anisotropy = 8;
  const face = new THREE.MeshBasicMaterial({ map: signPic, toneMapped: false });
  const signSpots = [{ x: -5.3, y: 7.5, z: -34 }, { x: -5.3, y: 7.5, z: -34 - GANTRIES }];
  many(new THREE.PlaneGeometry(10.2, 3.35), face, signSpots, false);
  many(new THREE.BoxGeometry(10.4, 3.55, 0.12), steel, signSpots.map((s) => ({ ...s, z: s.z - 0.09 })));
  many(new THREE.CylinderGeometry(0.16, 0.18, 9.4, 10), steel, signSpots.flatMap((s) => [-10.7, 0].map((x) => ({ x, y: 4.7, z: s.z - 0.32 }))));
  many(new THREE.BoxGeometry(10.8, 0.24, 0.24), steel, signSpots.flatMap((s) => [6.5, 8.1].map((y) => ({ x: -5.35, y, z: s.z - 0.32 }))));

  // far hills, which do not scroll
  const hills = new THREE.MeshBasicMaterial({ color: '#7f97a3', fog: false });
  const ridge = new THREE.Shape();
  ridge.moveTo(-620, -10);
  for (let x = -620; x <= 620; x += 20) ridge.lineTo(x, 16 + Math.sin(x * 0.011) * 9 + Math.sin(x * 0.031 + 2) * 6 + Math.sin(x * 0.083) * 2.6);
  ridge.lineTo(620, -10);
  const hill = new THREE.Mesh(new THREE.ShapeGeometry(ridge), hills);
  hill.position.set(0, -4, -560);
  scene.add(hill);

  // the railway, only there when a train is
  const rails = new THREE.Group();
  const railBed = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, LONG), new THREE.MeshLambertMaterial({ color: '#8c8579' }));
  railBed.position.set(RAILS, 0.05, -LONG / 2 + 60);
  rails.add(railBed);
  for (const dx of [-0.82, 0.82]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, LONG), steel);
    r.position.set(RAILS + dx, 0.36, -LONG / 2 + 60);
    rails.add(r);
  }
  rails.visible = false;
  scene.add(rails);

  // ---------- rain ----------
  const DROPS = 900;
  const rainAt = new Float32Array(DROPS * 6);
  const drop = (i: number, x: number, y: number, z: number) => rainAt.set([x, y, z, x - 0.05, y + 0.75, z - 0.18], i * 6);
  for (let i = 0; i < DROPS; i++) drop(i, between(-24, 18), between(0, 16), between(-44, 14));
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainAt, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#c9d8e2', transparent: true, opacity: 0.42 }));
  rain.frustumCulled = false;
  scene.add(rain);

  // ---------- vehicles ----------
  interface Rider {
    model: Model;
    x: number;
    z: number;
    sway: number;
  }
  const fleet = new THREE.Group();
  const oncoming = new THREE.Group();
  scene.add(fleet, oncoming);
  let riders: Rider[] = [];
  const beam = new THREE.MeshBasicMaterial({ map: glowPic, color: '#ffe9bd', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const beamGeo = new THREE.PlaneGeometry(4.4, 15).rotateX(-Math.PI / 2);
  const withBeam = (m: Model) => {
    const b = new THREE.Mesh(beamGeo, beam);
    b.position.set(0, 0.05, -m.length / 2 - 6.4);
    m.group.add(b);
    return m;
  };
  const others: { model: Model; x: number; z: number; speed: number }[] = [];
  (['van', 'motorbike', 'truck', 'car', 'rickshaw', 'bus', 'car', 'motorbike'] as Vehicle[]).forEach((v, i) => {
    const m = withBeam(makeVehicle(v, i));
    m.group.rotation.y = Math.PI;
    oncoming.add(m.group);
    others.push({ model: m, x: v === 'truck' || v === 'bus' || v === 'rickshaw' ? 6.4 : 2.8, z: -30 - i * 36, speed: 9 + (i % 3) * 2 });
  });

  function line(vehicles: Crash['vehicles']) {
    fleet.clear();
    riders = [];
    const next = { [FAST]: 1.5, [SLOW]: -1.5, [SHOULDER]: -7, [RAILS]: -14 } as Record<number, number>;
    const list: [Vehicle, number][] = VEHICLES.flatMap((v) => Array.from({ length: Math.min(2, vehicles[v] ?? 0) }, (_, i) => [v, i] as [Vehicle, number]));
    for (const [v, n] of list) {
      const m = withBeam(makeVehicle(v, n));
      const x = v === 'train' ? RAILS : v === 'bicycle' || v === 'cart' ? SHOULDER : v === 'truck' || v === 'bus' || v === 'tractor' ? SLOW : next[FAST] >= next[SLOW] ? FAST : SLOW;
      const z = v === 'train' ? -14 : next[x] - m.length / 2;
      next[x] = z - m.length / 2 - 3.4;
      m.group.position.set(x, v === 'train' ? 0.4 : 0, z);
      if (v === 'train') m.group.children[m.group.children.length - 1].visible = false;
      fleet.add(m.group);
      riders.push({ model: m, x, z, sway: riders.length * 1.7 });
    }
    rails.visible = (vehicles.train ?? 0) > 0;
  }

  // ---------- the emergency stop ----------
  const stopSet = new THREE.Group();
  scene.add(stopSet);
  stopSet.visible = false;
  const zone = (color: string) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.62, depthWrite: false }));
    stopSet.add(m);
    return m;
  };
  const thinkZone = zone('#f0b616');
  const brakeZone = zone('#d6303a');
  const skid = new THREE.Group();
  for (const dx of [-0.66, 0.66]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0d0f10', transparent: true, opacity: 0.7, depthWrite: false }));
    m.position.x = dx;
    skid.add(m);
  }
  stopSet.add(skid);
  const blocked = makeVehicle('rickshaw', 1);
  blocked.group.rotation.y = -0.5;
  stopSet.add(blocked.group);
  const triangle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 3, 3), new THREE.MeshBasicMaterial({ color: '#e0202b' }));
  triangle.rotation.z = Math.PI / 2;
  triangle.position.set(1.5, 0.36, 1.2);
  stopSet.add(triangle);
  let driver: Model | null = null;
  let drive: Drive | null = null;
  let run: { t: number; done: () => void } | null = null;
  let travelled = 0;
  const PRE = 1.1; // seconds of normal driving before the danger is seen

  function placeStop() {
    if (!drive || !driver) return;
    const r = brake(drive);
    const nose = -driver.length / 2;
    const zoneAt = (m: THREE.Mesh, from: number, length: number, y: number) => {
      m.scale.z = Math.max(0.01, length);
      m.position.set(SLOW, y, nose + travelled - from - length / 2);
    };
    zoneAt(thinkZone, 0, r.thinking, 0.022);
    zoneAt(brakeZone, r.thinking, r.braking, 0.024);
    blocked.group.position.set(SLOW, 0, nose + travelled - drive.gap - blocked.length / 2);
    triangle.position.set(SLOW + 1.5, 0.36, blocked.group.position.z + 1.4);
    const marks = Math.max(0, travelled - r.thinking);
    skid.visible = marks > 0.1;
    skid.scale.z = Math.max(0.01, marks);
    skid.position.set(SLOW, 0.03, marks / 2);
  }

  // ---------- frame ----------
  let mode: 'travel' | 'brake' = 'travel';
  let scroll = 0;
  let clock = 0;
  let raining = false;
  let dirty = true;
  const focus = new THREE.Vector3();
  const eye = new THREE.Vector3();

  function aim() {
    const tall = camera.aspect < 0.95;
    if (mode === 'travel') {
      camera.fov = tall ? 58 : camera.aspect < 1.4 ? 47 : 40;
      eye.set(tall ? -4.6 : -8.6, tall ? 4.4 : 4.1, tall ? 13.4 : 12.4);
      focus.set(tall ? -4.7 : -4.2, 3.3, -22);
      if (rails.visible) eye.x += tall ? -1.6 : -1;
    } else {
      const reach = Math.max(28, Math.min(150, Math.max(drive?.gap ?? 0, drive ? brake(drive).total : 0)));
      camera.fov = tall ? 60 : 44;
      eye.set(SLOW + (tall ? 2.6 : 4.1), 5 + reach * 0.085, 10.5 + reach * 0.05);
      focus.set(SLOW + (tall ? 0.3 : 0.6), 0.6, -12 - reach * 0.24);
    }
    camera.position.copy(eye);
    if (!still) camera.position.x += Math.sin(clock * 0.21) * 0.35;
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    dome.position.copy(camera.position);
    stars.position.copy(camera.position);
  }

  function step(dt: number) {
    clock += dt;
    let speed = still || mode === 'brake' ? 0 : CRUISE;
    if (mode === 'brake' && drive && driver && run) {
      const before = travelled;
      run.t += dt;
      const r = brake(drive);
      const t = run.t - PRE;
      travelled = t < 0 ? 0 : Math.min(at(drive, t).x, drive.gap);
      speed = t < 0 ? r.v : (travelled - before) / dt;
      driver.group.rotation.x = t > r.wait && travelled < r.total - 0.05 && speed > 0.5 ? 0.018 : 0;
      TAIL.emissiveIntensity = t > r.wait ? 2.4 : tailRest;
      if (t > 0 && (travelled >= drive.gap - 1e-6 || travelled >= r.total - 0.02)) {
        const { done } = run;
        run = null;
        driver.group.rotation.x = 0;
        done();
      }
      placeStop();
    }
    const ds = speed * dt;
    scroll = (scroll + ds) % LOOP;
    moving.position.z = scroll;
    asphaltPic.offset.y = (asphaltPic.offset.y + (ds / LONG) * asphaltPic.repeat.y) % 1;
    for (const r of riders) {
      if (still) break;
      r.model.group.position.z = r.z + Math.sin(clock * 0.5 + r.sway) * 0.5;
      r.model.group.position.x = r.x + Math.sin(clock * 0.37 + r.sway * 2) * 0.13;
      for (const w of r.model.wheels) w.mesh.rotation.x -= ds / w.radius;
    }
    if (driver) for (const w of driver.wheels) w.mesh.rotation.x -= ds / w.radius;
    for (const o of others) {
      if (!still) o.z += (speed + (mode === 'brake' && !run ? 0 : o.speed)) * dt;
      if (o.z > 40) o.z -= 300;
      o.model.group.position.set(o.x, 0, o.z);
    }
    rain.visible = raining;
    if (raining && !still) {
      for (let i = 0; i < DROPS; i++) {
        const k = i * 6;
        const y = rainAt[k + 1] - 17 * dt;
        if (y < 0) drop(i, between(-24, 18), 16, between(-44, 14));
        else drop(i, rainAt[k], y, rainAt[k + 2] + ds * 0.5 > 14 ? rainAt[k + 2] - 58 : rainAt[k + 2] + ds * 0.5);
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    aim();
  }

  let tailRest = 0.25;
  function setSky(hour: number, weather: Weather) {
    const l = lookAt(hour, weather);
    const night = isNight(hour);
    raining = weather === 'rainy';
    skyColors.top.value.set(l.top);
    skyColors.low.value.set(l.low);
    skyColors.sunColor.value.set(l.sun);
    skyColors.sunShow.value = weather === 'sunny' ? 1 : 0.12;
    // The sun crosses from right (east) to left; at night the same light stands in for the moon.
    const a = night ? 1.1 : ((hour + 0.5 - 5.6) / 13) * Math.PI;
    const dir = new THREE.Vector3(Math.cos(a) * 0.8, Math.max(0.12, Math.sin(a)), night ? -0.5 : -0.34).normalize();
    skyColors.sunDir.value.copy(dir);
    sun.color.set(l.sun);
    sun.intensity = l.sunPower;
    sun.position.copy(dir).multiplyScalar(70).add(new THREE.Vector3(-5, 0, -12));
    sun.target.position.set(-5, 0, -12);
    hemi.intensity = l.sky;
    hemi.color.set(l.low).lerp(new THREE.Color('#ffffff'), 0.4);
    hemi.groundColor.set(l.ground);
    ground.color.set('#7a8d45').lerp(new THREE.Color(l.ground), 0.5);
    scene.environmentIntensity = night ? 0.14 : weather === 'sunny' ? 0.6 : 0.5;
    fog.color.set(l.low);
    fog.near = raining ? 26 : weather === 'overcast' ? 48 : 70;
    fog.far = raining ? 190 : weather === 'overcast' ? 270 : 360;
    hills.color.set(l.low).lerp(new THREE.Color(l.top), 0.45).multiplyScalar(0.88);
    (stars.material as THREE.PointsMaterial).opacity = night && weather === 'sunny' ? 0.85 : 0;
    const dim = night || hour === 6 || hour === 17;
    pool.opacity = night ? 0.5 : 0;
    (lampSprites.material as THREE.PointsMaterial).opacity = night ? 0.9 : 0;
    lampHead.color.set(night ? '#ffe2ab' : '#c9d2d4');
    beam.opacity = night ? 0.6 : raining ? 0.2 : 0;
    HEAD.color.set(dim || raining ? '#fff4d6' : '#c4cbcc');
    tailRest = dim || raining ? 1.5 : 0.25;
    TAIL.emissiveIntensity = tailRest;
    asphalt.roughness = raining ? 0.34 : 0.92;
    asphalt.color.set(raining ? '#8d969c' : '#ffffff');
    renderer.toneMappingExposure = night ? 1.12 : 1;
  }

  // ---------- loop: only while it can be seen ----------
  let raf = 0;
  let last = 0;
  let seen = true;
  let slowFrames = 0;
  const active = () => (seen || run) && !document.hidden; // a braking run always finishes, even when scrolled away
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const gone = Math.min(0.25, (now - last) / 1000 || 0);
    last = now;
    if (still && !run && !dirty) return;
    dirty = false;
    step(run ? gone : Math.min(gone, 0.05));
    renderer.render(scene, camera);
    if (!active()) cancelAnimationFrame(raf);
    // a slow graphics card gets fewer pixels instead of a stutter
    slowFrames = gone > 0.034 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames > 40 && ratio > 0.8) {
      ratio = Math.max(0.8, ratio * 0.8);
      renderer.setPixelRatio(ratio);
      resize();
      slowFrames = 0;
    }
  }
  const wake = () => {
    cancelAnimationFrame(raf);
    if (active()) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    dirty = true;
  }
  const watchSize = new ResizeObserver(resize);
  watchSize.observe(canvas);
  const watchView = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  });
  watchView.observe(canvas);
  document.addEventListener('visibilitychange', wake);
  resize();
  setSky(17, 'sunny');
  wake();

  let words: SignText = { big: '', small: '', rtl: false };
  function drawSign() {
    const c = signCanvas.getContext('2d')!;
    const { width: w, height: h } = signCanvas;
    c.fillStyle = '#006a4d';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 9;
    c.beginPath();
    c.roundRect(18, 18, w - 36, h - 36, 34);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = words.rtl ? 'rtl' : 'ltr';
    const fit = (text: string, size: number, font: string, y: number) => {
      let s = size;
      do c.font = font.replace('$', String(s));
      while (c.measureText(text).width > w - 130 && (s -= 4) > 30);
      c.fillText(text, w / 2, y);
    };
    if (words.rtl) {
      fit(words.big, 104, '700 $px "Noto Nastaliq Urdu", serif', 132);
      fit(words.small, 60, '400 $px "Noto Nastaliq Urdu", serif', 298);
    } else {
      fit(words.big, 190, '600 $px "Barlow Semi Condensed", sans-serif', 160);
      fit(words.small, 84, '500 $px "Barlow Semi Condensed", sans-serif', 312);
    }
    signPic.needsUpdate = true;
    dirty = true;
  }

  return {
    travel(crash) {
      if (mode !== 'travel') {
        mode = 'travel';
        run = null;
        stopSet.visible = false;
        if (driver) scene.remove(driver.group);
        driver = null;
      }
      fleet.visible = true;
      line(crash.vehicles);
      setSky(crash.hour, crash.weather);
      dirty = true;
    },
    braking(next, hour) {
      mode = 'brake';
      run = null;
      travelled = 0;
      if (!driver || drive?.vehicle !== next.vehicle) {
        if (driver) scene.remove(driver.group);
        driver = withBeam(makeVehicle(next.vehicle, 0));
        scene.add(driver.group);
      }
      drive = next;
      driver.group.position.set(SLOW, 0, 0);
      driver.group.rotation.x = 0;
      fleet.visible = false;
      rails.visible = false;
      stopSet.visible = true;
      setSky(hour, next.surface === 'wet' ? 'rainy' : 'sunny');
      placeStop();
      dirty = true;
    },
    play(done) {
      travelled = 0;
      run = { t: 0, done };
      wake();
    },
    sign(text) {
      words = text;
      drawSign();
      // the sign's own lettering arrives with the web fonts
      const font = text.rtl ? '700 40px "Noto Nastaliq Urdu"' : '600 40px "Barlow Semi Condensed"';
      document.fonts?.load(font, text.big).then(() => words === text && drawSign(), () => {});
    },
    dispose() {
      cancelAnimationFrame(raf);
      watchSize.disconnect();
      watchView.disconnect();
      document.removeEventListener('visibilitychange', wake);
      room.dispose();
      scene.traverse((o) => {
        (o as THREE.Mesh).geometry?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
