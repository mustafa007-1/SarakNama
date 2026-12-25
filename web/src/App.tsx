import { useEffect, useMemo, useRef, useState } from 'react';
import { type Lang, LangContext, translator } from './i18n';
import { Logo, Moon, PageIcon, Phone, Sun } from './icons';
import { Brake } from './pages/Brake';
import { Check } from './pages/Check';
import { DataPage } from './pages/DataPage';
import { MapPage } from './pages/MapPage';
import { Patterns } from './pages/Patterns';
import { PAGES, type Page, useRoute } from './route';

const NAMES = { check: 'navCheck', brake: 'navBrake', map: 'navMap', patterns: 'navPatterns', data: 'navData' } as const;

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

export function App() {
  const { page, query } = useRoute();
  const [lang, setLang] = useKept<Lang>('lang', () => (navigator.language.startsWith('ur') ? 'ur' : 'en'));
  const [theme, setTheme] = useKept<'light' | 'dark'>('theme', () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const words = useMemo(() => ({ lang, t: translator(lang) }), [lang]);
  const { t } = words;
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#14191b' : '#00573f');
  }, [theme]);
  useEffect(() => {
    document.title = `${t(NAMES[page])} | SarakNama`;
    if (first.current) first.current = false;
    else {
      scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
  }, [page]);
  useEffect(() => {
    document.title = `${t(NAMES[page])} | SarakNama`;
  }, [lang]);

  const links = (icons: boolean) => PAGES.map((p: Page) => {
    const Icon = PageIcon[p];
    return <a key={p} href={`#/${p}`} aria-current={p === page ? 'page' : undefined}>{icons && <Icon />}<span>{t(NAMES[p])}</span></a>;
  });

  return (
    <LangContext value={words}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>{t('skip')}</a>
      <header className="top">
        <div className="bar">
          <a className="brand" href="#/check"><Logo /><span dir="ltr">SarakNama</span></a>
          <nav className="nav" aria-label="SarakNama">{links(false)}</nav>
          <div className="tools">
            <button type="button" className="tool lang" lang={lang === 'en' ? 'ur' : 'en'} aria-label={t('languageLabel')} onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}>{t('language')}</button>
            <button type="button" className="tool" aria-label={t(theme === 'dark' ? 'light' : 'dark')} title={t(theme === 'dark' ? 'light' : 'dark')} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun /> : <Moon />}</button>
            <a className="call" href="tel:1122" aria-label={t('callLabel')}><Phone /><span className="call-long">{t('call')}</span><span className="call-short">1122</span></a>
          </div>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        {page === 'check' && <Check query={query} />}
        {page === 'brake' && <Brake />}
        {page === 'map' && <MapPage />}
        {page === 'patterns' && <Patterns />}
        {page === 'data' && <DataPage />}
      </main>
      <footer className="foot">
        <p><b>{t('emergency')}</b></p>
        <p>{t('lim5')}</p>
        <p>{t('licence')}</p>
      </footer>
      <nav className="tabbar" aria-label="SarakNama">{links(true)}</nav>
    </LangContext>
  );
}
