import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

/**
 * Interactive glassmorphic top dock with mouse-proximity scale & lift,
 * specular rim highlight, and support for dark ("glass") and light ("light-glass") surfaces.
 */
export default function AnimatedTopDock({ items = [], variant = 'glass', className = '' }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const location = useLocation();

  const isLight = variant === 'light-glass';

  const getScale = (idx) => {
    if (hoveredIndex === null) return 1;
    const distance = Math.abs(hoveredIndex - idx);
    if (distance === 0) return 1.1;
    if (distance === 1) return 1.04;
    return 1;
  };

  return (
    <nav
      aria-label="Primary dock navigation"
      onMouseLeave={() => setHoveredIndex(null)}
      className={`${
        isLight
          ? 'hidden xl:flex shrink-0 items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/75 px-1.5 py-1 shadow-[0_8px_24px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl'
          : 'hidden md:flex shrink-0 items-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.06] px-2.5 py-1.5 shadow-[0_8px_32px_rgba(37,99,235,0.22),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl'
      } ${className}`}
    >
      {items.map((item, idx) => {
        const scale = getScale(idx);
        const isActiveHover = hoveredIndex === idx;
        const isCurrentRoute = item.to && location.pathname === item.to;

        const baseClasses =
          'relative rounded-xl px-2.5 py-1 text-xs font-semibold tracking-tight transition-all duration-200 ease-out select-none whitespace-nowrap';

        const stateClasses = isLight
          ? isCurrentRoute || isActiveHover
            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
            : 'text-slate-600 hover:text-navy-900'
          : isCurrentRoute || isActiveHover
          ? 'bg-gradient-to-r from-blue-500/30 to-purple-500/30 text-white shadow-[0_0_16px_rgba(139,92,246,0.35)]'
          : 'text-slate-300 hover:text-white';

        const style = {
          transform: `scale(${scale}) translateY(${isActiveHover ? '-2px' : '0px'})`,
        };

        return item.to ? (
          <Link
            key={item.label}
            to={item.to}
            onMouseEnter={() => setHoveredIndex(idx)}
            style={style}
            className={`${baseClasses} ${stateClasses}`}
          >
            {item.label}
          </Link>
        ) : (
          <a
            key={item.label}
            href={item.href}
            onMouseEnter={() => setHoveredIndex(idx)}
            style={style}
            className={`${baseClasses} ${stateClasses}`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
