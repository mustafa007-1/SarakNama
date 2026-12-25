import { useEffect, useRef, useState } from 'react';
import type { CrashPlace, District } from './data';
import { useFiles } from './data';
import { useT } from './i18n';
import { placeName } from './places';
import type { Globe, Insets, Layer } from './scene/globe';

/** Towns that help people find their way, the most important first: English, Urdu, longitude, latitude, and from how far away the name shows. */
const TOWNS: [string, string, number, number, number][] = [
  ['Karachi', 'کراچی', 67.01, 24.86, 2], ['Lahore', 'لاہور', 74.34, 31.55, 2], ['Islamabad', 'اسلام آباد', 73.06, 33.69, 2], ['Quetta', 'کوئٹہ', 67.02, 30.2, 2], ['Gwadar', 'گوادر', 62.32, 25.13, 2], ['Peshawar', 'پشاور', 71.57, 34.01, 2], ['Gilgit', 'گلگت', 74.31, 35.92, 2],
  ['Multan', 'ملتان', 71.47, 30.2, 2], ['Sukkur', 'سکھر', 68.85, 27.71, 1.2], ['Faisalabad', 'فیصل آباد', 73.09, 31.42, 0.8],
];

/** Makes the globe on a canvas, gives it the names and colours, and cleans up. */
export function useGlobe(setup: { places: CrashPlace[]; districts: District[]; story?: boolean; onPick: (id: string | null) => void; onHold?: (id: string, x: number, y: number) => void; onAway?: (away: boolean) => void; onFail: () => void; ready: (g: Globe) => void }) {
  const { lang } = useT();
  const shapes = useFiles('map.json', 'land.json');
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [globe, setGlobe] = useState<Globe | null>(null);
  const now = useRef(setup);
  now.current = setup;

  useEffect(() => {
    if (shapes.failed) now.current.onFail();
    if (!shapes.data) return;
    let live = true;
    let made: Globe | null = null;
    import('./scene/globe').then(({ createGlobe }) => {
      if (!live) return;
      const { places, districts, story } = now.current;
      made = createGlobe(canvas.current!, labels.current!, {
        land: shapes.data!['land.json'], map: shapes.data!['map.json'], places, districts, story,
        onPick: (id) => now.current.onPick(id), onHold: (id, x, y) => now.current.onHold?.(id, x, y), onAway: (away) => now.current.onAway?.(away),
      });
      now.current.ready(made);
      if (location.search.includes('test')) (window as unknown as { globe: Globe }).globe = made;
      setGlobe(made);
    }).catch((e) => { console.warn(e); if (live) now.current.onFail(); });
    return () => {
      live = false;
      made?.dispose();
      setGlobe(null);
    };
  }, [shapes.data]);

  useEffect(() => {
    if (!globe) return;
    const paint = () => globe.theme(document.documentElement.dataset.theme === 'dark');
    paint();
    const watch = new MutationObserver(paint);
    watch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => watch.disconnect();
  }, [globe]);
  useEffect(() => globe?.names(TOWNS.map(([en, ur, lon, lat, far]) => ({ text: lang === 'ur' ? ur : en, at: [lon, lat], far, low: ['Lahore', 'Islamabad', 'Multan', 'Faisalabad'].includes(en) }))), [globe, lang]);
  return { globe, canvas, labels };
}

interface Props {
  places: CrashPlace[];
  districts: District[];
  layer: Layer;
  chosen: string | null;
  insets: () => Insets;
  /** Changes when the sheet has moved and the free space must be measured again. */
  room: string;
  recenter: number;
  zoom: { by: number; n: number };
  onPick: (id: string | null) => void;
  onHold: (id: string, x: number, y: number) => void;
  onAway: (away: boolean) => void;
  onFail: () => void;
}
let been = false; // the flight from space is for the first look only
export const arrived = () => { been = true; };

export function GlobeView({ places, districts, layer, chosen, insets, room, recenter, zoom, ...on }: Props) {
  const { lang, t } = useT();
  const { globe, canvas, labels } = useGlobe({ places, districts, ...on, ready: (g) => g.inset(insets(), true) });
  useEffect(() => globe?.show(layer), [globe, layer]);
  useEffect(() => globe?.inset(insets()), [globe, room]);
  useEffect(() => {
    if (!globe) return;
    globe.begin(been || !!chosen);
    been = true;
  }, [globe]);
  useEffect(() => {
    const place = places.find((p) => p.id === chosen);
    globe?.choose(chosen, place ? place[lang] : chosen ? placeName(chosen, lang) : '');
  }, [globe, chosen, layer, lang]);
  useEffect(() => { if (zoom.n) globe?.zoom(zoom.by); }, [zoom]);
  useEffect(() => { if (recenter) globe?.home(); }, [recenter]);

  return (
    <>
      <canvas ref={canvas} className="globe" tabIndex={0} role="img" aria-label={t('globeLabel')} />
      <div className="globe-labels" ref={labels} aria-hidden="true" dir="ltr" />
    </>
  );
}
