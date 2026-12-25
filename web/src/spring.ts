/** Movement the way a hand expects it: a value that is pulled to its target and can be caught at any moment. */
export class Spring {
  value: number;
  target: number;
  speed = 0;
  /** response: seconds for one swing. damping: 1 stops without passing the target. */
  constructor(value: number, private response = 0.42, private damping = 1) {
    this.value = this.target = value;
  }
  tune(response: number, damping = 1) {
    this.response = response;
    this.damping = damping;
  }
  jump(value: number) {
    this.value = this.target = value;
    this.speed = 0;
  }
  /** Moves by dt seconds. True while there is still something to see. */
  step(dt: number, rest = 1e-4) {
    const w = (2 * Math.PI) / this.response;
    for (let left = Math.min(dt, 0.064); left > 0; left -= 0.004) {
      const h = Math.min(left, 0.004);
      this.speed += (w * w * (this.target - this.value) - 2 * this.damping * w * this.speed) * h;
      this.value += this.speed * h;
    }
    if (Math.abs(this.target - this.value) < rest && Math.abs(this.speed) < rest * 10) {
      this.jump(this.target);
      return false;
    }
    return true;
  }
}

/** Past the end, the finger moves things less and less. */
export const rubber = (over: number, room: number) => (Math.sign(over) * room * Math.abs(over)) / (Math.abs(over) + room);

/** Where a flick would come to rest. */
export const landing = (value: number, speed: number) => value + speed * 0.18;

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A light tick under the finger. Android phones do this; browsers on iPhone do not offer it. */
export const tick = (ms = 8) => {
  try {
    if (!calm()) navigator.vibrate?.(ms);
  } catch { /* not allowed here */ }
};
