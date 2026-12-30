import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileDown,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AppState, PageId, Transaction, TransactionType } from '../../types';
import { TRANSACTION_CATEGORIES } from '../../data/seed';
import {
  formatDate,
  formatMoney,
  getCurrencyLabel,
  parseNumericInput,
} from '../../utils/format';
import { printTransactionsPDF } from '../../utils/printReport';
import { Modal } from '../Modal';
import { GlassTabBar } from '../GlassMenuBar';
import { ShamsiDateInput } from '../ShamsiDateInput';

interface ArchivePageProps {
  state: AppState;
  onNavigate: (page: PageId) => void;
  onUpdateTx: (tx: Transaction) => void;
  onDeleteTx: (id: string) => void;
  onClearAllTx: () => void;
}

type FilterTab = 'all' | 'income' | 'expense';

export function ArchivePage({
  state,
  onNavigate,
  onUpdateTx,
  onDeleteTx,
  onClearAllTx,
}: ArchivePageProps) {
  const { currency, dateSystem } = state.settings;
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [editType, setEditType] = useState<TransactionType>('income');
  const [editAmountStr, setEditAmountStr] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCat, setEditCat] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editError, setEditError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.transactions]
      .sort((a, b) => (b.date === a.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)))
      .filter((t) => (filter === 'all' ? true : t.type === filter))
      .filter(
        (t) =>
          !q ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.partyName && t.partyName.toLowerCase().includes(q))
      );
  }, [state.transactions, filter, search]);

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setEditType(tx.type);
    setEditAmountStr(String(tx.amount));
    setEditDesc(tx.description);
    setEditCat(tx.category);
    setEditDate(tx.date);
    setEditError('');
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const amt = parseNumericInput(editAmountStr);
    if (amt <= 0) {
      setEditError('مبلغ تراکنش باید بیشتر از صفر باشد.');
      return;
    }
    if (!editDesc.trim()) {
      setEditError('لطفاً توضیحات تراکنش را وارد کنید.');
      return;
    }
    setEditError('');
    onUpdateTx({
      ...editing,
      type: editType,
      amount: amt,
      description: editDesc.trim(),
      category: editCat,
      date: editDate,
    });
    setEditing(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">آرشیو سوابق و لیست تراکنش‌ها</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)]">
            جستجو، فیلتر، ویرایش و مدیریت کامل تمامی دریافتی‌ها و پرداختی‌ها
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              printTransactionsPDF(
                state,
                filtered,
                filter === 'income' ? 'فقط دریافتی‌ها' : filter === 'expense' ? 'فقط پرداختی‌ها' : 'همه تراکنش‌ها'
              )
            }
            className="btn-danger h-11 px-3.5 rounded-xl text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            خروجی PDF
          </button>
          <button
            type="button"
            onClick={() => onNavigate('new-transaction')}
            className="btn-success h-11 px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            تراکنش جدید
          </button>
        </div>
      </div>

      {/* Tabs + Search matching mockup */}
      <div className="flex flex-col sm:flex-row gap-3">
        <GlassTabBar
          options={[
            { id: 'all' as FilterTab, label: 'همه' },
            { id: 'income' as FilterTab, label: 'دریافتی' },
            { id: 'expense' as FilterTab, label: 'پرداختی' },
          ]}
          activeId={filter}
          onSelect={setFilter}
          styleVariant={state.settings.menuStyle}
          className="sm:w-72 shrink-0"
        />
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در سوابق..."
            className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
          />
        </div>
      </div>

      {/* List */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-[var(--text-muted)]">
            هیچ تراکنشی یافت نشد.
          </div>
        ) : (
          <div className="divide-y divide-black/8">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="p-4 flex items-center justify-between gap-3 hover:bg-white/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="w-5 h-5" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {tx.description}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                      {tx.category}
                      {tx.partyName ? ` · ${tx.partyName}` : ''}
                      <span className="mx-1.5">·</span>
                      {formatDate(tx.date, dateSystem)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${
                      tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatMoney(tx.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(tx)}
                    className="w-9 h-9 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 flex items-center justify-center cursor-pointer"
                    aria-label="ویرایش تراکنش"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTx(tx.id)}
                    className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                    aria-label="حذف تراکنش"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Action Bar matching mockup */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('new-transaction')}
          className="btn-primary h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
          ثبت / ویرایش جدید
        </button>
        <button
          type="button"
          disabled={state.transactions.length === 0}
          onClick={() => setConfirmClear(true)}
          className="btn-danger h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          حذف همه
        </button>
      </div>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editing)}
        title="ویرایش تراکنش"
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEditType('income')}
              className={`h-11 rounded-xl font-bold text-sm cursor-pointer ${
                editType === 'income' ? 'bg-emerald-600 text-white' : 'bg-black/8 text-[var(--text-primary)]'
              }`}
            >
              دریافتی
            </button>
            <button
              type="button"
              onClick={() => setEditType('expense')}
              className={`h-11 rounded-xl font-bold text-sm cursor-pointer ${
                editType === 'expense' ? 'bg-rose-600 text-white' : 'bg-black/8 text-[var(--text-primary)]'
              }`}
            >
              پرداختی
            </button>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
              مبلغ ({getCurrencyLabel(currency)})
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={editAmountStr}
              onChange={(e) => setEditAmountStr(e.target.value)}
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
              توضیحات
            </label>
            <input
              type="text"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="input-field w-full h-11 px-3 rounded-xl text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                دسته‌بندی
              </label>
              <select
                value={editCat}
                onChange={(e) => setEditCat(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
              >
                {TRANSACTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                تاریخ
              </label>
              <ShamsiDateInput
                value={editDate}
                onChange={setEditDate}
                dateSystem={dateSystem}
                label="انتخاب تاریخ تراکنش"
              />
            </div>
          </div>
          {editError && (
            <p className="text-xs font-bold text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-3 py-2">
              {editError}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary w-full h-12 rounded-xl text-sm font-bold cursor-pointer"
          >
            ذخیره تغییرات
          </button>
        </form>
      </Modal>

      {/* Confirm clear all */}
      <Modal
        open={confirmClear}
        title="تایید حذف همه تراکنش‌ها"
        onClose={() => setConfirmClear(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-primary)]">
            آیا مطمئن هستید که می‌خواهید تمامی <strong>{state.transactions.length}</strong> تراکنش را به سطل زباله منتقل کنید؟ از بخش «سطل زباله» می‌توانید دوباره آن‌ها را بازگردانی کنید.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="h-11 rounded-xl bg-black/8 hover:bg-black/14 font-bold text-[var(--text-primary)] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAllTx();
                setConfirmClear(false);
              }}
              className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
            >
              بله، حذف همه
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
