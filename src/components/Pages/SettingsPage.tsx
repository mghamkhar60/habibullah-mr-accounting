import { FormEvent, useEffect, useState } from 'react';
import {
  Bell,
  Bluetooth,
  BluetoothConnected,
  Calendar,
  Check,
  Coins,
  Globe,
  Heart,
  Home,
  Layers,
  Palette,
  PenLine,
  PlusCircle,
  Printer,
  Smartphone,
  Type,
  UserRound,
} from 'lucide-react';
import {
  AppSettings,
  AppState,
  BluetoothPrintMethod,
  CurrencyId,
  DateSystem,
  FontFamilyId,
  FontSizeId,
  LanguageId,
  MenuStyleId,
  PaperSizeId,
  PrintAlign,
  ThemeId,
} from '../../types';
import { GlassMenuBar, GlassMenuItem, MENU_STYLE_OPTIONS } from '../GlassMenuBar';
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getConnectedPrinterName,
  isBluetoothSupported,
  isNativeBluetoothAvailable,
  listNativePairedPrinters,
  NativeBluetoothDevice,
  printTestReceiptBluetooth,
  printTestReceiptNativeBluetooth,
  printTestReceiptRawBt,
} from '../../utils/bluetoothPrinter';
import { printReceiptDocument } from '../../utils/printReport';
import { formatDate, formatMoney, getTodayISO } from '../../utils/format';
import { getTranslations, LANGUAGE_OPTIONS } from '../../i18n/translations';
import { isCapacitorNative } from '../../utils/nativeBridge';

interface SettingsPageProps {
  state: AppState;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onLivePreview: (partial: Partial<AppSettings>) => void;
  onNotify: (msg: string) => void;
}

const THEME_OPTIONS: { id: ThemeId; label: string; swatch: string; ring: string }[] = [
  { id: 'teal', label: 'فیروزه‌ای', swatch: 'from-[#0F969C] to-[#05161A]', ring: 'ring-[#6DA5C0]' },
  { id: 'green', label: 'سبز زمردی', swatch: 'from-[#8EB69B] to-[#051F20]', ring: 'ring-[#8EB69B]' },
  { id: 'purple', label: 'بنفش', swatch: 'from-[#9D71E8] to-[#0B0720]', ring: 'ring-[#D1B8FF]' },
  { id: 'red', label: 'قرمز یاقوتی', swatch: 'from-[#FF69B4] to-[#800021]', ring: 'ring-[#FF69B4]' },
];

