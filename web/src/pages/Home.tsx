import { useEffect, useRef, useState } from 'react';
import { brake } from '../braking';
import { type CrashPlace, type Districts, useFiles } from '../data';
import { arrived, useGlobe } from '../GlobeView';
import { dayName, num, pct, useT } from '../i18n';
import { Chevron, VehicleIcon } from '../icons';
import { homeQuery } from '../route';
import type { Globe, Insets, Shot } from '../scene/globe';
import { tick } from '../spring';
import { Ready } from '../ui';

const FIRE = 'ahmedpur-east';
const killed = (p: CrashPlace) => p.crashes.reduce((s, c) => s + c.killed, 0);
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The four pictures. On wide windows the words stand beside the globe, on phones above it. */
function shots(g: Globe, w: number, h: number): Shot[] {
  const rtl = document.documentElement.dir === 'rtl';
  const wide = w >= 900 || w > h * 1.15;
  const side: Insets = wide ? { top: 60, bottom: 20, left: rtl ? 0 : w * 0.4, right: rtl ? w * 0.4 : 0 } : { top: Math.min(h * 0.44, 380), bottom: 96, left: 0, right: 0 };
  const hero: Insets = wide ? { top: h * (h < 500 ? 0.66 : 0.42), bottom: 0, left: 0, right: 0 } : { top: h * 0.46, bottom: 70, left: 0, right: 0 };
  return [
    { lon: 66, lat: 24, d: Math.max(1.55, g.reach(24, 18, hero)), pins: 1, rise: 0, insets: hero },
    { lon: 69.8, lat: 30.1, d: g.reach(17.5, 13, side), pins: 1, rise: 0, insets: side },
    { lon: 71.26, lat: 29.4, d: g.reach(8.5, 6.5, side), pins: 1, rise: 0, insets: side },
    { lon: 72.4, lat: 31.1, d: g.reach(9.5, 8, side), pins: 0, rise: 1, insets: side },
  ];
}
function between(all: Shot[], at: number): Shot {
  const i = Math.min(all.length - 2, Math.max(0, Math.floor(at)));
  const [a, b] = [all[i], all[i + 1]];
  const k = ease((Math.min(at, all.length - 1) - i - 0.3) / 0.7);
  const edge = (e: keyof Insets) => mix(a.insets[e], b.insets[e], k);
  return { lon: mix(a.lon, b.lon, k), lat: mix(a.lat, b.lat, k), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), k)), pins: mix(a.pins, b.pins, k), rise: mix(a.rise, b.rise, k), insets: { top: edge('top'), right: edge('right'), bottom: edge('bottom'), left: edge('left') } };
}

