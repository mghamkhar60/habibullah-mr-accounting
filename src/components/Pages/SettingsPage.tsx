import { useEffect, useState } from 'react';
import { AppSettings, AppState, LanguageId, ThemeId, MenuStyleId, FontFamilyId, FontSizeId } from '../../types';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import { listNativePairedPrinters, printTestReceiptNativeBluetooth, NativeBluetoothDevice } from '../../utils/bluetoothPrinter';
import { isCapacitorNative } from '../../utils/nativeBridge';

interface SettingsPageProps {
  state: AppState;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onLivePreview: (partial: Partial<AppSettings>) => void;
  onNotify: (msg: string) => void;
}

type SectionId = 'language' | 'theme' | 'currency' | 'date' | 'font' | 'menu' | 'printer' | 'receipt' | 'security' | 'backup' | 'general';

const THEMES: { id: ThemeId; label: string; colors: string[] }[] = [
  { id: 'teal', label: 'فیروزه‌ای', colors: ['#05161A', '#072E33', '#0C7075', '#0F969C', '#6DA5C0', '#294D61'] },
  { id: 'green', label: 'سبز زمردی', colors: ['#051F20', '#0B2B26', '#163832', '#235347', '#8EB69B', '#DAF1DE'] },
  { id: 'purple', label: 'بنفش', colors: ['#0B0720', '#25134D', '#6A2FC8', '#9D71E8', '#D1B8FF', '#F2E9FF'] },
  { id: 'red', label: 'یاقوتی', colors: ['#800021', '#881144', '#243A66', '#C24366', '#FF69B4', '#FFE4D8'] },
  { id: 'gold', label: 'طلایی', colors: ['#211707', '#49300A', '#916313', '#D49B27', '#F0D58A', '#FFF4D6'] },
  { id: 'blue', label: 'آبی اقیانوسی', colors: ['#061629', '#0B2D4D', '#145A86', '#2188B8', '#83C5E8', '#E2F4FF'] },
  { id: 'rose', label: 'رزگلد', colors: ['#29151D', '#512A38', '#92506A', '#C77D93', '#E8B6C3', '#FFF0F2'] },
  { id: 'graphite', label: 'گرافیتی', colors: ['#101418', '#202830', '#35424D', '#61717E', '#B6C0C8', '#F0F3F5'] },
];
const MENU_STYLES: { id: MenuStyleId; label: string; detail: string }[] = [
  { id: 'liquid-glass', label: 'شیشه‌ای مایع', detail: 'شفاف و نرم' },
  { id: 'neon-lens', label: 'لنز نئونی', detail: 'درخشش رنگی' },
  { id: 'bounce', label: 'شناور و جهشی', detail: 'حرکت نرم' },
  { id: 'neon-wave', label: 'موج نئونی', detail: 'خطوط نورانی' },
  { id: 'spotlight', label: 'نورافکن', detail: 'تمرکز روی گزینه فعال' },
  { id: 'floating-button', label: 'دکمه شناور', detail: 'نمای فشرده' },
];
const FONTS: { id: FontFamilyId; label: string }[] = [
  { id: 'vazirmatn', label: 'وزیرمتن' }, { id: 'thuluth', label: 'ثلث' },
  { id: 'naskh', label: 'نسخ' }, { id: 'nastaliq', label: 'نستعلیق' },
  { id: 'nazanin', label: 'نازنین' }, { id: 'titr', label: 'تیتر' },
  { id: 'tahoma', label: 'Tahoma' }, { id: 'system', label: 'فونت پیش‌فرض دستگاه' },
];

const card = 'glass-panel rounded-2xl p-4 sm:p-5 space-y-4';
const label = 'block text-sm font-bold text-[var(--text-primary)] mb-1.5';
const input = 'w-full rounded-xl border border-white/15 bg-black/10 px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-teal-400';