const FONT_OPTIONS: {
  id: FontFamilyId;
  label: string;
  sample: string;
  fontCss: string;
}[] = [
  {
    id: 'vazirmatn',
    label: 'وزیرمتن (پیشنهادی)',
    sample: 'دفتر مالی MR — ۱۲۵,۰۰۰ افغانی',
    fontCss: '"Vazirmatn", system-ui, sans-serif',
  },
  {
    id: 'thuluth',
    label: 'ثلث (Thuluth)',
    sample: 'دفتر مالی MR — خوشنویسی ثلث',
    fontCss: '"Aref Ruqaa", "B Thuluth", "Amiri", serif',
  },
  {
    id: 'naskh',
    label: 'نسخ (Naskh)',
    sample: 'دفتر مالی MR — خط رسمی نسخ',
    fontCss: '"Noto Naskh Arabic", "B Naskh", "Amiri", serif',
  },
  {
    id: 'nastaliq',
    label: 'نستعلیق (Nastaliq)',
    sample: 'دفتر مالی MR — خط زیبای نستعلیق',
    fontCss: '"Noto Nastaliq Urdu", "IranNastaliq", "Amiri", serif',
  },
  {
    id: 'nazanin',
    label: 'نازنین (Nazanin)',
    sample: 'دفتر مالی MR — کلاسیک نازنین',
    fontCss: '"B Nazanin", "Amiri", "Noto Naskh Arabic", serif',
  },
  {
    id: 'titr',
    label: 'تیتر (Titr)',
    sample: 'دفتر مالی MR — تیتر پررنگ',
    fontCss: '"B Titr", "Lalezar", "Vazirmatn", sans-serif',
  },
  {
    id: 'tahoma',
    label: 'تاهوما (Tahoma)',
    sample: 'دفتر مالی MR — فونت تاهوما',
    fontCss: 'Tahoma, "Vazirmatn", Arial, sans-serif',
  },
  {
    id: 'system',
    label: 'فونت سیستم گوشی',
    sample: 'دفتر مالی MR — پیش‌فرض سیستم',
    fontCss: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  },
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

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`w-full px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
        checked
          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
          : 'bg-white/60 border-black/10 text-[var(--text-muted)]'
      }`}
    >
      <span className="truncate">{label}</span>
      <span
        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
          checked ? 'bg-emerald-600 text-white' : 'bg-black/10 text-transparent'
        }`}
      >
        <Check className="w-3.5 h-3.5 stroke-[3]" />
      </span>
    </button>
  );
}

export function SettingsPage({
  state,
  settings,
  onSave,
  onLivePreview,
  onNotify,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [pinError, setPinError] = useState('');
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [btStatus, setBtStatus] = useState<string>('');
  const [btBusy, setBtBusy] = useState(false);
  const [btConnectedName, setBtConnectedName] = useState<string>(() => getConnectedPrinterName());
  const [pairedDevices, setPairedDevices] = useState<NativeBluetoothDevice[]>([]);
  const [scanDone, setScanDone] = useState(false);
  const [previewTabs, setPreviewTabs] = useState<Record<MenuStyleId, PreviewTabId>>(
    INITIAL_PREVIEW_ACTIVE
  );

  const tr = getTranslations(draft.language || 'fa');
  const nativeBtReady = isNativeBluetoothAvailable();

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

  const handleScanNativePaired = async () => {
    setBtBusy(true);
    setBtStatus('');
    try {
      const devices = await listNativePairedPrinters();
      setPairedDevices(devices);
      setScanDone(true);
      if (devices.length === 0) {
        setBtStatus(
          nativeBtReady
            ? 'هیچ چاپگر بلوتوث جفت‌شده‌ای پیدا نشد. ابتدا از تنظیمات بلوتوث گوشی چاپگر را Pair کنید.'
            : 'لیست دستگاه‌های جفت‌شده فقط داخل نسخه APK جدید فعال است؛ می‌توانید مدل پرینتر را پایین به‌صورت دستی انتخاب یا وارد کنید.'
        );
      } else {
        setBtStatus(`${devices.length} دستگاه بلوتوث جفت‌شده پیدا شد. چاپگر خود را انتخاب کنید.`);
      }
    } catch (err) {
      setBtStatus(
        err instanceof Error ? err.message : 'خطا در خواندن دستگاه‌های بلوتوث جفت‌شده.'
      );
    } finally {
      setBtBusy(false);
    }
  };

  const handleSelectPairedPrinter = (dev: NativeBluetoothDevice) => {
    const nextPrint = {
      ...draft.print,
      bluetoothPrinterName: dev.name,
      bluetoothPrinterAddress: dev.address,
      bluetoothMethod: 'native' as BluetoothPrintMethod,
    };
    setDraft((d) => ({ ...d, print: nextPrint }));
    onLivePreview({ print: nextPrint });
    setBtStatus(`چاپگر «${dev.name}» (${dev.address}) به‌عنوان چاپگر پیش‌فرض انتخاب شد.`);
    onNotify(`چاپگر «${dev.name}» انتخاب شد`);
  };

  const handleTestNativeBtPrint = async () => {
    setBtBusy(true);
    setBtStatus('');
    try {
      await printTestReceiptNativeBluetooth(
        { ...state, settings: draft },
        draft.print.bluetoothPrinterAddress
      );
      setBtStatus('برگ آزمایشی مستقیماً به چاپگر حرارتی بلوتوث ارسال شد ✓');
      onNotify('چاپ مستقیم بلوتوث انجام شد');
    } catch (err) {
      setBtStatus(err instanceof Error ? err.message : 'خطا در چاپ مستقیم بلوتوث.');
    } finally {
      setBtBusy(false);
    }
  };

  const handleTestRawBt = () => {
    const ok = printTestReceiptRawBt({ ...state, settings: draft });
    setBtStatus(
      ok
        ? 'درخواست چاپ آزمایشی به برنامه RawBT ارسال شد (روی گوشی RawBT را نصب و چاپگر بلوتوث را در آن انتخاب کنید).'
        : 'امکان باز کردن RawBT وجود نداشت.'
    );
    if (ok) onNotify('برگ تست به RawBT ارسال شد');
  };

  const handleTestBrowserThermal = () => {
    printReceiptDocument(
      { ...state, settings: draft },
      {
        id: 'TEST-58',
        kind: 'sale',
        partyName: 'احمد محمدی',
        phone: '0789123456',
        plateNumber: 'KBL-1234',
        itemsSummary: '2 جفت Sicuro 385/55R22.5',
        totalAmount: 63000,
        amount: 50000,
        remainingAmount: 13000,
        reason: 'تست صفحه چاپ',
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

  const handleSelectLanguage = (language: LanguageId) => {
    setDraft((d) => ({ ...d, language }));
    onLivePreview({ language });
  };

  const handleSelectFont = (fontFamily: FontFamilyId) => {
    setDraft((d) => ({ ...d, fontFamily }));
    onLivePreview({ fontFamily });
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

  const p = draft.print;
  const activeFontCss = FONT_OPTIONS.find((f) => f.id === draft.fontFamily)?.fontCss || FONT_OPTIONS[0].fontCss;
  const previewTitle = (p.headerTitle || '').trim() || draft.appName;
  const previewSub = (p.headerSubtitle || '').trim() || draft.subtitle;
  const previewPhone = (p.headerPhone || '').trim() || state.profile.phone;
  const previewWhatsapp = (p.headerWhatsapp || '').trim() || state.profile.whatsapp || '';
  const previewAddress = (p.customAddress || '').trim() || state.profile.shopAddress;
  const previewCenter = p.align === 'center';

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-white">{tr.settingsTitle}</h2>
        <p className="text-xs text-[var(--text-on-dark-muted)]">{tr.settingsSubtitle}</p>
      </div>

      {openPanel === 'security' && <div id="settings-security">      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-extrabold text-[var(--text-primary)]">قفل امنیتی برنامه</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">پس از خروج از برنامه یا برگشت از پس‌زمینه، رمز چهاررقمی درخواست می‌شود.</p>
        </div>
        <label className="flex items-center justify-between gap-3 text-sm font-bold text-[var(--text-primary)]">
          <span>فعال‌کردن رمز چهاررقمی</span>
          <input type="checkbox" checked={draft.pinEnabled} onChange={e=>setDraft(d=>({...d,pinEnabled:e.target.checked}))} className="h-5 w-5 accent-teal-600"/>
        </label>
        {pinError && <p className='text-xs text-rose-600 font-bold'>{pinError}</p>}
        {draft.pinEnabled && <label className="block text-xs font-bold text-[var(--text-muted)]">رمز چهاررقمی جدید
          <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={4} value={draft.pinCode} onChange={e=>setDraft(d=>({...d,pinCode:e.target.value.replace(/\D/g,'').slice(0,4)}))} placeholder="••••" dir="ltr" className="input-field mt-2 h-12 w-full rounded-xl px-4 text-center text-xl tracking-[.5em]"/>
        </label>}
      </section>
      <section className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="font-extrabold text-[var(--text-primary)]">پشتیبان‌گیری خودکار ابری</h3>
        <p className="text-xs leading-6 text-[var(--text-muted)]">اطلاعات روی همین دستگاه آفلاین ذخیره می‌شود. با اتصال اینترنت، نسخه پشتیبان در Supabase ذخیره می‌شود.</p>
        <label className="block text-xs font-bold text-[var(--text-muted)]">فاصله پشتیبان‌گیری خودکار
          <select value={draft.backupIntervalHours || 6} onChange={e=>setDraft(d=>({...d,backupIntervalHours:Number(e.target.value)}))} className="input-field mt-2 h-11 w-full rounded-xl px-3">
            <option value={1}>هر ۱ ساعت</option><option value={2}>هر ۲ ساعت</option><option value={3}>هر ۳ ساعت</option><option value={6}>هر ۶ ساعت</option><option value={12}>هر ۱۲ ساعت</option><option value={24}>هر ۲۴ ساعت</option>
          </select>
        </label>
      </section>

      <section className="glass-panel rounded-2xl p-4 space-y-3">
        <h3 className="font-extrabold text-[var(--text-primary)]">تنظیمات بخش‌ها</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            ['security','قفل و پشتیبان','🔐'],
            ['language','زبان‌ها','🌐'],
            ['font','فونت و اندازه','🔤'],
            ['menu','سبک منو','🧭'],
            ['theme','پوسته‌ها و رنگ‌ها','🎨'],
            ['general','واحد پول و تاریخ','⚙️'],
            ['printer','تنظیمات چاپگر','🖨️'],
          ].map(([id,label,emoji])=><button type="button" key={id} onClick={()=>setOpenPanel(openPanel===id?null:id)} className={`rounded-xl border px-3 py-3 text-sm font-bold text-right transition ${openPanel===id?'bg-[var(--accent)] text-white border-transparent':'bg-white/70 text-[var(--text-primary)] border-black/10'}`}>{emoji}　{label}</button>)}
        </div>
        <p className="text-xs text-[var(--text-muted)]">برای باز یا بسته‌کردن تنظیمات هر بخش، دکمه مربوط را انتخاب کنید.</p>
      </section>

      </div>}
      {openPanel === 'language' && <div id="settings-language">      {/* Language Selector (15 common languages with live RTL/LTR switch) */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Globe className="w-5 h-5 text-[var(--accent)]" />
            {tr.languageTitle}
          </div>
          <span className="text-[11px] font-bold text-[var(--text-muted)]">
            {LANGUAGE_OPTIONS.length} زبان رایج
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {LANGUAGE_OPTIONS.map((lang) => {
            const active = draft.language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => handleSelectLanguage(lang.id)}
                className={`px-2.5 py-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-0.5 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white border-transparent shadow-md'
                    : 'bg-white/80 text-[var(--text-primary)] border-black/10 hover:bg-white'
                }`}
              >
                <span className="text-base leading-none">{lang.flag}</span>
                <span className="text-xs font-extrabold">{lang.nativeName}</span>
                <span className={`text-[10px] ${active ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                  {lang.englishName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      </div>}
      {openPanel === 'font' && <div id="settings-font">      {/* Persian & Text Font Selector (with live sample previews) */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Type className="w-5 h-5 text-[var(--accent)]" />
            {tr.fontTitle}
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/8">
            {([
              ['sm', 'کوچک'],
              ['md', 'متوسط'],
              ['lg', 'بزرگ'],
            ] as [FontSizeId, string][]).map(([sz, label]) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setDraft((d) => ({ ...d, fontSize: sz }));
                  onLivePreview({ fontSize: sz });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  draft.fontSize === sz ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {FONT_OPTIONS.map((f) => {
            const active = draft.fontFamily === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectFont(f.id)}
                className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col gap-1 ${
                  active
                    ? 'bg-sky-50 border-[var(--accent)] ring-2 ring-[var(--accent)]/30 shadow-sm'
                    : 'bg-white/80 border-black/10 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[var(--text-primary)]">{f.label}</span>
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <span
                  className="text-base text-[var(--text-secondary)] leading-relaxed truncate"
                  style={{ fontFamily: f.fontCss }}
                >
                  {f.sample}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      </div>}
      {openPanel === 'menu' && <div id="settings-menu">      {/* 6 Glass Menu Styles Selector */}
      <div className="glass-dark rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Layers className="w-5 h-5 text-[var(--menu-glow)]" />
            {tr.menuStyleTitle}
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

                <div className="pt-1 pb-0.5 px-1" onClick={(e) => e.stopPropagation()}>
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

      </div>}
      {openPanel === 'theme' && <div id="settings-theme">      {/* 4 Theme Cards */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Palette className="w-5 h-5 text-[var(--accent)]" />
          {tr.themeTitle}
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

      </div>}
      {openPanel === 'general' && <div id="settings-general">      {/* Currency & App Name */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Coins className="w-5 h-5 text-[var(--accent)]" />
            {tr.currencyTitle}
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {([
              ['AFN', 'افغانی (AFN)'],
              ['USD', 'دالر (USD)'],
              ['IRT', 'تومان (IRT)'],
            ] as [CurrencyId, string][]).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, currency: code }))}
                className={`h-11 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  draft.currency === code
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'bg-white/75 text-[var(--text-primary)] border border-black/10 hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-black/8">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                نرخ ۱ دالر (چند افغانی)
              </label>
              <input
                type="number"
                min={1}
                step="any"
                dir="ltr"
                value={draft.exchangeRates?.afnPerUsd ?? 70}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    exchangeRates: {
                      afnPerUsd: Math.max(0.01, Number(e.target.value) || 70),
                      irtPerAfn: d.exchangeRates?.irtPerAfn ?? 1000,
                    },
                  }))
                }
                className="input-field w-full h-10 px-3 rounded-xl text-xs font-bold tabular-nums text-center"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                نرخ ۱ افغانی (چند تومان)
              </label>
              <input
                type="number"
                min={1}
                step="any"
                dir="ltr"
                value={draft.exchangeRates?.irtPerAfn ?? 1000}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    exchangeRates: {
                      afnPerUsd: d.exchangeRates?.afnPerUsd ?? 70,
                      irtPerAfn: Math.max(0.01, Number(e.target.value) || 1000),
                    },
                  }))
                }
                className="input-field w-full h-10 px-3 rounded-xl text-xs font-bold tabular-nums text-center"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                {tr.common.lowStockThresholdLabel}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                dir="ltr"
                value={draft.lowStockThreshold ?? 3}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    lowStockThreshold: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="input-field w-full h-10 px-3 rounded-xl text-xs font-bold tabular-nums text-center"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-black/8">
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
      </div>

      </div>}
      {/* Toggles: Date, Notifications, PIN */}
      <div className="glass-panel rounded-2xl p-5 space-y-3 divide-y divide-black/8">
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
            <Calendar className="w-5 h-5 text-[var(--accent)]" />
            تقویم و نمایش تاریخ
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

              </div>

      {openPanel === 'printer' && <div id="settings-printer">      {/* FULL PRINT PAGE & BLUETOOTH SETTINGS */}
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Printer className="w-5 h-5 text-[var(--accent)]" />
            {tr.printSettingsTitle}
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
              btConnectedName
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-black/8 text-[var(--text-muted)]'
            }`}
          >
            {btConnectedName ? `متصل: ${btConnectedName}` : 'بلوتوث مستقیم متصل نیست'}
          </span>
        </div>

        </div>}
      {/* Layout controls: paper size, width, darkness, font scale, alignment, margin */}
        <div className="space-y-3">
          <p className="text-xs font-extrabold text-[var(--accent)]">۱. نحوه چاپ و اندازه کاغذ</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {([
              ['thermal58', '۶ سانت حرارتی (58mm)'],
              ['thermal80', '۸ سانت حرارتی (80mm)'],
              ['a4', 'برگه استاندارد A4'],
            ] as [PaperSizeId, string][]).map(([sz, label]) => (
              <button
                key={sz}
                type="button"
                onClick={() =>
                  updatePrint({
                    paperSize: sz,
                    thermalWidthPx: sz === 'thermal80' ? 576 : 384,
                  })
                }
                className={`h-11 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  p.paperSize === sz
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'bg-white/75 text-[var(--text-primary)] border border-black/10 hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                اندازه متن چاپ
              </label>
              <select
                value={p.fontScale || 'md'}
                onChange={(e) =>
                  updatePrint({ fontScale: e.target.value as 'sm' | 'md' | 'lg' })
                }
                className="input-field w-full h-10 px-2 rounded-xl text-xs font-bold"
              >
                <option value="sm">کوچک (فشرده)</option>
                <option value="md">متوسط (استاندارد)</option>
                <option value="lg">بزرگ (درشت)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                چیدمان سطرها
              </label>
              <select
                value={p.align || 'right'}
                onChange={(e) => updatePrint({ align: e.target.value as PrintAlign })}
                className="input-field w-full h-10 px-2 rounded-xl text-xs font-bold"
              >
                <option value="right">دوطرفه (برچسب / مقدار)</option>
                <option value="center">وسط‌چین</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                تیرگی چاپگر
              </label>
              <select
                value={p.printDarkness}
                onChange={(e) =>
                  updatePrint({ printDarkness: e.target.value as 'normal' | 'dark' })
                }
                className="input-field w-full h-10 px-2 rounded-xl text-xs font-bold"
              >
                <option value="normal">معمولی</option>
                <option value="dark">پررنگ</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                حاشیه (میلی‌متر)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={p.marginMm ?? 2}
                onChange={(e) =>
                  updatePrint({ marginMm: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })
                }
                className="input-field w-full h-10 px-2 rounded-xl text-xs font-bold text-center tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                روش اتصال چاپگر بلوتوث
              </label>
              <select
                value={p.bluetoothMethod || 'auto'}
                onChange={(e) =>
                  updatePrint({ bluetoothMethod: e.target.value as BluetoothPrintMethod })
                }
                className="input-field w-full h-10 px-3 rounded-xl text-xs font-bold"
              >
                <option value="auto">خودکار (چاپ مستقیم APK → RawBT → Web Bluetooth)</option>
                <option value="native">اتصال مستقیم درون‌برنامه‌ای بلوتوث (بدون نیاز به RawBT)</option>
                <option value="rawbt">اپ چاپگر بلوتوث RawBT (مخصوص اندروید)</option>
                <option value="web">بلوتوث مستقیم مرورگر (Web Bluetooth)</option>
              </select>
            </div>

            {/* Direct Paired Bluetooth Printer Picker */}
            <div className="rounded-xl bg-sky-50/90 border border-sky-200 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-sky-950">
                    انتخاب مدل چاپگر حرارتی بلوتوث
                  </p>
                  <p className="text-[11px] text-sky-800">
                    پرینتر فعلی:{' '}
                    <strong>{p.bluetoothPrinterName || 'انتخاب نشده'}</strong>
                    {p.bluetoothPrinterAddress ? ` (${p.bluetoothPrinterAddress})` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={btBusy}
                  onClick={handleScanNativePaired}
                  className="btn-primary h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Bluetooth className="w-4 h-4" />
                  لیست پرینترهای جفت‌شده گوشی
                </button>
              </div>

              {pairedDevices.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pairedDevices.map((dev) => {
                    const selected = p.bluetoothPrinterAddress === dev.address;
                    return (
                      <button
                        key={dev.address}
                        type="button"
                        onClick={() => handleSelectPairedPrinter(dev)}
                        className={`px-3 py-2 rounded-xl border text-right text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-white text-slate-900 border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate">{dev.name || 'Printer'}</p>
                          <p className={`text-[10px] tabular-nums ${selected ? 'text-white/85' : 'text-slate-500'}`} dir="ltr">
                            {dev.address}
                          </p>
                        </div>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {scanDone && pairedDevices.length === 0 && (
                <p className="text-[11px] font-semibold text-amber-900">
                  اگر پرینتر در لیست نیست، آن را یک‌بار در تنظیمات بلوتوث گوشی Pair کنید و دوباره دکمه بالا را بزنید.
                </p>
              )}

              <div className="space-y-1.5">
                <p className="text-[10px] font-bold text-slate-600">
                  یا نام/مدل چاپگر خود را انتخاب یا تایپ کنید:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['POS-58', 'MTP-II', 'PT-210', 'Xprinter', 'InnerPrinter', 'GOOJPRT'].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updatePrint({ bluetoothPrinterName: preset })}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          p.bluetoothPrinterName === preset
                            ? 'bg-sky-700 text-white border-sky-800'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {preset}
                      </button>
                    )
                  )}
                </div>
                <input
                  type="text"
                  value={p.bluetoothPrinterName || ''}
                  onChange={(e) => updatePrint({ bluetoothPrinterName: e.target.value })}
                  placeholder="نام یا مدل پرینتر (مثال: POS-58 یا MTP-II)"
                  className="input-field w-full h-9 px-3 rounded-xl text-xs bg-white"
                />
              </div>

              {p.bluetoothPrinterAddress && (
                <button
                  type="button"
                  disabled={btBusy}
                  onClick={handleTestNativeBtPrint}
                  className="btn-success w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Printer className="w-4 h-4" />
                  تست چاپ مستقیم بلوتوث ({p.bluetoothPrinterName || 'چاپگر'})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Custom Texts: What to write on receipt */}
        <div className="space-y-2.5 pt-3 border-t border-black/8">
          <p className="text-xs font-extrabold text-[var(--accent)]">
            ۲. متن‌های دلخواه روی برگ چاپ (خالی = مقدار پیش‌فرض برنامه)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={p.headerTitle || ''}
              onChange={(e) => updatePrint({ headerTitle: e.target.value })}
              placeholder={`عنوان سربرگ (پیش‌فرض: ${draft.appName})`}
              className="input-field w-full h-10 px-3 rounded-xl text-xs"
            />
            <input
              type="text"
              value={p.headerSubtitle || ''}
              onChange={(e) => updatePrint({ headerSubtitle: e.target.value })}
              placeholder={`زیرعنوان (پیش‌فرض: ${draft.subtitle})`}
              className="input-field w-full h-10 px-3 rounded-xl text-xs"
            />
            <input
              type="text"
              dir="ltr"
              value={p.headerPhone || ''}
              onChange={(e) => updatePrint({ headerPhone: e.target.value })}
              placeholder={`شماره تماس فروشگاه (${state.profile.phone})`}
              className="input-field w-full h-10 px-3 rounded-xl text-xs text-left tabular-nums"
            />
            <input
              type="text"
              dir="ltr"
              value={p.headerWhatsapp || ''}
              onChange={(e) => updatePrint({ headerWhatsapp: e.target.value })}
              placeholder={`واتساپ فروشگاه (${state.profile.whatsapp || 'ندارد'})`}
              className="input-field w-full h-10 px-3 rounded-xl text-xs text-left tabular-nums"
            />
          </div>
          <input
            type="text"
            value={p.customAddress || ''}
            onChange={(e) => updatePrint({ customAddress: e.target.value })}
            placeholder={`آدرس روی رسید (پیش‌فرض: ${state.profile.shopAddress})`}
            className="input-field w-full h-10 px-3 rounded-xl text-xs"
          />
          <input
            type="text"
            value={p.footerNote}
            onChange={(e) => updatePrint({ footerNote: e.target.value })}
            placeholder="متن پیام پایانی پایین فاکتور..."
            className="input-field w-full h-10 px-3 rounded-xl text-xs"
          />
        </div>

        {/* Toggles: What fields appear on the printed receipt */}
        <div className="space-y-2.5 pt-3 border-t border-black/8">
          <p className="text-xs font-extrabold text-[var(--accent)]">
            ۳. کدام موارد روی رسید نوشته شوند؟
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <ToggleRow
              label="عنوان فروشگاه"
              checked={p.showHeaderTitle !== false}
              onChange={() => updatePrint({ showHeaderTitle: p.showHeaderTitle === false })}
            />
            <ToggleRow
              label="زیرعنوان"
              checked={p.showHeaderSubtitle !== false}
              onChange={() => updatePrint({ showHeaderSubtitle: p.showHeaderSubtitle === false })}
            />
            <ToggleRow
              label="تلفن فروشگاه"
              checked={p.showShopPhone !== false}
              onChange={() => updatePrint({ showShopPhone: p.showShopPhone === false })}
            />
            <ToggleRow
              label="شماره واتساپ"
              checked={p.showWhatsapp !== false}
              onChange={() => updatePrint({ showWhatsapp: p.showWhatsapp === false })}
            />
            <ToggleRow
              label="شماره رسید"
              checked={p.showReceiptId !== false}
              onChange={() => updatePrint({ showReceiptId: p.showReceiptId === false })}
            />
            <ToggleRow
              label="تاریخ"
              checked={p.showDate !== false}
              onChange={() => updatePrint({ showDate: p.showDate === false })}
            />
            <ToggleRow
              label="شماره مشتری"
              checked={p.showCustomerPhone !== false}
              onChange={() => updatePrint({ showCustomerPhone: p.showCustomerPhone === false })}
            />
            <ToggleRow
              label="پلاک موتر"
              checked={p.showPlateNumber !== false}
              onChange={() => updatePrint({ showPlateNumber: p.showPlateNumber === false })}
            />
            <ToggleRow
              label="شرح کالا"
              checked={p.showItemsSummary !== false}
              onChange={() => updatePrint({ showItemsSummary: p.showItemsSummary === false })}
            />
            <ToggleRow
              label="بابت / دلیل"
              checked={p.showReason !== false}
              onChange={() => updatePrint({ showReason: p.showReason === false })}
            />
            <ToggleRow
              label="جمع کل فاکتور"
              checked={p.showTotalAmount !== false}
              onChange={() => updatePrint({ showTotalAmount: p.showTotalAmount === false })}
            />
            <ToggleRow
              label="مانده حساب"
              checked={p.showRemaining !== false}
              onChange={() => updatePrint({ showRemaining: p.showRemaining === false })}
            />
            <ToggleRow
              label="آدرس پایین رسید"
              checked={p.showShopAddress}
              onChange={() => updatePrint({ showShopAddress: !p.showShopAddress })}
            />
            <ToggleRow
              label="پیام پایانی"
              checked={p.showFooterNote}
              onChange={() => updatePrint({ showFooterNote: !p.showFooterNote })}
            />
            <ToggleRow
              label="مهر و امضا (A4)"
              checked={p.showSignatures !== false}
              onChange={() => updatePrint({ showSignatures: p.showSignatures === false })}
            />
          </div>
        </div>

        {/* LIVE MINI RECEIPT PREVIEW */}
        <div className="pt-3 border-t border-black/8 space-y-2">
          <p className="text-xs font-extrabold text-[var(--accent)]">
            ۴. پیش‌نمایش زنده برگ چاپ ({p.paperSize === 'a4' ? 'A4' : p.paperSize === 'thermal80' ? '8cm' : '6cm'})
          </p>
          <div className="rounded-2xl bg-slate-200/90 p-4 flex justify-center">
            <div
              className={`bg-white text-slate-900 rounded-lg shadow-md border border-slate-300 space-y-1.5 leading-snug ${
                p.paperSize === 'a4' ? 'w-full max-w-md p-5' : p.paperSize === 'thermal80' ? 'w-72 p-4' : 'w-56 p-3'
              } ${p.fontScale === 'sm' ? 'text-[10px]' : p.fontScale === 'lg' ? 'text-[13px]' : 'text-[11px]'}`}
              style={{ fontFamily: activeFontCss }}
              dir="rtl"
            >
              <div className="text-center space-y-0.5">
                {p.showHeaderTitle !== false && (
                  <p className="font-extrabold text-[1.25em]">{previewTitle}</p>
                )}
                {p.showHeaderSubtitle !== false && previewSub && (
                  <p className="text-slate-600">{previewSub}</p>
                )}
                {p.showShopPhone !== false && previewPhone && (
                  <p className="tabular-nums text-slate-700">تماس: {previewPhone}</p>
                )}
                {p.showWhatsapp !== false && previewWhatsapp && (
                  <p className="tabular-nums text-slate-700">واتساپ: {previewWhatsapp}</p>
                )}
              </div>
              <hr className="border-dashed border-slate-500 my-1.5" />
              <p className="text-center font-extrabold">فاکتور فروش لاستیک</p>
              {p.showReceiptId !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>شماره:</span>
                  <strong className="tabular-nums">RCP-1042</strong>
                </div>
              )}
              {p.showDate !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>تاریخ:</span>
                  <strong className="tabular-nums">{formatDate(getTodayISO(), draft.dateSystem)}</strong>
                </div>
              )}
              <hr className="border-dashed border-slate-500 my-1.5" />
              <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                <span>مشتری:</span>
                <strong>احمد محمدی</strong>
              </div>
              {p.showCustomerPhone !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>تماس:</span>
                  <span className="tabular-nums">0789123456</span>
                </div>
              )}
              {p.showPlateNumber !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>پلاک:</span>
                  <span className="tabular-nums">KBL-1234</span>
                </div>
              )}
              {p.showItemsSummary !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>کالا:</span>
                  <strong>2 جفت Sicuro</strong>
                </div>
              )}
              {p.showReason !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>بابت:</span>
                  <span>فروش نقدی/نسیه</span>
                </div>
              )}
              <hr className="border-dashed border-slate-500 my-1.5" />
              {p.showTotalAmount !== false && (
                <div className={previewCenter ? 'text-center' : 'flex justify-between'}>
                  <span>جمع کل:</span>
                  <strong className="tabular-nums">{formatMoney(63000, draft.currency)}</strong>
                </div>
              )}
              <div className={previewCenter ? 'text-center font-extrabold' : 'flex justify-between font-extrabold'}>
                <span>دریافتی:</span>
                <strong className="tabular-nums">{formatMoney(50000, draft.currency)}</strong>
              </div>
              {p.showRemaining !== false && (
                <div className={previewCenter ? 'text-center text-rose-700 font-bold' : 'flex justify-between text-rose-700 font-bold'}>
                  <span>مانده:</span>
                  <strong className="tabular-nums">{formatMoney(13000, draft.currency)}</strong>
                </div>
              )}
              {p.paperSize === 'a4' && p.showSignatures !== false && (
                <div className="grid grid-cols-2 gap-4 pt-5 text-center text-[0.85em] text-slate-500">
                  <div className="border-t border-slate-400 pt-1">امضای فروشنده</div>
                  <div className="border-t border-slate-400 pt-1">امضای مشتری</div>
                </div>
              )}
              <hr className="border-dashed border-slate-500 my-1.5" />
              <div className="text-center text-slate-600 text-[0.88em]">
                {p.showShopAddress && previewAddress && <p>{previewAddress}</p>}
                {p.showFooterNote && p.footerNote && (
                  <p className="font-bold text-slate-800 mt-0.5">{p.footerNote}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Printer Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleTestRawBt}
            className="btn-success h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            تست چاپ بلوتوث موبایل (RawBT)
          </button>

          <button
            type="button"
            onClick={handleTestBrowserThermal}
            className="h-11 px-3 rounded-xl bg-black/8 hover:bg-black/14 text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            پیش‌نمایش / تست چاپ فعلی
          </button>

          {!btConnectedName ? (
            <button
              type="button"
              disabled={btBusy}
              onClick={handleConnectBt}
              className="btn-primary h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Bluetooth className="w-4 h-4" />
              {btBusy ? 'در حال جستجو...' : 'اتصال مستقیم Web Bluetooth'}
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
            className="h-11 px-3 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            تست چاپ Web Bluetooth
          </button>
        </div>

        {(isCapacitorNative() || !isBluetoothSupported()) && (
          <p className="text-[11px] text-amber-900 bg-amber-100/95 border border-amber-300 rounded-xl px-3 py-2.5 leading-relaxed">
            <strong>راهنمای چاپ بلوتوثی در گوشی اندروید (APK):</strong> اپ رایگان <strong>RawBT Print Service</strong> را از گوگل‌پلی نصب کنید و چاپگر حرارتی ۶ سانتی را داخل آن جفت (Pair) نمایید. سپس دکمه سبز <strong>«تست چاپ بلوتوث موبایل (RawBT)»</strong> را بزنید تا رسید فارسی به‌صورت کاملاً متصل و شفاف چاپ شود.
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
        {tr.saveSettings}
      </button>
    </form>
  );
}
