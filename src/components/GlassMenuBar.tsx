import { useEffect, useId, useRef, useState } from 'react';
import { LucideIcon } from 'lucide-react';
import { MenuStyleId } from '../types';

export interface GlassMenuItem<T extends string = string> {
  id: T;
  label: string;
  icon: LucideIcon;
}

export interface MenuStyleOption {
  id: MenuStyleId;
  order: string;
  nameFa: string;
  nameEn: string;
  desc: string;
}

export const MENU_STYLE_OPTIONS: MenuStyleOption[] = [
  {
    id: 'liquid-glass',
    order: '1',
    nameFa: 'شیشه مایع',
    nameEn: 'Liquid Glass',
    desc: 'کپسول شیشه‌ای روان با درخشش نرم دور آیتم فعال',
  },
  {
    id: 'neon-lens',
    order: '2',
    nameFa: 'لنز نئون تاریک',
    nameEn: 'Dark Neon Lens',
    desc: 'لنز خمیده نورانی با انعکاس درخشان روی لبه بالایی',
  },
  {
    id: 'bounce',
    order: '3',
    nameFa: 'پرشی (جهشی)',
    nameEn: 'Bounce',
    desc: 'آیکون فعال با حرکت فنری بالا می‌پرد و نقطه نورانی می‌ماند',
  },
  {
    id: 'neon-wave',
    order: '4',
    nameFa: 'موج نئونی',
    nameEn: 'Neon Wave',
    desc: 'خط دور نئونی که روی آیتم انتخاب‌شده موج قوسی می‌سازد',
  },
  {
    id: 'spotlight',
    order: '5',
    nameFa: 'نورافکن',
    nameEn: 'Spotlight',
    desc: 'پرتو نور مخروطی از بالا روی آیتم فعال می‌تابد',
  },
  {
    id: 'floating-button',
    order: '6',
    nameFa: 'دکمه شناور',
    nameEn: 'Floating Button',
    desc: 'آیکون فعال درون دایره درخشان بالاتر از نوار قرار می‌گیرد',
  },
];

interface GlassMenuBarProps<T extends string> {
  items: GlassMenuItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  styleVariant: MenuStyleId;
  compact?: boolean;
  ariaLabel?: string;
}

function buildWavePath(width: number, height: number, centerX: number, humpHalfW: number, humpH: number): string {
  const r = height / 2;
  const minCenter = r + humpHalfW * 0.45;
  const maxCenter = width - r - humpHalfW * 0.45;
  const cx = Math.max(minCenter, Math.min(maxCenter, centerX));
  const xStart = Math.max(r * 0.55, cx - humpHalfW);
  const xEnd = Math.min(width - r * 0.55, cx + humpHalfW);
  const topY = humpH;
  const botY = humpH + height;

  return [
    `M ${r} ${topY}`,
    `L ${xStart.toFixed(1)} ${topY}`,
    `C ${(xStart + humpHalfW * 0.42).toFixed(1)} ${topY}, ${(cx - humpHalfW * 0.48).toFixed(1)} 2, ${cx.toFixed(1)} 2`,
    `C ${(cx + humpHalfW * 0.48).toFixed(1)} 2, ${(xEnd - humpHalfW * 0.42).toFixed(1)} ${topY}, ${xEnd.toFixed(1)} ${topY}`,
    `L ${width - r} ${topY}`,
    `A ${r} ${r} 0 0 1 ${width - r} ${botY}`,
    `L ${r} ${botY}`,
    `A ${r} ${r} 0 0 1 ${r} ${topY}`,
    'Z',
  ].join(' ');
}