export function SettingsPage({ state, settings, onSave, onLivePreview, onNotify }: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [active, setActive] = useState<SectionId | null>(null);
  const [printers, setPrinters] = useState<NativeBluetoothDevice[]>([]);
  const [printerBusy, setPrinterBusy] = useState(false);
  const [printerMessage, setPrinterMessage] = useState('');
  useEffect(() => setDraft(settings), [settings]);

  const change = (partial: Partial<AppSettings>) => {
    const next = { ...draft, ...partial };
    setDraft(next);
    onLivePreview(partial);
  };
  const changePrint = (partial: Partial<AppSettings['print']>) => change({ print: { ...draft.print, ...partial } });
  const save = () => { onSave(draft); onNotify('تمام تنظیمات برنامه ذخیره شد.'); };
  const sections: { id: SectionId; icon: string; title: string; desc: string }[] = [
    { id: 'language', icon: '🌐', title: 'زبان برنامه', desc: 'زبان و جهت نمایش برنامه' },
    { id: 'theme', icon: '🎨', title: 'تم و رنگ برنامه', desc: 'رنگ‌بندی و ظاهر برنامه' },
    { id: 'currency', icon: '💱', title: 'واحد پولی', desc: 'واحد نمایش مبلغ‌ها و ارز حسابداری' },
    { id: 'date', icon: '📅', title: 'تاریخ و تقویم', desc: 'شمسی یا میلادی' },
    { id: 'font', icon: '🔤', title: 'فونت و اندازه نوشته', desc: 'نوع و اندازه قلم' },
    { id: 'menu', icon: '🧭', title: 'طریقه نمایش دکمه‌های برنامه', desc: 'سبک منو و دکمه‌ها' },
    { id: 'printer', icon: '🖨️', title: 'تنظیمات چاپگر', desc: 'کاغذ، بلوتوث و کیفیت چاپ' },
    { id: 'receipt', icon: '🧾', title: 'تنظیمات رسید و چاپ', desc: 'عنوان، اطلاعات و موارد قابل چاپ' },
    { id: 'security', icon: '🔐', title: 'امنیت و قفل برنامه', desc: 'فعال‌سازی رمز ورود' },
    { id: 'backup', icon: '☁️', title: 'پشتیبان‌گیری و هشدارها', desc: 'فاصله پشتیبان و اعلان‌ها' },
    { id: 'general', icon: '⚙️', title: 'تنظیمات عمومی', desc: 'نام برنامه و هشدار موجودی' },
  ];
  const toggle = (key: keyof AppSettings['print'], value: boolean) => changePrint({ [key]: value } as Partial<AppSettings['print']>);

  return <div className="mx-auto max-w-4xl space-y-5 pb-8" dir="rtl">
    <header className="glass-panel rounded-3xl p-5">
      <h2 className="text-xl font-black text-[var(--text-primary)]">تنظیمات کامل برنامه</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">هر بخش را جداگانه باز کنید، تغییر دهید و در پایان ذخیره کنید.</p>
    </header>

    {!active ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {sections.map((item) => <button key={item.id} type="button" onClick={() => setActive(item.id)} className="glass-panel rounded-2xl p-4 text-right border border-white/10 hover:border-teal-400/60 transition flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-500/10 text-xl">{item.icon}</span>
        <span className="min-w-0 flex-1"><strong className="block text-sm text-[var(--text-primary)]">{item.title}</strong><small className="mt-1 block text-xs text-[var(--text-muted)]">{item.desc}</small></span>
        <span className="text-[var(--text-muted)]">‹</span>
      </button>)}
    </div> : <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <div><h3 className="text-lg font-black text-[var(--text-primary)]">{sections.find(s => s.id === active)?.icon} {sections.find(s => s.id === active)?.title}</h3><p className="text-xs text-[var(--text-muted)] mt-1">تغییرات را انجام دهید و سپس ذخیره کنید.</p></div>
        <button type="button" onClick={() => setActive(null)} className="rounded-xl border border-white/15 px-4 py-2 text-sm font-bold text-[var(--text-primary)]">بازگشت</button>
      </div>

      {active === 'language' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {LANGUAGE_OPTIONS.map(item => <button key={item.id} type="button" onClick={() => change({ language: item.id as LanguageId })} className={`rounded-xl border p-3 text-right text-sm font-bold ${draft.language === item.id ? 'border-teal-400 bg-teal-500/15' : 'border-white/10 bg-black/5'} text-[var(--text-primary)]`}>
          {item.flag} {item.nativeName}<small className="block text-xs opacity-60" dir="ltr">{item.englishName}</small>
        </button>)}
      </div>}

      {active === 'theme' && <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {THEMES.map(t => <button key={t.id} type="button" onClick={() => change({ theme: t.id })} className={`rounded-2xl border p-3 text-sm font-bold text-[var(--text-primary)] ${draft.theme === t.id ? 'border-teal-400 ring-2 ring-teal-500/30' : 'border-white/10'}`}>
          <span className="mb-3 grid h-16 grid-cols-3 grid-rows-2 overflow-hidden rounded-xl">{t.colors.map((color, index) => <span key={`${t.id}-${index}`} style={{ background: color }} title={color} />)}</span>{t.label}{draft.theme === t.id ? ' ✓' : ''}
        </button>)}
      </div>}

      {active === 'currency' && <div className="space-y-3">
        <div className="rounded-xl border border-teal-400/40 bg-teal-500/10 p-4"><strong className="text-[var(--text-primary)]">افغانی (AFN)</strong><p className="mt-1 text-xs text-[var(--text-muted)]">واحد پولی حسابداری این نسخه افغانی است. این گزینه برای جلوگیری از تبدیل ناخواسته ارزها قفل شده است.</p></div>
        <label className={label}>نمایش واحد پول</label><input className={input} value="افغانی (AFN)" readOnly />
      </div>}

      {active === 'date' && <div className="grid grid-cols-2 gap-3">
        {([{id:'shamsi',name:'هجری شمسی'},{id:'miladi',name:'میلادی'}] as const).map(x => <button key={x.id} onClick={() => change({ dateSystem:x.id })} className={`rounded-xl border p-4 font-bold text-sm ${draft.dateSystem===x.id?'border-teal-400 bg-teal-500/10':'border-white/10'} text-[var(--text-primary)]`}>{x.name}{draft.dateSystem===x.id?' ✓':''}</button>)}
      </div>}

      {active === 'font' && <div className="space-y-4">
        <div><label className={label}>نوع فونت</label><select className={input} value={draft.fontFamily} onChange={e => change({fontFamily:e.target.value as FontFamilyId})}>{FONTS.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></div>
        <div><label className={label}>اندازه نوشته</label><div className="grid grid-cols-3 gap-2">{([{id:'sm',name:'کوچک'},{id:'md',name:'معمولی'},{id:'lg',name:'بزرگ'}] as const).map(x=><button key={x.id} onClick={()=>change({fontSize:x.id as FontSizeId})} className={`rounded-xl border p-3 text-sm font-bold ${draft.fontSize===x.id?'border-teal-400 bg-teal-500/10':'border-white/10'} text-[var(--text-primary)]`}>{x.name}</button>)}</div></div>
      </div>}

      {active === 'menu' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {MENU_STYLES.map(m=><button key={m.id} onClick={()=>change({menuStyle:m.id})} className={`rounded-xl border p-4 text-right ${draft.menuStyle===m.id?'border-teal-400 bg-teal-500/10':'border-white/10'}`}><strong className="block text-sm text-[var(--text-primary)]">{m.label}{draft.menuStyle===m.id?' ✓':''}</strong><small className="text-xs text-[var(--text-muted)]">{m.detail}</small></button>)}
      </div>}

      {active === 'printer' && <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className={label}>اندازه کاغذ</label><select className={input} value={draft.print.paperSize} onChange={e=>changePrint({paperSize:e.target.value as AppSettings['print']['paperSize'],thermalWidthPx:e.target.value==='thermal80'?576:384})}><option value="thermal58">حرارتی ۵۸ میلی‌متر</option><option value="thermal80">حرارتی ۸۰ میلی‌متر</option><option value="a4">A4</option></select></div>
          <div><label className={label}>روش چاپ بلوتوث</label><select className={input} value={draft.print.bluetoothMethod} onChange={e=>changePrint({bluetoothMethod:e.target.value as AppSettings['print']['bluetoothMethod']})}><option value="auto">خودکار</option><option value="native">بلوتوث داخلی اندروید</option><option value="rawbt">برنامه RawBT</option><option value="web">چاپگر مرورگر / Web Bluetooth</option></select></div>
          <div><label className={label}>نام چاپگر انتخاب‌شده</label><input className={input} value={draft.print.bluetoothPrinterName} onChange={e=>changePrint({bluetoothPrinterName:e.target.value})} placeholder="نام چاپگر" /></div>
          <div><label className={label}>آدرس بلوتوث</label><input className={input} value={draft.print.bluetoothPrinterAddress || ''} onChange={e=>changePrint({bluetoothPrinterAddress:e.target.value})} placeholder="از فهرست انتخاب کنید" /></div>
          <div><label className={label}>عرض چاپ حرارتی</label><select className={input} value={draft.print.thermalWidthPx} onChange={e=>changePrint({thermalWidthPx:Number(e.target.value) as 384|576})}><option value={384}>۳۸۴ پیکسل، ۵۸ میلی‌متر</option><option value={576}>۵۷۶ پیکسل، ۸۰ میلی‌متر</option></select></div>
          <div><label className={label}>تیرگی چاپ</label><select className={input} value={draft.print.printDarkness} onChange={e=>changePrint({printDarkness:e.target.value as 'normal'|'dark'})}><option value="normal">معمولی</option><option value="dark">پررنگ</option></select></div>
          <div><label className={label}>اندازه نوشته رسید</label><select className={input} value={draft.print.fontScale} onChange={e=>changePrint({fontScale:e.target.value as 'sm'|'md'|'lg'})}><option value="sm">کوچک</option><option value="md">معمولی</option><option value="lg">بزرگ</option></select></div>
          <div><label className={label}>تراز چاپ</label><select className={input} value={draft.print.align} onChange={e=>changePrint({align:e.target.value as 'right'|'center'})}><option value="right">راست‌چین</option><option value="center">وسط‌چین</option></select></div>
          <div><label className={label}>حاشیه کاغذ (میلی‌متر)</label><input className={input} type="number" min="0" max="20" value={draft.print.marginMm} onChange={e=>changePrint({marginMm:Math.max(0,Number(e.target.value))})}/></div>
          <div><label className={label}>تعداد نسخه چاپ</label><input className={input} type="number" min="1" max="5" value={draft.print.copies} onChange={e=>changePrint({copies:Math.max(1,Math.min(5,Number(e.target.value)))})}/></div>
        </div>
        <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-soft)] p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><strong className="text-sm text-[var(--text-primary)]">چاپگرهای جفت‌شده گوشی</strong><p className="text-xs text-[var(--text-muted)] mt-1">چاپگر را یک‌بار از تنظیمات بلوتوث اندروید Pair کنید، سپس اینجا انتخاب کنید.</p></div>
            <button type="button" disabled={printerBusy} onClick={async()=>{setPrinterBusy(true);setPrinterMessage('');try{const found=await listNativePairedPrinters();setPrinters(found);setPrinterMessage(found.length? 'چاپگرهای جفت‌شده پیدا شدند.':'چاپگر جفت‌شده‌ای پیدا نشد؛ ابتدا از تنظیمات بلوتوث گوشی Pair کنید.');}catch(err){setPrinterMessage(err instanceof Error?err.message:'خواندن فهرست بلوتوث ناموفق بود.');}finally{setPrinterBusy(false);}}} className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50">{printerBusy?'در حال جستجو...':'🔍 جستجوی چاپگرهای جفت‌شده'}</button>
          </div>
          {!isCapacitorNative() && <p className="text-xs text-amber-700">فهرست چاپگرهای جفت‌شده فقط در APK اندروید قابل خواندن است. نسخه وب می‌تواند از چاپ مرورگر یا Web Bluetooth پشتیبانی کند.</p>}
          {printers.map(device=><button key={device.address} type="button" onClick={()=>{changePrint({bluetoothPrinterName:device.name,bluetoothPrinterAddress:device.address,bluetoothMethod:'native'});setPrinterMessage('چاپگر انتخاب شد؛ برای نگهداری انتخاب، ذخیره تنظیمات را بزنید.');}} className={`w-full rounded-xl border p-3 text-right text-sm ${draft.print.bluetoothPrinterAddress===device.address?'border-emerald-500 bg-emerald-500/10':'border-white/15 bg-black/5'}`}><strong className="block text-[var(--text-primary)]">{device.name}</strong><small className="text-[var(--text-muted)]" dir="ltr">{device.address}</small></button>)}
          {printerMessage && <p className="text-xs font-bold text-[var(--text-primary)]">{printerMessage}</p>}
          <button type="button" disabled={printerBusy || !draft.print.bluetoothPrinterAddress || !isCapacitorNative()} onClick={async()=>{setPrinterBusy(true);setPrinterMessage('در حال ارسال چاپ آزمایشی...');try{await printTestReceiptNativeBluetooth(state,draft.print.bluetoothPrinterAddress);setPrinterMessage('دستور چاپ آزمایشی ارسال شد. کاغذ چاپگر را بررسی کنید.');}catch(err){setPrinterMessage(err instanceof Error?err.message:'چاپ آزمایشی ناموفق بود.');}finally{setPrinterBusy(false);}}} className="rounded-xl border border-emerald-500/50 px-4 py-2 text-xs font-extrabold text-[var(--text-primary)] disabled:opacity-40">چاپ آزمایشی</button>
        </div>
      </div>}

      {active === 'receipt' && <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {([{k:'headerTitle',l:'عنوان بالای رسید'},{k:'headerSubtitle',l:'زیرعنوان رسید'},{k:'headerPhone',l:'شماره تماس دکان'},{k:'headerWhatsapp',l:'شماره واتساپ'},{k:'customAddress',l:'آدرس چاپی دکان'},{k:'footerNote',l:'متن پایین رسید'}] as const).map(x=><div key={x.k}><label className={label}>{x.l}</label><input className={input} value={draft.print[x.k]} onChange={e=>changePrint({[x.k]:e.target.value})}/></div>)}
        </div>
        <h4 className="font-extrabold text-sm text-[var(--text-primary)]">مواردی که روی رسید چاپ شود</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {([{k:'showHeaderTitle',l:'عنوان رسید'},{k:'showHeaderSubtitle',l:'زیرعنوان'},{k:'showShopPhone',l:'شماره تماس دکان'},{k:'showWhatsapp',l:'شماره واتساپ'},{k:'showShopAddress',l:'آدرس دکان'},{k:'showReceiptId',l:'شماره رسید'},{k:'showDate',l:'تاریخ'},{k:'showCustomerPhone',l:'شماره مشتری'},{k:'showPlateNumber',l:'شماره پلیت'},{k:'showItemsSummary',l:'جزئیات اجناس'},{k:'showReason',l:'شرح معامله'},{k:'showTotalAmount',l:'مبلغ کل'},{k:'showRemaining',l:'مانده حساب'},{k:'showSignatures',l:'جای امضاها'},{k:'showFooterNote',l:'متن پایین رسید'}] as const).map(x=><label key={x.k} className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-sm text-[var(--text-primary)]"><input type="checkbox" checked={draft.print[x.k]} onChange={e=>toggle(x.k,e.target.checked)}/>{x.l}</label>)}
        </div>
      </div>}

      {active === 'security' && <div className="space-y-3">
        <label className="flex items-center gap-3 rounded-xl border border-white/10 p-3 text-sm font-bold text-[var(--text-primary)]"><input type="checkbox" checked={draft.pinEnabled} onChange={e=>change({pinEnabled:e.target.checked})}/> فعال‌سازی قفل برنامه با رمز</label>
        <div><label className={label}>رمز ورود (PIN)</label><input className={input} type="password" inputMode="numeric" maxLength={8} value={draft.pinCode} onChange={e=>change({pinCode:e.target.value.replace(/[^0-9]/g,'').slice(0,8)})} placeholder="رمز عددی" /></div>
        <p className="text-xs text-[var(--text-muted)]">برای فعال‌سازی قفل، رمز عددی تعیین کنید. رمز را فراموش نکنید.</p>
      </div>}

      {active === 'backup' && <div className="space-y-3">
        <div><label className={label}>فاصله پشتیبان‌گیری خودکار (ساعت)</label><select className={input} value={draft.backupIntervalHours ?? 6} onChange={e=>change({backupIntervalHours:Number(e.target.value)})}><option value={1}>هر ۱ ساعت</option><option value={3}>هر ۳ ساعت</option><option value={6}>هر ۶ ساعت</option><option value={12}>هر ۱۲ ساعت</option><option value={24}>هر ۲۴ ساعت</option></select></div>
        <label className="flex items-center gap-3 rounded-xl border border-white/10 p-3 text-sm font-bold text-[var(--text-primary)]"><input type="checkbox" checked={draft.notificationsEnabled} onChange={e=>change({notificationsEnabled:e.target.checked})}/> فعال‌سازی اعلان‌ها و هشدارها</label>
        <p className="text-xs text-[var(--text-muted)]">این گزینه زمان‌بندی پشتیبان و اعلان‌های داخل برنامه را تنظیم می‌کند؛ پشتیبان‌گیری ابری به اتصال حساب و اینترنت نیاز دارد.</p>
      </div>}

      {active === 'general' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className={label}>نام برنامه</label><input className={input} value={draft.appName} onChange={e=>change({appName:e.target.value})}/></div>
        <div><label className={label}>عنوان دکان</label><input className={input} value={draft.subtitle} onChange={e=>change({subtitle:e.target.value})}/></div>
        <div><label className={label}>هشدار کمبود موجودی (جفت)</label><input className={input} type="number" min="0" value={draft.lowStockThreshold ?? 3} onChange={e=>change({lowStockThreshold:Math.max(0,Number(e.target.value))})}/></div>
      </div>}
    </section>}

    <button type="button" onClick={save} className="w-full rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-500 px-5 py-4 font-black text-[#03272a] shadow-lg">💾 ذخیره تمام تنظیمات</button>
  </div>;
}
