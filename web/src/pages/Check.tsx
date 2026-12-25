import { useMemo, useState } from 'react';
import { useFiles } from '../data';
import { hourName, type Key, num, useT } from '../i18n';
import { Chevron, Dice, Share, VehicleIcon } from '../icons';
import { AGES, type Age, CAUSES, type Cause, type Crash, isNight, type Vehicle, VEHICLES, type Weather, WEATHERS } from '../model/features';
import { alike, changes, estimate, perThousand } from '../model/predict';
import { RoadView } from '../RoadView';
import { crashToQuery, queryToCrash, setQuery } from '../route';
import { share } from '../share';
import { Modal, useMedia } from '../sheet';
import { tick } from '../spring';
import { Choice, Ready, Select, Slider } from '../ui';

const pick = <X,>(list: readonly X[]) => list[Math.floor(Math.random() * list.length)];

/** 1,000 squares, one for each person. */
function Thousand({ counts, label }: { counts: readonly number[]; label: string }) {
  const COLS = 50;
  const path = (from: number, n: number) => Array.from({ length: n }, (_, i) => `M${((from + i) % COLS) * 10} ${Math.floor((from + i) / COLS) * 10}h8.200v8.200h-8.200z`).join('');
  const [minor, serious, died] = counts;
  return (
    <svg className="thousand" viewBox="0 0 498 198" role="img" aria-label={label}>
      <path className="died" d={path(0, died)} />
      <path className="serious" d={path(died, serious)} />
      <path className="minor" d={path(died + serious, minor)} />
    </svg>
  );
}