export function GlassMenuBar<T extends string>({
  items,
  activeId,
  onSelect,
  styleVariant,
  compact = false,
  ariaLabel = 'منوی شیشه‌ای',
}: GlassMenuBarProps<T>) {
  const filterId = `wave-glow-${useId().replace(/:/g, '')}`;
  const count = items.length;
  const rawIdx = items.findIndex((i) => i.id === activeId);
  const activeIdx = rawIdx >= 0 ? rawIdx : 0;
  // RTL coordinate from left edge: item 0 is rightmost
  const slotFromLeft = count - 1 - activeIdx;
  const slotWidthPct = 100 / Math.max(1, count);
  const centerPct = (slotFromLeft + 0.5) * slotWidthPct;

  // Smooth animated centerX for Neon Wave SVG path
  const [waveCenterPct, setWaveCenterPct] = useState(centerPct);
  const currentCenterRef = useRef(centerPct);

  useEffect(() => {
    if (styleVariant !== 'neon-wave') {
      currentCenterRef.current = centerPct;
      setWaveCenterPct(centerPct);
      return;
    }
    const start = currentCenterRef.current;
    const end = centerPct;
    if (Math.abs(end - start) < 0.05) {
      setWaveCenterPct(end);
      return;
    }
    let rafId = 0;
    const duration = 360;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      // smooth spring-ease out
      const eased = 1 - Math.pow(1 - p, 3);
      const val = start + (end - start) * eased;
      currentCenterRef.current = val;
      setWaveCenterPct(val);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [centerPct, styleVariant]);

  const barHeight = compact ? 54 : 64;
  const hasTopOverflow =
    styleVariant === 'bounce' ||
    styleVariant === 'floating-button' ||
    styleVariant === 'neon-wave';
  const extraTop =
    styleVariant === 'bounce'
      ? compact
        ? 26
        : 34
      : styleVariant === 'floating-button'
      ? compact
        ? 18
        : 22
      : styleVariant === 'neon-wave'
      ? compact
        ? 14
        : 18
      : 0;

  // Wave viewBox math
  const svgW = 500;
  const waveHumpH = extraTop;
  const waveCenterX = (waveCenterPct / 100) * svgW;
  const waveHumpHalfW = Math.max(46, Math.min(68, (svgW / count) * 0.62));
  const wavePath = buildWavePath(svgW, barHeight, waveCenterX, waveHumpHalfW, waveHumpH);

  return (
    <div
      className="relative w-full select-none"
      style={{ paddingTop: hasTopOverflow ? extraTop : 0 }}
      role="tablist"
      aria-label={ariaLabel}
    >
      {/* NEON WAVE continuous SVG outline shell */}
      {styleVariant === 'neon-wave' && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          viewBox={`0 0 ${svgW} ${barHeight + waveHumpH}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <filter id={filterId} x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d={wavePath}
            fill="var(--menu-bg)"
            stroke="var(--menu-glow)"
            strokeWidth={compact ? '2.2' : '2'}
            filter={`url(#${filterId})`}
          />
          <path
            d={wavePath}
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="0.8"
          />
        </svg>
      )}

      {/* Main Bar Track */}
      <div
        className={`relative w-full flex items-stretch ${
          styleVariant === 'neon-wave' ? '' : 'glass-nav-shell rounded-full'
        }`}
        style={{ height: barHeight }}
      >
        {/* 1. LIQUID GLASS sliding capsule */}
        {styleVariant === 'liquid-glass' && (
          <div
            className="glass-liquid-pill absolute top-1.5 bottom-1.5 rounded-full pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.55,1)]"
            style={{
              left: `calc(${slotFromLeft * slotWidthPct}% + 5px)`,
              width: `calc(${slotWidthPct}% - 10px)`,
            }}
            aria-hidden="true"
          >
            <div className="absolute inset-x-3 top-0.5 h-[1px] bg-white/60 rounded-full" />
          </div>
        )}

        {/* 2. DARK NEON LENS curved refraction bubble */}
        {styleVariant === 'neon-lens' && (
          <div
            className="glass-neon-lens absolute top-1 bottom-1 rounded-full pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.55,1)]"
            style={{
              left: `calc(${Math.max(0, (slotFromLeft - 0.16) * slotWidthPct)}% + 2px)`,
              width: `calc(${Math.min(100, slotWidthPct * 1.32)}% - 4px)`,
              maxWidth: 'calc(100% - 4px)',
            }}
            aria-hidden="true"
          >
            <div className="absolute inset-x-4 top-1 h-2 rounded-full bg-white/20 blur-[2px]" />
          </div>
        )}

        {/* 5. SPOTLIGHT cone beam shining straight down */}
        {styleVariant === 'spotlight' && (
          <div
            className="absolute inset-y-0 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              left: `${slotFromLeft * slotWidthPct}%`,
              width: `${slotWidthPct}%`,
            }}
            aria-hidden="true"
          >
            <div className="mx-auto w-[42%] h-[3px] rounded-full bg-white shadow-[0_0_12px_3px_var(--menu-glow)]" />
            <div className="glass-spotlight-cone w-full h-full" />
          </div>
        )}

        {/* Items */}
        {items.map((item, idx) => {
          const Icon = item.icon;
          const active = idx === activeIdx;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(item.id)}
              className="relative flex-1 flex flex-col items-center justify-center gap-0.5 z-10 cursor-pointer group focus-visible:outline-none"
            >
              {/* 3. BOUNCE floating circular glass orb above the bar */}
              {styleVariant === 'bounce' && active && (
                <span
                  key={`bounce-${item.id}`}
                  className={`glass-bounce-orb absolute left-1/2 rounded-full flex items-center justify-center text-white pointer-events-none ${
                    compact ? 'w-10 h-10 -top-[34px]' : 'w-12 h-12 -top-[42px]'
                  }`}
                  aria-hidden="true"
                >
                  <Icon className={compact ? 'w-4.5 h-4.5' : 'w-5 h-5'} />
                </span>
              )}

              {/* 6. FLOATING BUTTON vibrant circular badge overlapping top edge */}
              {styleVariant === 'floating-button' && active && (
                <span
                  key={`float-${item.id}`}
                  className={`glass-floating-orb absolute left-1/2 rounded-full flex items-center justify-center text-[#052930] pointer-events-none ${
                    compact ? 'w-10 h-10 -top-[20px]' : 'w-12 h-12 -top-[24px]'
                  }`}
                  aria-hidden="true"
                >
                  <Icon className={compact ? 'w-4.5 h-4.5 stroke-[2.4]' : 'w-5 h-5 stroke-[2.4]'} />
                </span>
              )}

              {/* Standard inline icon (hidden inside bar for bounce/floating active item) */}
              {!(active && (styleVariant === 'bounce' || styleVariant === 'floating-button')) ? (
                <Icon
                  className={`transition-all duration-200 ${
                    compact ? 'w-4 h-4' : 'w-5 h-5'
                  } ${
                    active
                      ? styleVariant === 'neon-wave'
                        ? 'text-white -translate-y-2 drop-shadow-[0_0_8px_var(--menu-glow)]'
                        : 'text-white drop-shadow-[0_0_6px_var(--menu-glow)]'
                      : 'text-white/75 group-hover:text-white'
                  }`}
                />
              ) : (
                <span className={compact ? 'h-4' : 'h-5'} aria-hidden="true" />
              )}

              {/* Label */}
              <span
                className={`whitespace-nowrap transition-all duration-200 ${
                  compact ? 'text-[10px]' : 'text-[11px]'
                } ${
                  active
                    ? styleVariant === 'neon-wave'
                      ? 'font-extrabold text-white -translate-y-1.5'
                      : 'font-extrabold text-white'
                    : 'font-medium text-white/70 group-hover:text-white'
                }`}
              >
                {item.label}
              </span>

              {/* 3. BOUNCE tiny indicator dot below active label */}
              {styleVariant === 'bounce' && active && (
                <span
                  className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[var(--menu-glow)] shadow-[0_0_8px_var(--menu-glow)]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface GlassTabBarProps<T extends string> {
  options: { id: T; label: string }[];
  activeId: T;
  onSelect: (id: T) => void;
  styleVariant: MenuStyleId;
  className?: string;
}

export function GlassTabBar<T extends string>({
  options,
  activeId,
  onSelect,
  styleVariant,
  className = '',
}: GlassTabBarProps<T>) {
  const count = options.length;
  const rawIdx = options.findIndex((o) => o.id === activeId);
  const activeIdx = rawIdx >= 0 ? rawIdx : 0;
  const slotFromLeft = count - 1 - activeIdx;
  const slotWidthPct = 100 / Math.max(1, count);

  const activeIndicatorClass =
    styleVariant === 'neon-lens'
      ? 'glass-neon-lens'
      : styleVariant === 'spotlight'
      ? 'bg-gradient-to-b from-[var(--menu-glow-strong)] to-[var(--menu-glow-soft)] border-t-2 border-[var(--menu-glow)]'
      : styleVariant === 'neon-wave'
      ? 'bg-[var(--menu-glow-soft)] border border-[var(--menu-glow)] shadow-[0_0_14px_var(--menu-glow-soft)]'
      : styleVariant === 'bounce' || styleVariant === 'floating-button'
      ? 'bg-[var(--accent)] border border-[var(--menu-glow)] shadow-[0_6px_16px_-4px_var(--menu-glow-strong)]'
      : 'glass-liquid-pill';

  return (
    <div
      className={`glass-nav-shell relative flex items-center p-1 rounded-full select-none ${className}`}
      role="tablist"
    >
      {/* Animated sliding indicator */}
      <div
        className={`absolute top-1 bottom-1 rounded-full pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.55,1)] ${activeIndicatorClass} ${
          styleVariant === 'bounce' || styleVariant === 'floating-button' ? '-translate-y-0.5' : ''
        }`}
        style={{
          left: `calc(${slotFromLeft * slotWidthPct}% + 4px)`,
          width: `calc(${slotWidthPct}% - 8px)`,
        }}
        aria-hidden="true"
      />
      {options.map((opt, idx) => {
        const active = idx === activeIdx;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(opt.id)}
            className={`relative z-10 flex-1 min-w-0 px-2 sm:px-3 py-2 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
              active
                ? styleVariant === 'bounce' || styleVariant === 'floating-button'
                  ? 'text-white -translate-y-0.5'
                  : 'text-white'
                : 'text-white/75 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
