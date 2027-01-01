import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  FileDown,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { AppState, SaleLineItem, SaleRecord } from '../../types';
import { findCatalogPhotoBySrc, findTirePhoto } from '../../data/tireCatalog';
import {
  formatDate,
  formatMoney,
  formatNumber,
  getCurrencyLabel,
  getTodayISO,
  parseNumericInput,
} from '../../utils/format';
import { printReceiptDocument, printSalesPDF } from '../../utils/printReport';
import { saveAllContactsToPhone, saveContactToPhone } from '../../utils/contacts';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';
import { ShamsiDateInput } from '../ShamsiDateInput';
import { getCustomerSuggestions, PartyAutocomplete } from '../PartyAutocomplete';
import { Modal } from '../Modal';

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
  items?: SaleLineItem[];
  discount?: number;
  note?: string;
}

interface SalePageProps {
  state: AppState;
  onSubmit: (payload: SalePayload) => void;
  onUpdateSale?: (sale: SaleRecord) => void;
  onReturnSale?: (id: string) => void;
  onDeleteSale: (id: string) => void;
  onOpenSaleReceipt: (sale: SaleRecord) => void;
  onOpenPhotos: (photoId?: string) => void;
  onNotify: (msg: string) => void;
}

export function SalePage({
  state,
  onSubmit,
  onUpdateSale,
  onReturnSale,
  onDeleteSale,
  onOpenSaleReceipt,
  onOpenPhotos,
  onNotify,
}: SalePageProps) {
  const { currency, dateSystem, exchangeRates } = state.settings;
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [returnId, setReturnId] = useState<string | null>(null);
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [editPaidStr, setEditPaidStr] = useState('');
  const [editDiscountStr, setEditDiscountStr] = useState('');
  const [editNote, setEditNote] = useState('');

  const availableTires = useMemo(
    () => state.inventory.filter((t) => t.pairs > 0),
    [state.inventory]
  );
  const customerSuggestions = useMemo(() => getCustomerSuggestions(state), [state]);

  const [selectedTireId, setSelectedTireId] = useState(
    availableTires[0]?.id || state.inventory[0]?.id || ''
  );
  const candidateTire = state.inventory.find((t) => t.id === selectedTireId);
  const selectedTire =
    candidateTire && candidateTire.pairs > 0 ? candidateTire : availableTires[0];

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [guardPhone, setGuardPhone] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [pairsStr, setPairsStr] = useState('2');
  const [priceStr, setPriceStr] = useState(String(selectedTire?.salePrice || 5200));
  const [discountStr, setDiscountStr] = useState('0');
  const [paidStr, setPaidStr] = useState(String((selectedTire?.salePrice || 5200) * 2));
  const [cart, setCart] = useState<SaleLineItem[]>([]);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.sales]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter(
        (s) =>
          !q ||
          s.customerName.toLowerCase().includes(q) ||
          s.brand.toLowerCase().includes(q) ||
          s.size.toLowerCase().includes(q) ||
          (s.plateNumber && s.plateNumber.toLowerCase().includes(q)) ||
          (s.customerPhone && s.customerPhone.includes(q))
      );
  }, [state.sales, search]);

  const stats = useMemo(() => {
    const active = state.sales.filter((s) => !s.returned);
    const totalAmount = active.reduce((s, x) => s + x.total, 0);
    const totalProfit = active.reduce((s, x) => s + x.profit, 0);
    const totalRemaining = active.reduce((s, x) => s + x.remaining, 0);
    return {
      count: state.sales.length,
      totalAmount,
      totalProfit,
      totalRemaining,
    };
  }, [state.sales]);

  const openNewForm = () => {
    const firstTire = availableTires[0] || state.inventory[0];
    setCustomerName('');
    setCustomerPhone('');
    setGuardPhone('');
    setPlateNumber('');
    setPairsStr('2');
    setCart([]);
    setDiscountStr('0');
    setNote('');
    const unitPrice = firstTire?.salePrice || 5200;
    if (firstTire) setSelectedTireId(firstTire.id);
    setPriceStr(String(unitPrice));
    setPaidStr(String(unitPrice * 2));
    setDate(getTodayISO());
    setError('');
    setMode('form');
  };

  const handleTireChange = (newId: string) => {
    setSelectedTireId(newId);
    const tire = state.inventory.find((t) => t.id === newId);
    if (tire) {
      setPriceStr(String(tire.salePrice));
      if (cart.length === 0) {
        const qty = Math.max(1, Math.floor(parseNumericInput(pairsStr)));
        setPaidStr(String(tire.salePrice * qty));
      }
    }
  };

  const pairs = Math.floor(parseNumericInput(pairsStr));
  const pricePerPair = parseNumericInput(priceStr);
  const discount = parseNumericInput(discountStr);
  const subtotal =
    cart.length > 0
      ? cart.reduce((sum, item) => sum + item.pairs * item.pricePerPair, 0)
      : pairs * pricePerPair;
  const total = Math.max(0, subtotal - discount);
  const paidInput = parseNumericInput(paidStr);
  const paid = Math.min(paidInput, total);
  const remaining = Math.max(0, total - paid);

  const handleAddToCart = () => {
    if (!selectedTire) {
      setError('هیچ لاستیکی در انبار موجود نیست.');
      return;
    }
    if (pairs <= 0 || pricePerPair <= 0) {
      setError('تعداد جفت و قیمت فروش باید بیشتر از صفر باشد.');
      return;
    }
    const alreadyInCart = cart
      .filter((c) => c.tireId === selectedTire.id)
      .reduce((s, c) => s + c.pairs, 0);
    if (alreadyInCart + pairs > selectedTire.pairs) {
      setError(
        `موجودی کافی نیست! موجودی فعلی ${selectedTire.brand} ${selectedTire.size} برابر ${selectedTire.pairs} جفت است.`
      );
      return;
    }
    setError('');
    const nextCart: SaleLineItem[] = [
      ...cart,
      {
        tireId: selectedTire.id,
        brand: selectedTire.brand,
        size: selectedTire.size,
        pairs,
        pricePerPair,
        costPerPair: selectedTire.purchasePrice,
      },
    ];
    setCart(nextCart);
    const nextSubtotal = nextCart.reduce((s, x) => s + x.pairs * x.pricePerPair, 0);
    setPaidStr(String(Math.max(0, nextSubtotal - discount)));
  };

  const handleRemoveCartItem = (idx: number) => {
    const nextCart = cart.filter((_, i) => i !== idx);
    setCart(nextCart);
    const nextSubtotal =
      nextCart.length > 0
        ? nextCart.reduce((s, x) => s + x.pairs * x.pricePerPair, 0)
        : pairs * pricePerPair;
    setPaidStr(String(Math.max(0, nextSubtotal - discount)));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('لطفاً نام مشتری را وارد کنید.');
      return;
    }
    if (cart.length > 0) {
      setError('');
      const first = cart[0];
      const totalPairs = cart.reduce((s, x) => s + x.pairs, 0);
      const weightedPrice =
        totalPairs > 0 ? Math.round(subtotal / totalPairs) : first.pricePerPair;
      onSubmit({
        tireId: first.tireId || selectedTire?.id || '',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        guardPhone: guardPhone.trim(),
        plateNumber: plateNumber.trim(),
        pairs: totalPairs,
        pricePerPair: weightedPrice,
        paid,
        date,
        items: cart,
        discount: discount > 0 ? discount : undefined,
        note: note.trim() || undefined,
      });
      return;
    }
    if (!selectedTire) {
      setError('هیچ لاستیکی در انبار موجود نیست.');
      return;
    }
    if (pairs <= 0 || pricePerPair <= 0) {
      setError('تعداد جفت و قیمت فروش باید بیشتر از صفر باشد.');
      return;
    }
    if (pairs > selectedTire.pairs) {
      setError(
        `موجودی کافی نیست! موجودی فعلی ${selectedTire.brand} ${selectedTire.size} برابر ${selectedTire.pairs} جفت است.`
      );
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
      discount: discount > 0 ? discount : undefined,
      note: note.trim() || undefined,
    });
  };

  if (mode === 'list') {
    const deleteTarget = state.sales.find((s) => s.id === deleteId) || null;
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">لیست فروش‌های لاستیک</h2>
            <p className="text-xs text-[var(--text-on-dark-muted)]">
              مشاهده فاکتورهای فروخته‌شده، سود، چاپ مجدد رسید و ثبت فروش جدید
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const res = saveAllContactsToPhone(state);
                onNotify(
                  res.count > 0
                    ? `فایل ${res.count} مخاطب ساخته شد — باز کنید تا در گوشی ذخیره شود`
                    : 'هنوز شماره تماسی برای مشتریان ثبت نشده است'
                );
              }}
              className="h-11 px-3.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-bold flex items-center gap-1.5 shadow-lg whitespace-nowrap cursor-pointer"
              title="ذخیره همه شماره‌های مشتریان در گوشی"
            >
              <UserPlus className="w-4 h-4" />
              ذخیره شماره‌ها در گوشی
            </button>
            <button
              type="button"
              onClick={() => printSalesPDF(state, filteredSales)}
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
              ثبت فروش جدید
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">تعداد فروش‌ها</p>
            <p className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums mt-1">
              {formatNumber(stats.count)} فاکتور
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">جمع کل فروش</p>
            <p className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] tabular-nums mt-1 truncate">
              {formatMoney(stats.totalAmount, currency)}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">سود کل فروش</p>
            <p className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums mt-1 truncate">
              {formatMoney(stats.totalProfit, currency)}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-[var(--text-muted)] font-semibold">مانده طلب مشتری</p>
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
            placeholder="جستجو بر اساس نام مشتری، شماره، پلاک، برند یا سایز..."
            className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
          />
        </div>

        {/* Sales List */}
        {filteredSales.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
            <ShoppingCart className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-60" />
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {search.trim() ? 'هیچ فروشی با این جستجو یافت نشد.' : 'هنوز فروشی ثبت نشده است.'}
            </p>
            <button
              type="button"
              onClick={openNewForm}
              className="btn-primary h-10 px-5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ثبت اولین فروش
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSales.map((s) => (
              <div
                key={s.id}
                className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      const img =
                        findTirePhoto(
                          s.brand,
                          s.size,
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
                          s.brand,
                          s.size,
                          state.photoMeta,
                          state.customPhotos,
                          state.hiddenPhotoIds
                        ) || APP_IMAGES.tireStudio
                      }
                      alt={`${s.brand} ${s.size}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                        {s.customerName}
                      </h3>
                      {s.returned && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                          مرجوع شده
                        </span>
                      )}
                      {s.discount ? (
                        <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-extrabold tabular-nums">
                          تخفیف: {formatMoney(s.discount, currency, exchangeRates)}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                      {s.items && s.items.length > 1
                        ? s.items.map((it) => `${it.pairs}× ${it.brand}`).join(' · ')
                        : `${s.brand} ${s.size} · ${formatNumber(s.pairs)} جفت × ${formatMoney(s.pricePerPair, currency, exchangeRates)}`}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                      {s.plateNumber ? `${s.plateNumber} · ` : ''}
                      {s.customerPhone ? `${s.customerPhone} · ` : ''}
                      {formatDate(s.date, dateSystem)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/8">
                  <div className="text-right sm:text-left">
                    <p className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] tabular-nums">
                      {formatMoney(s.total, currency)}
                    </p>
                    <p className="text-[11px] font-bold tabular-nums">
                      <span className="text-emerald-700">
                        سود: {formatMoney(s.profit, currency)}
                      </span>
                      {s.remaining > 0 && (
                        <>
                          {' · '}
                          <span className="text-rose-700">
                            مانده: {formatMoney(s.remaining, currency)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(s.customerPhone || s.guardPhone) && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = saveContactToPhone(
                            {
                              name: s.customerName,
                              phone: s.customerPhone || '',
                              guardPhone: s.guardPhone,
                              plateNumber: s.plateNumber,
                              note: 'مشتری لاستیک‌فروشی',
                            },
                            state.settings.appName
                          );
                          onNotify(
                            res.ok
                              ? `فایل مخاطب «${s.customerName}» برای ذخیره در گوشی دانلود شد`
                              : 'شماره تماس معتبری ثبت نشده است'
                          );
                        }}
                        className="w-9 h-9 rounded-lg bg-cyan-100 hover:bg-cyan-200 text-cyan-800 flex items-center justify-center cursor-pointer"
                        title="ذخیره شماره مشتری در گوشی"
                        aria-label="ذخیره شماره مشتری در گوشی"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        printReceiptDocument(
                          state,
                          {
                            id: `RCP-${s.id.slice(-4).toUpperCase()}`,
                            kind: 'sale',
                            partyName: s.customerName,
                            phone: s.customerPhone,
                            plateNumber: s.plateNumber,
                            amount: s.paid,
                            totalAmount: s.total,
                            remainingAmount: s.remaining,
                            reason: `فروش لاستیک ${s.brand}`,
                            itemsSummary: `${s.pairs} جفت ${s.brand} ${s.size}`,
                            date: s.date,
                          },
                          state.settings.print.paperSize
                        )
                      }
                      className="w-9 h-9 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 flex items-center justify-center cursor-pointer"
                      title="چاپ سریع ۶ سانتی / فاکتور"
                      aria-label="چاپ سریع رسید"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSaleReceipt(s)}
                      className="h-9 px-3 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="مشاهده و چاپ رسید"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      رسید
                    </button>
                    {onUpdateSale && !s.returned && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSale(s);
                          setEditPaidStr(String(s.paid));
                          setEditDiscountStr(String(s.discount || 0));
                          setEditNote(s.note || '');
                        }}
                        className="w-9 h-9 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"
                        title="ویرایش فاکتور"
                        aria-label="ویرایش فاکتور"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {onReturnSale && !s.returned && (
                      <button
                        type="button"
                        onClick={() => setReturnId(s.id)}
                        className="w-9 h-9 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-800 flex items-center justify-center cursor-pointer"
                        title="مرجوعی فاکتور و بازگشت به انبار"
                        aria-label="مرجوعی فاکتور"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteId(s.id)}
                      className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                      aria-label="حذف فروش"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Sale Modal */}
        <Modal
          open={Boolean(editingSale)}
          title={editingSale ? `ویرایش فاکتور ${editingSale.customerName}` : ''}
          onClose={() => setEditingSale(null)}
          maxWidth="max-w-sm"
        >
          {editingSale && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!onUpdateSale) return;
                const origSubtotal = editingSale.total + (editingSale.discount || 0);
                const nextDiscount = parseNumericInput(editDiscountStr);
                const nextTotal = Math.max(0, origSubtotal - nextDiscount);
                const nextPaid = Math.min(parseNumericInput(editPaidStr), nextTotal);
                const nextRemaining = Math.max(0, nextTotal - nextPaid);
                const baseCost = editingSale.items?.length
                  ? editingSale.items.reduce((acc, it) => acc + it.pairs * it.costPerPair, 0)
                  : editingSale.pairs * editingSale.costPerPair;
                onUpdateSale({
                  ...editingSale,
                  discount: nextDiscount > 0 ? nextDiscount : undefined,
                  total: nextTotal,
                  paid: nextPaid,
                  remaining: nextRemaining,
                  profit: nextTotal - baseCost,
                  note: editNote.trim() || undefined,
                });
                setEditingSale(null);
              }}
            >
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  مبلغ تخفیف ({getCurrencyLabel(currency)})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editDiscountStr}
                  onChange={(e) => setEditDiscountStr(e.target.value)}
                  className="input-field w-full h-10 px-3 rounded-xl text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  مبلغ پرداختی جدید ({getCurrencyLabel(currency)})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editPaidStr}
                  onChange={(e) => setEditPaidStr(e.target.value)}
                  className="input-field w-full h-10 px-3 rounded-xl text-sm font-bold tabular-nums"
                />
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

        {/* Return Sale Modal */}
        <Modal
          open={Boolean(returnId)}
          title="تایید مرجوعی فاکتور فروش"
          onClose={() => setReturnId(null)}
          maxWidth="max-w-sm"
        >
          <div className="space-y-4 text-sm">
            <p className="text-[var(--text-primary)]">
              با ثبت مرجوعی، تعداد لاستیک‌ها به موجودی انبار برمی‌گردد و مانده حساب مشتری اصلاح می‌شود. ادامه می‌دهید؟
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
                  if (returnId && onReturnSale) onReturnSale(returnId);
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
          title="تایید حذف فروش"
          onClose={() => setDeleteId(null)}
          maxWidth="max-w-sm"
        >
          {deleteTarget && (
            <div className="space-y-4 text-sm">
              <p className="text-[var(--text-primary)]">
                آیا می‌خواهید فاکتور فروش <strong>{deleteTarget.customerName}</strong> به سطل زباله منتقل شود؟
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
                    onDeleteSale(deleteTarget.id);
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
            ثبت فروش جدید
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            با انتخاب نام مشتری قبلی، شماره تماس، تلفن نگهبان و پلاک موتر به‌صورت خودکار پر می‌شود.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMode('list')}
          className="h-10 px-4 rounded-xl bg-black/8 hover:bg-black/14 text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست فروش‌ها
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const img =
                selectedTire?.image ||
                (selectedTire
                  ? findTirePhoto(
                      selectedTire.brand,
                      selectedTire.size,
                      state.photoMeta,
                      state.customPhotos,
                      state.hiddenPhotoIds
                    )
                  : undefined) ||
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
                selectedTire?.image ||
                (selectedTire
                  ? findTirePhoto(
                      selectedTire.brand,
                      selectedTire.size,
                      state.photoMeta,
                      state.customPhotos,
                      state.hiddenPhotoIds
                    )
                  : undefined) ||
                APP_IMAGES.tireStudio
              }
              alt="تصویر لاستیک انتخاب شده"
              className="w-full h-full object-cover"
            />
          </button>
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
              <PartyAutocomplete
                value={customerName}
                onChange={setCustomerName}
                suggestions={customerSuggestions}
                onSelectSuggestion={(item) => {
                  if (item.phone) setCustomerPhone(item.phone);
                  if (item.guardPhone) setGuardPhone(item.guardPhone);
                  if (item.plateNumber) setPlateNumber(item.plateNumber);
                }}
                placeholder="نام کامل مشتری را تایپ کنید..."
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[var(--text-primary)]">
                  شماره مشتری
                </label>
                {customerName.trim() && customerPhone.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = saveContactToPhone(
                        {
                          name: customerName.trim(),
                          phone: customerPhone.trim(),
                          guardPhone: guardPhone.trim() || undefined,
                          plateNumber: plateNumber.trim() || undefined,
                          note: 'مشتری لاستیک‌فروشی',
                        },
                        state.settings.appName
                      );
                      onNotify(
                        res.ok
                          ? `مخاطب «${customerName.trim()}» برای ذخیره در گوشی ساخته شد`
                          : 'شماره تماس معتبر نیست'
                      );
                    }}
                    className="text-[11px] font-bold text-cyan-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    ذخیره در گوشی
                  </button>
                )}
              </div>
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
                  {item.brand} {item.size} — موجودی: {item.pairs} جفت (
                  {formatMoney(item.salePrice, currency)})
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

          {/* Add to Multi-Item Cart + Discount */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              className="h-10 px-4 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              افزودن این لاستیک به سبد فاکتور چندقلمی
            </button>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-[var(--text-secondary)] whitespace-nowrap">
                تخفیف ({getCurrencyLabel(currency)}):
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={discountStr}
                onChange={(e) => setDiscountStr(e.target.value)}
                className="input-field w-28 h-10 px-2.5 rounded-xl text-xs font-bold tabular-nums text-center"
              />
            </div>
          </div>

          {cart.length > 0 && (
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 space-y-2">
              <p className="text-xs font-extrabold text-sky-950">
                اقلام سبد فاکتور ({cart.length} مدل):
              </p>
              {cart.map((item, idx) => (
                <div
                  key={`${item.tireId}-${idx}`}
                  className="flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2 text-xs border border-sky-100"
                >
                  <span className="font-bold text-slate-900">
                    {item.brand} <span dir="ltr">{item.size}</span> — {item.pairs} جفت ×{' '}
                    {formatMoney(item.pricePerPair, currency, exchangeRates)}
                  </span>
                  <div className="flex items-center gap-2">
                    <strong className="tabular-nums text-sky-900">
                      {formatMoney(item.pairs * item.pricePerPair, currency, exchangeRates)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleRemoveCartItem(idx)}
                      className="w-6 h-6 rounded-md bg-rose-100 text-rose-700 flex items-center justify-center cursor-pointer"
                      aria-label="حذف قلم"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Total Banner */}
          <div className="glass-soft rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)]">
                جمع قابل پرداخت:
              </span>
              {discount > 0 && (
                <p className="text-[11px] font-semibold text-sky-800 tabular-nums">
                  جمع اولیه: {formatMoney(subtotal, currency, exchangeRates)} − تخفیف:{' '}
                  {formatMoney(discount, currency, exchangeRates)}
                </p>
              )}
            </div>
            <span className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(total, currency, exchangeRates)}
            </span>
          </div>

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
              <ShamsiDateInput
                value={date}
                onChange={setDate}
                dateSystem={dateSystem}
                label="انتخاب تاریخ فروش"
              />
            </div>
            <div className="glass-soft h-11 px-3 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                مانده به مشتری:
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
            <ShoppingCart className="w-5 h-5" />
            ثبت فروش و صدور رسید
          </button>
        </div>
      </div>
    </form>
  );
}