export function Check({ query }: { query: string }) {
  const { lang, t } = useT();
  const files = useFiles('model.json');
  const crash = useMemo(() => queryToCrash(query), [query]);
  const [said, setSaid] = useState('');
  const [open, setOpen] = useState(false);
  const roomy = useMedia('(min-width: 1020px)');
  const set = (part: Partial<Crash>) => {
    setSaid('');
    setQuery('check', crashToQuery({ ...crash, ...part }));
  };
  const present = VEHICLES.filter((v) => (crash.vehicles[v] ?? 0) > 0);
  const toggle = (v: Vehicle) => {
    if (present.length === 1 && present[0] === v) return; // a crash needs at least one vehicle
    set({ vehicles: { ...crash.vehicles, [v]: crash.vehicles[v] ? 0 : 1 } });
  };

  const model = files.data?.['model.json'];
  const answer = useMemo(() => {
    if (!model) return null;
    const e = estimate(model, crash);
    return { e, counts: perThousand(e.both), alike: alike(model, crash), changes: changes(model, crash), average: (model.died / model.people) * 1000 };
  }, [model, crash]);

  const deaths = (p: number) => (p * 1000 < 1 ? t('under1') : num(p * 1000));
  const names = present.map((v) => t(`v_${v}` as Key)).join(lang === 'ur' ? '، ' : ', ');
  const sign = {
    big: answer ? (answer.counts[2] < 1 ? t('signBig0') : t('signBig', { n: answer.counts[2] })) : t('loading'),
    small: `${names}${lang === 'ur' ? '، ' : ', '}${hourName(crash.hour, lang)}`,
    rtl: lang === 'ur',
  };

  const send = async () => {
    const did = await share(`${sign.big}: ${sign.small}`);
    if (did === 'copied') setSaid(t('shared'));
    if (did === 'failed') setSaid(t('shareFail'));
  };
  const surprise = () => {
    tick(14);
    const vehicles: Crash['vehicles'] = { [pick(['motorbike', 'motorbike', 'car', 'rickshaw', 'bicycle', 'cart'] as const)]: 1 };
    if (Math.random() < 0.8) vehicles[pick(['car', 'van', 'bus', 'truck', 'tractor', 'motorbike', 'other', 'train'] as const)] = 1;
    set({ vehicles, hour: Math.floor(Math.random() * 24), weather: pick(WEATHERS), age: pick(AGES), female: Math.random() < 0.3, cause: pick(CAUSES.slice(0, 5)), month: pick([1, 4, 7, 10]), weekday: pick([1, 5]), people: pick([1, 1, 2, 3]) });
  };

  const changeText = (c: { key: string; vehicle?: Vehicle }) => {
    const name = c.vehicle ? t(`v_${c.vehicle}` as Key) : '';
    return t(`ch_${c.key}` as Key, { v: lang === 'en' ? name.toLowerCase() : name });
  };

  const rest = (
      <>
        <Choice label={t('age')} value={crash.age} options={AGES.map((a) => [a, t(`a_${a}` as Key)] as [Age, string])} onChange={(age) => set({ age })} />
        <Choice label={t('sex')} value={crash.female ? 'f' : 'm'} options={[['m', t('male')], ['f', t('female')]]} onChange={(s) => set({ female: s === 'f' })} />
        <Choice label={t('dayType')} value={crash.weekday >= 5 ? 5 : 1} options={[[1, t('weekday')], [5, t('weekend')]]} onChange={(weekday) => set({ weekday })} />
        <Choice label={t('people')} value={Math.min(3, crash.people)} options={[[1, t('p1')], [2, t('p2')], [3, t('p3')]]} onChange={(people) => set({ people })} />
        <Choice label={t('season')} value={crash.month} options={[[1, t('winter')], [4, t('spring')], [7, t('summer')], [10, t('autumn')]]} onChange={(month) => set({ month })} />
        <Select label={t('cause')} value={crash.cause} onChange={(cause) => set({ cause: cause as Cause })}>
          {CAUSES.map((c) => <option key={c} value={c}>{t(`c_${c}` as Key)}</option>)}
        </Select>
      </>
  );

  return (
    <div className="check">
      <header className="page-head">
        <h1>{t('checkTitle')}</h1>
        <p className="lead">{t('checkLead', { n: model ? num(model.people) : '…' })}</p>
      </header>

      <RoadView sign={sign} crash={crash} hour={crash.hour} />

      <form className="panel" onSubmit={(e) => e.preventDefault()}>
        {answer && (
          <p className="mini" aria-hidden="true">
            <b className="dot died">{deaths(answer.e.both[2])}</b> {t('died')} <b className="dot serious">{num(answer.counts[1])}</b> {t('serious')} <span>/ 1,000</span>
          </p>
        )}
        <fieldset className="field">
          <legend>{t('involved')}</legend>
          <div className="vehicles scroll">
            {VEHICLES.map((v) => (
              <label key={v}>
                <input type="checkbox" checked={present.includes(v)} onChange={() => toggle(v)} />
                <span><VehicleIcon v={v} />{t(`v_${v}` as Key)}</span>
              </label>
            ))}
          </div>
          <label className={`tick${crash.vehicles.motorbike ? '' : ' off'}`}>
            <input type="checkbox" disabled={!crash.vehicles.motorbike} checked={(crash.vehicles.motorbike ?? 0) > 1} onChange={(e) => set({ vehicles: { ...crash.vehicles, motorbike: e.target.checked ? 2 : 1 } })} />
            {t('twoBikes')}
          </label>
        </fieldset>
        <Slider label={t('hour')} text={hourName(crash.hour, lang)} value={crash.hour} min={0} max={23} onChange={(hour) => set({ hour })} />
        <Choice label={t('weather')} value={crash.weather} options={WEATHERS.map((w) => [w, t(w)] as [Weather, string])} onChange={(weather) => set({ weather })} />
        {roomy ? rest : (
          <button type="button" className="row-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <span><b>{t('details')}</b><small>{[t(`a_${crash.age}` as Key), t(crash.female ? 'female' : 'male'), t(`c_${crash.cause}` as Key)].join(lang === 'ur' ? '، ' : ', ')}</small></span><Chevron />
          </button>
        )}
        <div className="buttons">
          <button type="button" className="button" onClick={surprise}><Dice />{t('surprise')}</button>
          <button type="button" className="button" onClick={send}><Share />{t('share')}</button>
        </div>
        <p className="said" role="status">{said}</p>
      </form>
      {open && !roomy && <Modal title={t('details')} onClose={() => setOpen(false)}><div className="panel plain">{rest}</div></Modal>}

      <section className="result" aria-live="polite" aria-atomic="true">
        <Ready from={files}>
          {() => {
            const { e, counts, alike: real, average } = answer!;
            const times = (e.both[2] * 1000) / average;
            const avg = num(average);
            const [a, b] = [deaths(e.plain[2]), deaths(e.boosted[2])];
            return (
              <>
                <h2>{t('resultTitle')}</h2>
                <ul className="counts">
                  <li className="died"><b>{deaths(e.both[2])}</b>{t('died')}</li>
                  <li className="serious"><b>{num(counts[1])}</b>{t('serious')}</li>
                  <li className="minor"><b>{num(counts[0])}</b>{t('minor')}</li>
                </ul>
                <Thousand counts={counts} label={`${counts[2]} ${t('died')}, ${counts[1]} ${t('serious')}, ${counts[0]} ${t('minor')}`} />
                <p><b>{times >= 1.5 ? t('vsMore', { x: num(times, times < 9.95 ? 1 : 0), avg }) : times <= 0.67 ? t('vsLess', { avg }) : t('vsSame', { avg })}</b> {a === b ? t('modelsSame', { a }) : t('modelsSay', { a, b })}</p>
                <p className={real ? '' : 'warn'}>{real ? t(isNight(crash.hour) ? 'alikeNight' : 'alikeDay', { n: num(real.people), d: num(real.died) }) : t('alikeNone')}</p>
                <p className="note">{t('seriousMeans')}</p>
              </>
            );
          }}
        </Ready>
      </section>

      {answer && (
        <section className="changes">
          <h2>{t('changeTitle')}</h2>
          <p className="lead">{t('changeLead')}</p>
          <ul className="rows list">
            {answer.changes.map((c) => (
              <li key={c.key + (c.vehicle ?? '')}>
                <button type="button" onClick={() => { tick(); set(c.crash); }}>
                  <span>{changeText(c)}</span>
                  <span className="was">{deaths(answer.e.both[2])}</span>
                  <b className={c.died > answer.e.both[2] ? 'up' : 'down'}>{deaths(c.died)}</b><Chevron />
                </button>
              </li>
            ))}
          </ul>
          <p className="note">{t('changeNote')}</p>
        </section>
      )}
    </div>
  );
}
