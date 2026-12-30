import { FormEvent, useEffect, useState } from 'react';
import {
  Bell,
  Bluetooth,
  BluetoothConnected,
  Calendar,
  Check,
  Coins,
  Heart,
  Home,
  Layers,
  Lock,
  Palette,
  PenLine,
  PlusCircle,
  Printer,
  Type,
  UserRound,
} from 'lucide-react';
import {
  AppSettings,
  AppState,
  CurrencyId,
  DateSystem,
  FontFamilyId,
  FontSizeId,
  MenuStyleId,
  PaperSizeId,
  ThemeId,
} from '../../types';
import { GlassMenuBar, GlassMenuItem, MENU_STYLE_OPTIONS } from '../GlassMenuBar';
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getConnectedPrinterName,
  isBluetoothSupported,
  printTestReceiptBluetooth,
} from '../../utils/bluetoothPrinter';
import { printReceiptDocument } from '../../utils/printReport';
import { getTodayISO } from '../../utils/format';

interface SettingsPageProps {
  state: AppState;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onLivePreview: (partial: Partial<AppSettings>) => void;
  onNotify: (msg: string) => void;
}

const THEME_OPTIONS: { id: ThemeId; label: string; swatch: string; ring: string }[] = [
  { id: 'teal', label: 'آبی', swatch: 'from-cyan-500 to-teal-900', ring: 'ring-cyan-400' },
  { id: 'green', label: 'سبز', swatch: 'from-emerald-400 to-emerald-900', ring: 'ring-emerald-400' },
  { id: 'purple', label: 'بنفش', swatch: 'from-violet-400 to-indigo-950', ring: 'ring-violet-400' },
  { id: 'gold', label: 'طلایی', swatch: 'from-amber-400 to-amber-900', ring: 'ring-amber-400' },
];

type PreviewTabId = 'home' | 'likes' | 'create' | 'profile' | 'alerts';

const PREVIEW_ITEMS: GlassMenuItem<PreviewTabId>[] = [
  { id: 'home', label: 'خانه', icon: Home },
  { id: 'likes', label: 'علاقه', icon: Heart },
  { id: 'create', label: 'ثبت', icon: PlusCircle },
  { id: 'profile', label: 'پروفایل', icon: UserRound },
  { id: 'alerts', label: 'اعلان', icon: Bell },
];

const INITIAL_PREVIEW_ACTIVE: Record<MenuStyleId, PreviewTabId> = {
  'liquid-glass': 'home',
  'neon-lens': 'create',
  bounce: 'likes',
  'neon-wave': 'create',
  spotlight: 'create',
  'floating-button': 'create',
};

