import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    ...props,
  };
}

export function GlobeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.4 4 5.5 4 9s-1.4 6.6-4 9c-2.6-2.4-4-5.5-4-9s1.4-6.6 4-9Z" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

export function AutoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />
    </svg>
  );
}

export function SwapIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />
    </svg>
  );
}

export function ClearIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ResetViewIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 4v6h6M20 20v-6h-6" />
      <path d="M5.5 15a8 8 0 0 0 13.2 2.4M18.5 9A8 8 0 0 0 5.3 6.6" />
    </svg>
  );
}

export function RotateIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}

export function DragIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 11V6a1.5 1.5 0 0 1 3 0v4M12 10V4.5a1.5 1.5 0 0 1 3 0V10M15 10V6.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a5 5 0 0 1-4.2-2.3L4.5 14a1.5 1.5 0 0 1 2.4-1.8L9 14.5" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function PawIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false" {...props}>
      <ellipse cx="6.4" cy="10.2" rx="2.1" ry="2.7" transform="rotate(-20 6.4 10.2)" />
      <ellipse cx="10.6" cy="6.4" rx="2.1" ry="2.8" transform="rotate(-6 10.6 6.4)" />
      <ellipse cx="15.6" cy="6.6" rx="2.1" ry="2.8" transform="rotate(8 15.6 6.6)" />
      <ellipse cx="19.2" cy="10.6" rx="2.1" ry="2.7" transform="rotate(22 19.2 10.6)" />
      <path d="M12.6 11.4c2.6 0 5.2 2.2 5.2 4.9 0 1.9-1.4 3.1-3.2 3.1-.9 0-1.5-.3-2-.3s-1.1.3-2 .3c-1.8 0-3.2-1.2-3.2-3.1 0-2.7 2.6-4.9 5.2-4.9Z" />
    </svg>
  );
}

export function CatMark(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden focusable="false" {...props}>
      <rect className="cat-mark__tile" x="1.5" y="1.5" width="45" height="45" rx="13" />
      <path
        className="cat-mark__fur"
        d="M12.5 22.5 10.5 10l10 5.4a15 15 0 0 1 7 0L37.5 10l-2 12.5a13.5 13.5 0 1 1-23 0Z"
      />
      <circle className="cat-mark__eye" cx="18.6" cy="26" r="2.2" />
      <circle className="cat-mark__eye" cx="29.4" cy="26" r="2.2" />
      <path className="cat-mark__nose" d="M24 29.5 22.3 31.6h3.4L24 29.5Z" />
      <path className="cat-mark__whisker" d="M6.5 27.5 12 28.6M6.8 32.5 12 31M41.5 27.5 36 28.6M41.2 32.5 36 31" />
    </svg>
  );
}
