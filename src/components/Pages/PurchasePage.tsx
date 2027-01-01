import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileDown,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Store,
  Trash2,
} from 'lucide-react';
import { AppState, PurchaseRecord } from '../../types';
import { TIRE_BRANDS, TIRE_SIZES } from '../../data/seed';
import {
  findCatalogPhotoBySrc,
  findTirePhoto,
  getAllVisiblePhotos,
  getDisplayPhotoSrc,
} from '../../data/tireCatalog';
import {
  formatDate,
  formatMoney,
  formatNumber,
  getCurrencyLabel,
  getTodayISO,
  parseNumericInput,
} from '../../utils/format';
import { printPurchasesPDF } from '../../utils/printReport';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';
import { ShamsiDateInput } from '../ShamsiDateInput';
import { getSupplierSuggestions, PartyAutocomplete } from '../PartyAutocomplete';
import { Modal } from '../Modal';

export interface PurchasePayload {
  supplierName: string;
  supplierPhone: string;
  brand: string;
  size: string;
  pricePerPair: number;
  pairs: number;
  paid: number;
  date: string;
  image?: string;
}

interface PurchasePageProps {
  state: AppState;
  onSubmit: (payload: PurchasePayload) => void;
  onUpdatePurchase?: (purchase: PurchaseRecord) => void;
  onReturnPurchase?: (id: string) => void;
  onDeletePurchase: (id: string) => void;
  onOpenPhotos: (photoId?: string) => void;
}

