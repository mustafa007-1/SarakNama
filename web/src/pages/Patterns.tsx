import { useState } from 'react';
import { type Group, type Segment, useFiles } from '../data';
import { dayName, hourName, type Key, num, pct, useT } from '../i18n';
import { type Bar, Bars, Choice, Columns, Figure, Ready, Select } from '../ui';

type Metric = 'people' | 'died' | 'serious';
const DAYS: Key[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MONTHS: Key[] = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const FEWEST = 50; // below this, one death would swing the rate

function Grid({ grid }: { grid: number[][] }) {
  const { lang, t } = useT();
  const [at, setAt] = useState<[number, number] | null>(null);
  const top = Math.max(...grid.flat(), 1);
  const [d, h] = at ?? grid.reduce<[number, number]>((best, row, i) => row.reduce<[number, number]>((b, n, j) => (n > grid[b[0]][b[1]] ? [i, j] : b), best), [0, 0]);
  return (
    <>
      <p className="reading" aria-live="polite"><b>{t('gridCell', { day: t(DAYS[d]), hour: hourName(h, lang), n: num(grid[d][h]) })}</b></p>
      <div className="grid" dir="ltr" role="img" aria-label={t('gridTitle')} onPointerLeave={() => setAt(null)}>
        {grid.map((row, i) => (
          <div key={i} className="grid-row">
            <small dir="auto">{t(DAYS[i])}</small>
            {row.map((n, j) => <i key={j} className={i === d && j === h ? 'on' : ''} style={{ '--k': n / top } as React.CSSProperties} onPointerEnter={() => setAt([i, j])} onPointerDown={() => setAt([i, j])} />)}
          </div>
        ))}
        <div className="grid-row hours"><small />{Array.from({ length: 24 }, (_, j) => <span key={j}>{j % 6 === 0 ? (lang === 'en' ? hourName(j, 'en') : `${j}:00`) : ''}</span>)}</div>
      </div>
      <p className="grid-key"><span>{t('least')}</span><i /><span>{t('most')}</span></p>
    </>
  );
}

export function Patterns() {
  const { lang, t } = useT();
  const files = useFiles('patterns.json');
  const [segment, setSegment] = useState('all');
  const [metric, setMetric] = useState<Metric>('people');
  return (
    <Ready from={files}>
      {(f) => {
        const p = f['patterns.json'];
        const s: Segment = p.segments[segment];
        const all = p.segments.all;
        const rate = (g: Group, k: 'died' | 'serious') => (g.n < FEWEST || g[k] === null ? null : (g[k] / g.n) * 1000);
        const bar = (key: string, label: string, g: Group): Bar => {
          const v = metric === 'people' ? g.n : rate(g, metric);
          return { key, label, value: v, text: v === null ? t('few') : num(v), tip: `${label}: ${t('n', { n: num(g.n) })}${g.died === null ? '' : `, ${num(g.died)} ${t('died')}`}` };
        };
        const tone = metric === 'people' ? 'green' : metric === 'died' ? 'red' : 'amber';
        const table = (bars: Bar[]) => ({ head: ['', t(metric === 'people' ? 'mPeople' : metric === 'died' ? 'mDied' : 'mSerious')], rows: bars.map((b) => [b.label, b.text]) });
        const v = p.vehicles.map((k, i) => ({ k, label: t(`v_${k}` as Key), g: s.vehicle[i] }));
        const hours = s.hour.map((g, h) => bar(String(h), hourName(h, lang), g));
        const months = s.month.map((g, m) => bar(String(m), t(MONTHS[m]), g));
        const some = (g: Group, k: 'died' | 'serious') => { const r = rate(g, k); return r === null ? t('few') : num(r); };
        const lower = (key: Key) => (lang === 'en' ? t(key).toLowerCase() : t(key));
        return (
          <div className="stack">
            <header className="page-head">
              <h1>{t('patTitle')}</h1>
              <p className="lead">{t('patLead', { n: num(all.n), from: dayName(p.from, lang), to: dayName(p.to, lang) })}</p>
            </header>

            <Figure className="feature" title={t('truckTitle')} lead={t('truckLead')} table={{ head: ['', t('ofPeople'), t('ofDeaths')], rows: p.vehicles.map((k, i) => [t(`v_${k}` as Key), pct(all.vehicle[i].n / all.n, 1), pct((all.vehicle[i].died ?? 0) / all.died!, 1)]) }}>
              <ul className="twins">
                {(['motorbike', 'truck', 'car', 'van', 'train', 'bus'] as const).map((k) => {
                  const g = all.vehicle[p.vehicles.indexOf(k)];
                  const [a, b] = [g.n / all.n, g.died! / all.died!];
                  return (
                    <li key={k}>
                      <span className="bar-label">{t(`v_${k}` as Key)}</span>
                      <span className="bar-track green"><i style={{ inlineSize: `${a * 100}%` }} /><b>{pct(a, a < 0.01 ? 1 : 0)}</b></span>
                      <span className="bar-track red"><i style={{ inlineSize: `${b * 100}%` }} /><b>{pct(b)}</b></span>
                    </li>
                  );
                })}
              </ul>
              <ul className="keys"><li><i className="green" />{t('ofPeople')}</li><li><i className="red" />{t('ofDeaths')}</li></ul>
            </Figure>

            <div className="filters">
              <Select label={t('look')} value={segment} onChange={setSegment}>
                <option value="all">{t('everyone')}</option>
                <optgroup label={t('groupVehicle')}>{p.vehicles.map((k) => <option key={k} value={k}>{t(`v_${k}` as Key)}</option>)}</optgroup>
                <optgroup label={t('groupPeople')}>
                  <option value="male">{t('s_male')}</option><option value="female">{t('s_female')}</option>
                  {p.ages.map((a) => <option key={a} value={`age_${a}`}>{t('ageTitle')}: {lower(`a_${a}` as Key)}</option>)}
                </optgroup>
                <optgroup label={t('groupWhen')}>{(['day', 'night', 'rainy'] as const).map((k) => <option key={k} value={k}>{t(`s_${k}`)}</option>)}</optgroup>
              </Select>
              <Choice label={t('show')} value={metric} options={[['people', t('mPeople')], ['died', t('mDied')], ['serious', t('mSerious')]]} onChange={setMetric} />
            </div>
            <dl className="facts" aria-live="polite">
              <div><dd>{num(s.n)}</dd><dt>{t('kPeople')}</dt></div>
              <div><dd>{some(s, 'died')}</dd><dt>{t('kDied')}</dt></div>
              <div><dd>{some(s, 'serious')}</dd><dt>{t('kSerious')}</dt></div>
              <div><dd>{num(s.response.median)}</dd><dt>{t('kResponse')}</dt></div>
            </dl>

            <Figure title={t('gridTitle')} lead={t('gridLead')}><Grid grid={s.grid} /></Figure>
            <div className="pair">
              <Figure title={t('hourTitle')} table={table(hours)}><Columns bars={hours.map((b, h) => ({ ...b, label: lang === 'en' ? b.label : `${h}:00`, tip: `${b.label}: ${b.text}` }))} tone={tone} every={6} /></Figure>
              <Figure title={t('monthTitle')} note={metric === 'people' ? t('monthNote') : undefined} table={table(months)}><Columns bars={months.map((b) => ({ ...b, tip: `${b.label}: ${b.text}` }))} tone={tone} every={2} /></Figure>
              <Figure title={t('vehTitle')}><Bars tone={tone} bars={v.filter((k) => k.g.n > 0).map((k) => bar(k.k, k.label, k.g))} /></Figure>
              <div>
                <Figure title={t('ageTitle')}><Bars tone={tone} bars={p.ages.map((a, i) => bar(a, t(`a_${a}` as Key), s.age[i]))} /></Figure>
                <Figure title={t('weatherTitle')} note={segment === 'all' ? t('weatherNote') : undefined}><Bars tone={tone} bars={p.weathers.map((w, i) => bar(w, t(w as Key), s.weather[i]))} /></Figure>
              </div>
              <Figure title={t('causeTitle')}><Bars tone={tone} bars={p.causes.map((c, i) => bar(c, t(`c_${c}` as Key), s.cause[i]))} /></Figure>
            </div>
            <p className="note">{t('fewNote')}</p>
          </div>
        );
      }}
    </Ready>
  );
}
