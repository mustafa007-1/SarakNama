import { useEffect, useMemo, useRef, useState } from 'react';
import { type Lang, LangContext, translator } from './i18n';
import { Chevron, Logo, Moon, PageIcon, Phone, Sun } from './icons';
import { Brake } from './pages/Brake';
import { Check } from './pages/Check';
import { DataPage } from './pages/DataPage';
import { GlobePage } from './pages/GlobePage';
import { Home } from './pages/Home';
import { MapPage } from './pages/MapPage';
import { Patterns } from './pages/Patterns';
import { TABS, useRoute } from './route';
import { calm, tick } from './spring';

const NAMES = { home: 'navHome', globe: 'navGlobe', check: 'navCheck', brake: 'navBrake', map: 'navMap', patterns: 'navPatterns', data: 'navData' } as const;

/** A choice that is still there on the next visit. Private windows may refuse to store it. */
function useKept<X extends string>(key: string, first: () => X) {
  const [value, set] = useState<X>(() => {
    try {
      return (localStorage.getItem(key) as X | null) ?? first();
    } catch {
      return first();
    }
  });
  return [value, (v: X) => {
    set(v);
    try {
      localStorage.setItem(key, v);
    } catch { /* not kept */ }
  }] as const;
}

/** True once the large title has scrolled away, so that the bar can show a small one. */
function useCollapsed(page: string) {
  const [state, set] = useState({ title: false, bar: false });
  useEffect(() => {
    const look = () => {
      const title = document.querySelector('main .page-head h1');
      const next = { title: !!title && title.getBoundingClientRect().bottom < 54, bar: scrollY > 6 };
      set((was) => (was.title === next.title && was.bar === next.bar ? was : next));
    };
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, [page]);
  return state;
}

export function App() {
  const { page, query } = useRoute();
  const [lang, setLang] = useKept<Lang>('lang', () => (navigator.language.startsWith('ur') ? 'ur' : 'en'));
  const [theme, setTheme] = useKept<'light' | 'dark'>('theme', () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const words = useMemo(() => ({ lang, t: translator(lang) }), [lang]);
  const { t } = words;
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const collapsed = useCollapsed(page);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#f2f2f7');
  }, [theme]);
  useEffect(() => {
    document.title = page === 'home' ? t('titleHome') : `${t(NAMES[page])} | SarakNama`;
    if (first.current) first.current = false;
    else {
      scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
  }, [page]);
  useEffect(() => {
    document.title = page === 'home' ? t('titleHome') : `${t(NAMES[page])} | SarakNama`;
  }, [lang]);

  const links = (icons: boolean) => TABS.map((p) => {
    const Icon = PageIcon[p];
    const here = p === page || (p === 'home' && (page === 'map' || page === 'globe'));
    return (
      <a key={p} href={`#/${p}`} aria-current={here ? 'page' : undefined} onClick={(e) => {
        tick();
        if (p !== page) return;
        e.preventDefault(); // the tab you are on takes you back to the top
        scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
      }}>{icons && <Icon />}<span>{t(NAMES[p])}</span></a>
    );
  });

  return (
    <LangContext value={words}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>{t('skip')}</a>
      <header className={`top${page === 'globe' ? ' over' : ''}${collapsed.bar ? ' lifted' : ''}${collapsed.title ? ' collapsed' : ''}`}>
        <div className="bar">
          {page === 'map' || page === 'globe' ? <a className="back" href="#/home"><Chevron />{t('navHome')}</a> : <a className="brand" href="#/home"><Logo /><span dir="ltr">SarakNama</span></a>}
          <p className="bar-title" aria-hidden="true">{t(NAMES[page])}</p>
          <nav className="nav glass" aria-label="SarakNama">{links(false)}</nav>
          <div className="tools">
            <button type="button" className="tool lang glass" lang={lang === 'en' ? 'ur' : 'en'} aria-label={t('languageLabel')} onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}>{t('language')}</button>
            <button type="button" className="tool glass" aria-label={t(theme === 'dark' ? 'light' : 'dark')} title={t(theme === 'dark' ? 'light' : 'dark')} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun /> : <Moon />}</button>
            <a className="tool call" href="tel:1122" aria-label={t('callLabel')}><Phone /><span>1122</span></a>
          </div>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className={`page-${page}`} key={page}>
        {page === 'home' && <Home />}
        {page === 'globe' && <GlobePage query={query} />}
        {page === 'check' && <Check query={query} />}
        {page === 'brake' && <Brake />}
        {page === 'map' && <MapPage />}
        {page === 'patterns' && <Patterns />}
        {page === 'data' && <DataPage />}
      </main>
      {page !== 'globe' && (
        <footer className="foot">
          <p><b>{t('emergency')}</b></p>
          <p>{t('lim5')}</p>
          <p>{t('licence')}</p>
        </footer>
      )}
      <nav className="tabbar glass" aria-label="SarakNama">{links(true)}</nav>
    </LangContext>
  );
}
