import { useRef, useState } from 'react';
import { brake, type Braker, type Drive, type Driver, GRIP, REACTION, safeSpeed, type Surface } from '../braking';
import { useFiles } from '../data';
import { type Key, num, pct, useT } from '../i18n';
import { RoadView } from '../RoadView';
import { tick } from '../spring';
import { Choice, Slider } from '../ui';

export function Brake() {
  const { lang, t } = useT();
  const files = useFiles('patterns.json');
  const [drive, setDrive] = useState<Drive>({ kmh: 70, vehicle: 'motorbike', surface: 'dry', driver: 'alert', gap: 50 });
  const [plays, setPlays] = useState(0);
  const road = useRef<HTMLDivElement>(null);
  const go = () => {
    if (state === 'running') return;
    setState('running');
    setPlays(plays + 1);
    // on a phone the button is below the road, so bring the road back into view
    const box = road.current!.getBoundingClientRect();
    if (box.top < 60 || box.bottom > innerHeight) scrollTo({ top: scrollY + box.top - 72, behavior: 'smooth' });
  };
  const [state, setState] = useState<'ready' | 'running' | 'done'>('ready');
  const set = (part: Partial<Drive>) => {
    setDrive({ ...drive, ...part });
    setState('ready');
  };
  const r = brake(drive);
  const safe = safeSpeed(drive);
  const hit = Math.max(1, Math.round(r.hitKmh));
  const p = files.data?.['patterns.json'];
  const speeding = p ? p.segments.all.cause[p.causes.indexOf('speed')].n / p.segments.all.n : null;
  const reach = Math.max(r.total, drive.gap) * 1.06;
  const share = (m: number) => `${(m / reach) * 100}%`;
  // the total is added up from the rounded parts, so that the numbers on the page add up too
  const tenth = (n: number) => Math.round(n * 10) / 10;
  const sum = tenth(tenth(r.thinking) + tenth(r.braking));
  const spare = num(Math.max(0, drive.gap - sum), 1);
  const need = num(sum, 1);

  return (
    <div className="check brake">
      <header className="page-head">
        <h1>{t('brakeTitle')}</h1>
        <p className="lead">{t('brakeLead', { p: speeding === null ? '…' : pct(speeding) })}</p>
      </header>
      <div className="road-box" ref={road}>
        <RoadView drive={drive} hour={10} playing={plays} onDone={() => { setState('done'); tick(r.stops ? 12 : 60); }} sign={{ big: t('kmh', { n: drive.kmh }), small: t(drive.surface), rtl: lang === 'ur' }} />
        {state === 'done' && <p className={`outcome ${r.stops ? 'good' : 'bad'}`}>{r.stops ? t('stops', { n: spare }) : t('hits', { n: hit })}</p>}
      </div>
      <form className="panel" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <Slider label={t('speed')} text={t('kmh', { n: drive.kmh })} value={drive.kmh} min={20} max={130} step={5} onChange={(kmh) => set({ kmh })} />
        <Slider label={t('gap')} text={t('m', { n: drive.gap })} value={drive.gap} min={10} max={150} step={5} onChange={(gap) => set({ gap })} />
        <Choice label={t('vehicle')} value={drive.vehicle} options={(['motorbike', 'car', 'bus', 'truck'] as Braker[]).map((v) => [v, t(`v_${v}` as Key)])} onChange={(vehicle) => set({ vehicle })} />
        <Choice label={t('surface')} value={drive.surface} options={(Object.keys(GRIP.car) as Surface[]).map((v) => [v, t(v)])} onChange={(surface) => set({ surface })} />
        <Choice label={t('driver')} value={drive.driver} options={(Object.keys(REACTION) as Driver[]).map((v) => [v, t(v)])} onChange={(driver) => set({ driver })} />
        <button type="submit" className="button strong" disabled={state === 'running'}>{t(state === 'running' ? 'braking' : state === 'done' ? 'again' : 'brakeNow')}</button>
      </form>
      <section className="result" aria-live="polite" aria-atomic="true">
        <h2>{r.stops ? t(state === 'done' ? 'stops' : 'wouldStop', { n: spare }) : t(state === 'done' ? 'hits' : 'wouldHit', { n: hit })}</h2>
        <div className="stopping" role="img" aria-label={`${t('thinking')} ${t('m', { n: num(r.thinking) })}, ${t('brakingPart')} ${t('m', { n: num(r.braking) })}, ${t('rickshawAt')} ${t('m', { n: drive.gap })}`}>
          <i className="think" style={{ inlineSize: share(r.thinking) }} />
          <i className="slow" style={{ inlineSize: share(r.braking) }} />
          <span className={`there${drive.gap / reach > 0.5 ? ' late' : ''}`} style={{ insetInlineStart: share(drive.gap) }}><em>{t('rickshawAt')}, {t('m', { n: drive.gap })}</em></span>
        </div>
        <ul className="keys">
          <li><i className="think" />{t('thinking')} <b>{t('m', { n: num(r.thinking, 1) })}</b></li>
          <li><i className="slow" />{t('brakingPart')} <b>{t('m', { n: num(r.braking, 1) })}</b></li>
        </ul>
        <p>{r.stops ? t('stopsNote', { n: need, g: drive.gap }) : <>{t('hitsNote', { n: need, g: drive.gap })} {t('hitsLike', { n: num((r.hitKmh / 3.6) ** 2 / 19.62, 1) })}</>}</p>
        <p><b>{safe ? t('safe', { n: safe }) : t('safeNone')}</b></p>
        <details><summary>{t('brakeHow')}</summary><p className="note">{t('brakeHowText')}</p></details>
      </section>
    </div>
  );
}
