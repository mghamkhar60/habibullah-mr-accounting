import { FormEvent, useMemo, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { AppState } from '../../types';
import {
  formatMoney,
  formatNumber,
  getCurrencyLabel,
  getTodayISO,
  parseNumericInput,
} from '../../utils/format';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';

export interface SalePayload {
  tireId: string;
  customerName: string;
  customerPhone: string;
  guardPhone: string;
  plateNumber: string;
  pairs: number;
  pricePerPair: number;
  paid: number;
  date: string;
}

interface SalePageProps {
  state: AppState;
  onSubmit: (payload: SalePayload) => void;
}

export function SalePage({ state, onSubmit }: SalePageProps) {
  const { currency } = state.settings;
  const availableTires = useMemo(
    () => state.inventory.filter((t) => t.pairs > 0),
    [state.inventory]
  );

  const [selectedTireId, setSelectedTireId] = useState(
    availableTires[0]?.id || state.inventory[0]?.id || ''
  );
  const candidateTire = state.inventory.find((t) => t.id === selectedTireId);
  const selectedTire =
    candidateTire && candidateTire.pairs > 0 ? candidateTire : availableTires[0];

  const [customerName, setCustomerName] = useState('احمد محمدی');
  const [customerPhone, setCustomerPhone] = useState('0789123456');
  const [guardPhone, setGuardPhone] = useState('');
  const [plateNumber, setPlateNumber] = useState('KBL-1234');
  const [pairsStr, setPairsStr] = useState('2');
  const [priceStr, setPriceStr] = useState(String(selectedTire?.salePrice || 5200));
  const [paidStr, setPaidStr] = useState(String((selectedTire?.salePrice || 5200) * 2));
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const handleTireChange = (newId: string) => {
    setSelectedTireId(newId);
    const tire = state.inventory.find((t) => t.id === newId);
    if (tire) {
      setPriceStr(String(tire.salePrice));
      const qty = Math.max(1, Math.floor(parseNumericInput(pairsStr)));
      setPaidStr(String(tire.salePrice * qty));
    }
  };

  const pairs = Math.floor(parseNumericInput(pairsStr));
  const pricePerPair = parseNumericInput(priceStr);
  const total = pairs * pricePerPair;
  const paidInput = parseNumericInput(paidStr);
  const paid = Math.min(paidInput, total);
  const remaining = Math.max(0, total - paid);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTire) {
      setError('هیچ لاستیکی در انبار موجود نیست.');
      return;
    }
    if (!customerName.trim()) {
      setError('لطفاً نام مشتری را وارد کنید.');
      return;
    }
    if (pairs <= 0 || pricePerPair <= 0) {
      setError('تعداد جفت و قیمت فروش باید بیشتر از صفر باشد.');
      return;
    }
    if (pairs > selectedTire.pairs) {
      setError(`موجودی کافی نیست! موجودی فعلی ${selectedTire.brand} ${selectedTire.size} برابر ${selectedTire.pairs} جفت است.`);
      return;
    }

    setError('');
    onSubmit({
      tireId: selectedTire.id,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      guardPhone: guardPhone.trim(),
      plateNumber: plateNumber.trim(),
      pairs,
      pricePerPair,
      paid,
      date,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 max-w-4xl mx-auto">
      <div className="pb-4 mb-5 border-b border-black/10">
        <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
          فروش لاستیک
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          با ثبت فروش، موجودی انبار کسر شده، رسید چاپی صادر می‌شود و مانده حساب در طلب‌ها ثبت می‌گردد.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <div className="w-full aspect-square rounded-2xl overflow-hidden bg-[#eaf7f9] border border-black/10 shadow-sm">
            <ImageWithFallback
              src={APP_IMAGES.tireStudio}
              alt="تصویر لاستیک انتخاب شده"
              className="w-full h-full object-cover"
            />
          </div>
          {selectedTire && (
            <div className="w-full glass-soft rounded-xl p-3 text-center space-y-1">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {selectedTire.brand} · {selectedTire.size}
              </p>
              <p className="text-xs text-emerald-700 font-bold tabular-nums">
                موجودی انبار: {formatNumber(selectedTire.pairs)} جفت
              </p>
            </div>
          )}
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                نام مشتری
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                list="existing-customers"
                placeholder="نام کامل مشتری..."
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
              />
              <datalist id="existing-customers">
                {state.receivables.map((r) => (
                  <option key={r.id} value={r.customerName} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                شماره مشتری
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0789123456"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                تلفن نگهبان / معرف (اختیاری)
              </label>
              <input
                type="tel"
                value={guardPhone}
                onChange={(e) => setGuardPhone(e.target.value)}
                placeholder="0799988776"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                پلاک / نمبر موتر
              </label>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="KBL-1234"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              برند و سایز لاستیک (از موجودی انبار)
            </label>
            <select
              value={selectedTire?.id || ''}
              onChange={(e) => handleTireChange(e.target.value)}
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
            >
              {state.inventory.length === 0 && (
                <option value="">انبار خالی است — ابتدا خرید ثبت کنید</option>
              )}
              {state.inventory.map((item) => (
                <option key={item.id} value={item.id} disabled={item.pairs <= 0}>
                  {item.brand} {item.size} — موجودی: {item.pairs} جفت ({formatMoney(item.salePrice, currency)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          </div>

          {/* Total Banner */}
          <div className="glass-soft rounded-2xl px-4 py-3.5 flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-primary)]">جمع کل:</span>
            <span className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(total, currency)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[var(--text-primary)]">پرداخت شده</label>
                <button
                  type="button"
                  onClick={() => setPaidStr(String(total))}
                  className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  نقد کامل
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
                تاریخ فروش
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
              />
            </div>
            <div className="glass-soft h-11 px-3 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">مانده به مشتری:</span>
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
            <ShoppingCart className="w-5 h-5" />
            ثبت فروش و صدور رسید
          </button>
        </div>
      </div>
    </form>
  );
}
