import { type ReactNode, type RefObject, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useT } from './i18n';
import { Close } from './icons';
import { calm, landing, rubber, Spring, tick } from './spring';

export type Detent = 'peek' | 'half' | 'full';
const ORDER: Detent[] = ['full', 'half', 'peek'];

export function useMedia(query: string) {
  return useSyncExternalStore((f) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(query).matches);
}
/** Wide windows and phones on their side show the sheet as a panel beside the globe. */
export const PANEL = '(min-width: 700px), (orientation: landscape) and (max-height: 500px)';

/** Moves an element with a spring, straight on the element, so that React has nothing to do while it moves. */
function useSpringY(ref: RefObject<HTMLElement | null>, onRest?: () => void) {
  const rest = useRef(onRest);
  rest.current = onRest;
  const [it] = useState(() => {
    const spring = new Spring(0, 0.42, 0.9);
    let frame = 0;
    let before = 0;
    const paint = () => { if (ref.current) ref.current.style.transform = `translate3d(0, ${spring.value.toFixed(2)}px, 0)`; };
    const loop = (ms: number) => {
      const busy = spring.step(before ? (ms - before) / 1000 : 1 / 60, 0.2);
      before = ms;
      paint();
      if (busy) frame = requestAnimationFrame(loop);
      else { frame = 0; rest.current?.(); }
    };
    return {
      get value() { return spring.value; },
      hold(y: number) { cancelAnimationFrame(frame); frame = 0; spring.jump(y); paint(); },
      go(y: number, speed = 0) {
        if (calm()) { spring.jump(y); paint(); return void rest.current?.(); }
        spring.target = y;
        spring.speed = speed;
        before = 0;
        if (!frame) frame = requestAnimationFrame(loop);
      },
      stop() { cancelAnimationFrame(frame); frame = 0; },
    };
  });
  useEffect(() => () => it.stop(), []);
  return it;
}

interface Pull {
  /** May this touch move the sheet? Otherwise the list inside scrolls. */
  takes: (dy: number, on: Node) => boolean;
  start: () => number;
  move: (y: number) => void;
  end: (y: number, speed: number) => void;
  across?: { move: (dx: number) => void; end: (dx: number, speed: number) => void };
}
/** Dragging with a finger anywhere on the sheet, or with the mouse on its head. */
function usePull(ref: RefObject<HTMLElement | null>, head: RefObject<HTMLElement | null>, pull: Pull, on: boolean) {
  const now = useRef(pull);
  now.current = pull;
  useEffect(() => {
    const el = ref.current;
    const top = head.current;
    if (!el || !top) return;
    let from: { x: number; y: number; at: number; on: Node } | null = null;
    let way: 'sheet' | 'across' | 'none' | null = null;
    let last = { p: 0, t: 0, speed: 0 };
    const begin = (x: number, y: number, on: Node) => { from = { x, y, at: 0, on }; way = null; last = { p: 0, t: performance.now(), speed: 0 }; };
    const track = (p: number) => {
      const t = performance.now();
      const dt = Math.max(1, t - last.t) / 1000;
      last = { p, t, speed: last.speed + ((p - last.p) / dt - last.speed) * Math.min(1, dt / 0.04) };
    };
    const go = (x: number, y: number) => {
      if (!from || way === 'none') return false;
      const [dx, dy] = [x - from.x, y - from.y];
      if (!way) {
        if (Math.hypot(dx, dy) < 7) return false;
        if (Math.abs(dx) > Math.abs(dy) * 1.2) way = now.current.across ? 'across' : 'none';
        else way = on && now.current.takes(dy, from.on) ? 'sheet' : 'none';
        if (way === 'sheet') from.at = now.current.start() - dy;
        if (way === 'none') return false;
      }
      if (way === 'sheet') { track(from.at + dy); now.current.move(from.at + dy); }
      else { track(dx); now.current.across!.move(dx); }
      return true;
    };
    const finish = () => {
      const speed = performance.now() - last.t < 90 ? last.speed : 0;
      if (way === 'sheet') now.current.end(last.p, speed);
      if (way === 'across') now.current.across!.end(last.p, speed);
      const did = way === 'sheet' || way === 'across';
      from = null;
      way = null;
      return did;
    };
    const ts = (e: TouchEvent) => { if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.target as Node); else if (from) finish(); };
    const tm = (e: TouchEvent) => { if (go(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); };
    const te = () => void finish();
    const mm = (e: PointerEvent) => void go(e.clientX, e.clientY);
    const mu = () => {
      removeEventListener('pointermove', mm);
      removeEventListener('pointerup', mu);
      if (finish()) addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true });
    };
    const md = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button || (e.target as HTMLElement).closest('input')) return;
      begin(e.clientX, e.clientY, e.target as Node);
      addEventListener('pointermove', mm);
      addEventListener('pointerup', mu);
    };
    el.addEventListener('touchstart', ts, { passive: true });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te);
    el.addEventListener('touchcancel', te);
    top.addEventListener('pointerdown', md);
    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', te);
      el.removeEventListener('touchcancel', te);
      top.removeEventListener('pointerdown', md);
      mu();
    };
  }, [on]);
}

