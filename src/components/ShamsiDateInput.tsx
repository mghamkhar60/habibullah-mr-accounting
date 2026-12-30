import { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { DateSystem } from '../types';
import {
  formatDate,
  formatDateWithMonthName,
  getJalaliMonthLength,
  getJalaliWeekdayIndex,
  getTodayISO,
  isoToJalali,
  jalaliToIso,
  JALALI_MONTH_NAMES,
} from '../utils/format';
import { Modal } from './Modal';

interface ShamsiDateInputProps {
  value: string; // ISO YYYY-MM-DD
  onChange: (iso: string) => void;
  dateSystem: DateSystem;
  className?: string;
  label?: string;
}

const WEEKDAY_HEADERS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export function ShamsiDateInput({
  value,
  onChange,
  dateSystem,
  className = 'h-11',
  label = 'انتخاب تاریخ شمسی',
}: ShamsiDateInputProps) {
  const safeValue = value || getTodayISO();
  const [open, setOpen] = useState(false);

  const [todayY, todayM, todayD] = isoToJalali(getTodayISO());
  const [selY, selM, selD] = isoToJalali(safeValue);

  const [viewYear, setViewYear] = useState(selY);
  const [viewMonth, setViewMonth] = useState(selM);

  const openPicker = () => {
    const [y, m] = isoToJalali(safeValue);
    setViewYear(y);
    setViewMonth(m);
    setOpen(true);
  };

  if (dateSystem === 'miladi') {
    return (
      <input
        type="date"
        value={safeValue}
        onChange={(e) => onChange(e.target.value || getTodayISO())}
        className={`input-field w-full px-3 rounded-xl text-sm tabular-nums ${className}`}
      />
    );
  }

  const daysInMonth = getJalaliMonthLength(viewYear, viewMonth);
  const firstWeekday = getJalaliWeekdayIndex(viewYear, viewMonth, 1);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    onChange(jalaliToIso(viewYear, viewMonth, day));
    setOpen(false);
  };

  const handleSelectToday = () => {
    onChange(getTodayISO());
    setOpen(false);
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className={`input-field w-full px-3 rounded-xl text-sm font-bold flex items-center justify-between gap-2 text-right cursor-pointer hover:border-[var(--accent)] transition-colors ${className}`}
      >
        <span className="flex flex-col leading-tight min-w-0">
          <span className="tabular-nums text-[var(--text-primary)] truncate">
            {formatDate(safeValue, 'shamsi')}
          </span>
          <span className="text-[10px] font-medium text-[var(--text-muted)] truncate">
            {formatDateWithMonthName(safeValue, 'shamsi')}
          </span>
        </span>
        <Calendar className="w-4 h-4 text-[var(--accent)] shrink-0" />
      </button>

      <Modal open={open} title={label} onClose={() => setOpen(false)} maxWidth="max-w-sm">
        <div className="space-y-4">
          {/* Month / Year Navigation */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              className="w-10 h-10 rounded-xl bg-black/8 hover:bg-black/14 flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              aria-label="ماه قبل"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="input-field h-10 px-2.5 rounded-xl text-sm font-bold"
              >
                {JALALI_MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="input-field h-10 px-2.5 rounded-xl text-sm font-bold tabular-nums"
              >
                {Array.from({ length: 21 }, (_, idx) => todayY - 10 + idx).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              className="w-10 h-10 rounded-xl bg-black/8 hover:bg-black/14 flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              aria-label="ماه بعد"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd}
                className="h-8 flex items-center justify-center text-xs font-extrabold text-[var(--text-muted)]"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty_${idx}`} className="h-10" />;
              }
              const isSelected = viewYear === selY && viewMonth === selM && day === selD;
              const isToday = viewYear === todayY && viewMonth === todayM && day === todayD;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-10 rounded-xl text-sm font-bold tabular-nums transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent)] text-white shadow-md scale-105'
                      : isToday
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-400 hover:bg-emerald-200'
                      : 'bg-black/5 text-[var(--text-primary)] hover:bg-black/12'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Shortcuts */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/10">
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              امروز: {todayD} {JALALI_MONTH_NAMES[todayM - 1]} {todayY}
            </span>
            <button
              type="button"
              onClick={handleSelectToday}
              className="btn-primary h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
            >
              انتخاب امروز
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