export function SettingsPage({
  state,
  settings,
  onSave,
  onLivePreview,
  onNotify,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [pinError, setPinError] = useState('');
  const [btStatus, setBtStatus] = useState<string>('');
  const [btBusy, setBtBusy] = useState(false);
  const [btConnectedName, setBtConnectedName] = useState<string>(() => getConnectedPrinterName());
  const [previewTabs, setPreviewTabs] = useState<Record<MenuStyleId, PreviewTabId>>(
    INITIAL_PREVIEW_ACTIVE
  );

  // Keep draft synced when settings change externally (e.g., JSON restore or reset demo)
  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updatePrint = (partial: Partial<AppSettings['print']>) => {
    setDraft((d) => ({ ...d, print: { ...d.print, ...partial } }));
  };

  const handleConnectBt = async () => {
    setBtBusy(true);
    setBtStatus('');
    try {
      const { name } = await connectBluetoothPrinter();
      setBtConnectedName(name);
      updatePrint({ bluetoothPrinterName: name });
      onLivePreview({ print: { ...draft.print, bluetoothPrinterName: name } });
      setBtStatus(`اتصال موفق به چاپگر: ${name}`);
      onNotify(`چاپگر بلوتوث «${name}» متصل شد`);
    } catch (err) {
      setBtStatus(err instanceof Error ? err.message : 'اتصال به بلوتوث انجام نشد.');
    } finally {
      setBtBusy(false);
    }
  };

  const handleDisconnectBt = () => {
    disconnectBluetoothPrinter();
    setBtConnectedName('');
    setBtStatus('اتصال بلوتوث قطع شد.');
  };

  const handleTestBtPrint = async () => {
    setBtBusy(true);
    setBtStatus('');
    try {
      await printTestReceiptBluetooth({ ...state, settings: draft });
      setBtStatus('برگ آزمایشی با موفقیت به چاپگر بلوتوث ارسال شد.');
      onNotify('چاپ آزمایشی ارسال شد');
    } catch (err) {
      setBtStatus(err instanceof Error ? err.message : 'خطا در چاپ آزمایشی.');
    } finally {
      setBtBusy(false);
    }
  };

  const handleTestBrowserThermal = () => {
    printReceiptDocument(
      { ...state, settings: draft },
      {
        id: 'TEST-58',
        kind: 'sale',
        partyName: 'مشتری آزمایشی',
        phone: state.profile.phone,
        plateNumber: 'HRT-1234',
        itemsSummary: '1 جفت Sicuro 385/55R22.5',
        totalAmount: 31500,
        amount: 31500,
        remainingAmount: 0,
        reason: 'تست چاپ ورقه ۶ سانتی‌متری (58mm)',
        date: getTodayISO(),
      },
      draft.print.paperSize
    );
  };

  const handleSelectTheme = (theme: ThemeId) => {
    setDraft((d) => ({ ...d, theme }));
    onLivePreview({ theme });
  };

  const handleSelectMenuStyle = (menuStyle: MenuStyleId) => {
    setDraft((d) => ({ ...d, menuStyle }));
    onLivePreview({ menuStyle });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.pinEnabled && !/^\d{4}$/.test(draft.pinCode)) {
      setPinError('رمز ورود باید دقیقاً ۴ رقم عددی باشد.');
      return;
    }
    setPinError('');
    onSave(draft);
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-white">تنظیمات برنامه</h2>
        <p className="text-xs text-[var(--text-on-dark-muted)]">
          شخصی‌سازی سبک منو و لیست‌ها، تم رنگی، فونت، ارز، تاریخ و رمز ورود برنامه
        </p>
      </div>

      {/* 6 Glass Menu Styles Selector (from attached reference) */}
      <div className="glass-dark rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Layers className="w-5 h-5 text-[var(--menu-glow)]" />
            سبک منو و لیست‌های شیشه‌ای (۶ مدل)
          </div>
          <span className="text-[11px] text-[var(--text-on-dark-muted)]">
            روی آیتم‌ها کلیک کنید تا انیمیشن را ببینید
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {MENU_STYLE_OPTIONS.map((opt) => {
            const active = draft.menuStyle === opt.id;
            return (
              <div
                key={opt.id}
                onClick={() => handleSelectMenuStyle(opt.id)}
                className={`rounded-2xl p-3.5 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-white/10 border-[var(--menu-glow)] shadow-[0_0_20px_-4px_var(--menu-glow-soft)]'
                    : 'bg-black/25 border-white/12 hover:bg-white/6 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--menu-glow)] tabular-nums">
                        {opt.order}.
                      </span>
                      {opt.nameFa}
                      <span className="text-[11px] font-medium text-white/60" dir="ltr">
                        ({opt.nameEn})
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-on-dark-muted)] mt-0.5 truncate">
                      {opt.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectMenuStyle(opt.id);
                    }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--menu-glow)] text-[#052930]'
                        : 'bg-white/10 text-transparent border border-white/25'
                    }`}
                    aria-label={`انتخاب سبک ${opt.nameFa}`}
                  >
                    <Check className="w-4 h-4 stroke-[2.8]" />
                  </button>
                </div>

                {/* Live Interactive Glass Menu Preview */}
                <div
                  className="pt-1 pb-0.5 px-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <GlassMenuBar
                    items={PREVIEW_ITEMS}
                    activeId={previewTabs[opt.id]}
                    onSelect={(tabId) => {
                      setPreviewTabs((prev) => ({ ...prev, [opt.id]: tabId }));
                      handleSelectMenuStyle(opt.id);
                    }}
                    styleVariant={opt.id}
                    compact
                    ariaLabel={`پیش‌نمایش ${opt.nameFa}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4 Theme Cards matching mockups */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Palette className="w-5 h-5 text-[var(--accent)]" />
          انتخاب تم برنامه
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {THEME_OPTIONS.map((t) => {
            const active = draft.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTheme(t.id)}
                className={`rounded-2xl p-2.5 bg-white/70 border transition-all flex flex-col items-center gap-2 cursor-pointer ${
                  active
                    ? `ring-2 ${t.ring} border-transparent shadow-md`
                    : 'border-black/10 hover:bg-white'
                }`}
              >
                <div className={`w-full h-14 rounded-xl bg-gradient-to-br ${t.swatch} relative`}>
                  {active && (
                    <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)]">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Currency Selection */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Coins className="w-5 h-5 text-[var(--accent)]" />
          انتخاب واحد پول
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {([
            ['AFN', 'افغانی (AFN)'],
            ['USD', 'دالر (USD)'],
            ['IRT', 'تومان (IRT)'],
          ] as [CurrencyId, string][]).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, currency: code }))}
              className={`h-11 px-4 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                draft.currency === code
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'bg-white/75 text-[var(--text-primary)] border border-black/10 hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* App Name & Typography */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)] mb-1.5">
              <PenLine className="w-4 h-4 text-[var(--accent)]" />
              نام برنامه / فروشگاه
            </label>
            <input
              type="text"
              value={draft.appName}
              onChange={(e) => setDraft((d) => ({ ...d, appName: e.target.value }))}
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-[var(--text-primary)] mb-1.5">
              توضیح کوتاه (زیرعنوان)
            </label>
            <input
              type="text"
              value={draft.subtitle}
              onChange={(e) => setDraft((d) => ({ ...d, subtitle: e.target.value }))}
              className="input-field w-full h-11 px-3 rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)] mb-1.5">
              <Type className="w-4 h-4 text-[var(--accent)]" />
              انتخاب فونت
            </label>
            <select
              value={draft.fontFamily}
              onChange={(e) =>
                setDraft((d) => ({ ...d, fontFamily: e.target.value as FontFamilyId }))
              }
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
            >
              <option value="vazirmatn">وزیرمتن (پیشنهادی)</option>
              <option value="tahoma">تاهوما (Tahoma)</option>
              <option value="system">فونت پیش‌فرض سیستم</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-[var(--text-primary)] mb-1.5">
              اندازه فونت
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['sm', 'کوچک'],
                ['md', 'متوسط'],
                ['lg', 'بزرگ'],
              ] as [FontSizeId, string][]).map(([sz, label]) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, fontSize: sz }))}
                  className={`h-11 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    draft.fontSize === sz
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-white/75 text-[var(--text-primary)] border border-black/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Toggles: Date, Notifications, PIN */}
      <div className="glass-panel rounded-2xl p-5 space-y-3 divide-y divide-black/8">
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
            <Calendar className="w-5 h-5 text-[var(--accent)]" />
            نمایش تاریخ شمسی
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/8">
            {([
              ['shamsi', 'شمسی'],
              ['miladi', 'میلادی'],
            ] as [DateSystem, string][]).map(([sys, label]) => (
              <button
                key={sys}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, dateSystem: sys }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  draft.dateSystem === sys
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
            <Bell className="w-5 h-5 text-[var(--accent)]" />
            اعلان‌های تایید عملیات
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.notificationsEnabled}
            onClick={() =>
              setDraft((d) => ({ ...d, notificationsEnabled: !d.notificationsEnabled }))
            }
            className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center cursor-pointer ${
              draft.notificationsEnabled ? 'bg-emerald-600 justify-start' : 'bg-slate-400 justify-end'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
          </button>
        </div>

        <div className="pt-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
              <Lock className="w-5 h-5 text-[var(--accent)]" />
              قفل برنامه با رمز ۴ رقمی
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.pinEnabled}
              onClick={() => setDraft((d) => ({ ...d, pinEnabled: !d.pinEnabled }))}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center cursor-pointer ${
                draft.pinEnabled ? 'bg-emerald-600 justify-start' : 'bg-slate-400 justify-end'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </button>
          </div>
          {draft.pinEnabled && (
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                رمز ۴ رقمی:
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={draft.pinCode}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    pinCode: e.target.value.replace(/\D/g, '').slice(0, 4),
                  }))
                }
                className="input-field w-28 h-10 px-3 rounded-xl text-center text-sm font-bold tracking-widest tabular-nums"
                dir="ltr"
              />
            </div>
          )}
          {pinError && <p className="text-xs font-bold text-rose-700">{pinError}</p>}
        </div>
      </div>

      {/* Bluetooth & 6cm Thermal Printer Settings */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Printer className="w-5 h-5 text-[var(--accent)]" />
            تنظیمات چاپ و چاپگر بلوتوث (ورقه ۶ سانتی)
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
              btConnectedName
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-black/8 text-[var(--text-muted)]'
            }`}
          >
            {btConnectedName ? `متصل: ${btConnectedName}` : 'بلوتوث متصل نیست'}
          </span>
        </div>

        {/* Paper Size */}
        <div>
          <label className="block text-xs font-bold text-[var(--text-secondary)] mb-2">
            اندازه پیش‌فرض رسید و فاکتور
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {([
              ['thermal58', 'ورقه ۶ سانتی‌متری (58mm حرارتی)'],
              ['a4', 'برگه استاندارد A4'],
            ] as [PaperSizeId, string][]).map(([sz, label]) => (
              <button
                key={sz}
                type="button"
                onClick={() => updatePrint({ paperSize: sz })}
                className={`h-11 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  draft.print.paperSize === sz
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'bg-white/75 text-[var(--text-primary)] border border-black/10 hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Thermal Width & Darkness */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
              عرض رول حرارتی
            </label>
            <select
              value={draft.print.thermalWidthPx}
              onChange={(e) =>
                updatePrint({ thermalWidthPx: Number(e.target.value) as 384 | 576 })
              }
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
            >
              <option value={384}>۵۸ میلی‌متر / حدود ۶ سانت (384px)</option>
              <option value={576}>۸۰ میلی‌متر / حدود ۸ سانت (576px)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
              تیرگی / تراکم چاپ
            </label>
            <select
              value={draft.print.printDarkness}
              onChange={(e) =>
                updatePrint({ printDarkness: e.target.value as 'normal' | 'dark' })
              }
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
            >
              <option value="normal">معمولی (توصیه‌شده)</option>
              <option value="dark">پررنگ (مناسب رول کمرنگ)</option>
            </select>
          </div>
        </div>

        {/* Footer note & Address toggles */}
        <div className="space-y-2.5 pt-2 border-t border-black/8">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              نمایش آدرس فروشگاه در پایین رسید
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={draft.print.showShopAddress}
              onClick={() => updatePrint({ showShopAddress: !draft.print.showShopAddress })}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center cursor-pointer ${
                draft.print.showShopAddress ? 'bg-emerald-600 justify-start' : 'bg-slate-400 justify-end'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              نمایش پیام پایانی روی رسید
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={draft.print.showFooterNote}
              onClick={() => updatePrint({ showFooterNote: !draft.print.showFooterNote })}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center cursor-pointer ${
                draft.print.showFooterNote ? 'bg-emerald-600 justify-start' : 'bg-slate-400 justify-end'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </button>
          </div>

          {draft.print.showFooterNote && (
            <input
              type="text"
              value={draft.print.footerNote}
              onChange={(e) => updatePrint({ footerNote: e.target.value })}
              placeholder="متن پیام پایانی فاکتور..."
              className="input-field w-full h-10 px-3 rounded-xl text-xs"
            />
          )}
        </div>

        {/* Bluetooth Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {!btConnectedName ? (
            <button
              type="button"
              disabled={btBusy}
              onClick={handleConnectBt}
              className="btn-primary h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Bluetooth className="w-4 h-4" />
              {btBusy ? 'در حال جستجو...' : 'اتصال چاپگر بلوتوث'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDisconnectBt}
              className="btn-danger h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BluetoothConnected className="w-4 h-4" />
              قطع اتصال بلوتوث
            </button>
          )}

          <button
            type="button"
            disabled={btBusy || !btConnectedName}
            onClick={handleTestBtPrint}
            className="btn-success h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            تست چاپ بلوتوث
          </button>

          <button
            type="button"
            onClick={handleTestBrowserThermal}
            className="h-11 px-3 rounded-xl bg-black/8 hover:bg-black/14 text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            پیش‌نمایش / تست ۶ سانتی
          </button>
        </div>

        {!isBluetoothSupported() && (
          <p className="text-[11px] text-amber-800 bg-amber-100/90 border border-amber-300 rounded-xl px-3 py-2">
            توجه: مرورگر فعلی از اتصال مستقیم Web Bluetooth پشتیبانی نمی‌کند. برای اتصال مستقیم بلوتوث از مرورگر Google Chrome روی اندروید یا کامپیوتر استفاده کنید؛ در همه مرورگرها دکمه «چاپ ۶ سانتی» برای چاپ حرارتی فعال است.
          </p>
        )}

        {btStatus && (
          <p className="text-xs font-bold text-sky-900 bg-sky-100/90 border border-sky-200 rounded-xl px-3 py-2">
            {btStatus}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="btn-success w-full h-13 rounded-2xl text-base font-bold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
      >
        <Check className="w-5 h-5" />
        ذخیره تنظیمات
      </button>
    </form>
  );
}
