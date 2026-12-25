import { geoMercator, geoPath } from 'd3-geo';
import { useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { type District, type Districts, type National, type Shapes, useFiles } from '../data';
import { dayName, type Key, num, pct, useT } from '../i18n';
import { placeName } from '../places';
import { Bars, Figure, Ready, Table } from '../ui';

type Metric = 'rate' | 'crashes' | 'share';
/** Two long names side by side need to step apart. */
const NUDGE: Record<string, [number, number]> = { Muzaffargarh: [-6, 26], Multan: [6, -8] };
const W = 640;
const H = 660;

function PunjabMap({ topology, data, metric, chosen, onChoose }: { topology: Topology; data: Districts; metric: Metric; chosen: string | null; onChoose: (id: string | null) => void }) {
  const { lang, t } = useT();
  const drawn = useMemo(() => {
    const layer = (name: string) => feature(topology, topology.objects[name] as GeometryCollection<{ id: string }>) as Shapes;
    const districts = layer('districts');
    const path = geoPath(geoMercator().fitExtent([[14, 14], [W - 14, H - 14]], districts)).digits(1);
    return {
      districts: districts.features.map((f) => ({ id: f.properties.id, d: path(f)!, at: path.centroid(f), room: path.bounds(f)[1][0] - path.bounds(f)[0][0] })),
      around: layer('provinces').features.filter((f) => f.properties.id !== 'Punjab').map((f) => ({ id: f.properties.id, d: path(f)! })),
    };
  }, [topology]);
  const value = useMemo(() => new Map(data.districts.map((d) => [d.id, d])), [data]);
  const breaks = useMemo(() => {
    const v = data.districts.map((d) => d[metric]).sort((a, b) => a - b);
    return [1, 2, 3, 4].map((i) => v[Math.floor((v.length * i) / 5)]);
  }, [data, metric]);
  const step = (n: number) => breaks.filter((b) => n >= b).length;
  const show = (n: number) => (metric === 'share' ? pct(n) : num(n));
  const top = Math.max(...data.districts.map((d) => d[metric]));
  const low = Math.min(...data.districts.map((d) => d[metric]));
  const edges = [low, ...breaks, top];
  return (
    <div className="map">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t('mapTitle')}>
        <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" className="hatch" /></pattern></defs>
        {drawn.around.map((a) => <path key={a.id} d={a.d} className={a.id === 'Disputed territory' ? 'around disputed' : 'around'}><title>{a.id === 'Disputed territory' ? t('disputed') : placeName(a.id, lang)}</title></path>)}
        {drawn.districts.map((s) => {
          const d = value.get(s.id)!;
          const text = `${placeName(s.id, lang)}: ${show(d[metric])}`;
          return (
            <path key={s.id} d={s.d} className={`district s${step(d[metric])}${chosen === s.id ? ' on' : ''}`} tabIndex={0} role="button" aria-pressed={chosen === s.id} aria-label={text}
              onClick={() => onChoose(chosen === s.id ? null : s.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoose(chosen === s.id ? null : s.id); } }}>
              <title>{text}</title>
            </path>
          );
        })}
        {chosen && <path className="chosen" d={drawn.districts.find((s) => s.id === chosen)!.d} />}
        {drawn.districts.map((s) => {
          // a name is written only where it fits; phones use larger letters, so fewer names fit
          const wide = placeName(s.id, lang).length * (lang === 'ur' ? 5.4 : 6.5);
          return wide > s.room * 1.12 ? null : <text key={s.id} x={s.at[0] + (NUDGE[s.id]?.[0] ?? 0)} y={s.at[1] + 4 + (NUDGE[s.id]?.[1] ?? 0)} className={wide * 1.36 > s.room * 1.12 ? 'big-only' : ''}>{placeName(s.id, lang)}</text>;
        })}
      </svg>
      <ol className="scale" dir="ltr">{edges.slice(0, -1).map((e, i) => <li key={i}><i className={`s${i}`} />{i === 4 ? `${show(e)}+` : `${show(e)}`}</li>)}</ol>
    </div>
  );
}

function DistrictCard({ d, data, onClose }: { d: District; data: Districts; onClose: () => void }) {
  const { lang, t } = useT();
  const rank = 1 + data.districts.filter((o) => o.rate > d.rate).length;
  return (
    <div className="district-card" aria-live="polite">
      <button type="button" className="close" onClick={onClose} aria-label={t('close')}>×</button>
      <h2>{placeName(d.id, lang)}</h2>
      <p className="big"><b>{num(d.rate, 1)}</b> {t('perMonth')}</p>
      <dl>
        <dt>{t('rankLabel')}</dt><dd>{t('rank', { a: rank, b: data.districts.length })}</dd>
        <dt>{t('crashesIn', { d: data.days })}</dt><dd>{num(d.crashes)}</dd>
        <dt>{t('perDay')}</dt><dd>{num(d.perDay, 1)}</dd>
        <dt>{t('byShare')}</dt><dd>{pct(d.share)}</dd>
        <dt>{t('since')}</dt><dd>{num(d.since2004)}</dd>
        <dt>{t('population')}</dt><dd>{num(d.people)}</dd>
      </dl>
    </div>
  );
}

