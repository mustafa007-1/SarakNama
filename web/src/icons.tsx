import type { ReactNode, SVGProps } from 'react';
import type { Vehicle } from './model/features';

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M10 60V30a22 22 0 0 1 44 0v30z" fill="#00704f" />
      <path d="M10 30a22 22 0 0 1 44 0z" fill="#f5b81a" />
      <path d="M29.6 30h4.8L46 60H18z" fill="#fff" />
      <path d="M31.4 34h1.2l.4 5h-2zM30.7 43h2.6l.5 6.5h-3.6zM29.8 53.5h4.4l.5 6.5h-5.4z" fill="#00704f" />
    </svg>
  );
}

const Line = ({ children, ...rest }: { children: ReactNode } & SVGProps<SVGSVGElement>) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
    {children}
  </svg>
);
export const PageIcon = {
  home: () => <Line><path d="M4 11 12 4l8 7M6 9.500V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.500" /><path d="M10 20v-5.500h4V20" /></Line>,
  check: () => <Line><path d="M12 3.5 21.5 20h-19z" /><path d="M12 10v4.5M12 17.2v.1" /></Line>,
  brake: () => <Line><circle cx="12" cy="12" r="5.2" /><path d="M5 5.5a9.3 9.3 0 0 0 0 13M19 5.5a9.3 9.3 0 0 1 0 13M12 9.6V12M12 14.4v.1" /></Line>,
  map: () => <Line><path d="m3.5 6.5 5.5-2 6 2.5 5.5-2v12.5l-5.5 2-6-2.5-5.5 2zM9 4.5V17M15 7v12.5" /></Line>,
  patterns: () => <Line><path d="M4 20h16M6.5 16.5v-5M11 16.5V5M15.5 16.5V9M20 16.500v-3" /></Line>,
  data: () => <Line><ellipse cx="12" cy="6" rx="7.5" ry="2.8" /><path d="M4.500 6v12c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800V6M4.500 12c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800" /></Line>,
};
export const Phone = () => <Line width="18" height="18"><path d="M6.200 3.500h3l1.600 4.200-2 1.500a12 12 0 0 0 6 6l1.500-2 4.200 1.600v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.200 5.700a2 2 0 0 1 2-2.200z" /></Line>;
export const Moon = () => <Line width="19" height="19"><path d="M20 14.300A8.300 8.300 0 0 1 9.700 4 8.300 8.300 0 1 0 20 14.300z" /></Line>;
export const Sun = () => <Line width="19" height="19"><circle cx="12" cy="12" r="4" /><path d="M12 2.800v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400" /></Line>;
export const Share = () => <Line width="18" height="18"><path d="M12 15V3.500M8 7l4-3.500L16 7M5 12v7.500h14V12" /></Line>;
export const Dice = () => <Line width="18" height="18"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8.500 8.500v.1M15.500 8.500v.1M12 12v.1M8.500 15.500v.1M15.500 15.500v.1" strokeWidth="2.400" /></Line>;

export const Search = () => <Line width="18" height="18"><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5 5" /></Line>;
export const Close = () => <Line width="16" height="16" strokeWidth="2.600"><path d="m6 6 12 12M18 6 6 18" /></Line>;
export const Chevron = () => <svg className="chevron" width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1.500 1.500 6 6-6 6" /></svg>;
export const Outside = () => <Line width="16" height="16"><path d="M8 5.500H5.500v13h13V16M12.500 4.500h7v7M19.500 4.500 11 13" /></Line>;
export const Pin = () => <Line width="18" height="18"><path d="M12 21.500s7-6 7-11.500a7 7 0 0 0-14 0c0 5.500 7 11.500 7 11.500z" /><circle cx="12" cy="10" r="2.500" /></Line>;
export const Frame = () => <Line width="20" height="20"><path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15" /><circle cx="12" cy="12" r="2.200" /></Line>;

