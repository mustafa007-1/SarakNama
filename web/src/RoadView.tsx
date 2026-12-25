import { useEffect, useRef, useState } from 'react';
import type { Drive } from './braking';
import { useT } from './i18n';
import type { Crash } from './model/features';
import type { RoadScene, SignText } from './scene/scene';

type Props = { sign: SignText; hour: number } & ({ crash: Crash; drive?: undefined } | { crash?: undefined; drive: Drive; playing: number; onDone: () => void });

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The 3D road. The page works without it: if WebGL is missing, a sentence says so. */
export function RoadView(props: Props) {
  const { t } = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<RoadScene | null>(null);
  const [failed, setFailed] = useState(false);
  const done = useRef<() => void>(undefined);
  done.current = props.drive ? props.onDone : undefined;

  useEffect(() => {
    let live = true;
    let made: RoadScene | null = null;
    import('./scene/scene').then(({ createScene }) => {
      if (!live || !canvas.current) return;
      made = createScene(canvas.current, calm());
      setScene(made);
    }).catch(() => live && setFailed(true));
    return () => {
      live = false;
      made?.dispose();
    };
  }, []);

  const { sign, crash, drive, hour } = props;
  useEffect(() => scene?.sign(sign), [scene, sign.big, sign.small, sign.rtl]);
  const seen = crash && JSON.stringify([crash.hour, crash.weather, crash.vehicles]);
  useEffect(() => {
    if (scene && crash) scene.travel(crash);
  }, [scene, seen]);
  const setup = drive && JSON.stringify(drive);
  useEffect(() => {
    if (scene && drive) scene.braking(drive, hour);
  }, [scene, setup, hour]);
  const playing = props.drive ? props.playing : 0;
  useEffect(() => {
    if (!playing) return;
    // Without the 3D road, or with animations switched off, the answer comes at once.
    if (!scene || calm()) return void done.current?.();
    if (drive) scene.braking(drive, hour);
    scene.play(() => done.current?.());
  }, [playing]);

  return (
    <div className="road">
      <canvas ref={canvas} role="img" aria-label={t('sceneLabel')} hidden={failed} />
      {failed && <p className="road-off">{t('noScene')}</p>}
    </div>
  );
}
