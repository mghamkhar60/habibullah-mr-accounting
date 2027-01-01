import { ChangeEvent, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  ClipboardPaste,
  Copy,
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  History,
  RotateCcw,
  Share2,
  UserPlus,
} from 'lucide-react';
import { AppState, PageId } from '../../types';
import {
  copyToClipboard,
  downloadBlob,
  exportCSV,
  exportExcel,
  exportJSONBackup,
  ExportResult,
  formatMoney,
  shareTextOrFile,
} from '../../utils/format';
import { collectAllContacts, saveAllContactsToPhone } from '../../utils/contacts';
import { printFullSystemPDF } from '../../utils/printReport';
import { Modal } from '../Modal';

interface BackupPageProps {
  state: AppState;
  onRestoreState: (next: AppState) => void;
  onResetDemo: () => void;
  onNavigate: (page: PageId) => void;
  onNotify: (msg: string) => void;
}

interface ExportDialogState {
  title: string;
  subtitle: string;
  content: string;
  filename: string;
  mime: string;
  allowCopy: boolean;
}

export function BackupPage({
  state,
  onRestoreState,
  onResetDemo,
  onNotify,
}: BackupPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [lastStatus, setLastStatus] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [exportDialog, setExportDialog] = useState<ExportDialogState | null>(null);
  const [showPasteRestore, setShowPasteRestore] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState('');

  const contactCount = collectAllContacts(state).length;

  const openExportDialog = (
    title: string,
    result: ExportResult,
    subtitle: string,
    allowCopy = true
  ) => {
    setExportDialog({
      title,
      subtitle,
      content: result.content,
      filename: result.filename,
      mime: result.mime,
      allowCopy,
    });
  };

  const handleJSON = () => {
    const res = exportJSONBackup(state);
    setLastStatus(
      res.ok
        ? 'فایل پشتیبان JSON ایجاد شد (در صورت عدم دانلود، از پنجره بازشده ارسال یا کپی کنید)'
        : 'پشتیبان JSON آماده شد — لطفاً از دکمه اشتراک‌گذاری یا کپی استفاده کنید'
    );
    openExportDialog(
      'پشتیبان کامل (JSON)',
      res,
      res.ok
        ? 'درخواست دانلود فایل ثبت شد. اگر در گوشی دانلود شروع نشد، می‌توانید فایل را مستقیم به اشتراک بگذارید یا متن آن را کپی کنید.'
        : 'مرورگر دانلود خودکار را محدود کرده است؛ از دکمه «اشتراک‌گذاری فایل» یا «کپی متن» استفاده کنید.',
      true
    );
    onNotify('فایل پشتیبان JSON آماده شد');
  };

  const handleExcel = () => {
    const res = exportExcel(state);
    setLastStatus('خروجی Excel ایجاد شد');
    openExportDialog(
      'خروجی Excel (.xls)',
      res,
      'اگر دانلود خودکار روی گوشی شروع نشد، از دکمه «اشتراک‌گذاری فایل» برای ذخیره در فایل‌منیجر یا ارسال به واتساپ استفاده کنید.',
      false
    );
    onNotify('فایل Excel آماده شد');
  };

  const handleCSV = () => {
    const res = exportCSV(state);
    setLastStatus('خروجی CSV ایجاد شد');
    openExportDialog(
      'خروجی CSV تراکنش‌ها',
      res,
      'می‌توانید فایل CSV را دانلود، اشتراک‌گذاری یا متن جدول را کپی نمایید.',
      true
    );
    onNotify('فایل CSV آماده شد');
  };

  const handleFullPDF = () => {
    printFullSystemPDF(state);
    setLastStatus('پیش‌نمایش گزارش جامع PDF باز شد');
    onNotify('گزارش جامع PDF آماده چاپ و ذخیره است');
  };

  const handleContactsVCF = () => {
    const res = saveAllContactsToPhone(state);
    if (res.count === 0) {
      onNotify('هنوز هیچ شماره تماسی برای مشتریان یا فروشندگان ثبت نشده است');
      return;
    }
    setLastStatus(`فایل ${res.count} مخاطب (VCF) برای ذخیره در گوشی ساخته شد`);
    openExportDialog(
      `ذخیره ${res.count} شماره در مخاطبین گوشی`,
      {
        ok: res.ok,
        content: res.content,
        filename: res.filename,
        mime: 'text/vcard;charset=utf-8',
      },
      'فایل VCF را روی گوشی باز کنید یا با «اشتراک‌گذاری» به برنامه مخاطبین (Contacts) بفرستید تا همه شماره‌ها یکجا ذخیره شوند.',
      true
    );
    onNotify(`${res.count} شماره در فایل مخاطبین آماده شد`);
  };

  const handleShare = async () => {
    const currency = state.settings.currency;
    const totalIn = state.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const totalOut = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const summary = `${state.settings.appName}\nکل دریافتی: ${formatMoney(totalIn, currency)}\nکل پرداختی: ${formatMoney(totalOut, currency)}\nمانده: ${formatMoney(totalIn - totalOut, currency)}\nموجودی انبار: ${state.inventory.reduce((s, i) => s + i.pairs, 0)} جفت`;

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: state.settings.appName, text: summary });
        setLastStatus('گزارش خلاصه با موفقیت اشتراک‌گذاری شد');
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onNotify('عملیات اشتراک‌گذاری لغو شد');
        return;
      }
    }

    const copied = await copyToClipboard(summary);
    if (copied) {
      setLastStatus('خلاصه مالی در حافظه کپی شد');
      onNotify('خلاصه مالی در حافظه کپی شد');
    } else {
      onNotify('امکان اشتراک‌گذاری یا کپی وجود ندارد');
    }
  };

  const restoreFromParsedObject = (rawText: string): boolean => {
    const parsed = JSON.parse(rawText);
    const candidate = parsed.data || parsed;
    if (!Array.isArray(candidate.transactions) || !Array.isArray(candidate.inventory)) {
      return false;
    }
    onRestoreState({
      ...state,
      ...candidate,
      customers: Array.isArray(candidate.customers) ? candidate.customers : state.customers,
      trash: Array.isArray(candidate.trash) ? candidate.trash : [],
      photoMeta:
        candidate.photoMeta && typeof candidate.photoMeta === 'object'
          ? candidate.photoMeta
          : {},
      customPhotos: Array.isArray(candidate.customPhotos) ? candidate.customPhotos : [],
      hiddenPhotoIds: Array.isArray(candidate.hiddenPhotoIds) ? candidate.hiddenPhotoIds : [],
      settings: {
        ...state.settings,
        ...(candidate.settings || {}),
        print: {
          ...state.settings.print,
          ...(candidate.settings?.print || {}),
        },
      },
      profile: { ...state.profile, ...(candidate.profile || {}) },
    });
    return true;
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const ok = restoreFromParsedObject(String(reader.result));
        if (!ok) {
          onNotify('ساختار فایل پشتیبان نامعتبر است');
          return;
        }
        setLastStatus('اطلاعات با موفقیت از فایل پشتیبان بازیابی شد');
      } catch {
        onNotify('خطا در خواندن فایل JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRestoreFromPaste = () => {
    if (!pasteText.trim()) {
      setPasteError('لطفاً متن فایل پشتیبان JSON را وارد کنید.');
      return;
    }
    try {
      const ok = restoreFromParsedObject(pasteText.trim());
      if (!ok) {
        setPasteError('ساختار متن JSON معتبر نیست.');
        return;
      }
      setPasteError('');
      setPasteText('');
      setShowPasteRestore(false);
      setLastStatus('اطلاعات با موفقیت از متن پشتیبان بازیابی شد');
    } catch {
      setPasteError('متن وارد‌شده JSON صحیح نیست.');
    }
  };

  const items = [
    {
      label: 'پشتیبان‌گیری کامل (JSON)',
      desc: 'ذخیره، اشتراک‌گذاری یا کپی کل اطلاعات برنامه',
      icon: CloudUpload,
      tone: 'bg-sky-600 text-white',
      onClick: handleJSON,
    },
    {
      label: 'خروجی PDF جامع کل دفتر',
      desc: 'پیش‌نمایش، چاپ و دانلود گزارش کامل همه بخش‌ها',
      icon: FileDown,
      tone: 'bg-rose-600 text-white',
      onClick: handleFullPDF,
    },
    {
      label: 'خروجی Excel',
      desc: 'فایل اکسل فروش، خرید، تراکنش‌ها و انبار',
      icon: FileSpreadsheet,
      tone: 'bg-emerald-600 text-white',
      onClick: handleExcel,
    },
    {
      label: 'خروجی CSV',
      desc: 'جدول استاندارد تراکنش‌ها (قابل کپی و دانلود)',
      icon: FileText,
      tone: 'bg-blue-600 text-white',
      onClick: handleCSV,
    },
    {
      label: `ذخیره شماره‌های مشتریان در گوشی (${contactCount})`,
      desc: 'ساخت فایل مخاطبین (VCF) برای ذخیره یکجا در Contacts',
      icon: UserPlus,
      tone: 'bg-cyan-600 text-white',
      onClick: handleContactsVCF,
    },
    {
      label: 'بازیابی اطلاعات از فایل',
      desc: 'بارگذاری فایل پشتیبان JSON ذخیره‌شده',
      icon: History,
      tone: 'bg-teal-700 text-white',
      onClick: () => fileRef.current?.click(),
    },
    {
      label: 'بازیابی از متن پشتیبان (کپی‌شده)',
      desc: 'اگر انتخاب فایل کار نکرد، متن JSON را اینجا وارد کنید',
      icon: ClipboardPaste,
      tone: 'bg-slate-700 text-white',
      onClick: () => {
        setPasteError('');
        setShowPasteRestore(true);
      },
    },
    {
      label: 'اشتراک‌گذاری خلاصه مالی',
      desc: 'ارسال یا کپی وضعیت دریافتی، پرداختی و مانده',
      icon: Share2,
      tone: 'bg-indigo-600 text-white',
      onClick: handleShare,
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-white">پشتیبان‌گیری و خروجی‌ها</h2>
        <p className="text-xs text-[var(--text-on-dark-muted)]">
          پشتیبان‌گیری مطمئن با قابلیت دانلود، اشتراک‌گذاری مستقیم در گوشی و کپی متن
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json,text/plain"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="space-y-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="glass-panel w-full rounded-2xl p-4 flex items-center justify-between gap-4 hover:brightness-105 active:scale-[0.99] transition-all text-right cursor-pointer"
            >
              <div>
                <p className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                  {item.label}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{item.desc}</p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleJSON}
        className="w-full h-13 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-base font-bold flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
      >
        <CloudUpload className="w-5 h-5" />
        ایجاد پشتیبان کامل همین الان
      </button>

      {lastStatus && (
        <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3.5 text-sm font-bold flex items-center justify-center gap-2 shadow-md text-center">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{lastStatus}</span>
        </div>
      )}

      <div className="pt-2 flex justify-center">
        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          بازنشانی به اطلاعات نمونه اولیه
        </button>
      </div>

      {/* Export Result / Fallback Share & Copy Modal */}
      <Modal
        open={Boolean(exportDialog)}
        title={exportDialog?.title || 'خروجی فایل'}
        onClose={() => setExportDialog(null)}
        maxWidth="max-w-lg"
      >
        {exportDialog && (
          <div className="space-y-4 text-sm">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {exportDialog.subtitle}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const ok = downloadBlob(
                    exportDialog.content,
                    exportDialog.filename,
                    exportDialog.mime
                  );
                  onNotify(
                    ok
                      ? 'فایل دوباره برای دانلود ارسال شد'
                      : 'دانلود خودکار مسدود است؛ اشتراک‌گذاری را بزنید'
                  );
                }}
                className="btn-primary h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                دانلود مجدد ({exportDialog.filename})
              </button>
              <button
                type="button"
                onClick={async () => {
                  const result = await shareTextOrFile({
                    title: exportDialog.title,
                    text: exportDialog.title,
                    content: exportDialog.content,
                    filename: exportDialog.filename,
                    mime: exportDialog.mime,
                  });
                  if (result === 'shared') {
                    onNotify('فایل با موفقیت ارسال/ذخیره شد');
                  } else if (result === 'downloaded') {
                    onNotify('فایل دانلود شد');
                  } else {
                    onNotify('اشتراک‌گذاری لغو شد');
                  }
                }}
                className="btn-success h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                اشتراک‌گذاری / ذخیره در گوشی
              </button>
            </div>

            {exportDialog.allowCopy && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    پیش‌نمایش متن فایل
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyToClipboard(exportDialog.content);
                      onNotify(ok ? 'متن کامل کپی شد' : 'کپی انجام نشد');
                    }}
                    className="h-8 px-3 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    کپی متن کامل
                  </button>
                </div>
                <textarea
                  readOnly
                  value={exportDialog.content.slice(0, 4000)}
                  className="input-field w-full h-36 p-3 rounded-xl text-[11px] font-mono resize-none"
                  dir="ltr"
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Restore from Pasted JSON */}
      <Modal
        open={showPasteRestore}
        title="بازیابی از متن پشتیبان (JSON)"
        onClose={() => setShowPasteRestore(false)}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3 text-sm">
          <p className="text-xs text-[var(--text-secondary)]">
            متن کپی‌شده فایل پشتیبان JSON را در کادر زیر بچسبانید و دکمه بازیابی را بزنید.
          </p>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='{"version":"2.1","data":{...}}'
            className="input-field w-full h-44 p-3 rounded-xl text-xs font-mono"
            dir="ltr"
          />
          {pasteError && (
            <p className="text-xs font-bold text-rose-700 bg-rose-100 border border-rose-200 rounded-xl px-3 py-2">
              {pasteError}
            </p>
          )}
          <button
            type="button"
            onClick={handleRestoreFromPaste}
            className="btn-success w-full h-11 rounded-xl text-sm font-bold cursor-pointer"
          >
            بازیابی اطلاعات
          </button>
        </div>
      </Modal>

      {/* Reset Modal */}
      <Modal
        open={showResetModal}
        title="بازنشانی داده‌ها"
        onClose={() => setShowResetModal(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-primary)]">
            آیا می‌خواهید تمام اطلاعات برنامه به حالت نمونه اولیه بازگردد؟ پیشنهاد می‌شود قبل از آن یک پشتیبان JSON بگیرید.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setShowResetModal(false)}
              className="h-11 rounded-xl bg-black/8 font-bold text-[var(--text-primary)] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setShowResetModal(false);
                setLastStatus('اطلاعات نمونه اولیه بازیابی شد');
              }}
              className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
            >
              بازنشانی
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
