import type { District, Districts } from './data';
import { num, pct, useT } from './i18n';

/** Everything Rescue 1122 publishes about one district. */
export function DistrictFacts({ d, data }: { d: District; data: Districts }) {
  const { t } = useT();
  const rank = 1 + data.districts.filter((o) => o.rate > d.rate).length;
  return (
    <>
      <p className="big"><b>{num(d.rate, 1)}</b> {t('perMonth')}</p>
      <dl className="rows">
        <div><dt>{t('rankLabel')}</dt><dd>{t('rank', { a: rank, b: data.districts.length })}</dd></div>
        <div><dt>{t('crashesIn', { d: data.days })}</dt><dd>{num(d.crashes)}</dd></div>
        <div><dt>{t('perDay')}</dt><dd>{num(d.perDay, 1)}</dd></div>
        <div><dt>{t('byShare')}</dt><dd>{pct(d.share)}</dd></div>
        <div><dt>{t('since')}</dt><dd>{num(d.since2004)}</dd></div>
        <div><dt>{t('population')}</dt><dd>{num(d.people)}</dd></div>
      </dl>
    </>
  );
}
