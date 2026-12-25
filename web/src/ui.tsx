import { type ReactNode, useId } from 'react';
import { type Loaded } from './data';
import { useT } from './i18n';

/** One choice out of a few. Real radio buttons, so the keyboard and screen readers work. */
export function Choice<X extends string | number>({ label, value, options, onChange, quiet }: { label: string; value: X; options: [X, string][]; onChange: (v: X) => void; /** the label is for screen readers only */ quiet?: boolean }) {
  const name = useId();
  return (
    <fieldset className="field">
      <legend className={quiet ? 'sr' : undefined}>{label}</legend>
      <div className="choice" style={{ '--n': options.length, '--i': options.findIndex(([v]) => v === value) } as React.CSSProperties}>
        {options.map(([v, text]) => (
          <label key={v}>
            <input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Slider({ label, text, value, min, max, step = 1, onChange }: { label: string; text: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <div className="field">
      <div className="slider-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{text}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} style={{ '--at': (value - min) / (max - min) } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </div>
  );
}

/** Waits for data, and offers another try when it does not come. */
export function Ready<X>({ from, children }: { from: Loaded<X>; children: (data: X) => ReactNode }) {
  const { t } = useT();
  if (from.data) return children(from.data);
  return (
    <div className="wait" role="status">
      {from.failed ? <><p>{t('failed')}</p><button type="button" className="button" onClick={from.retry}>{t('retry')}</button></> : <p>{t('loading')}</p>}
    </div>
  );
}

export function Table({ head, rows, caption }: { head: string[]; rows: (string | number)[][]; caption: string }) {
  return (
    <div className="scroll" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption className="sr">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** A heading, the chart, and the same numbers as a table. */
export function Figure({ title, lead, note, table, children, className = '' }: { title: string; lead?: string; note?: string; table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode; className?: string }) {
  const { t } = useT();
  return (
    <section className={`figure ${className}`}>
      <h2>{title}</h2>
      {lead && <p className="lead">{lead}</p>}
      {children}
      {note && <p className="note">{note}</p>}
      {table && <details><summary>{t('table')}</summary><Table caption={title} {...table} /></details>}
    </section>
  );
}

export interface Bar {
  key: string;
  label: string;
  /** null: too few people to say */
  value: number | null;
  text: string;
  tip?: string;
}
/** Horizontal bars with the number at the end of each. */
export function Bars({ bars, tone = 'green', max }: { bars: Bar[]; tone?: 'green' | 'red' | 'amber' | 'grey'; max?: number }) {
  const top = max ?? Math.max(...bars.map((b) => b.value ?? 0), 1e-9);
  return (
    <ul className={`bars ${tone}`}>
      {bars.map((b) => (
        <li key={b.key} title={b.tip}>
          <span className="bar-label">{b.label}</span>
          <span className="bar-track"><i style={{ inlineSize: `${((b.value ?? 0) / top) * 100}%` }} /><b className={b.value === null ? 'faint' : ''}>{b.text}</b></span>
        </li>
      ))}
    </ul>
  );
}

/** Upright bars for things in order, such as hours and months. */
export function Columns({ bars, tone = 'green', every = 1 }: { bars: Bar[]; tone?: 'green' | 'red' | 'amber'; every?: number }) {
  const top = Math.max(...bars.map((b) => b.value ?? 0), 1e-9);
  return (
    <div className={`columns ${tone}`} role="img" aria-label={bars.map((b) => `${b.label}: ${b.text}`).join(', ')}>
      {bars.map((b, i) => (
        <div key={b.key} className="column" tabIndex={-1}>
          <span className="column-tip">{b.tip ?? `${b.label}: ${b.text}`}</span>
          <span className="column-space"><i style={{ blockSize: `${((b.value ?? 0) / top) * 100}%` }} className={b.value === null ? 'none' : ''} /></span>
          <small>{i % every ? '' : b.label}</small>
        </div>
      ))}
    </div>
  );
}
