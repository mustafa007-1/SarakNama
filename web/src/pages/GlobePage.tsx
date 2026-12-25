import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type CrashPlace, type Districts, useFiles } from '../data';
import { DistrictFacts } from '../DistrictFacts';
import { GlobeView } from '../GlobeView';
import { dayName, type Key, num, useT } from '../i18n';
import { Chevron, Frame, Outside, PageIcon, Pin, Search, Share } from '../icons';
import { placeName } from '../places';
import { homeQuery, readHome, setQuery } from '../route';
import type { Insets, Layer } from '../scene/globe';
import { share } from '../share';
import { CloseButton, ContextMenu, type Detent, MapSheet, PANEL, useMedia } from '../sheet';
import { tick } from '../spring';
import { Choice, Ready } from '../ui';

const killed = (p: CrashPlace) => p.crashes.reduce((s, c) => s + c.killed, 0);
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '');
const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
const mapsLink = ([lon, lat]: [number, number], name: string) => (apple ? `https://maps.apple.com/?ll=${lat},${lon}&q=${encodeURIComponent(name)}` : `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`);

function Hint({ gone }: { gone: boolean }) {
  const { t } = useT();
  const touch = useMedia('(pointer: coarse)');
  const [seen] = useState(() => { try { return !!localStorage.getItem('hint'); } catch { return false; } });
  useEffect(() => { if (gone) try { localStorage.setItem('hint', '1'); } catch { /* shown again next time */ } }, [gone]);
  return seen ? null : <p className={`hint glass${gone ? ' gone' : ''}`}>{t(touch ? 'hintTouch' : 'hintMouse')}</p>;
}

function Place({ p }: { p: CrashPlace }) {
  const { lang, t } = useT();
  return (
    <>
      <p className="big died"><b>{num(killed(p))}</b> {t('killed')}</p>
      <ul className="rows crashes">
        {p.crashes.map((c) => (
          <li key={c.date}>
            <b>{dayName(c.date, lang)}</b>
            <span>{[c.kind && t(`k_${c.kind}` as Key), t('killedN', { n: num(c.killed) }), c.injured !== null && t('injuredN', { n: num(c.injured) })].filter(Boolean).join(lang === 'ur' ? '، ' : ', ')}</span>
            <a href={c.source} target="_blank" rel="noreferrer">{t('report')}<Outside /></a>
          </li>
        ))}
      </ul>
      <p className="note">{t('approx')}</p>
    </>
  );
}

