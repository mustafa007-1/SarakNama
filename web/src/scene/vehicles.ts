import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vehicle } from '../model/features';
import { busSide, truckBack, truckSide } from './art';

/** Every vehicle faces -z, stands on y = 0 and is measured in metres. */
export interface Model {
  group: THREE.Group;
  length: number;
  wheels: { mesh: THREE.Object3D; radius: number }[];
}

type V3 = [number, number, number];
const cache = new Map<string, THREE.BufferGeometry>();
function geometry(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
}
const paint = (color: string, roughness = 0.45, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const GLASS = paint('#141d22', 0.12, 0.4);
const TYRE = paint('#17191a', 0.95, 0);
const HUB = paint('#aab2b5', 0.35, 0.7);
const DARK = paint('#22282a', 0.8, 0);
const SKIN = paint('#a9744f', 0.8, 0);
const WOOD = paint('#8a5a34', 0.9, 0);
export const HEAD = new THREE.MeshBasicMaterial({ color: '#fff4d6' });
export const TAIL = new THREE.MeshStandardMaterial({ color: '#b3121b', emissive: '#ff1f2a', emissiveIntensity: 0.25 });

let sideArt: THREE.Texture | undefined;
let backArt: THREE.Texture | undefined;
let coachArt: THREE.Texture | undefined;

class Builder {
  group = new THREE.Group();
  wheels: Model['wheels'] = [];
  add(mesh: THREE.Mesh, at: V3, turn?: V3) {
    mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    mesh.castShadow = true;
    this.group.add(mesh);
    return mesh;
  }
  box(size: V3, at: V3, material: THREE.Material | THREE.Material[], round = 0.06, turn?: V3) {
    const r = Math.min(round, ...size.map((s) => s / 2.01));
    const flat = round === 0;
    const g = geometry(`b${size}${round}`, () => (flat ? new THREE.BoxGeometry(...size) : new RoundedBoxGeometry(...size, 3, r)));
    return this.add(new THREE.Mesh(g, material), at, turn);
  }
  /** A box whose top is shorter than its base: a cabin with sloping windows. */
  cabin(w: number, h: number, l: number, front: number, back: number, at: V3, material: THREE.Material) {
    const g = geometry(`c${[w, h, l, front, back]}`, () => {
      const b = new THREE.BoxGeometry(w, h, l);
      const p = b.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) < 0) continue;
        p.setX(i, p.getX(i) * 0.86);
        p.setZ(i, p.getZ(i) < 0 ? p.getZ(i) + front : p.getZ(i) - back);
      }
      b.computeVertexNormals();
      return b;
    });
    return this.add(new THREE.Mesh(g, material), at);
  }
  tube(r: number, h: number, at: V3, material: THREE.Material, turn?: V3, top = r) {
    return this.add(new THREE.Mesh(geometry(`t${[r, h, top]}`, () => new THREE.CylinderGeometry(top, r, h, 14)), material), at, turn);
  }
  ball(r: number, at: V3, material: THREE.Material, scale?: V3) {
    const m = this.add(new THREE.Mesh(geometry(`s${r}`, () => new THREE.SphereGeometry(r, 16, 12)), material), at);
    if (scale) m.scale.set(...scale);
    return m;
  }
  wheel(r: number, w: number, x: number, z: number, hub: THREE.Material = HUB) {
    const spin = new THREE.Group();
    spin.position.set(x, r, z);
    const tyre = new THREE.Mesh(geometry(`w${[r, w]}`, () => new THREE.CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2)), TYRE);
    const disc = new THREE.Mesh(geometry(`h${[r, w]}`, () => new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.06, 6).rotateZ(Math.PI / 2)), hub);
    tyre.castShadow = true;
    spin.add(tyre, disc);
    this.group.add(spin);
    this.wheels.push({ mesh: spin, radius: r });
  }
  axle(r: number, w: number, track: number, z: number) {
    this.wheel(r, w, -track / 2, z);
    this.wheel(r, w, track / 2, z);
  }
  lamps(y: number, half: number, front: number, back: number, r = 0.1) {
    for (const x of [-half, half]) {
      this.ball(r, [x, y, front], HEAD, [1, 1, 0.4]).castShadow = false;
      this.box([r * 1.8, r * 1.6, 0.05], [x, y, back], TAIL, 0.02).castShadow = false;
    }
  }
  person(at: V3, shirt: string, helmet?: string) {
    const [x, y, z] = at;
    const cloth = paint(shirt, 0.9, 0);
    this.tube(0.2, 0.56, [x, y + 0.34, z], cloth, [-0.14, 0, 0], 0.16);
    this.ball(0.125, [x, y + 0.78, z - 0.06], SKIN);
    if (helmet) this.ball(0.155, [x, y + 0.81, z - 0.05], paint(helmet, 0.25, 0.1));
    else this.ball(0.132, [x, y + 0.82, z - 0.045], DARK, [1, 0.8, 1]);
    for (const s of [-1, 1]) {
      this.tube(0.05, 0.52, [x + s * 0.21, y + 0.42, z - 0.24], cloth, [1.12, 0, 0]);
      this.tube(0.085, 0.46, [x + s * 0.15, y + 0.04, z - 0.14], cloth, [1.4, 0, 0], 0.075);
      this.tube(0.06, 0.44, [x + s * 0.17, y - 0.2, z - 0.32], cloth, [-0.2, 0, 0]);
    }
  }
  done(length: number): Model {
    return { group: this.group, length, wheels: this.wheels };
  }
}

