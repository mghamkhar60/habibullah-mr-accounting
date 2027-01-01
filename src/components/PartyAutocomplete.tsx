import { useMemo, useRef, useState } from 'react';
import { Phone, UserRound } from 'lucide-react';
import { AppState } from '../types';

export interface PartySuggestion {
  name: string;
  phone?: string;
  guardPhone?: string;
  plateNumber?: string;
  subtitle?: string;
}

export function getCustomerSuggestions(state: AppState): PartySuggestion[] {
  const map = new Map<string, PartySuggestion>();

  const upsert = (entry: PartySuggestion) => {
    const cleanName = entry.name.trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...entry, name: cleanName });
    } else {
      map.set(key, {
        name: prev.name,
        phone: prev.phone || entry.phone,
        guardPhone: prev.guardPhone || entry.guardPhone,
        plateNumber: prev.plateNumber || entry.plateNumber,
        subtitle: prev.subtitle || entry.subtitle,
      });
    }
  };

  (state.customers || []).forEach((c) => {
    upsert({
      name: c.name,
      phone: c.phone,
      guardPhone: c.guardPhone,
      plateNumber: c.plateNumber,
      subtitle: 'مشتری ذخیره‌شده',
    });
  });

  state.sales.forEach((s) => {
    upsert({
      name: s.customerName,
      phone: s.customerPhone,
      guardPhone: s.guardPhone,
      plateNumber: s.plateNumber,
      subtitle: 'مشتری فروش',
    });
  });

  state.receivables.forEach((r) => {
    upsert({
      name: r.customerName,
      phone: r.phone,
      guardPhone: r.guardPhone,
      plateNumber: r.plateNumber,
      subtitle: 'حساب طلب',
    });
  });

  state.transactions
    .filter((t) => t.type === 'income' && t.partyName)
    .forEach((t) => {
      upsert({
        name: t.partyName!,
        subtitle: 'تراکنش دریافتی',
      });
    });

  return Array.from(map.values());
}

export function getSupplierSuggestions(state: AppState): PartySuggestion[] {
  const map = new Map<string, PartySuggestion>();

  const upsert = (entry: PartySuggestion) => {
    const cleanName = entry.name.trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...entry, name: cleanName });
    } else {
      map.set(key, {
        name: prev.name,
        phone: prev.phone || entry.phone,
        subtitle: prev.subtitle || entry.subtitle,
      });
    }
  };

  state.debts.forEach((d) => {
    upsert({
      name: d.supplierName,
      phone: d.phone,
      subtitle: 'حساب بدهی',
    });
  });

  state.purchases.forEach((p) => {
    upsert({
      name: p.supplierName,
      subtitle: 'فروشنده خرید',
    });
  });

  state.transactions
    .filter((t) => t.type === 'expense' && t.partyName)
    .forEach((t) => {
      upsert({
        name: t.partyName!,
        subtitle: 'تراکنش پرداختی',
      });
    });

  return Array.from(map.values());
}

interface PartyAutocompleteProps {
  value: string;
  onChange: (nextName: string) => void;
  suggestions: PartySuggestion[];
  onSelectSuggestion?: (item: PartySuggestion) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
}

export function PartyAutocomplete({
  value,
  onChange,
  suggestions,
  onSelectSuggestion,
  placeholder = 'نام را وارد کنید...',
  className = 'h-11',
  required = false,
}: PartyAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const blurTimerRef = useRef<number | null>(null);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    return suggestions
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.phone && item.phone.includes(q)) ||
          (item.plateNumber && item.plateNumber.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [suggestions, value]);

  const handleFocus = () => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    setOpen(Boolean(value.trim()));
  };

  const handleBlur = () => {
    blurTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  const handlePick = (item: PartySuggestion) => {
    onChange(item.name);
    onSelectSuggestion?.(item);
    setOpen(false);
  };

  return (
    <div className="relative w-full">
      <input
        type="text"
        required={required}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(Boolean(e.target.value.trim()));
        }}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        autoComplete="new-password"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder}
        className={`input-field w-full px-3 rounded-xl text-sm ${className}`}
      />

      {open && value.trim().length > 0 && filtered.length > 0 && (
        <div
          role="listbox"
          className="absolute z-40 mt-1.5 w-full rounded-2xl bg-white/95 backdrop-blur-xl border border-black/15 shadow-2xl overflow-hidden max-h-60 overflow-y-auto"
        >
          <p className="px-3 py-1.5 text-[10px] font-bold text-slate-500 bg-slate-100/90 border-b border-black/8">
            نام‌های ثبت‌شده قبلی (برای پر کردن خودکار انتخاب کنید)
          </p>
          {filtered.map((item) => (
            <button
              key={item.name}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handlePick(item);
              }}
              className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-right hover:bg-sky-50 border-b border-black/5 last:border-b-0 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <UserRound className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {item.subtitle || 'ثبت‌شده'}
                    {item.plateNumber ? ` · پلاک: ${item.plateNumber}` : ''}
                  </p>
                </div>
              </div>
              {item.phone && (
                <span
                  className="text-[11px] font-semibold text-slate-600 tabular-nums flex items-center gap-1 shrink-0"
                  dir="ltr"
                >
                  <Phone className="w-3 h-3 text-emerald-600" />
                  {item.phone}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
