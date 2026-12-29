import { FormEvent, useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { AppState } from '../../types';
import { TIRE_BRANDS, TIRE_SIZES } from '../../data/seed';
import {
  formatMoney,
  getCurrencyLabel,
  getTodayISO,
  parseNumericInput,
} from '../../utils/format';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';

export interface PurchasePayload {
  supplierName: string;
  supplierPhone: string;
  brand: string;
  size: string;
  pricePerPair: number;
  pairs: number;
  paid: number;
  date: string;
}

interface PurchasePageProps {
  state: AppState;
  onSubmit: (payload: PurchasePayload) => void;
}

export function PurchasePage({ state, onSubmit }: PurchasePageProps) {
  const { currency } = state.settings;

  const existingSuppliers = useMemo(() => {
    const names = new Set<string>(['شرکت احمدی', 'شرکت نورزایی', 'فروشگاه برادران']);
    state.debts.forEach((d) => names.add(d.supplierName));
    state.purchases.forEach((p) => names.add(p.supplierName));
    return Array.from(names);
  }, [state.debts, state.purchases]);

  const [supplierName, setSupplierName] = useState(existingSuppliers[0] || 'شرکت احمدی');
  const [customSupplier, setCustomSupplier] = useState('');
  const [isNewSupplier, setIsNewSupplier] = useState(false);
  const [supplierPhone, setSupplierPhone] = useState('');
  const [brand, setBrand] = useState('Sicuro');
  const [customBrand, setCustomBrand] = useState('');
  const [isNewBrand, setIsNewBrand] = useState(false);
  const [size, setSize] = useState('195/65R15');
  const [customSize, setCustomSize] = useState('');
  const [isNewSize, setIsNewSize] = useState(false);
  const [priceStr, setPriceStr] = useState('4500');
  const [pairsStr, setPairsStr] = useState('10');
  const [paidStr, setPaidStr] = useState('30000');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const pricePerPair = parseNumericInput(priceStr);
  const pairs = Math.floor(parseNumericInput(pairsStr));
  const total = pricePerPair * pairs;
  const paid = Math.min(parseNumericInput(paidStr), total);
  const remaining = Math.max(0, total - paid);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const finalSupplier = (isNewSupplier ? customSupplier : supplierName).trim();
    const finalBrand = (isNewBrand ? customBrand : brand).trim();
    const finalSize = (isNewSize ? customSize : size).trim();

    if (!finalSupplier) {
      setError('لطفاً نام فروشنده را وارد یا انتخاب کنید.');
      return;
    }
    if (!finalBrand || !finalSize) {
      setError('لطفاً برند و سایز لاستیک را مشخص کنید.');
      return;
    }
    if (pairs <= 0 || pricePerPair <= 0) {
      setError('تعداد جفت و قیمت هر جفت باید بیشتر از صفر باشد.');
      return;
    }

    setError('');
    onSubmit({
      supplierName: finalSupplier,
      supplierPhone: supplierPhone.trim(),
      brand: finalBrand,
      size: finalSize,
      pricePerPair,
      pairs,
      paid: parseNumericInput(paidStr) > total ? total : parseNumericInput(paidStr),
      date,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-black/10">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
            خرید لاستیک
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            با ثبت خرید، موجودی انبار افزایش یافته و مانده حساب به بدهی‌ها اضافه می‌شود.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Tire Preview Column */}
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <div className="w-full aspect-square rounded-2xl overflow-hidden bg-[#eaf7f9] border border-black/10 shadow-sm">
            <ImageWithFallback
              src={APP_IMAGES.tireStudio}
              alt="پیش‌نمایش لاستیک"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="w-full glass-soft rounded-xl p-3 text-center">
            <p className="text-xs text-[var(--text-muted)]">انتخاب فعلی</p>
            <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
              {(isNewBrand ? customBrand : brand) || '---'} · {(isNewSize ? customSize : size) || '---'}
            </p>
          </div>
        </div>

        {/* Form Fields Column */}
        <div className="md:col-span-8 space-y-4">
          {/* Supplier */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            <label className="text-sm font-semibold text-[var(--text-primary)]">نام فروشنده</label>
            <div className="sm:col-span-2 flex gap-2">
              {!isNewSupplier ? (
                <select
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="input-field flex-1 h-11 px-3 rounded-xl text-sm font-medium"
                >
                  {existingSuppliers.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={customSupplier}
                  onChange={(e) => setCustomSupplier(e.target.value)}
                  placeholder="نام شرکت یا فروشنده جدید..."
                  className="input-field flex-1 h-11 px-3 rounded-xl text-sm"
                />
              )}
              <button
                type="button"
                onClick={() => setIsNewSupplier((v) => !v)}
                className="min-w-[44px] h-11 px-3 rounded-xl bg-black/8 hover:bg-black/14 text-xs font-bold text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                title="افزودن فروشنده جدید"
              >
                <Plus className="w-4 h-4" />
                {isNewSupplier ? 'لیست' : 'جدید'}
              </button>
            </div>
          </div>

          {isNewSupplier && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
              <label className="text-sm font-semibold text-[var(--text-primary)]">
                شماره تماس فروشنده
              </label>
              <input
                type="tel"
                value={supplierPhone}
                onChange={(e) => setSupplierPhone(e.target.value)}
                placeholder="مثال: 0700112233"
                className="input-field sm:col-span-2 h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          )}

          {/* Brand */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            <label className="text-sm font-semibold text-[var(--text-primary)]">نام لاستیک (برند)</label>
            <div className="sm:col-span-2 flex gap-2">
              {!isNewBrand ? (
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="input-field flex-1 h-11 px-3 rounded-xl text-sm font-medium"
                >
                  {TIRE_BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={customBrand}
                  onChange={(e) => setCustomBrand(e.target.value)}
                  placeholder="نام برند جدید..."
                  className="input-field flex-1 h-11 px-3 rounded-xl text-sm"
                />
              )}
              <button
                type="button"
                onClick={() => setIsNewBrand((v) => !v)}
                className="min-w-[44px] h-11 px-3 rounded-xl bg-black/8 hover:bg-black/14 text-xs font-bold text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
              >
                {isNewBrand ? 'لیست' : 'دلخواه'}
              </button>
            </div>
          </div>

          {/* Size */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            <label className="text-sm font-semibold text-[var(--text-primary)]">سایز لاستیک</label>
            <div className="sm:col-span-2 flex gap-2">
              {!isNewSize ? (
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="input-field flex-1 h-11 px-3 rounded-xl text-sm font-medium tabular-nums"
                  dir="ltr"
                >
                  {TIRE_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={customSize}
                  onChange={(e) => setCustomSize(e.target.value)}
                  placeholder="مثال: 245/70R16"
                  className="input-field flex-1 h-11 px-3 rounded-xl text-sm tabular-nums"
                  dir="ltr"
                />
              )}
              <button
                type="button"
                onClick={() => setIsNewSize((v) => !v)}
                className="min-w-[44px] h-11 px-3 rounded-xl bg-black/8 hover:bg-black/14 text-xs font-bold text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
              >
                {isNewSize ? 'لیست' : 'دلخواه'}
              </button>
            </div>
          </div>

          {/* Price per pair & Pairs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                قیمت هر جفت ({getCurrencyLabel(currency)})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                تعداد جفت
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={pairsStr}
                onChange={(e) => setPairsStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          {/* Total Banner matching mockup */}
          <div className="glass-soft rounded-2xl px-4 py-3.5 flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-primary)]">جمع کل:</span>
            <span className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(total, currency)}
            </span>
          </div>

          {/* Paid, Remaining & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[var(--text-primary)]">پرداخت شده</label>
                <button
                  type="button"
                  onClick={() => setPaidStr(String(total))}
                  className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  پرداخت کامل
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={paidStr}
                onChange={(e) => setPaidStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                تاریخ
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
              />
            </div>
            <div className="glass-soft h-11 px-3 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">مانده حساب:</span>
              <span
                className={`text-sm font-extrabold tabular-nums ${
                  remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatMoney(remaining, currency)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-sm font-medium text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn-success w-full h-12 rounded-2xl text-base font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <Check className="w-5 h-5" />
            ثبت خرید
          </button>
        </div>
      </div>
    </form>
  );
}
