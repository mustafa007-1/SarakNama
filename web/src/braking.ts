/** Stopping distance from school physics: the car rolls on while the driver reacts, then slows down evenly. */
export const G = 9.81;

/** Typical tyre grip for teaching. Real grip depends on tyres, brakes, load and road. */
export const GRIP = {
  car: { dry: 0.7, wet: 0.4 },
  motorbike: { dry: 0.6, wet: 0.35 },
  bus: { dry: 0.55, wet: 0.32 },
  truck: { dry: 0.5, wet: 0.28 },
} as const;
export type Braker = keyof typeof GRIP;
export type Surface = 'dry' | 'wet';

/** Seconds before the brakes bite */
export const REACTION = { alert: 1, tired: 1.8, phone: 2.5 } as const;
export type Driver = keyof typeof REACTION;

export interface Drive {
  kmh: number;
  vehicle: Braker;
  surface: Surface;
  driver: Driver;
  /** Metres to the thing on the road */
  gap: number;
}

export function brake(d: Drive) {
  const v = d.kmh / 3.6;
  const slow = GRIP[d.vehicle][d.surface] * G;
  const wait = REACTION[d.driver];
  const thinking = v * wait;
  const braking = (v * v) / (2 * slow);
  const total = thinking + braking;
  const left = v * v - 2 * slow * Math.max(0, d.gap - thinking);
  const hitSpeed = d.gap >= total ? 0 : Math.sqrt(Math.max(0, d.gap <= thinking ? v * v : left)) * 3.6;
  return { thinking, braking, total, stops: d.gap >= total, hitKmh: hitSpeed, wait, slow, v };
}

/** Where the vehicle is and how fast it goes, t seconds after the driver could first see the danger. */
export function at(d: Drive, t: number) {
  const { v, wait, slow } = brake(d);
  if (t <= wait) return { x: v * t, speed: v };
  const b = Math.min(t - wait, v / slow);
  return { x: v * wait + v * b - (slow * b * b) / 2, speed: v - slow * b };
}

/** The highest speed, in steps of 5 km/h, that still stops in the gap. */
export function safeSpeed(d: Drive) {
  let best = 0;
  for (let kmh = 5; kmh <= 140; kmh += 5) if (brake({ ...d, kmh }).stops) best = kmh;
  return best;
}
