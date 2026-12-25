import { type Measure, useFiles } from '../data';
import { dayName, type Key, num, pct, useT } from '../i18n';
import { Bars, Figure, Ready } from '../ui';

const REPO = 'https://github.com/mustafa007-1/SarakNama';
const SOURCES = [
  'https://doi.org/10.7910/DVN/4VGTDR', 'https://www.rescue.gov.pk/performance.aspx', 'https://tribune.com.pk/story/2584124/road-accidents-see-steep-rise',
  'https://www.thenews.com.pk/print/1301550-2024-saw-33pc-fewer-accidents-than-2023', 'http://www.ntrc.gov.pk/pakistan-3/', 'https://en.wikipedia.org/wiki/List_of_districts_in_Punjab,_Pakistan', 'https://www.geoboundaries.org',
  'https://en.wikipedia.org/wiki/List_of_traffic_collisions_(2000%E2%80%93present)', 'https://www.naturalearthdata.com',
];
const EXTRA: Record<number, [string, string]> = {
  0: ['Kaggle', 'https://www.kaggle.com/datasets/irakozekelly/road-traffic-accident-dataset-pakistan'], 1: ['Pakistan Era', 'https://pakera.pk/rescue-1122-punjab-emergencies-per-day-road-crashes-district-statistics/'], 4: ['Wikipedia', 'https://en.wikipedia.org/wiki/Traffic_collisions_in_Pakistan'],
};

export function DataPage() {
  const { lang, t } = useT();
  const files = useFiles('scores.json');
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{t('dataTitle')}</h1>
        <p className="lead">{t('dataLead')}</p>
      </header>
      <section className="figure">
        <h2>{t('limTitle')}</h2>
        <ul className="limits">{([1, 2, 3, 4, 5] as const).map((i) => <li key={i}>{t(`lim${i}`)}</li>)}</ul>
      </section>
      <Ready from={files}>
        {(f) => {
          const s = f['scores.json'];
          const show = (m: 'plain' | 'trees' | 'both', k: Measure) => {
            const v = s.scores[m][k];
            const text = (n: number) => (k === 'deaths_in_top_tenth' ? pct(n) : num(n, k === 'log_loss' ? 3 : 2));
            return `${text(v.value)} (${t('range', { a: text(v.low), b: text(v.high) })})`;
          };
          const rows: [Key, Key, Measure][] = [['t_auc', 't_aucNote', 'auc_died'], ['t_top', 't_topNote', 'deaths_in_top_tenth'], ['t_ser', 't_serNote', 'auc_serious'], ['t_log', 't_logNote', 'log_loss']];
          const topics = Object.entries(s.importance).sort((a, b) => b[1][0] - a[1][0]);
          return (
            <>
              <Figure title={t('testTitle')} lead={t('testLead', { a: num(s.learn.people), b: num(s.test.people), from: dayName(s.test.from, lang), to: dayName(s.test.to, lang) })}>
                <div className="scroll" role="region" aria-label={t('testTitle')} tabIndex={0}>
                  <table className="scores">
                    <thead><tr><th scope="col" /><th scope="col">{t('regression')}</th><th scope="col">{t('boosted')}</th><th scope="col">{t('bothModels')}</th></tr></thead>
                    <tbody>{rows.map(([a, b, k]) => <tr key={k}><th scope="row">{t(a)}<small>{t(b, { n: num(s.scores.average.log_loss.value, 3) })}</small></th>{(['plain', 'trees', 'both'] as const).map((m) => <td key={m}>{show(m, k)}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              </Figure>
              <div className="pair">
                <Figure title={t('calTitle')} lead={t('calLead')}>
                  <ul className="twins cal">
                    {s.calibration.died.map((c) => {
                      const top = Math.max(...s.calibration.died.flatMap((k) => [k.said, k.was])) * 1.12;
                      return (
                        <li key={c.said}>
                          <span className="bar-label">{t('n', { n: num(c.people) })}</span>
                          <span className="bar-track grey"><i style={{ inlineSize: `${(c.said / top) * 100}%` }} /><b>{num(c.said)}</b></span>
                          <span className="bar-track red"><i style={{ inlineSize: `${(c.was / top) * 100}%` }} /><b>{num(c.was)}</b></span>
                        </li>
                      );
                    })}
                  </ul>
                  <ul className="keys"><li><i className="grey" />{t('said')}</li><li><i className="red" />{t('was')}</li></ul>
                </Figure>
                <Figure title={t('impTitle')} lead={t('impLead')}>
                  <Bars bars={topics.map(([k, [v]]) => ({ key: k, label: t(`i_${k}` as Key), value: Math.max(0, v), text: v < 0.001 ? t('none') : num(v, 3) }))} />
                </Figure>
              </div>
            </>
          );
        }}
      </Ready>
      <section className="figure">
        <h2>{t('srcTitle')}</h2>
        <ol className="sources">
          {SOURCES.map((url, i) => {
            const n = i + 1;
            const note = t(`s${n}n` as Key);
            return <li key={url}><a href={url} target="_blank" rel="noreferrer">{t(`s${n}` as Key)}</a>{EXTRA[i] && <> (<a href={EXTRA[i][1]} target="_blank" rel="noreferrer">{EXTRA[i][0]}</a>)</>}{note && <small>{note}</small>}</li>;
          })}
        </ol>
      </section>
      <section className="figure">
        <h2>{t('getTitle')}</h2>
        <p className="lead">{t('getLead')}</p>
        <div className="downloads">
          {(['crashes', 'districts', 'patterns', 'national', 'model', 'scores'] as const).map((k) => <a key={k} className="button" href={`${import.meta.env.BASE_URL}data/${k}.json`} download={`saraknama-${k}.json`}>{t(`d_${k}`)} <small>JSON</small></a>)}
          <a className="button strong" href={REPO} target="_blank" rel="noreferrer">{t('code')}</a>
        </div>
      </section>
      <section className="figure about">
        <p>{t('about')}</p>
        <p>{t('idea')} <a href="https://github.com/SarahHaq02/accident-severity-3d" target="_blank" rel="noreferrer">accident-severity-3d</a></p>
      </section>
    </div>
  );
}