function Story({ places, data }: { places: CrashPlace[]; data: Districts }) {
  const { lang, t } = useT();
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const fire = places.find((p) => p.id === FIRE)!;
  const at = useRef(0);
  const open = (id: string | null) => {
    if (!id) return;
    tick();
    arrived();
    location.hash = `#/globe?${homeQuery({ layer: at.current > 2.65 ? 'districts' : 'crashes', at: id })}`;
  };
  const { globe, canvas, labels } = useGlobe({ places, districts: data.districts, story: true, onPick: open, onFail: () => setFailed(true), ready: () => {} });

  useEffect(() => {
    const el = box.current!;
    const parts = [...el.querySelectorAll<HTMLElement>('.chapter')];
    let frame = 0;
    let first = true;
    let marked: boolean | null = null;
    const look = () => {
      frame = 0;
      const h = el.querySelector('.stage')!.clientHeight;
      const rects = parts.map((p) => p.getBoundingClientRect());
      const i = Math.max(0, rects.findLastIndex((r) => r.top <= 1));
      at.current = i + Math.min(1, Math.max(0, -rects[i].top / rects[i].height));
      parts.forEach((p, k) => {
        // words arrive and leave with the scroll, never on a timer
        const [r, words] = [rects[k], p.firstElementChild as HTMLElement];
        const come = k ? ease((h * 0.78 - r.top) / (h * 0.5)) : 1;
        const go = 1 - ease((h * 1.02 - r.bottom) / (h * 0.4));
        words.style.opacity = String(Math.min(come, go));
        words.style.visibility = Math.min(come, go) < 0.02 ? 'hidden' : '';
      });
      el.querySelector<HTMLElement>('.scrim')!.style.opacity = String(ease(at.current / 0.9));
      if (!globe || el.getBoundingClientRect().bottom < 0) return;
      globe.shot(between(shots(globe, el.clientWidth, h), at.current), first);
      const mark = at.current > 1.72 && at.current < 2.5;
      if (mark !== marked) globe.mark(mark ? FIRE : null, mark ? fire[lang] : '');
      marked = mark;
      first = false;
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    addEventListener('scroll', soon, { passive: true });
    const size = new ResizeObserver(() => { first = true; soon(); });
    size.observe(el);
    return () => { removeEventListener('scroll', soon); size.disconnect(); cancelAnimationFrame(frame); };
  }, [globe, lang]);

  const all = { n: num(places.reduce((s, p) => s + p.crashes.length, 0)), d: num(places.reduce((s, p) => s + killed(p), 0)), y: Math.min(...places.flatMap((p) => p.crashes.map((c) => Number(c.date.slice(0, 4))))) };
  return (
    <div className="story" ref={box}>
      <div className="stage">
        {!failed && <canvas ref={canvas} className="globe" role="img" aria-label={t('storyLabel')} />}
        <div className="scrim" />
        <div className="globe-labels" ref={labels} aria-hidden="true" dir="ltr" />
      </div>
      <section className="chapter opening">
        <div>
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroLead', all)}</p>
          <p className="actions"><a className="button strong" href="#/globe">{t('explore')}</a><a className="more" href="#/check">{t('checkLink')}<Chevron /></a></p>
        </div>
      </section>
      <section className="chapter"><div><h2>{t('tollTitle', all)}</h2><p>{t('tollText', all)}</p></div></section>
      <section className="chapter">
        <div>
          <h2>{t('fireTitle', { d: num(killed(fire)) })}</h2>
          <p>{t('fireText')}</p>
          <p className="actions"><a className="more" href={`#/globe?at=${FIRE}`} onClick={arrived}>{t('showDetails')}<Chevron /></a></p>
        </div>
      </section>
      <section className="chapter last">
        <div>
          <h2>{t('dayTitle', { d: num(data.punjab.perDay) })}</h2>
          <p>{t('dayText', { n: num(data.punjab.crashes), from: dayName(data.from, lang), to: dayName(data.to, lang) })}</p>
          <p className="actions"><a className="more" href="#/globe?show=districts" onClick={arrived}>{t('seeDistricts')}<Chevron /></a></p>
        </div>
      </section>
    </div>
  );
}

function Tiles() {
  const { t } = useT();
  const files = useFiles('patterns.json', 'national.json');
  const p = files.data?.['patterns.json'];
  const n = files.data?.['national.json'];
  const truck = p && { all: p.segments.all, g: p.segments.all.vehicle[p.vehicles.indexOf('truck')] };
  const punjab = n?.police2024.find((k) => k.id === 'Punjab');
  const gap = n && punjab && n.rescue.find((k) => k.year === '2024')!.crashes / (punjab.fatal + punjab.nonfatal);
  const stop = brake({ kmh: 70, vehicle: 'motorbike', surface: 'dry', driver: 'alert', gap: 50 });
  const tenth = (v: number) => Math.round(v * 10) / 10;
  const metres = tenth(tenth(stop.thinking) + tenth(stop.braking));
  return (
    <section className="tiles" aria-labelledby="closer">
      <h2 id="closer">{t('moreTitle')}</h2>
      <div className="bento">
        <a className="tile road-tile" href="#/check">
          <span><b>{t('checkTitle')}</b>{t('tileCheck')}<em>{t('checkLink')}<Chevron /></em></span>
          <img src={`${import.meta.env.BASE_URL}road.webp`} width="1200" height="760" alt="" loading="lazy" decoding="async" />
        </a>
        <a className="tile" href="#/brake">
          <span><b>{t('brakeTitle')}</b>{t('tileBrake', { n: num(metres, 1) })}<em>{t('navBrake')}<Chevron /></em></span>
          <i className="skid" style={{ '--think': `${(stop.thinking / stop.total) * 100}%` } as React.CSSProperties}><VehicleIcon v="motorbike" /></i>
        </a>
        <a className="tile" href="#/patterns"><span><strong className="red-text">{truck ? pct(truck.g.died! / truck.all.died!) : '…'}</strong>{truck && t('tileTruck', { p: pct(truck.g.n / truck.all.n) })}<em>{t('tileTruckLink')}<Chevron /></em></span></a>
        <a className="tile" href="#/map"><span><b>{gap ? t('tileGap', { x: num(gap) }) : '…'}</b>{t('tileGapText')}<em>{t('tileGapLink')}<Chevron /></em></span></a>
        <a className="tile green-tile" href="#/data"><span><b>{t('tileOpen')}</b>{t('tileOpenText')}<em>{t('tileOpenLink')}<Chevron /></em></span></a>
      </div>
    </section>
  );
}

export function Home() {
  const files = useFiles('crashes.json', 'districts.json');
  return (
    <>
      <Ready from={files}>{(f) => <Story places={f['crashes.json'].places} data={f['districts.json']} />}</Ready>
      <Tiles />
    </>
  );
}