const make: Record<Vehicle, (n: number) => Model> = {
  motorbike(n) {
    const b = new Builder();
    const red = paint(['#b3121b', '#16191b', '#1d4f9c'][n % 3], 0.3, 0.2);
    b.wheel(0.29, 0.09, 0, -0.62);
    b.wheel(0.29, 0.1, 0, 0.6);
    b.box([0.2, 0.2, 0.52], [0, 0.8, -0.2], red, 0.09);
    b.box([0.24, 0.09, 0.72], [0, 0.82, 0.34], DARK, 0.04);
    b.box([0.22, 0.28, 0.32], [0, 0.46, -0.02], HUB, 0.04);
    b.box([0.12, 0.05, 0.5], [0, 0.62, 0.62], red, 0.02);
    b.tube(0.03, 0.75, [0, 0.62, -0.55], HUB, [0.42, 0, 0]);
    b.tube(0.022, 0.66, [0, 1.0, -0.42], DARK, [0, 0, Math.PI / 2]);
    b.tube(0.04, 0.8, [0.16, 0.32, 0.42], HUB, [Math.PI / 2, 0, 0]);
    b.ball(0.1, [0, 0.88, -0.62], HEAD, [1, 1, 0.5]);
    b.box([0.14, 0.08, 0.05], [0, 0.74, 0.88], TAIL, 0.02);
    b.person([0, 0.82, 0.16], ['#5f8ca6', '#cdbb93', '#dfe6e2'][n % 3], n % 2 ? undefined : '#f2f2ee');
    return b.done(2);
  },
  car(n) {
    const b = new Builder();
    const body = paint(['#eef1f0', '#8c979b', '#a11a24', '#22456b'][n % 4], 0.28, 0.25);
    b.box([1.5, 0.5, 3.4], [0, 0.55, 0], body, 0.14);
    b.box([1.42, 0.16, 1], [0, 0.82, -1.1], body, 0.07);
    b.cabin(1.38, 0.52, 2.1, 0.5, 0.22, [0, 1.06, 0.45], GLASS);
    b.box([1.18, 0.05, 1.36], [0, 1.33, 0.58], body, 0.02);
    b.box([1.4, 0.13, 0.12], [0, 0.4, 1.7], DARK, 0.04);
    b.box([1.4, 0.13, 0.12], [0, 0.4, -1.7], DARK, 0.04);
    b.box([0.44, 0.12, 0.03], [0, 0.6, 1.72], paint('#e9ecea'), 0.01);
    b.axle(0.28, 0.17, 1.38, -1.1);
    b.axle(0.28, 0.17, 1.38, 1.1);
    b.lamps(0.66, 0.56, -1.7, 1.7);
    return b.done(3.5);
  },
  rickshaw(n) {
    const b = new Builder();
    const green = paint(['#0f7a4f', '#1f63ad'][n % 2], 0.4, 0.1);
    const yellow = paint('#efb30f', 0.5, 0);
    b.box([1.24, 0.42, 1.5], [0, 0.52, 0.45], green, 0.12);
    b.box([0.84, 0.72, 0.34], [0, 0.66, -0.84], green, 0.14);
    b.cabin(0.92, 0.48, 0.1, 0.06, -0.06, [0, 1.24, -0.74], GLASS);
    b.box([1.28, 0.1, 2.1], [0, 1.68, 0.2], yellow, 0.05);
    b.box([1.26, 0.86, 0.08], [0, 1.16, 1.18], yellow, 0.03);
    b.box([0.62, 0.3, 0.04], [0, 1.3, 1.23], GLASS, 0.02);
    for (const x of [-0.58, 0.58]) {
      b.tube(0.03, 1, [x, 1.2, -0.66], DARK, [0.12, 0, 0]);
      b.tube(0.03, 0.9, [x, 1.2, 0.42], DARK);
    }
    b.box([1.08, 0.5, 0.14], [0, 1, 0.98], DARK, 0.05);
    b.person([0, 0.72, -0.12], '#cbd5d0');
    b.wheel(0.24, 0.13, 0, -0.9);
    b.axle(0.24, 0.13, 1.08, 0.82);
    b.ball(0.11, [0, 0.82, -1.02], HEAD, [1, 1, 0.5]);
    for (const x of [-0.5, 0.5]) b.box([0.13, 0.18, 0.05], [x, 0.6, 1.22], TAIL, 0.02);
    return b.done(2.6);
  },
  van(n) {
    const b = new Builder();
    const body = paint(['#f1f3f2', '#d9dedc'][n % 2], 0.3, 0.15);
    b.box([1.76, 1.28, 4.5], [0, 1.06, 0], body, 0.24);
    b.cabin(1.68, 0.46, 4.3, 0.42, 0.1, [0, 1.86, 0.04], body);
    for (const s of [-1, 1]) b.box([0.04, 0.46, 3.3], [s * 0.87, 1.5, 0.36], GLASS, 0.02);
    b.cabin(1.5, 0.66, 0.08, 0.2, -0.2, [0, 1.58, -2.16], GLASS);
    b.box([1.4, 0.5, 0.05], [0, 1.56, 2.24], GLASS, 0.02);
    b.box([1.5, 0.06, 3], [0, 2.2, 0.3], DARK, 0.03);
    b.box([1.78, 0.1, 4.4], [0, 0.78, 0], paint('#1d5fa8'), 0.02);
    b.axle(0.33, 0.2, 1.62, -1.45);
    b.axle(0.33, 0.2, 1.62, 1.35);
    b.lamps(0.8, 0.66, -2.24, 2.25, 0.12);
    return b.done(4.7);
  },
  bus() {
    const b = new Builder();
    coachArt ??= busSide();
    const side = new THREE.MeshStandardMaterial({ map: coachArt, roughness: 0.35 });
    const white = paint('#eef1f0', 0.35, 0.1);
    b.box([2.44, 2.7, 9.6], [0, 1.85, 0], white, 0.18);
    for (const s of [-1, 1]) {
      const p = b.add(new THREE.Mesh(geometry('busSide', () => new THREE.PlaneGeometry(9.2, 2.3)), side), [s * 1.226, 1.9, 0], [0, (s * Math.PI) / 2, 0]);
      p.castShadow = false;
    }
    b.box([2.2, 1.1, 0.06], [0, 2.3, -4.8], GLASS, 0.03);
    b.box([2.0, 0.8, 0.06], [0, 2.4, 4.8], GLASS, 0.03);
    b.box([2.1, 0.5, 0.05], [0, 1.45, 4.81], paint('#1d5fa8'), 0.02);
    b.box([1.8, 0.34, 7.6], [0, 3.36, 0.4], paint('#c7452d', 0.8, 0), 0.08);
    b.axle(0.48, 0.3, 2.1, -3.1);
    b.axle(0.48, 0.3, 2.1, 2.9);
    b.lamps(0.92, 0.95, -4.82, 4.83, 0.15);
    return b.done(9.8);
  },
  truck() {
    const b = new Builder();
    sideArt ??= truckSide();
    backArt ??= truckBack();
    const art = new THREE.MeshStandardMaterial({ map: sideArt, roughness: 0.5 });
    const tail = new THREE.MeshStandardMaterial({ map: backArt, roughness: 0.5 });
    const red = paint('#a3142a', 0.4, 0.1);
    const gold = paint('#efb30f', 0.35, 0.3);
    b.box([2.3, 0.3, 7.6], [0, 0.9, 0], DARK, 0.04);
    b.box([2.4, 2.1, 5.3], [0, 2.1, 1.15], [art, art, WOOD, red, tail, red], 0);
    b.box([2.5, 0.12, 5.4], [0, 3.18, 1.15], gold, 0.04);
    b.box([2.3, 1.5, 1.7], [0, 1.8, -2.75], red, 0.16);
    b.box([2.0, 0.66, 0.06], [0, 2.12, -3.6], GLASS, 0.03);
    // the crown over the cab
    b.box([2.5, 1.1, 1.2], [0, 3.1, -2.55], [red, red, gold, red, red, tail], 0, [-0.12, 0, 0]);
    for (let i = -2; i <= 2; i++) b.tube(0.14, 0.44, [i * 0.52, 3.84, -2.7], i % 2 ? gold : red, undefined, 0.01);
    b.box([2.42, 0.36, 0.16], [0, 0.95, -3.66], gold, 0.05);
    for (let i = -4; i <= 4; i++) b.tube(0.018, 0.34, [i * 0.26, 0.6, 3.76], HUB);
    b.axle(0.5, 0.3, 2.0, -2.7);
    b.axle(0.5, 0.34, 2.0, 1.5);
    b.axle(0.5, 0.34, 2.0, 2.65);
    b.lamps(1.1, 0.92, -3.76, 3.83, 0.14);
    return b.done(7.8);
  },
  tractor() {
    const b = new Builder();
    const red = paint('#c01f26', 0.4, 0.1);
    b.box([0.62, 0.62, 1.7], [0, 1.0, -3.0], red, 0.1);
    b.box([0.7, 0.4, 0.9], [0, 0.9, -1.8], DARK, 0.06);
    b.tube(0.04, 0.7, [0.18, 1.6, -3.3], DARK);
    for (const s of [-1, 1]) b.box([0.3, 0.08, 1.1], [s * 0.68, 1.5, -1.72], red, 0.04);
    b.wheel(0.36, 0.2, -0.56, -3.5);
    b.wheel(0.36, 0.2, 0.56, -3.5);
    b.wheel(0.72, 0.36, -0.72, -1.75, paint('#e2b007'));
    b.wheel(0.72, 0.36, 0.72, -1.75, paint('#e2b007'));
    b.person([0, 1.22, -1.55], '#dfe6e2');
    b.tube(0.05, 0.9, [0, 0.72, -0.6], DARK, [Math.PI / 2, 0, 0]);
    const blue = paint('#1f63ad', 0.6, 0.05);
    b.box([2.1, 0.12, 3.6], [0, 0.95, 1.7], blue, 0.03);
    for (const s of [-1, 1]) b.box([0.07, 0.7, 3.6], [s * 1.02, 1.32, 1.7], blue, 0.02);
    b.box([2.1, 0.7, 0.07], [0, 1.32, 3.48], blue, 0.02);
    b.box([2.1, 0.7, 0.07], [0, 1.32, -0.08], blue, 0.02);
    b.ball(1, [0, 1.42, 1.7], paint('#d8b65a', 1, 0), [0.96, 0.55, 1.7]);
    b.axle(0.42, 0.24, 1.8, 2.2);
    for (const x of [-0.28, 0.28]) b.ball(0.09, [x, 1.1, -3.86], HEAD, [1, 1, 0.4]);
    for (const x of [-0.8, 0.8]) b.box([0.16, 0.14, 0.05], [x, 1.0, 3.53], TAIL, 0.02);
    return b.done(7.6);
  },
  bicycle() {
    const b = new Builder();
    const frame = paint('#1f3d2d', 0.4, 0.4);
    const rim = paint('#cfd5d6', 0.3, 0.8);
    b.wheel(0.34, 0.04, 0, -0.54, rim);
    b.wheel(0.34, 0.04, 0, 0.54, rim);
    b.tube(0.022, 0.72, [0, 0.8, -0.1], frame, [1.45, 0, 0]);
    b.tube(0.022, 0.7, [0, 0.56, 0.14], frame, [-0.32, 0, 0]);
    b.tube(0.022, 0.8, [0, 0.56, -0.18], frame, [0.95, 0, 0]);
    b.tube(0.022, 0.62, [0, 0.64, -0.46], frame, [0.24, 0, 0]);
    b.tube(0.018, 0.52, [0, 0.98, -0.4], DARK, [0, 0, Math.PI / 2]);
    b.box([0.15, 0.06, 0.26], [0, 0.94, 0.26], DARK, 0.03);
    b.box([0.1, 0.06, 0.04], [0, 0.6, 0.72], TAIL, 0.02);
    b.person([0, 0.94, 0.2], '#e5ddc8');
    return b.done(1.8);
  },
  cart() {
    const b = new Builder();
    const coat = paint('#8d837a', 0.95, 0);
    b.box([1.5, 0.12, 2.1], [0, 0.86, 1], WOOD, 0.03);
    for (const s of [-1, 1]) {
      b.box([0.06, 0.26, 2.1], [s * 0.74, 1.02, 1], WOOD, 0.02);
      b.tube(0.035, 2, [s * 0.36, 0.86, -0.9], WOOD, [Math.PI / 2, 0, 0]);
    }
    b.axle(0.5, 0.12, 1.66, 1.1);
    b.ball(0.32, [0, 0.98, -1.2], coat, [0.85, 0.9, 1.75]);
    for (const x of [-0.16, 0.16]) for (const z of [-1.6, -0.8]) b.tube(0.05, 0.72, [x, 0.36, z], coat);
    b.tube(0.12, 0.55, [0, 1.3, -1.74], coat, [-0.6, 0, 0]);
    b.ball(0.15, [0, 1.5, -2.02], coat, [0.85, 0.9, 1.6]);
    for (const x of [-0.08, 0.08]) b.tube(0.035, 0.26, [x, 1.7, -1.86], coat, undefined, 0.01);
    for (let i = 0; i < 3; i++) b.box([0.46, 0.34, 0.7], [(i - 1) * 0.47, 1.12, 1.5], paint('#c9b48a', 1, 0), 0.14);
    b.person([0, 0.95, 0.34], '#6d8fa3');
    return b.done(4.4);
  },
  train() {
    const b = new Builder();
    const green = paint('#0b4a33', 0.4, 0.2);
    const cream = paint('#e6dcbb', 0.5, 0.05);
    b.box([2.7, 2.5, 12], [0, 2.35, -7], green, 0.14);
    b.box([2.74, 0.3, 12], [0, 2.2, -7], cream, 0.02);
    b.box([2.3, 0.7, 0.06], [0, 3, -13], GLASS, 0.03);
    b.box([2.7, 2.7, 14], [0, 2.45, 7], green, 0.14);
    b.box([2.74, 0.9, 13.6], [0, 2.9, 7], cream, 0.02);
    for (let i = 0; i < 8; i++) b.box([2.78, 0.6, 1.1], [0, 2.9, 1.2 + i * 1.66], GLASS, 0.03);
    for (const z of [-11.5, -9.8, -4, -2.4, 2, 3.6, 10.5, 12.2]) b.axle(0.46, 0.14, 1.7, z);
    b.box([2.3, 0.6, 26.6], [0, 0.92, 0], DARK, 0.04);
    b.lamps(1.7, 0.85, -13.02, 14.02, 0.15);
    return b.done(27);
  },
  other(n) {
    const b = new Builder();
    const body = paint(['#d9e2e0', '#2f6da5'][n % 2], 0.4, 0.1);
    b.box([1.46, 0.78, 1.3], [0, 0.82, -1.05], body, 0.14);
    b.cabin(1.38, 0.6, 1.24, 0.42, 0.04, [0, 1.44, -1.0], GLASS);
    b.box([1.24, 0.05, 0.84], [0, 1.75, -0.84], body, 0.02);
    b.box([1.5, 0.1, 2], [0, 0.72, 0.72], DARK, 0.03);
    for (const s of [-1, 1]) b.box([0.05, 0.42, 2], [s * 0.74, 0.96, 0.72], body, 0.02);
    b.box([1.5, 0.42, 0.05], [0, 0.96, 1.72], body, 0.02);
    for (let i = 0; i < 4; i++) b.box([0.62, 0.42, 0.8], [i % 2 ? 0.34 : -0.34, 1.02, i < 2 ? 0.3 : 1.2], WOOD, 0.03);
    b.axle(0.27, 0.16, 1.32, -1.1);
    b.axle(0.27, 0.16, 1.32, 1.05);
    b.lamps(0.78, 0.55, -1.7, 1.75, 0.1);
    return b.done(3.6);
  },
};

export const makeVehicle = (v: Vehicle, n = 0) => make[v](n);