const wheel = (x: number, r = 3.4, y = 20.600) => <><circle cx={x} cy={y - (r - 3.4)} r={r} /><circle cx={x} cy={y - (r - 3.4)} r={r * 0.42} fill="var(--chip, #fff)" /></>;
const SHAPES: Record<Vehicle, ReactNode> = {
  motorbike: <>{wheel(9)}{wheel(31)}<path d="M8 20.500 12 12h3l-1 3h12l5 5.500h-3L25 17h-9l-4 3.500z" /><path d="M16 8.500c2-1.500 5-1 6 1l1.500 4.500H17zM21 6a2.600 2.600 0 1 1-5.200 0A2.600 2.600 0 0 1 21 6z" /></>,
  car: <><path d="M4 19v-4c0-1.500 1-2.500 3-2.800l4-.6 4-4.800c.8-1 1.600-1.300 3-1.300h7c1.500 0 2.500.6 3.200 1.800l2.300 4 3.500 1c1.300.400 2 1.300 2 2.700v4z" />{wheel(11)}{wheel(29)}</>,
  rickshaw: <><path d="M6 19c0-4 1.500-6.500 4-8l3-6.500h17c1.500 0 2.500 1 2.500 2.500V19z" /><path d="M13.500 7h6v6h-8z" fill="var(--chip, #fff)" />{wheel(10, 3)}{wheel(28, 3)}</>,
  van: <><path d="M3 19v-6l4-7c.500-.900 1.300-1.500 2.500-1.500H34c1.800 0 3 1.200 3 3V19z" /><path d="M8.500 7H14v4.500H6zM16 7h5.500v4.500H16zM23.500 7H29v4.500h-5.500z" fill="var(--chip, #fff)" />{wheel(11)}{wheel(30)}</>,
  bus: <><path d="M2 19.500V5.500C2 4 3 3 4.500 3h31C37 3 38 4 38 5.500v14z" /><path d="M5 6h5v5.500H5zM12 6h5v5.500h-5zM19 6h5v5.500h-5zM26 6h5v5.500h-5z" fill="var(--chip, #fff)" />{wheel(9.500)}{wheel(30)}</>,
  truck: <><path d="M2 19.500V13l3-5h7v11.500zM13.500 19.500v-14H38v14zM3 6.500 5 2h9v4.500z" /><path d="M5 12.500l2-3h3v3zM16 8h19.500v2.500H16z" fill="var(--chip, #fff)" />{wheel(8.500)}{wheel(26)}{wheel(33)}</>,
  tractor: <><path d="M3 16v-5h11l1.500-7h9l2 8v5zM8 11V5.500h1.600V11z" /><path d="M17 6h6l1.500 5.500h-8.700z" fill="var(--chip, #fff)" />{wheel(8, 3.400)}{wheel(25, 6.200)}</>,
  bicycle: <><path fill="none" stroke="currentColor" strokeWidth="1.900" d="M9.500 17.500 15 9h11l5 8.500M15 9l6.500 8.500L26 9M21.500 17.500H9.500M14 6.500h4M26 9l-1-3.500h3.500" /><circle cx="9.500" cy="17.500" r="5" fill="none" stroke="currentColor" strokeWidth="1.900" /><circle cx="31" cy="17.500" r="5" fill="none" stroke="currentColor" strokeWidth="1.900" /></>,
  cart: <><path d="M17 11.500h21v3H17z" /><path d="M20 6.500h15v4H20z" />{wheel(28, 5)}<path d="M4 6.500 6.500 5l.5-2.500 1.500 2 3 4.500h6.500v2.500h1v9.500h-1.700v-6h-6v6H9.500V13L8 9l-3.500.5z" /></>,
  train: <><path d="M3 18V8c0-2.500 2-4.500 5-4.500h30V18z" /><path d="M7 7h6v4.500H6.500zM17 7h5v4.500h-5zM25 7h5v4.500h-5z" fill="var(--chip, #fff)" /><path d="M2 21.500h36v1.800H2z" /><circle cx="9" cy="19" r="2" /><circle cx="15" cy="19" r="2" /><circle cx="27" cy="19" r="2" /><circle cx="33" cy="19" r="2" /></>,
  other: <><path d="M4 19v-5.500l3-6c.500-1 1.200-1.500 2.300-1.500H16v13zM17.500 19v-7H36v7z" /><path d="M8.500 8.500H13v3.500H6.800z" fill="var(--chip, #fff)" /><path d="M20 6h6v5h-6zM27.500 8H33v3h-5.500z" />{wheel(11)}{wheel(29)}</>,
};
export const VehicleIcon = ({ v }: { v: Vehicle }) => (
  <svg className="vehicle" viewBox="0 0 40 25" width="40" height="25" fill="currentColor" aria-hidden="true">{SHAPES[v]}</svg>
);
