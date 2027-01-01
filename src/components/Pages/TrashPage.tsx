import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  CreditCard,
  Handshake,
  Images,
  Package,
  RotateCcw,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import { AppState, TrashItem, TrashItemKind } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { GlassTabBar } from '../GlassMenuBar';
import { Modal } from '../Modal';

interface TrashPageProps {
  state: AppState;
  onRestoreItem: (trashId: string) => void;
  onPermanentDelete: (trashId: string) => void;
  onEmptyTrash: () => void;
}

const KIND_LABELS: Record<TrashItemKind, string> = {
  sale: 'فروش',
  purchase: 'خرید',
  transaction: 'تراکنش',
  debt: 'بدهی',
  receivable: 'طلب',
  inventory: 'انبار',
  customer: 'مشتری',
  photo: 'عکس لاستیک',
};

const KIND_STYLES: Record<TrashItemKind, { bg: string; icon: typeof Trash2 }> = {
  sale: { bg: 'bg-emerald-600', icon: ShoppingCart },
  purchase: { bg: 'bg-sky-600', icon: Store },
  transaction: { bg: 'bg-teal-600', icon: ArrowDownLeft },
  debt: { bg: 'bg-rose-600', icon: CreditCard },
  receivable: { bg: 'bg-indigo-600', icon: Handshake },
  inventory: { bg: 'bg-amber-600', icon: Package },
  customer: { bg: 'bg-violet-600', icon: Users },
  photo: { bg: 'bg-cyan-600', icon: Images },
};

type FilterTab = 'all' | TrashItemKind;

export function TrashPage({
  state,
  onRestoreItem,
  onPermanentDelete,
  onEmptyTrash,
}: TrashPageProps) {
  const { currency, dateSystem } = state.settings;
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TrashItem | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.trash]
      .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
      .filter((t) => (filter === 'all' ? true : t.kind === filter))
      .filter(
        (t) =>
          !q ||
          t.label.toLowerCase().includes(q) ||
          t.summary.toLowerCase().includes(q) ||
          KIND_LABELS[t.kind].includes(q)
      );
  }, [state.trash, filter, search]);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-rose-300" />
            سطل زباله
          </h2>
          <p className="text-xs text-[var(--text-on-dark-muted)] mt-0.5">
            هر موردی که از فروش، خرید، تراکنش‌ها، بدهی‌ها، طلب‌ها یا انبار حذف شود به اینجا منتقل می‌گردد و قابل بازگردانی است.
          </p>
        </div>

        <button
          type="button"
          disabled={state.trash.length === 0}
          onClick={() => setConfirmEmpty(true)}
          className="btn-danger h-11 px-4 rounded-xl text-sm font-bold flex items-center gap-2 disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          خالی کردن سطل زباله ({state.trash.length})
        </button>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3">
        <div className="overflow-x-auto pb-1">
          <GlassTabBar
            options={[
              { id: 'all' as FilterTab, label: 'همه' },
              { id: 'sale' as FilterTab, label: 'فروش' },
              { id: 'purchase' as FilterTab, label: 'خرید' },
              { id: 'transaction' as FilterTab, label: 'تراکنش' },
              { id: 'debt' as FilterTab, label: 'بدهی' },
              { id: 'receivable' as FilterTab, label: 'طلب' },
              { id: 'inventory' as FilterTab, label: 'انبار' },
              { id: 'customer' as FilterTab, label: 'مشتریان' },
              { id: 'photo' as FilterTab, label: 'عکس‌ها' },
            ]}
            activeId={filter}
            onSelect={setFilter}
            styleVariant={state.settings.menuStyle}
            className="min-w-[520px] sm:min-w-0"
          />
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در موارد حذف‌شده..."
            className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
          />
        </div>
      </div>

      {/* Deleted items list */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <Trash2 className="w-12 h-12 mx-auto text-[var(--text-muted)] opacity-50" />
          <p className="text-base font-extrabold text-[var(--text-primary)]">
            {state.trash.length === 0 ? 'سطل زباله خالی است' : 'موردی با این فیلتر پیدا نشد'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            موارد حذف‌شده از همه بخش‌های برنامه به‌صورت خودکار اینجا نگهداری می‌شوند.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const meta = KIND_STYLES[item.kind];
            const Icon = meta.icon;
            const deletedDateIso = item.deletedAt.slice(0, 10);
            return (
              <div
                key={item.id}
                className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl ${meta.bg} text-white flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
                        {item.label}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-black/8 text-[var(--text-secondary)]">
                        {KIND_LABELS[item.kind]}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate">{item.summary}</p>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      تاریخ حذف: {formatDate(deletedDateIso, dateSystem)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/8">
                  {typeof item.amount === 'number' && (
                    <span className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums ml-1">
                      {formatMoney(item.amount, currency)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRestoreItem(item.id)}
                    className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    بازگردانی
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                    aria-label="حذف دائمی"
                    title="حذف دائمی"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Permanent Delete Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        title="حذف دائمی از سطل زباله"
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4 text-sm">
            <p className="text-[var(--text-primary)]">
              آیا می‌خواهید <strong>{deleteTarget.label}</strong> به‌صورت دائمی حذف شود؟ این عمل غیرقابل بازگشت است.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-11 rounded-xl bg-black/8 hover:bg-black/14 font-bold text-[var(--text-primary)] cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onPermanentDelete(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
              >
                حذف دائمی
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Empty Trash Confirmation */}
      <Modal
        open={confirmEmpty}
        title="خالی کردن سطل زباله"
        onClose={() => setConfirmEmpty(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-primary)]">
            آیا از حذف دائمی تمامی <strong>{state.trash.length}</strong> مورد داخل سطل زباله مطمئن هستید؟
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setConfirmEmpty(false)}
              className="h-11 rounded-xl bg-black/8 hover:bg-black/14 font-bold text-[var(--text-primary)] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                onEmptyTrash();
                setConfirmEmpty(false);
              }}
              className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
            >
              خالی کردن همه
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
