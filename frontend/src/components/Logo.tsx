import { useId } from 'react';

/**
 * Tekser mark: a "T" whose stem turns into a check mark, with "pixels" flying off the top right.
 * Colours come from CSS variables, so the logo follows the blue/red accent and the dark theme.
 */
export function LogoMark({ size = 36 }: { size?: number }) {
  const g = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none' }}>
      <defs>
        <linearGradient id={`${g}-a`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--logo-light-1)" />
          <stop offset="1" stopColor="var(--logo-light-2)" />
        </linearGradient>
        <linearGradient id={`${g}-b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--logo-dark)" />
          <stop offset="1" stopColor="var(--logo-dark)" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {/* top bar of the T */}
      <path d="M2 21 L13 10 H49 L39 21 Z" fill={`url(#${g}-b)`} />
      {/* stem */}
      <path d="M10 30 L17 24 H20 V45 L10 56 Z" fill="var(--logo-dark)" />
      {/* check mark */}
      <path d="M22 36 L29 43 L47 25" fill="none" stroke={`url(#${g}-a)`} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* bottom swoosh */}
      <path d="M20 58 L29 49 H43 C40 54 36 58 30 58 Z" fill={`url(#${g}-a)`} />
      {/* pixels */}
      <rect x="45" y="13" width="4.5" height="4.5" rx="0.8" fill="var(--logo-light-1)" />
      <rect x="51" y="8" width="5" height="5" rx="0.8" fill="var(--logo-light-2)" />
      <rect x="57" y="2" width="5.5" height="5.5" rx="0.8" fill="var(--logo-light-2)" opacity="0.9" />
      <rect x="47" y="4" width="3.5" height="3.5" rx="0.6" fill="var(--logo-light-1)" opacity="0.7" />
    </svg>
  );
}

export function Logo({ size = 36, tagline = true }: { size?: number; tagline?: boolean }) {
  return (
    <div className="logo">
      <LogoMark size={size} />
      <div>
        <div className="logo-word">Tekser</div>
        {tagline && <div className="logo-tag">Test. Analyze. Improve.</div>}
      </div>
    </div>
  );
}