function View({ places, data, query }: { places: CrashPlace[]; data: Districts; query: string }) {
  const { lang, t } = useT();
  const { layer, at } = useMemo(() => readHome(query), [query]);
  const crashes = layer === 'crashes';
  const place = crashes ? places.find((p) => p.id === at) : undefined;
  const district = crashes ? undefined : data.districts.find((d) => d.id === at);
  const chosen = place?.id ?? district?.id ?? null;
  const nameOf = useCallback((id: string) => places.find((p) => p.id === id)?.[lang].replace(/-(?=\d)/g, '-\u2060') ?? placeName(id, lang), [places, lang]);
  const panel = useMedia(PANEL);
  const [detent, setDetent] = useState<Detent>(chosen ? 'half' : 'peek');
  const [away, setAway] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const [zoom, setZoom] = useState({ by: 1, n: 0 });
  const [failed, setFailed] = useState(false);
  const [find, setFind] = useState('');
  const [said, setSaid] = useState('');
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const order = useMemo(() => (crashes ? [...places].sort((a, b) => killed(b) - killed(a)).map((p) => p.id) : [...data.districts].sort((a, b) => b.rate - a.rate).map((d) => d.id)), [crashes, places, data]);
  const go = (next: { layer?: Layer; at?: string | null }) => setQuery('globe', homeQuery({ layer: next.layer ?? layer, at: next.at === undefined ? null : next.at }));
  const pick = (id: string | null, from: 'globe' | 'list' = 'globe') => {
    setSaid('');
    if (id) {
      tick();
      if (!panel) setDetent('half');
    } else if (chosen && !panel && detent === 'half') setDetent('peek');
    go({ at: id });
    if (id && from === 'list') requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  };
  const step = (by: 1 | -1) => pick(order[(order.indexOf(chosen!) + by + order.length) % order.length]);

  useEffect(() => {
    if (!said) return;
    const later = setTimeout(() => setSaid(''), 2600);
    return () => clearTimeout(later);
  }, [said]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && chosen && !menu && !document.querySelector('dialog[open]')) pick(null); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  /** What the header, the sheet and the tab bar leave free. */
  const insets = useCallback((): Insets => {
    const all = area.current!.getBoundingClientRect();
    const sheet = area.current!.querySelector<HTMLElement>('.sheet')!;
    const head = document.querySelector('.top')!.getBoundingClientRect().bottom;
    if (matchMedia(PANEL).matches) {
      const r = sheet.getBoundingClientRect();
      const left = r.left < all.width / 2;
      return { top: head, bottom: 12, left: left ? r.right : 0, right: left ? 0 : all.width - r.left };
    }
    // where the sheet will come to rest, not where it is while it moves; a full sheet leaves the globe alone
    const hidden = parseFloat(sheet.style.getPropertyValue('--hidden')) || sheet.offsetHeight * 0.45;
    return { top: head + 6, right: 0, left: 0, bottom: Math.min(all.height * 0.56, sheet.offsetHeight - hidden) + 6 };
  }, []);

  const tell = async (id: string) => {
    const url = `${location.href.split('#')[0]}#/globe?${homeQuery({ layer, at: id })}`;
    const did = await share(nameOf(id), url);
    setSaid(did === 'copied' ? t('copied') : did === 'failed' ? t('shareFail') : '');
  };
  const maps = (id: string) => window.open(mapsLink(places.find((p) => p.id === id)!.at, nameOf(id)), '_blank', 'noreferrer');

  const list = order.filter((id) => { const p = places.find((k) => k.id === id); return plain(`${id} ${p ? `${p.en} ${p.ur}` : placeName(id, 'ur')}`).includes(plain(find.trim())); });
  const numbers = { n: num(places.reduce((s, p) => s + p.crashes.length, 0)), d: num(places.reduce((s, p) => s + killed(p), 0)), y: Math.min(...places.flatMap((p) => p.crashes.map((c) => Number(c.date.slice(0, 4))))) };

  return (
    <div className="home" ref={area}>
      {!failed && <GlobeView {...{ places, layer, chosen, insets, recenter, zoom }} districts={data.districts} room={`${panel} ${detent === 'full' ? 'half' : detent} ${lang}`} onPick={(id) => pick(id)} onAway={setAway} onFail={() => setFailed(true)}
        onHold={(id, x, y) => { tick(14); setMenu({ id, x, y: y + area.current!.getBoundingClientRect().top }); }} />}
      {failed && <p className="globe-off">{t('noGlobe')}</p>}
      {!failed && <Hint gone={away || !!chosen} />}
      <div className="globe-tools">
      <button type="button" className={`recenter round glass${away && !failed ? '' : ' gone'}`} disabled={!away} aria-label={t('recenter')} title={t('recenter')} onClick={() => { tick(); setRecenter(recenter + 1); }}><Frame /></button>
        {!failed && <div className="zoom globe-zoom glass"><button type="button" aria-label={t('zoomIn')} onClick={() => setZoom({ by: 1.7, n: zoom.n + 1 })}>+</button><button type="button" aria-label={t('zoomOut')} onClick={() => setZoom({ by: 1 / 1.7, n: zoom.n + 1 })}>−</button></div>}
      </div>

      <MapSheet detent={detent} onDetent={setDetent} view={chosen ?? layer} onSwipe={chosen ? step : undefined} head={
        chosen ? (
          <div className="sheet-title">
            <h1 ref={title} tabIndex={-1}>{nameOf(chosen)}</h1>
            <CloseButton onClick={() => pick(null)} />
          </div>
        ) : (
          <>
            <h1>{t('homeTitle')}</h1>
            <Choice quiet label={t('show')} value={layer} options={[['crashes', t('layerCrashes')], ['districts', t('layerDistricts')]]} onChange={(l) => { tick(); setFind(''); go({ layer: l }); }} />
          </>
        )
      }>
        {chosen ? (
          <div className="detail" key={chosen}>
            {place && <Place p={place} />}
            {district && <DistrictFacts d={district} data={data} />}
            <div className="buttons">
              <button type="button" className="button" onClick={() => tell(chosen)}><Share />{t('share')}</button>
              {place ? <button type="button" className="button" onClick={() => maps(chosen)}><Pin />{t('openMaps')}</button> : <a className="button" href="#/map"><PageIcon.map />{t('navMap')}</a>}
            </div>
            <div className="steps">
              <button type="button" className="text-button back" onClick={() => step(-1)}><Chevron />{t('prev')}</button>
              <button type="button" className="text-button" onClick={() => step(1)}>{t('next')}<Chevron /></button>
            </div>
          </div>
        ) : (
          <div>
            <p className="lead">{crashes ? t('homeCrashes', numbers) : t('homeDistricts')}</p>
            <label className="search"><Search /><input type="search" value={find} placeholder={t('search')} aria-label={t('search')} enterKeyHint="search" onFocus={() => !panel && setDetent('full')} onChange={(e) => setFind(e.target.value)} /></label>
            <ul className="rows list">
              {list.map((id) => {
                const p = places.find((k) => k.id === id);
                const d = data.districts.find((k) => k.id === id);
                return (
                  <li key={id}>
                    <button type="button" onClick={() => pick(id, 'list')}>
                      <span><b>{nameOf(id)}</b>{p && <small>{p.crashes.length > 1 ? t('manyCrashes', { n: p.crashes.length, y: p.crashes[0].date.slice(0, 4) }) : dayName(p.crashes[0].date, lang)}</small>}</span>
                      <em>{p ? t('killedN', { n: num(killed(p)) }) : num(d!.rate, 1)}</em><Chevron />
                    </button>
                  </li>
                );
              })}
            </ul>
            {!list.length && <p className="lead" role="status">{t('noMatch')}</p>}
            <ul className="rows list"><li><a href="#/map"><span><b>{t('flatMap')}</b><small>{t('flatMapNote')}</small></span><Chevron /></a></li></ul>
            <p className="note">{t('mapNote')}</p>
            <p className="note">{t('emergency')} {t('lim5')}</p>
            <p className="note">{t('licence')}</p>
          </div>
        )}
      </MapSheet>

      <p className={`toast glass${said ? '' : ' gone'}`} role="status">{said}</p>
      {menu && <ContextMenu {...menu} title={nameOf(menu.id)} onClose={() => setMenu(null)} items={[
        { text: t('showDetails'), icon: <Chevron />, go: () => pick(menu.id, 'list') },
        { text: t('share'), icon: <Share />, go: () => tell(menu.id) },
        ...(crashes ? [{ text: t('openMaps'), icon: <Pin />, go: () => maps(menu.id) }] : []),
      ]} />}
    </div>
  );
}

export function GlobePage({ query }: { query: string }) {
  const files = useFiles('crashes.json', 'districts.json');
  return <Ready from={files}>{(f) => <View places={f['crashes.json'].places} data={f['districts.json']} query={query} />}</Ready>;
}
