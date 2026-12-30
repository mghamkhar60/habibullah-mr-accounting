import { FormEvent, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check } from 'lucide-react';
import { AppState, TransactionType } from '../../types';
import { TRANSACTION_CATEGORIES } from '../../data/seed';
import { getCurrencyLabel, getTodayISO, parseNumericInput } from '../../utils/format';
import { ShamsiDateInput } from '../ShamsiDateInput';
import {
  getCustomerSuggestions,
  getSupplierSuggestions,
  PartyAutocomplete,
} from '../PartyAutocomplete';

export interface NewTransactionPayload {
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
  partyName: string;
  date: string;
}

interface TransactionFormPageProps {
  state: AppState;
  onSubmit: (payload: NewTransactionPayload) => void;
}

export function TransactionFormPage({ state, onSubmit }: TransactionFormPageProps) {
  const { currency, dateSystem } = state.settings;
  const [type, setType] = useState<TransactionType>('income');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [partyName, setPartyName] = useState('');
  const [category, setCategory] = useState(TRANSACTION_CATEGORIES[0]);
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const partySuggestions = useMemo(
    () => (type === 'income' ? getCustomerSuggestions(state) : getSupplierSuggestions(state)),
    [state, type]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const amount = parseNumericInput(amountStr);
    if (amount <= 0) {
      setError('لطفاً مبلغ معتبر بیشتر از صفر وارد کنید.');
      return;
    }
    if (!description.trim()) {
      setError('لطفاً توضیحات تراکنش را وارد کنید.');
      return;
    }
    setError('');
    onSubmit({
      type,
      amount,
      description: description.trim(),
      category,
      partyName: partyName.trim(),
      date,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div className="pb-3 border-b border-black/10">
        <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
          ثبت تراکنش
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          ثبت سریع دریافتی یا پرداختی عمومی دفتر مالی
        </p>
      </div>

      {/* Big Income / Expense Toggle matching mockup */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setType('income');
            setCategory('فروش کالا');
          }}
          className={`h-14 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer ${
            type === 'income'
              ? 'bg-emerald-600 text-white shadow-lg ring-2 ring-emerald-300'
              : 'bg-black/6 text-[var(--text-secondary)] hover:bg-black/10'
          }`}
        >
          <ArrowDownLeft className="w-5 h-5" />
          دریافتی
        </button>
        <button
          type="button"
          onClick={() => {
            setType('expense');
            setCategory('خرید جنس');
          }}
          className={`h-14 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer ${
            type === 'expense'
              ? 'bg-rose-600 text-white shadow-lg ring-2 ring-rose-300'
              : 'bg-black/6 text-[var(--text-secondary)] hover:bg-black/10'
          }`}
        >
          <ArrowUpRight className="w-5 h-5" />
          پرداختی
        </button>
      </div>

      <div>
        <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
          مبلغ ({getCurrencyLabel(currency)})
        </label>
        <input
          type="text"
          inputMode="numeric"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          placeholder="مثال: 12000"
          className="input-field w-full h-12 px-4 rounded-xl text-base font-bold tabular-nums"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
          توضیحات
        </label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="مثال: فروش کالا یا پرداخت کرایه"
          className="input-field w-full h-12 px-4 rounded-xl text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
            دسته‌بندی
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field w-full h-12 px-3 rounded-xl text-sm font-medium"
          >
            {TRANSACTION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-semibold text-[var(--text-primary)]">تاریخ</label>
            <button
              type="button"
              onClick={() => setDate(getTodayISO())}
              className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              امروز
            </button>
          </div>
          <ShamsiDateInput
            value={date}
            onChange={setDate}
            dateSystem={dateSystem}
            className="h-12"
            label="انتخاب تاریخ تراکنش"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
          طرف حساب (اختیاری)
        </label>
        <PartyAutocomplete
          value={partyName}
          onChange={setPartyName}
          suggestions={partySuggestions}
          placeholder="نام شخص یا شرکت..."
          className="h-12"
        />
      </div>

      {error && (
        <p className="text-sm font-medium text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="btn-primary w-full h-12 rounded-2xl text-base font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer"
      >
        <Check className="w-5 h-5" />
        ثبت اطلاعات
      </button>
    </form>
  );
}