export function PurchasePage({
  state,
  onSubmit,
  onUpdatePurchase,
  onReturnPurchase,
  onDeletePurchase,
  onOpenPhotos,
}: PurchasePageProps) {
  const { currency, dateSystem, exchangeRates } = state.settings;
  const visiblePhotos = useMemo(
    () => getAllVisiblePhotos(state.customPhotos, state.hiddenPhotoIds),
    [state.customPhotos, state.hiddenPhotoIds]
  );
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [returnId, setReturnId] = useState<string | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseRecord | null>(null);
  const [editPaidStr, setEditPaidStr] = useState('');
  const [editNote, setEditNote] = useState('');

  const supplierSuggestions = useMemo(() => getSupplierSuggestions(state), [state]);

  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [brand, setBrand] = useState('Sicuro');
  const [customBrand, setCustomBrand] = useState('');
  const [isNewBrand, setIsNewBrand] = useState(false);
  const [size, setSize] = useState('195/65R15');
  const [customSize, setCustomSize] = useState('');
  const [isNewSize, setIsNewSize] = useState(false);
  const [priceStr, setPriceStr] = useState('4500');
  const [pairsStr, setPairsStr] = useState('10');
  const [paidStr, setPaidStr] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [selectedImage, setSelectedImage] = useState('');
  const [error, setError] = useState('');

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.purchases]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter(
        (p) =>
          !q ||
          p.supplierName.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.size.toLowerCase().includes(q)
      );
  }, [state.purchases, search]);

  const stats = useMemo(() => {
    const active = state.purchases.filter((p) => !p.returned);
    const totalAmount = active.reduce((s, p) => s + p.total, 0);
    const totalPaid = active.reduce((s, p) => s + p.paid, 0);
    const totalRemaining = active.reduce((s, p) => s + p.remaining, 0);
    return {
      count: state.purchases.length,
      totalAmount,
      totalPaid,
      totalRemaining,
    };
  }, [state.purchases]);

  const pricePerPair = parseNumericInput(priceStr);
  const pairs = Math.floor(parseNumericInput(pairsStr));
  const total = pricePerPair * pairs;
  const paidInput = parseNumericInput(paidStr);
  const paid = Math.min(paidInput, total);
  const remaining = Math.max(0, total - paid);

  const openNewForm = () => {
    setSupplierName('');
    setSupplierPhone('');
    setDate(getTodayISO());
    setPaidStr('');
    setSelectedImage('');
    setError('');
    setMode('form');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const finalSupplier = supplierName.trim();
    const finalBrand = (isNewBrand ? customBrand : brand).trim();
    const finalSize = (isNewSize ? customSize : size).trim();

    if (!finalSupplier) {
      setError('لطفاً نام فروشنده را وارد یا از پیشنهادها انتخاب کنید.');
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
      paid: paidInput > total ? total : paidInput,
      date,
      image:
        selectedImage ||
        findTirePhoto(
          finalBrand,
          finalSize,
          state.photoMeta,
          state.customPhotos,
          state.hiddenPhotoIds
        ),
    });
    setMode('list');
  };

  if (mode === 'list') {
    const deleteTarget = state.purchases.find((p) => p.id === deleteId) || null;
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">لیست خریدهای لاستیک</h2>
            <p className="text-xs text-[var(--text-on-dark-muted)]">
              مشاهده تاریخچه خریدها، مبالغ پرداختی و ثبت خرید جدید
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printPurchasesPDF(state, filteredPurchases)}
              className="btn-danger h-11 px-3.5 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-lg whitespace-nowrap cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              خروجی PDF
            </button>
            <button
              type="button"
              onClick={openNewForm}
              className="btn-success h-11 px-5 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              ثبت خرید جدید
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">تعداد خریدها</p>
            <p className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums mt-1">
              {formatNumber(stats.count)} فاکتور
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">جمع کل خرید</p>
            <p className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] tabular-nums mt-1 truncate">
              {formatMoney(stats.totalAmount, currency)}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">پرداخت‌شده</p>
            <p className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums mt-1 truncate">
              {formatMoney(stats.totalPaid, currency)}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">مانده به فروشنده</p>
            <p className="text-base sm:text-lg font-extrabold text-rose-700 tabular-nums mt-1 truncate">
              {formatMoney(stats.totalRemaining, currency)}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام فروشنده، برند یا سایز..."
            className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
          />
        </div>

        {/* Purchase Records */}
        {filteredPurchases.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
            <Store className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-60" />
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {search.trim() ? 'هیچ خریدی با این جستجو یافت نشد.' : 'هنوز خریدی ثبت نشده است.'}
            </p>
            <button
              type="button"
              onClick={openNewForm}
              className="btn-primary h-10 px-5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ثبت اولین خرید
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPurchases.map((p) => (
              <div
                key={p.id}
                className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      const img =
                        findTirePhoto(
                          p.brand,
                          p.size,
                          state.photoMeta,
                          state.customPhotos,
                          state.hiddenPhotoIds
                        ) || APP_IMAGES.tireStudio;
                      onOpenPhotos(
                        findCatalogPhotoBySrc(img, state.customPhotos, state.hiddenPhotoIds)?.id
                      );
                    }}
                    className="w-12 h-12 rounded-xl overflow-hidden bg-[#062b35] border border-black/15 hover:ring-2 hover:ring-cyan-400 transition-all shrink-0 cursor-pointer"
                    title="مشاهده همه عکس‌های لاستیک‌ها"
                  >
                    <ImageWithFallback
                      src={
                        findTirePhoto(
                          p.brand,
                          p.size,
                          state.photoMeta,
                          state.customPhotos,
                          state.hiddenPhotoIds
                        ) || APP_IMAGES.tireStudio
                      }
                      alt={`${p.brand} ${p.size}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                        {p.supplierName}
                      </h3>
                      {p.returned && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                          مرجوع شده
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                      {p.brand} <span dir="ltr">{p.size}</span> · {formatNumber(p.pairs)} جفت ×{' '}
                      <span className="tabular-nums">{formatMoney(p.pricePerPair, currency)}</span>
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      تاریخ: {formatDate(p.date, dateSystem)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/8">
                  <div className="text-right sm:text-left">
                    <p className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] tabular-nums">
                      {formatMoney(p.total, currency)}
                    </p>
                    <p className="text-[11px] font-bold tabular-nums">
                      <span className="text-emerald-700">
                        پرداخت: {formatMoney(p.paid, currency)}
                      </span>
                      {p.remaining > 0 && (
                        <>
                          {' · '}
                          <span className="text-rose-700">
                            مانده: {formatMoney(p.remaining, currency)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onUpdatePurchase && !p.returned && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPurchase(p);
                          setEditPaidStr(String(p.paid));
                          setEditNote(p.note || '');
                        }}
                        className="w-9 h-9 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"
                        title="ویرایش خرید"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {onReturnPurchase && !p.returned && (
                      <button
                        type="button"
                        onClick={() => setReturnId(p.id)}
                        className="w-9 h-9 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-800 flex items-center justify-center cursor-pointer"
                        title="مرجوعی خرید"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteId(p.id)}
                      className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                      aria-label="حذف خرید"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal
          open={Boolean(editingPurchase)}
          title={editingPurchase ? `ویرایش خرید ${editingPurchase.supplierName}` : ''}
          onClose={() => setEditingPurchase(null)}
          maxWidth="max-w-sm"
        >
          {editingPurchase && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!onUpdatePurchase) return;
                const nextPaid = Math.min(parseNumericInput(editPaidStr), editingPurchase.total);
                onUpdatePurchase({
                  ...editingPurchase,
                  paid: nextPaid,
                  remaining: Math.max(0, editingPurchase.total - nextPaid),
                  note: editNote.trim() || undefined,
                });
                setEditingPurchase(null);
              }}
            >
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  مبلغ پرداخت‌شده ({getCurrencyLabel(currency)})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editPaidStr}
                  onChange={(e) => setEditPaidStr(e.target.value)}
                  className="input-field w-full h-10 px-3 rounded-xl text-sm font-bold tabular-nums"
                />
                <p className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
                  جمع کل فاکتور: {formatMoney(editingPurchase.total, currency, exchangeRates)}
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  یادداشت
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="input-field w-full h-10 px-3 rounded-xl text-sm"
                />
              </div>
              <button type="submit" className="btn-success w-full h-11 rounded-xl text-sm font-bold cursor-pointer">
                ذخیره ویرایش
              </button>
            </form>
          )}
        </Modal>

        <Modal
          open={Boolean(returnId)}
          title="تایید مرجوعی فاکتور خرید"
          onClose={() => setReturnId(null)}
          maxWidth="max-w-sm"
        >
          <div className="space-y-4 text-sm">
            <p className="text-[var(--text-primary)]">
              با ثبت مرجوعی خرید، تعداد لاستیک‌ها از انبار کم می‌شود و مانده بدهی به فروشنده اصلاح می‌شود. ادامه می‌دهید؟
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setReturnId(null)}
                className="h-11 rounded-xl bg-black/8 font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  if (returnId && onReturnPurchase) onReturnPurchase(returnId);
                  setReturnId(null);
                }}
                className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
              >
                تایید مرجوعی
              </button>
            </div>
          </div>
        </Modal>

        <Modal
          open={Boolean(deleteTarget)}
          title="تایید حذف خرید"
          onClose={() => setDeleteId(null)}
          maxWidth="max-w-sm"
        >
          {deleteTarget && (
            <div className="space-y-4 text-sm">
              <p className="text-[var(--text-primary)]">
                آیا می‌خواهید سابقه خرید از <strong>{deleteTarget.supplierName}</strong> به سطل زباله منتقل شود؟
                (موجودی فعلی انبار تغییر نمی‌کند.)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteId(null)}
                  className="h-11 rounded-xl bg-black/8 hover:bg-black/14 font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeletePurchase(deleteTarget.id);
                    setDeleteId(null);
                  }}
                  className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
                >
                  حذف
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-black/10">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
            ثبت خرید جدید
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            با ثبت خرید، موجودی انبار افزایش یافته و مانده حساب به بدهی‌ها اضافه می‌شود.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMode('list')}
          className="h-10 px-4 rounded-xl bg-black/8 hover:bg-black/14 text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست خریدها
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Tire Preview Column */}
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const img =
                selectedImage ||
                findTirePhoto(
                  isNewBrand ? customBrand : brand,
                  isNewSize ? customSize : size,
                  state.photoMeta,
                  state.customPhotos,
                  state.hiddenPhotoIds
                ) ||
                APP_IMAGES.tireStudio;
              onOpenPhotos(
                findCatalogPhotoBySrc(img, state.customPhotos, state.hiddenPhotoIds)?.id
              );
            }}
            className="w-full aspect-square rounded-2xl overflow-hidden bg-[#062b35] border border-black/10 shadow-sm hover:ring-2 hover:ring-cyan-400 transition-all cursor-pointer"
            title="کلیک برای دیدن همه عکس‌های لاستیک‌ها"
          >
            <ImageWithFallback
              src={
                selectedImage ||
                findTirePhoto(
                  isNewBrand ? customBrand : brand,
                  isNewSize ? customSize : size,
                  state.photoMeta,
                  state.customPhotos,
                  state.hiddenPhotoIds
                ) ||
                APP_IMAGES.tireStudio
              }
              alt="پیش‌نمایش لاستیک"
              className="w-full h-full object-cover"
            />
          </button>
          <div className="w-full glass-soft rounded-xl p-3 text-center">
            <p className="text-xs text-[var(--text-muted)]">انتخاب فعلی</p>
            <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
              {(isNewBrand ? customBrand : brand) || '---'} ·{' '}
              {(isNewSize ? customSize : size) || '---'}
            </p>
          </div>
          <div className="w-full space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-[var(--text-secondary)]">
                انتخاب سریع عکس لاستیک:
              </p>
              <button
                type="button"
                onClick={() => onOpenPhotos()}
                className="text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
              >
                دیدن همه ({visiblePhotos.length})
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {visiblePhotos.slice(0, 8).map((photo) => {
                const displaySrc = getDisplayPhotoSrc(photo, true);
                const active = selectedImage === displaySrc;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setSelectedImage(displaySrc)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                        : 'border-transparent hover:border-black/25'
                    }`}
                    title={photo.label}
                  >
                    <ImageWithFallback
                      src={displaySrc}
                      alt={photo.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Form Fields Column */}
        <div className="md:col-span-8 space-y-4">
          {/* Supplier with Autocomplete */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                نام فروشنده / شرکت
              </label>
              <PartyAutocomplete
                value={supplierName}
                onChange={setSupplierName}
                suggestions={supplierSuggestions}
                onSelectSuggestion={(item) => {
                  if (item.phone) setSupplierPhone(item.phone);
                }}
                placeholder="مثال: شرکت احمدی"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                شماره تماس فروشنده
              </label>
              <input
                type="tel"
                value={supplierPhone}
                onChange={(e) => setSupplierPhone(e.target.value)}
                placeholder="0700112233"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          </div>

          {/* Brand */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            <label className="text-sm font-semibold text-[var(--text-primary)]">
              نام لاستیک (برند)
            </label>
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

          {/* Total Banner */}
          <div className="glass-soft rounded-2xl px-4 py-3.5 flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-primary)]">جمع کل:</span>
            <span className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(total, currency)}
            </span>
          </div>

          {/* Paid, Remaining & Shamsi Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[var(--text-primary)]">
                  پرداخت شده
                </label>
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
                placeholder={String(total)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                تاریخ خرید
              </label>
              <ShamsiDateInput
                value={date}
                onChange={setDate}
                dateSystem={dateSystem}
                label="انتخاب تاریخ خرید"
              />
            </div>
            <div className="glass-soft h-11 px-3 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                مانده حساب:
              </span>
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