/** The sheet over the globe, with three resting heights. */
export function MapSheet({ detent, onDetent, head, children, onSwipe, view }: { detent: Detent; onDetent: (d: Detent) => void; head: ReactNode; children: ReactNode; onSwipe?: (step: 1 | -1) => void; view: string }) {
  const { t, lang } = useT();
  const panel = useMedia(PANEL);
  const box = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Record<Detent, number>>({ full: 0, half: 0, peek: 0 });
  const y = useSpringY(box);
  const ready = useRef(false);

  useLayoutEffect(() => {
    const measure = () => {
      const all = box.current!.offsetHeight;
      const tabs = document.querySelector('.tabbar')?.getBoundingClientRect();
      const bar = tabs?.height ? box.current!.parentElement!.getBoundingClientRect().bottom - tabs.top + 6 : 0;
      const peek = Math.max(0, all - top.current!.offsetHeight - bar);
      setPlaces({ full: 0, peek, half: Math.min(peek, Math.max(0, Math.round(all - Math.max(innerHeight * 0.52, top.current!.offsetHeight + bar + 130)))) });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    watch.observe(top.current!);
    measure();
    return () => watch.disconnect();
  }, [panel]);

  useLayoutEffect(() => {
    if (!places.peek && !panel) return;
    const to = panel ? 0 : places[detent];
    box.current!.style.setProperty('--hidden', `${to}px`);
    if (ready.current && !panel) y.go(to);
    else y.hold(to);
    ready.current = true;
  }, [detent, places, panel]);

  useLayoutEffect(() => { body.current!.scrollTop = 0; }, [view]);

  const slide = (dx: number, how = '') => { const s = body.current!.firstElementChild as HTMLElement; s.style.transition = how; s.style.transform = dx ? `translateX(${dx}px)` : ''; s.style.opacity = String(1 - Math.min(0.6, Math.abs(dx) / 400)); };
  usePull(box, top, {
    takes: (dy, on) => !panel && (detent !== 'full' || top.current!.contains(on) || (dy > 0 && body.current!.scrollTop <= 0)),
    start: () => y.value,
    move: (v) => y.hold(v < 0 ? rubber(v, 40) : v > places.peek ? places.peek + rubber(v - places.peek, 60) : v),
    end: (v, speed) => {
      const to = landing(v, speed);
      const next = ORDER.reduce((a, b) => (Math.abs(places[b] - to) < Math.abs(places[a] - to) ? b : a));
      tick();
      if (next === detent) y.go(places[next], speed);
      else onDetent(next);
    },
    across: onSwipe && {
      move: (dx) => slide(dx),
      end: (dx, speed) => {
        const to = dx + speed * 0.12;
        if (Math.abs(to) < 90) return slide(0, 'transform 0.4s var(--spring), opacity 0.3s');
        tick();
        slide(0);
        const forward = to < 0;
        onSwipe((lang === 'ur') === forward ? -1 : 1);
      },
    },
  }, !panel);

  const bigger = () => onDetent(detent === 'peek' ? 'half' : detent === 'half' ? 'full' : 'peek');
  return (
    <section className="sheet glass" ref={box} aria-label={t('homeTitle')} data-detent={panel ? 'panel' : detent}>
      <div className="sheet-head" ref={top}>
        {!panel && <button type="button" className="grabber" onClick={bigger} aria-expanded={detent !== 'peek'} aria-label={t('resize')}><i /></button>}
        {head}
      </div>
      <div className="sheet-body" ref={body} onFocus={(e) => { if (!panel && detent === 'peek' && e.target.matches(':focus-visible')) onDetent('half'); }}>{children}</div>
    </section>
  );
}

/** A sheet that asks for attention. Swipe it down, tap outside or press Escape to close it. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useT();
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const y = useSpringY(box, () => leaving.current && onClose());
  const leave = (speed = 0) => {
    leaving.current = true;
    box.current!.classList.add('leaving');
    y.go(box.current!.offsetHeight + 40, speed);
  };
  useLayoutEffect(() => {
    const d = box.current!;
    d.showModal();
    if (!calm()) { y.hold(d.offsetHeight); y.go(0); }
    return () => d.close();
  }, []);
  usePull(box, top, {
    takes: (dy, on) => dy > 0 && (top.current!.contains(on) || body.current!.scrollTop <= 0),
    start: () => y.value,
    move: (v) => y.hold(v < 0 ? rubber(v, 30) : v),
    end: (v, speed) => { tick(); if (landing(v, speed) > box.current!.offsetHeight * 0.4) leave(speed); else y.go(0, speed); },
  }, true);
  return (
    <dialog className="modal" ref={box} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); leave(); }} onClick={(e) => { if (e.target === box.current) leave(); }}>
      <div className="modal-in">
        <div className="modal-head" ref={top}>
          <i className="grab" />
          <h2 id={id}>{title}</h2>
          <button type="button" className="text-button" onClick={() => leave()}>{t('done')}</button>
        </div>
        <div className="modal-body" ref={body}>{children}</div>
      </div>
    </dialog>
  );
}

export interface MenuItem { text: string; icon: ReactNode; go: () => void }
/** The menu that opens under a long press or a right click. */
export function ContextMenu({ x, y, title, items, onClose }: { x: number; y: number; title: string; items: MenuItem[]; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(10, Math.min(innerWidth - r.width - 10, x - r.width / 2))}px`;
    el.style.top = `${y + r.height + 24 > innerHeight ? Math.max(10, y - r.height - 18) : y + 14}px`;
    const before = document.activeElement as HTMLElement | null;
    el.querySelector('button')!.focus({ preventScroll: true });
    // the finger that opened the menu is still down, so start listening when it has gone
    const out = (e: Event) => { if (!el.contains(e.target as Node)) onClose(); };
    const wait = setTimeout(() => addEventListener('pointerdown', out, true), 50);
    return () => { clearTimeout(wait); removeEventListener('pointerdown', out, true); before?.focus?.({ preventScroll: true }); };
  }, []);
  const key = (e: React.KeyboardEvent) => {
    const all = [...box.current!.querySelectorAll('button')];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); onClose(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); all[(i + 1) % all.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); all[(i - 1 + all.length) % all.length].focus(); }
  };
  return (
    <div className="menu glass" role="menu" aria-label={title} ref={box} onKeyDown={key} onContextMenu={(e) => e.preventDefault()}>
      <p aria-hidden="true">{title}</p>
      {items.map((k) => <button key={k.text} type="button" role="menuitem" onClick={() => { onClose(); k.go(); }}><span>{k.text}</span>{k.icon}</button>)}
    </div>
  );
}

export const CloseButton = ({ onClick }: { onClick: () => void }) => {
  const { t } = useT();
  return <button type="button" className="round" onClick={onClick} aria-label={t('close')}><Close /></button>;
};
