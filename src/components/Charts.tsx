import { useState } from 'react';
import { CurrencyId } from '../types';
import { formatMoney, formatNumber } from '../utils/format';

export interface DailyBarDatum {
  label: string;
  income: number;
  expense: number;
}

interface WeeklyBarChartProps {
  data: DailyBarDatum[];
  currency: CurrencyId;
  height?: number;
}

export function WeeklyBarChart({ data, currency, height = 220 }: WeeklyBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1000, ...data.flatMap((d) => [d.income, d.expense]));
  // Round up cleanly for Y axis
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax = Math.ceil(maxVal / magnitude) * magnitude;

  const ticks = [niceMax, niceMax * 0.75, niceMax * 0.5, niceMax * 0.25, 0];

  const formatAxis = (v: number) => {
    if (v === 0) return '0';
    if (v >= 1000) return `${Math.round(v / 1000)}k`;
    return String(Math.round(v));
  };

  return (
    <div className="w-full select-none">
      <div className="flex items-center justify-between gap-4 mb-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500" />
            درآمد (دریافتی)
          </span>
          <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <span className="inline-block w-3 h-3 rounded-sm bg-rose-500" />
            هزینه (پرداختی)
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-[11px] font-semibold text-[var(--text-primary)] tabular-nums truncate">
            {data[hoveredIdx].label}:{' '}
            <span className="text-emerald-700">+{formatNumber(data[hoveredIdx].income)}</span>
            {' · '}
            <span className="text-rose-700">-{formatNumber(data[hoveredIdx].expense)}</span>
          </div>
        )}
      </div>

      <div className="relative flex items-stretch gap-2" style={{ height }}>
        {/* Y-Axis Labels */}
        <div className="flex flex-col justify-between pb-7 pl-1 text-[10px] font-medium text-[var(--text-muted)] tabular-nums text-left shrink-0 w-9">
          {ticks.map((t, i) => (
            <span key={i}>{formatAxis(t)}</span>
          ))}
        </div>

        {/* Plot area */}
        <div className="relative flex-1 flex flex-col">
          <div className="relative flex-1 border-b border-black/10">
            {/* Horizontal grid lines */}
            {[0, 25, 50, 75].map((pct) => (
              <div
                key={pct}
                className="absolute inset-x-0 border-t border-dashed border-black/8 pointer-events-none"
                style={{ top: `${pct}%` }}
              />
            ))}

            {/* Bars */}
            <div className="absolute inset-0 flex items-end justify-around gap-1 sm:gap-2 px-1">
              {data.map((d, i) => {
                const incH = Math.max(d.income > 0 ? 4 : 0, (d.income / niceMax) * 100);
                const expH = Math.max(d.expense > 0 ? 4 : 0, (d.expense / niceMax) * 100);
                const isHovered = hoveredIdx === i;

                return (
                  <div
                    key={d.label}
                    className={`relative flex-1 h-full flex items-end justify-center gap-1 sm:gap-1.5 rounded-t-lg transition-colors cursor-pointer ${
                      isHovered ? 'bg-black/5' : ''
                    }`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(isHovered ? null : i)}
                    title={`${d.label}\nدریافتی: ${formatMoney(d.income, currency)}\nپرداختی: ${formatMoney(d.expense, currency)}`}
                  >
                    <div
                      className="w-2.5 sm:w-4 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300"
                      style={{ height: `${incH}%` }}
                    />
                    <div
                      className="w-2.5 sm:w-4 rounded-t-md bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-300"
                      style={{ height: `${expH}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-Axis labels */}
          <div className="h-7 flex items-center justify-around gap-1 px-1">
            {data.map((d, i) => (
              <span
                key={d.label}
                className={`flex-1 text-center text-[10px] sm:text-[11px] truncate transition-colors ${
                  hoveredIdx === i
                    ? 'font-bold text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-muted)]'
                }`}
              >
                {d.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface SummaryDonutChartProps {
  income: number;
  expense: number;
  currency: CurrencyId;
  size?: number;
}

export function SummaryDonutChart({
  income,
  expense,
  currency,
  size = 152,
}: SummaryDonutChartProps) {
  const balance = income - expense;
  const total = Math.max(1, income + expense);
  const incRatio = income / total;
  const expRatio = expense / total;

  const r = 52;
  const circ = 2 * Math.PI * r;
  const incDash = incRatio * circ;
  const expDash = expRatio * circ;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
          <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(15, 23, 42, 0.08)" strokeWidth="18" />
          {income > 0 && (
            <circle
              cx="66"
              cy="66"
              r={r}
              fill="none"
              stroke="#10b981"
              strokeWidth="18"
              strokeDasharray={`${incDash} ${circ - incDash}`}
              strokeDashoffset={0}
              className="transition-all duration-300"
            />
          )}
          {expense > 0 && (
            <circle
              cx="66"
              cy="66"
              r={r}
              fill="none"
              stroke="#ef4444"
              strokeWidth="18"
              strokeDasharray={`${expDash} ${circ - expDash}`}
              strokeDashoffset={-incDash}
              className="transition-all duration-300"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">دریافتی کل</span>
          <span className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums leading-tight mt-0.5">
            {formatNumber(income)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3 py-1.5 border-b border-black/8">
          <span className="flex items-center gap-2 text-[var(--text-secondary)] font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            کل دریافتی
          </span>
          <span className="font-bold text-emerald-700 tabular-nums whitespace-nowrap">
            {formatMoney(income, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 py-1.5 border-b border-black/8">
          <span className="flex items-center gap-2 text-[var(--text-secondary)] font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            کل پرداختی
          </span>
          <span className="font-bold text-rose-700 tabular-nums whitespace-nowrap">
            {formatMoney(expense, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 py-1.5">
          <span className="flex items-center gap-2 text-[var(--text-primary)] font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
            مانده خالص
          </span>
          <span
            className={`font-extrabold tabular-nums whitespace-nowrap ${
              balance >= 0 ? 'text-[var(--text-primary)]' : 'text-rose-700'
            }`}
          >
            {balance < 0 ? '-' : ''}
            {formatMoney(Math.abs(balance), currency)}
          </span>
        </div>
      </div>
    </div>
  );
}
