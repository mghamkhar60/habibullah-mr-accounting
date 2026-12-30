import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Images,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { AppState, TirePhotoMeta } from '../../types';
import { TIRE_BRANDS, TIRE_SIZES } from '../../data/seed';
import {
  getDisplayPhotoSrc,
  getResolvedPhotoMeta,
  SHOP_BANNER_POSTER,
  TIRE_PHOTO_GALLERY,
  TireCatalogPhoto,
} from '../../data/tireCatalog';
import { ImageWithFallback } from '../ImageWithFallback';
import { GlassTabBar } from '../GlassMenuBar';

interface PhotosPageProps {
  state: AppState;
  initialPhotoId?: string | null;
  onClearInitialPhoto?: () => void;
  onSavePhotoMeta: (
    photoId: string,
    meta: TirePhotoMeta,
    applyToInventory: boolean,
    photoSrc: string
  ) => void;
}

type FilterTab = 'all' | 'artistic' | 'confirmed' | 'unconfirmed';

export function PhotosPage({
  state,
  initialPhotoId,
  onClearInitialPhoto,
  onSavePhotoMeta,
}: PhotosPageProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [preferArt, setPreferArt] = useState(true);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(initialPhotoId || null);
  const [lightboxShowArt, setLightboxShowArt] = useState(true);

  const [draftBrand, setDraftBrand] = useState('');
  const [draftSize, setDraftSize] = useState('');
  const [draftLabel, setDraftLabel] = useState('');
  const [applyToInv, setApplyToInv] = useState(true);

  useEffect(() => {
    if (initialPhotoId) {
      setActivePhotoId(initialPhotoId);
      onClearInitialPhoto?.();
    }
  }, [initialPhotoId, onClearInitialPhoto]);

  const enrichedPhotos = useMemo(
    () =>
      TIRE_PHOTO_GALLERY.map((photo) => ({
        photo,
        meta: getResolvedPhotoMeta(photo, state.photoMeta),
      })),
    [state.photoMeta]
  );

  const allBrands = useMemo(() => {
    const set = new Set<string>(TIRE_BRANDS);
    state.inventory.forEach((i) => set.add(i.brand));
    enrichedPhotos.forEach((p) => set.add(p.meta.brand));
    return Array.from(set);
  }, [state.inventory, enrichedPhotos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedPhotos
      .filter(({ photo, meta }) => {
        if (filter === 'artistic') return Boolean(photo.artSrc);
        if (filter === 'confirmed') return meta.confirmed;
        if (filter === 'unconfirmed') return !meta.confirmed;
        return true;
      })
      .filter(({ meta }) => brandFilter === 'ALL' || meta.brand === brandFilter)
      .filter(
        ({ meta }) =>
          !q ||
          meta.brand.toLowerCase().includes(q) ||
          meta.size.toLowerCase().includes(q) ||
          meta.label.toLowerCase().includes(q)
      );
  }, [enrichedPhotos, filter, brandFilter, search]);

  const activeIndex = activePhotoId
    ? TIRE_PHOTO_GALLERY.findIndex((p) => p.id === activePhotoId)
    : -1;
  const activePhoto: TireCatalogPhoto | null =
    activeIndex >= 0 ? TIRE_PHOTO_GALLERY[activeIndex] : null;
  const activeMeta = activePhoto ? getResolvedPhotoMeta(activePhoto, state.photoMeta) : null;

  useEffect(() => {
    if (activePhoto && activeMeta) {
      setDraftBrand(activeMeta.brand);
      setDraftSize(activeMeta.size);
      setDraftLabel(activeMeta.label);
      setLightboxShowArt(Boolean(activePhoto.artSrc));
      setApplyToInv(true);
    }
  }, [activePhoto?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenPhoto = (photo: TireCatalogPhoto) => {
    setActivePhotoId(photo.id);
  };

  const handleStep = (dir: -1 | 1) => {
    if (activeIndex < 0) return;
    const nextIdx = (activeIndex + dir + TIRE_PHOTO_GALLERY.length) % TIRE_PHOTO_GALLERY.length;
    setActivePhotoId(TIRE_PHOTO_GALLERY[nextIdx].id);
  };

  const handleSaveTag = (e: FormEvent) => {
    e.preventDefault();
    if (!activePhoto || !draftBrand.trim()) return;
    const chosenSrc = activePhoto.artSrc && lightboxShowArt ? activePhoto.artSrc : activePhoto.src;
    onSavePhotoMeta(
      activePhoto.id,
      {
        brand: draftBrand.trim(),
        size: draftSize.trim(),
        label: draftLabel.trim(),
        confirmed: true,
      },
      applyToInv,
      chosenSrc
    );
  };

  const artisticCount = TIRE_PHOTO_GALLERY.filter((p) => Boolean(p.artSrc)).length;
  const confirmedCount = enrichedPhotos.filter((p) => p.meta.confirmed).length;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Images className="w-6 h-6 text-cyan-300" />
            بخش عکس‌ها و گالری لاستیک‌ها
          </h2>
          <p className="text-xs text-[var(--text-on-dark-muted)] mt-0.5">
            روی هر عکس کلیک کنید تا همه لاستیک‌ها را ببینید، نسخه هنری و اصلی را مقایسه کنید و برند هر لاستیک را برای لیست موجودی مشخص نمایید.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPreferArt((v) => !v)}
          className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
            preferArt
              ? 'bg-cyan-500/25 border-cyan-300/50 text-white'
              : 'bg-white/10 border-white/20 text-white/85'
          }`}
        >
          <Sparkles className="w-4 h-4 text-cyan-300" />
          {preferArt ? 'نمایش نسخه هنری استودیویی' : 'نمایش عکس‌های اصلی'}
        </button>
      </div>

      {/* Artistic Studio Highlight Strip */}
      <div className="glass-dark rounded-2xl p-4 sm:p-5 space-y-3 border border-white/15">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h3 className="text-sm sm:text-base font-extrabold text-white">
              ۶ عکس هنری استودیویی ساخته‌شده از لاستیک‌های شما
            </h3>
          </div>
          <span className="text-[11px] font-bold text-cyan-200 tabular-nums">
            {artisticCount} عکس هنری + {TIRE_PHOTO_GALLERY.length} عکس اصلی
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {enrichedPhotos
            .filter(({ photo }) => Boolean(photo.artSrc))
            .map(({ photo, meta }) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => handleOpenPhoto(photo)}
                className="group relative rounded-xl overflow-hidden border border-white/20 bg-[#042d38] text-right hover:border-cyan-300 transition-all cursor-pointer"
              >
                <div className="aspect-square overflow-hidden">
                  <ImageWithFallback
                    src={photo.artSrc!}
                    alt={meta.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-2 bg-gradient-to-t from-black/85 via-black/55 to-transparent absolute inset-x-0 bottom-0">
                  <p className="text-[11px] font-extrabold text-white truncate">{meta.brand}</p>
                  <p className="text-[10px] text-cyan-200 tabular-nums truncate" dir="ltr">
                    {meta.size}
                  </p>
                </div>
                {meta.confirmed && (
                  <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>
            ))}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <GlassTabBar
            options={[
              { id: 'all' as FilterTab, label: `همه (${TIRE_PHOTO_GALLERY.length})` },
              { id: 'artistic' as FilterTab, label: `هنری (${artisticCount})` },
              { id: 'confirmed' as FilterTab, label: `تعیین‌شده (${confirmedCount})` },
              {
                id: 'unconfirmed' as FilterTab,
                label: `تعیین‌نشده (${TIRE_PHOTO_GALLERY.length - confirmedCount})`,
              },
            ]}
            activeId={filter}
            onSelect={setFilter}
            styleVariant={state.settings.menuStyle}
            className="lg:w-[430px] shrink-0"
          />

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو بر اساس برند، سایز یا طرح آج..."
              className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
            />
          </div>
        </div>

        {/* Brand quick filter row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setBrandFilter('ALL')}
            className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              brandFilter === 'ALL'
                ? 'bg-[var(--accent)] text-white shadow'
                : 'glass-panel text-[var(--text-primary)]'
            }`}
          >
            همه برندها
          </button>
          {['Sicuro', 'Rockpillar', 'Arivo', 'X-Ran'].map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBrandFilter(b)}
              className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                brandFilter === b
                  ? 'bg-[var(--accent)] text-white shadow'
                  : 'glass-panel text-[var(--text-primary)]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* All Tire Photos Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          عکسی با این فیلتر یافت نشد.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map(({ photo, meta }) => {
            const displaySrc = getDisplayPhotoSrc(photo, preferArt);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => handleOpenPhoto(photo)}
                className="group glass-panel rounded-2xl overflow-hidden text-right hover:ring-2 hover:ring-cyan-300 transition-all cursor-pointer flex flex-col"
              >
                <div className="relative aspect-square overflow-hidden bg-[#062b35]">
                  <ImageWithFallback
                    src={displaySrc}
                    alt={meta.label}
                    className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                      !photo.artSrc && preferArt ? 'contrast-110 saturate-110 brightness-95' : ''
                    }`}
                  />
                  {photo.artSrc && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-black/65 backdrop-blur-xs text-[10px] font-bold text-cyan-200 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      هنری
                    </span>
                  )}
                  {meta.confirmed && (
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-lg bg-emerald-600 text-[10px] font-bold text-white flex items-center gap-0.5">
                      <Check className="w-3 h-3" />
                      ثبت‌شده
                    </span>
                  )}
                </div>
                <div className="p-2.5 space-y-0.5">
                  <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                    {meta.brand}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">{meta.label}</p>
                  <p className="text-[10px] text-[var(--text-muted)] tabular-nums" dir="ltr">
                    {meta.size}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Shop Banner Card at bottom */}
      <div className="glass-dark rounded-2xl overflow-hidden border border-white/15">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center">
          <div className="md:col-span-5 bg-[#042d38]">
            <ImageWithFallback
              src={SHOP_BANNER_POSTER}
              alt="پوستر لاستیک‌فروشی حبیب‌الله نورزایی"
              className="w-full h-56 md:h-64 object-cover"
            />
          </div>
          <div className="md:col-span-7 p-5 space-y-2 text-white">
            <h3 className="text-lg font-extrabold">لاستیک‌فروشی حبیب‌الله نورزایی</h3>
            <p className="text-xs text-white/80 leading-relaxed">
              {state.profile.shopAddress}
            </p>
            <p className="text-xs text-cyan-200 font-bold" dir="ltr">
              SICURO · ROCKPILLAR · ARIVO · X-RAN
            </p>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox + Brand Tagging Modal */}
      {activePhoto && activeMeta && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePhotoId(null);
          }}
        >
          <div className="glass-dark border border-white/20 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl my-auto">
            {/* Top bar */}
            <div className="px-4 py-3 border-b border-white/12 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">{activeMeta.label}</p>
                <p className="text-[11px] text-cyan-200 tabular-nums">
                  عکس {activeIndex + 1} از {TIRE_PHOTO_GALLERY.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePhotoId(null)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="بستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Image preview column */}
              <div className="md:col-span-7 relative bg-[#031920] flex flex-col items-center justify-center p-4 min-h-[280px]">
                <div className="relative w-full aspect-square max-h-[380px] rounded-2xl overflow-hidden border border-white/15">
                  <ImageWithFallback
                    src={
                      activePhoto.artSrc && lightboxShowArt
                        ? activePhoto.artSrc
                        : activePhoto.src
                    }
                    alt={activeMeta.label}
                    className="w-full h-full object-contain bg-[#031920]"
                  />

                  <button
                    type="button"
                    onClick={() => handleStep(-1)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                    aria-label="عکس قبلی"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStep(1)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                    aria-label="عکس بعدی"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>

                {activePhoto.artSrc && (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLightboxShowArt(true)}
                      className={`h-9 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        lightboxShowArt
                          ? 'bg-cyan-500 text-white'
                          : 'bg-white/10 text-white/80 hover:bg-white/20'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      نسخه هنری استودیویی
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxShowArt(false)}
                      className={`h-9 px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                        !lightboxShowArt
                          ? 'bg-amber-500 text-white'
                          : 'bg-white/10 text-white/80 hover:bg-white/20'
                      }`}
                    >
                      عکس اصلی شما
                    </button>
                  </div>
                )}
              </div>

              {/* Brand assignment column */}
              <form
                onSubmit={handleSaveTag}
                className="md:col-span-5 p-4 sm:p-5 border-t md:border-t-0 md:border-r border-white/12 space-y-3.5"
              >
                <div className="flex items-center gap-2 text-cyan-200">
                  <Tag className="w-4 h-4" />
                  <h4 className="text-sm font-extrabold">تعیین برند این لاستیک</h4>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/85 mb-1">
                    برند لاستیک
                  </label>
                  <input
                    list="tire-brand-options"
                    type="text"
                    required
                    value={draftBrand}
                    onChange={(e) => setDraftBrand(e.target.value)}
                    placeholder="مثلاً Sicuro یا Rockpillar"
                    className="w-full h-10 px-3 rounded-xl bg-white/95 text-slate-900 text-sm font-bold"
                  />
                  <datalist id="tire-brand-options">
                    {allBrands.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/85 mb-1">
                    سایز لاستیک
                  </label>
                  <input
                    list="tire-size-options"
                    type="text"
                    value={draftSize}
                    onChange={(e) => setDraftSize(e.target.value)}
                    placeholder="315/80R22.5"
                    className="w-full h-10 px-3 rounded-xl bg-white/95 text-slate-900 text-sm font-bold tabular-nums"
                    dir="ltr"
                  />
                  <datalist id="tire-size-options">
                    {TIRE_SIZES.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/85 mb-1">
                    نام / مدل یا توضیح طرح آج
                  </label>
                  <input
                    type="text"
                    value={draftLabel}
                    onChange={(e) => setDraftLabel(e.target.value)}
                    placeholder="مثلاً مدل RA78 فرمان"
                    className="w-full h-10 px-3 rounded-xl bg-white/95 text-slate-900 text-sm"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-white/85 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={applyToInv}
                    onChange={(e) => setApplyToInv(e.target.checked)}
                    className="mt-0.5 accent-emerald-500 w-4 h-4"
                  />
                  <span>
                    همین عکس به‌صورت خودکار روی تمام لاستیک‌های برند{' '}
                    <strong className="text-cyan-200">{draftBrand || '...'}</strong> در لیست موجودی انبار قرار بگیرد.
                  </span>
                </label>

                <button
                  type="submit"
                  className="btn-success w-full h-11 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  ذخیره برند و اعمال به انبار
                </button>
              </form>
            </div>

            {/* Filmstrip of ALL 27 tire photos */}
            <div className="p-3 border-t border-white/12 bg-black/35 overflow-x-auto">
              <div className="flex items-center gap-2">
                {TIRE_PHOTO_GALLERY.map((photo) => {
                  const selected = photo.id === activePhoto.id;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActivePhotoId(photo.id)}
                      className={`w-14 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-cyan-300 scale-105 shadow-lg'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <ImageWithFallback
                        src={getDisplayPhotoSrc(photo, preferArt)}
                        alt={photo.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
