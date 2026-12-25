import { expect, it } from 'vitest';
import { landing, rubber, Spring } from './spring';

it('arrives where it was sent, and says when it has', () => {
  const s = new Spring(0, 0.4, 0.9);
  s.target = 100;
  let frames = 0;
  while (s.step(1 / 60, 0.01) && frames < 600) frames++;
  expect(s.value).toBe(100);
  expect(frames).toBeLessThan(120);
});

it('stays steady after a long pause between two frames', () => {
  const s = new Spring(0, 0.3);
  s.target = 1;
  for (let i = 0; i < 40; i++) s.step(5);
  expect(s.value).toBeCloseTo(1, 3);
});

it('gives way less and less past the end', () => {
  expect(rubber(10, 40)).toBeLessThan(10);
  expect(rubber(1e6, 40)).toBeLessThan(40);
  expect(rubber(-10, 40)).toBe(-rubber(10, 40));
  expect(landing(100, 0)).toBe(100);
});