/** Deaths by year as a line. Years the source leaves out stay empty. */
function Yearly({ rows }: { rows: National['yearly'] }) {
  const { t } = useT();
  const [at, setAt] = useState(rows.length - 1);
  const w = 720;
  const h = 250;
  const x = (y: number) => 78 + ((y - rows[0].at) / (rows[rows.length - 1].at - rows[0].at)) * (w - 112);
  const y = (n: number) => h - 34 - (n / 7000) * (h - 56);
  const parts = rows.reduce<National['yearly'][]>((all, r, i) => {
    if (!i || r.at - rows[i - 1].at > 1) all.push([]);
    all[all.length - 1].push(r);
    return all;
  }, []);
  const r = rows[at];
  return (
    <div className="line-chart" dir="ltr">
      <p className="reading" aria-live="polite"><b>{r.year}</b> {num(r.killed)} {t('killed')}, {num(r.injured)} {t('injured')}</p>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={t('yearTitle')} onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - box.left) / box.width) * w;
        setAt(rows.reduce((best, k, i) => (Math.abs(x(k.at) - px) < Math.abs(x(rows[best].at) - px) ? i : best), 0));
      }}>
        {[0, 2000, 4000, 6000].map((n) => <g key={n}><path className="grid" d={`M60 ${y(n)}H${w - 20}`} /><text x="54" y={y(n) + 4} textAnchor="end">{num(n)}</text></g>)}
        {rows.filter((k) => [2007, 2010, 2013, 2016, 2019, 2023].includes(k.at)).map((k) => <text key={k.at} x={x(k.at)} y={h - 10} textAnchor="middle">{k.year}</text>)}
        {parts.map((p) => <path key={p[0].at} className="series" d={p.map((k, i) => `${i ? 'L' : 'M'}${x(k.at)} ${y(k.killed)}`).join('')} />)}
        {rows.map((k) => <circle key={k.at} cx={x(k.at)} cy={y(k.killed)} r="3.500" />)}
        <path className="cross" d={`M${x(r.at)} 16V${h - 34}`} />
        <circle className="now" cx={x(r.at)} cy={y(r.killed)} r="6" />
      </svg>
    </div>
  );
}

export function MapPage() {
  const { lang, t } = useT();
  const files = useFiles('map.json', 'districts.json', 'national.json');
  const [metric, setMetric] = useState<Metric>('rate');
  const [chosen, setChosen] = useState<string | null>(null);
  const names: Record<Metric, Key> = { rate: 'byRate', crashes: 'byCount', share: 'byShare' };
  return (
    <Ready from={files}>
      {(f) => {
        const data = f['districts.json'];
        const national = f['national.json'];
        const units: Record<Metric, string> = { rate: t('perMonth'), crashes: t('crashesIn', { d: data.days }), share: t('ofCalls') };
        const sorted = [...data.districts].sort((a, b) => b[metric] - a[metric]);
        const d = data.districts.find((k) => k.id === chosen);
        const punjab = national.police2024.find((p) => p.id === 'Punjab')!;
        const police = punjab.fatal + punjab.nonfatal;
        const rescue = national.rescue.find((r) => r.year === '2024')!;
        const total = national.police2024.reduce((s, p) => s + p.fatal + p.nonfatal, 0);
        return (
          <div className="stack">
            <header className="page-head">
              <h1>{t('mapTitle')}</h1>
              <p className="lead">{t('mapLead', { n: num(data.punjab.crashes), from: dayName(data.from, lang), to: dayName(data.to, lang), d: num(data.punjab.perDay) })}</p>
            </header>
            <section className="map-area">
              <div>
                <div className="tabs" role="group" aria-label={t('show')}>
                  {(Object.keys(names) as Metric[]).map((m) => <button key={m} type="button" aria-pressed={m === metric} onClick={() => setMetric(m)}>{t(names[m])}</button>)}
                </div>
                <p className="unit">{units[metric]}</p>
                <PunjabMap topology={f['map.json']} data={data} metric={metric} chosen={chosen} onChoose={setChosen} />
              </div>
              <div className="map-side">
                {d ? <DistrictCard d={d} data={data} onClose={() => setChosen(null)} /> : <p className="pick">{t('pick')}</p>}
                <h2 className="small">{t('ranking')}</h2>
                <ol className="ranking" tabIndex={0} aria-label={t('ranking')}>
                  {sorted.map((k) => (
                    <li key={k.id}><button type="button" aria-pressed={k.id === chosen} onClick={() => setChosen(k.id === chosen ? null : k.id)}>
                      <span>{placeName(k.id, lang)}</span><i style={{ inlineSize: `${(k[metric] / sorted[0][metric]) * 100}%` }} /><b>{metric === 'share' ? pct(k.share) : num(k[metric], metric === 'rate' ? 1 : 0)}</b>
                    </button></li>
                  ))}
                </ol>
              </div>
            </section>
            <p className="note">{t('mapNote')}</p>
            <div className="pair">
              <Figure title={t('gapTitle', { x: num(rescue.crashes / police) })} lead={t('gapLead')}>
                <Bars max={rescue.crashes * 1.25} bars={[{ key: 'p', label: t('police'), value: police, text: num(police) }, { key: 'r', label: t('rescue'), value: rescue.crashes, text: num(rescue.crashes) }]} />
              </Figure>
              <Figure title={t('deathsTitle')} note={t('deathsNote')}>
                <Bars tone="red" max={6000} bars={national.rescue.map((r) => ({ key: r.year, label: r.year + (r.partial ? '*' : ''), value: r.deaths, text: num(r.deaths) }))} />
              </Figure>
            </div>
            <Figure title={t('yearTitle')} note={t('yearNote')} table={{ head: ['', t('killed'), t('injured')], rows: national.yearly.map((r) => [r.year, num(r.killed), num(r.injured)]) }}>
              <Yearly rows={national.yearly} />
            </Figure>
            <Figure title={t('provTitle')} note={t('provNote', { n: num(total) })}>
              <Table caption={t('provTitle')} head={[t('province'), t('fatal'), t('nonfatal'), t('all')]} rows={national.police2024.map((p) => [placeName(p.id, lang), num(p.fatal), num(p.nonfatal), num(p.fatal + p.nonfatal)])} />
            </Figure>
          </div>
        );
      }}
    </Ready>
  );
}
