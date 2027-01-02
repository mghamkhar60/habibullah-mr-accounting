import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, FileDown, Images, Pencil, Plus, Search, Trash2, Warehouse } from 'lucide-react';
import { AppState, TireItem } from '../../types';
import {
  findCatalogPhotoBySrc,
  findTirePhoto,
  getAllVisiblePhotos,
  getDisplayPhotoSrc,
  getResolvedPhotoMeta,
} from '../../data/tireCatalog';
import {
  formatMoney,
  formatNumber,
  getCurrencyLabel,
  parseNumericInput,
} from '../../utils/format';
import { printInventoryPDF } from '../../utils/printReport';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';
import { Modal } from '../Modal';
import { GlassTabBar } from '../GlassMenuBar';

interface InventoryPageProps {
  state: AppState;
  onSaveTire: (item: TireItem, isNew: boolean) => void;
  onDeleteTire: (id: string) => void;
  onOpenPhotos: (photoId?: string) => void;
}

type InventoryTab = 'all' | 'brands' | 'sizes';

export function InventoryPage({
  state,
  onSaveTire,
  onDeleteTire,
  onOpenPhotos,
}: InventoryPageProps) {
  const { currency, exchangeRates } = state.settings;
  const lowThreshold = state.settings.lowStockThreshold ?? 3;
  const visiblePhotos = useMemo(
    () => getAllVisiblePhotos(state.customPhotos, state.hiddenPhotoIds),
    [state.customPhotos, state.hiddenPhotoIds]
  );
  const [tab, setTab] = useState<InventoryTab>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<TireItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TireItem | null>(null);

  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [pairsStr, setPairsStr] = useState('');
  const [purchaseStr, setPurchaseStr] = useState('');
  const [saleStr, setSaleStr] = useState('');
  const [note, setNote] = useState('');
  const [image, setImage] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter(
      (i) =>
        !q ||
        i.brand.toLowerCase().includes(q) ||
        i.size.toLowerCase().includes(q) ||
        (i.note && i.note.toLowerCase().includes(q))
    );
  }, [state.inventory, search]);

  const groupedByBrand = useMemo(() => {
    const map = new Map<string, { pairs: number; value: number; sizes: string[] }>();
    filtered.forEach((i) => {
      const prev = map.get(i.brand) || { pairs: 0, value: 0, sizes: [] };
      prev.pairs += i.pairs;
      prev.value += i.pairs * i.purchasePrice;
      if (!prev.sizes.includes(i.size)) prev.sizes.push(i.size);
      map.set(i.brand, prev);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const groupedBySize = useMemo(() => {
    const map = new Map<string, { pairs: number; value: number; brands: string[] }>();
    filtered.forEach((i) => {
      const prev = map.get(i.size) || { pairs: 0, value: 0, brands: [] };
      prev.pairs += i.pairs;
      prev.value += i.pairs * i.purchasePrice;
      if (!prev.brands.includes(i.brand)) prev.brands.push(i.brand);
      map.set(i.size, prev);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const totalValue = state.inventory.reduce((s, i) => s + i.pairs * i.purchasePrice, 0);
  const totalPairs = state.inventory.reduce((s, i) => s + i.pairs, 0);
  const lowStockItems = useMemo(
    () => state.inventory.filter((i) => i.pairs <= lowThreshold),
    [state.inventory, lowThreshold]
  );

  const openNew = () => {
    setIsNew(true);
    setBrand('');
    setSize('');
    setPairsStr('0');
    setPurchaseStr('');
    setSaleStr('');
    setNote('');
    setImage('');
    setFormError('');
    setEditing({
      id: `tire_${Date.now()}`,
      brand: '',
      size: '',
      pairs: 0,
      purchasePrice: 0,
      salePrice: 0,
    });
  };

  const openEdit = (item: TireItem) => {
    setIsNew(false);
    setBrand(item.brand);
    setSize(item.size);
    setPairsStr(String(item.pairs));
    setPurchaseStr(String(item.purchasePrice));
    setSaleStr(String(item.salePrice));
    setNote(item.note || '');
    setImage(item.image || '');
    setFormError('');
    setEditing(item);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!brand.trim() || !size.trim()) {
      setFormError('لطفاً برند و سایز لاستیک را وارد کنید.');
      return;
    }
    setFormError('');
    onSaveTire(
      {
        id: editing.id,
        brand: brand.trim(),
        size: size.trim(),
        pairs: Math.floor(parseNumericInput(pairsStr)),
        purchasePrice: parseNumericInput(purchaseStr),
        salePrice: parseNumericInput(saleStr),
        note: note.trim(),
        image:
          image ||
          findTirePhoto(brand, size, state.photoMeta, state.customPhotos, state.hiddenPhotoIds),
      },
      isNew
    );
    setEditing(null);
  };

  return (
    <div className="relative max-w-7xl mx-auto space-y-5 overflow-hidden rounded-[30px] p-3 sm:p-5" style={{ background: "radial-gradient(ellipse at 50% 0%, var(--menu-glow-soft), transparent 48%), linear-gradient(145deg, var(--bg-deep), var(--bg-mid) 55%, var(--bg-deep))" }}>
      <div className="pointer-events-none absolute -top-20 -left-16 h-64 w-64 rounded-full blur-3xl opacity-40" style={{ background: "var(--menu-glow)" }} />
      <div className="pointer-events-none absolute top-72 -right-20 h-56 w-56 rounded-full blur-3xl opacity-25" style={{ background: "var(--accent)" }} />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--menu-border)] bg-[var(--menu-bg)]/80 p-4 shadow-[0_12px_40px_rgba(0,0,0,.22),inset_0_1px_0_rgba(255,255,255,.18)] backdrop-blur-xl">
        <div>
          <h2 className="text-xl font-extrabold text-white">انبار و موجودی تایر</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)]">نمایش تصویری و هوشمند موجودی لاستیک‌ها</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPhotos()}
            className="h-11 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Images className="w-4 h-4" />
            بخش عکس‌ها ({visiblePhotos.length})
          </button>
          <button
            type="button"
            onClick={() => printInventoryPDF(state, filtered)}
            className="btn-danger h-11 px-3.5 rounded-xl text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            خروجی PDF
          </button>
          <button
            type="button"
            onClick={openNew}
            className="btn-primary h-11 px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            افزودن لاستیک
          </button>
        </div>
      </div>

      {/* Low Stock Alert Banner */}
      {lowStockItems.length > 0 && (
        <div className="rounded-2xl bg-amber-100/95 border border-amber-300 px-4 py-3 flex items-start gap-2.5 text-amber-950 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="font-extrabold">
              هشدار کمبود موجودی ({lowStockItems.length} مدل زیر {lowThreshold} جفت):
            </p>
            <p className="font-semibold text-amber-900 mt-0.5">
              {lowStockItems.map((i) => `${i.brand} ${i.size} (${i.pairs} جفت)`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Tabs matching mockup: همه / برندها / سایزها */}
      <div className="flex flex-col sm:flex-row gap-3">
        <GlassTabBar
          options={[
            { id: 'all' as InventoryTab, label: 'همه' },
            { id: 'brands' as InventoryTab, label: 'برندها' },
            { id: 'sizes' as InventoryTab, label: 'سایزها' },
          ]}
          activeId={tab}
          onSelect={setTab}
          styleVariant={state.settings.menuStyle}
          className="sm:w-72 shrink-0"
        />

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در موجودی..."
            className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
          />
        </div>
      </div>

      {/* List */}
      {tab === 'all' && (
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-5 pt-1 [scrollbar-width:thin]">
          {filtered.length === 0 ? (
            <div className="min-w-full rounded-3xl border border-[var(--menu-border)] bg-[var(--menu-bg)] p-8 text-center text-sm text-white/70">
              موردی با این مشخصات یافت نشد.
            </div>
          ) : (
            filtered.map((item) => {
              const isLow = item.pairs <= lowThreshold;
              return (
                <div
                  key={item.id}
                  className="group relative flex w-[245px] shrink-0 snap-center flex-col overflow-hidden rounded-[28px] border border-[var(--menu-border)] bg-[var(--menu-bg)] shadow-[0_18px_40px_rgba(0,0,0,.34),inset_0_1px_0_rgba(255,255,255,.24)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 sm:w-[275px]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const imgSrc =
                        item.image ||
                        findTirePhoto(
                          item.brand,
                          item.size,
                          state.photoMeta,
                          state.customPhotos,
                          state.hiddenPhotoIds
                        ) ||
                        APP_IMAGES.tireStudio;
                      const catPhoto = findCatalogPhotoBySrc(
                        imgSrc,
                        state.customPhotos,
                        state.hiddenPhotoIds
                      );
                      onOpenPhotos(catPhoto?.id);
                    }}
                    className="relative block h-52 w-full overflow-hidden bg-gradient-to-br from-[#062b35] to-[#03151b] cursor-pointer"
                    title="کلیک برای دیدن همه عکس‌های لاستیک‌ها"
                  >
                    <ImageWithFallback
                      src={
                        item.image ||
                        findTirePhoto(
                          item.brand,
                          item.size,
                          state.photoMeta,
                          state.customPhotos,
                          state.hiddenPhotoIds
                        ) ||
                        APP_IMAGES.tireStudio
                      }
                      alt={`${item.brand} ${item.size}`}
                      className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>

                  <div className="pointer-events-none absolute inset-x-0 top-20 flex flex-col items-center gap-1 text-white drop-shadow-lg">
                    <span className="rounded-full border border-white/30 bg-black/45 px-3 py-1 text-xs font-extrabold backdrop-blur">{item.brand}</span>
                    <strong className="mt-24 text-xl font-black tracking-wide" dir="ltr">{item.size}</strong>
                  </div>
                  <div className="flex-1 space-y-3 p-4 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <div><p className="text-[11px] text-white/60">موجودی انبار</p><p className="text-2xl font-black tabular-nums">{formatNumber(item.pairs)} <span className="text-sm">جفت</span></p></div>
                      <span className={`rounded-xl px-2.5 py-1 text-[10px] font-extrabold ${isLow?'bg-amber-300 text-amber-950':'bg-emerald-300 text-emerald-950'}`}>{isLow?'موجودی کم':'موجود'}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-white/65"><span>خرید: {formatMoney(item.purchasePrice,currency,exchangeRates)}</span><strong className="text-[var(--menu-glow)]">فروش: {formatMoney(item.salePrice,currency,exchangeRates)}</strong></div>
                  </div>

                  <div className="flex gap-2 px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="h-9 flex-1 rounded-xl border border-sky-300/40 bg-sky-400/15 text-white hover:bg-sky-400/25 flex items-center justify-center cursor-pointer"
                      aria-label="ویرایش لاستیک"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="h-9 flex-1 rounded-xl border border-rose-300/40 bg-rose-400/15 text-white hover:bg-rose-400/25 flex items-center justify-center cursor-pointer"
                      aria-label="حذف لاستیک"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'brands' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {groupedByBrand.map(([bName, info]) => {
            const brandItem = filtered.find((i) => i.brand === bName);
            const brandImg =
              brandItem?.image ||
              findTirePhoto(
                bName,
                info.sizes[0] || '',
                state.photoMeta,
                state.customPhotos,
                state.hiddenPhotoIds
              ) ||
              APP_IMAGES.tireStudio;
            const catPhoto = findCatalogPhotoBySrc(
              brandImg,
              state.customPhotos,
              state.hiddenPhotoIds
            );
            return (
              <div
                key={bName}
                className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenPhotos(catPhoto?.id)}
                    className="w-16 h-16 rounded-xl overflow-hidden bg-[#062b35] border border-black/15 hover:ring-2 hover:ring-cyan-400 transition-all shrink-0 cursor-pointer"
                    title="مشاهده همه عکس‌ها و تغییر عکس این برند"
                  >
                    <ImageWithFallback
                      src={brandImg}
                      alt={bName}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                      {bName}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate" dir="ltr">
                      {info.sizes.join(' · ')}
                    </p>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                    {formatNumber(info.pairs)} جفت
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {formatMoney(info.value, currency)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'sizes' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {groupedBySize.map(([sName, info]) => (
            <div key={sName} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--text-primary)] tabular-nums" dir="ltr">
                  {sName}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  برندها: {info.brands.join('، ')}
                </p>
              </div>
              <div className="text-left shrink-0">
                <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                  {formatNumber(info.pairs)} جفت
                </p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {formatMoney(info.value, currency)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Total Inventory Value Banner matching mockup */}
      <div className="rounded-3xl border border-[var(--menu-border)] bg-[var(--menu-bg)] p-5 text-white shadow-[0_14px_36px_rgba(0,0,0,.25)] backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
            <Warehouse className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              ارزش کل موجودی ({formatNumber(totalPairs)} جفت)
            </p>
            <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(totalValue, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={Boolean(editing)}
        title={isNew ? 'افزودن لاستیک به انبار' : 'ویرایش موجودی لاستیک'}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                برند
              </label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                سایز
              </label>
              <input
                type="text"
                required
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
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
                قیمت خرید ({getCurrencyLabel(currency)})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={purchaseStr}
                onChange={(e) => setPurchaseStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                قیمت فروش ({getCurrencyLabel(currency)})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={saleStr}
                onChange={(e) => setSaleStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              یادداشت
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="input-field w-full h-11 px-3 rounded-xl text-sm"
            />
          </div>

          {/* Photo picker from user's real tire photos */}
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              انتخاب عکس لاستیک از گالری فروشگاه
            </label>
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1 rounded-xl bg-black/5">
              {visiblePhotos.map((photo) => {
                const displaySrc = getDisplayPhotoSrc(photo, true);
                const meta = getResolvedPhotoMeta(photo, state.photoMeta);
                const active =
                  (image ||
                    findTirePhoto(
                      brand,
                      size,
                      state.photoMeta,
                      state.customPhotos,
                      state.hiddenPhotoIds
                    )) === displaySrc || image === photo.src;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setImage(displaySrc)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                        : 'border-transparent hover:border-black/25'
                    }`}
                    title={`${meta.brand} — ${meta.label}`}
                  >
                    <ImageWithFallback
                      src={displaySrc}
                      alt={meta.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {formError && (
            <p className="text-xs font-bold text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary w-full h-12 rounded-xl text-sm font-bold cursor-pointer"
          >
            ذخیره اطلاعات انبار
          </button>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        title="تایید حذف لاستیک"
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4 text-sm">
            <p className="text-[var(--text-primary)]">
              آیا از حذف <strong>{deleteTarget.brand} {deleteTarget.size}</strong> از انبار مطمئن هستید؟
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
                  onDeleteTire(deleteTarget.id);
                  setDeleteTarget(null);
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
