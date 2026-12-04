import { useId } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/classNames';

// A sun setting into three horizon lines.
// Each instance needs its own gradient id: a shared id breaks when one copy is hidden (display: none).
export const LogoMark = ({ className }) => {
  const gradientId = `dusk-sun-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" className={cn('h-8 w-8', className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="32" y1="18" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8B7BFF" />
          <stop offset="0.45" stopColor="#FF5FA2" />
          <stop offset="1" stopColor="#FF8A5B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" />
      <path d="M15 38a17 17 0 0 1 34 0z" fill={`url(#${gradientId})`} />
      <rect x="12" y="42" width="40" height="3" rx="1.5" fill={`url(#${gradientId})`} />
      <rect x="18" y="48" width="28" height="3" rx="1.5" fill={`url(#${gradientId})`} opacity="0.6" />
      <rect x="25" y="54" width="14" height="3" rx="1.5" fill={`url(#${gradientId})`} opacity="0.3" />
    </svg>
  );
};

export const Logo = ({ to = '/', className }) => (
  <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="Dusk home">
    <LogoMark className="transition duration-500 group-hover:-translate-y-0.5" />
    <span className="font-display text-[1.7rem] leading-none tracking-tight text-white">
      du<span className="italic text-dusk">sk</span>
    </span>
  </Link>
);
