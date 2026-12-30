import { ChangeEvent, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  FileDown,
  FileSpreadsheet,
  FileText,
  History,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { AppState, PageId } from '../../types';
import {
  exportCSV,
  exportExcel,
  exportJSONBackup,
  formatMoney,
} from '../../utils/format';
import { Modal } from '../Modal';

interface BackupPageProps {
  state: AppState;
  onRestoreState: (next: AppState) => void;
  onResetDemo: () => void;
  onNavigate: (page: PageId) => void;
  onNotify: (msg: string) => void;
}

export function BackupPage({
  state,
  onRestoreState,
  onResetDemo,
  onNavigate,
  onNotify,
}: BackupPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [lastStatus, setLastStatus] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);

  const handleJSON = () => {
    exportJSONBackup(state);
    setLastStatus('پشتیبان‌گیری کامل (JSON) با موفقیت انجام شد');
    onNotify('فایل پشتیبان JSON دانلود شد');
  };

  const handleExcel = () => {
    exportExcel(state);
    setLastStatus('خروجی Excel با موفقیت ساخته شد');
    onNotify('فایل Excel دانلود شد');
  };

  const handleCSV = () => {
    exportCSV(state);
    setLastStatus('خروجی CSV با موفقیت دانلود شد');
    onNotify('فایل CSV دانلود شد');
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
      if (navigator.share) {
        await navigator.share({ title: state.settings.appName, text: summary });
        setLastStatus('گزارش خلاصه با موفقیت اشتراک‌گذاری شد');
      } else {
        await navigator.clipboard.writeText(summary);
        setLastStatus('خلاصه مالی در حافظه کپی شد');
        onNotify('خلاصه مالی در حافظه (Clipboard) کپی شد');
      }
    } catch {
      onNotify('عملیات اشتراک‌گذاری لغو شد');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const candidate = parsed.data || parsed;
        if (!Array.isArray(candidate.transactions) || !Array.isArray(candidate.inventory)) {
          onNotify('ساختار فایل پشتیبان نامعتبر است');
          return;
        }
        onRestoreState({
          ...state,
          ...candidate,
          trash: Array.isArray(candidate.trash) ? candidate.trash : [],
          photoMeta:
            candidate.photoMeta && typeof candidate.photoMeta === 'object'
              ? candidate.photoMeta
              : {},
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
        setLastStatus('اطلاعات با موفقیت از فایل پشتیبان بازیابی شد');
      } catch {
        onNotify('خطا در خواندن فایل JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const items = [
    {
      label: 'پشتیبان‌گیری کامل (JSON)',
      desc: 'ذخیره کل دیتابیس برای انتقال یا بازیابی',
      icon: CloudUpload,
      tone: 'bg-sky-600 text-white',
      onClick: handleJSON,
    },
    {
      label: 'خروجی PDF',
      desc: 'باز کردن گزارش چاپی و ذخیره PDF',
      icon: FileDown,
      tone: 'bg-rose-600 text-white',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'خروجی Excel',
      desc: 'فایل اکسل تراکنش‌ها و موجودی انبار',
      icon: FileSpreadsheet,
      tone: 'bg-emerald-600 text-white',
      onClick: handleExcel,
    },
    {
      label: 'خروجی CSV',
      desc: 'جدول استاندارد برای نرم‌افزارهای مالی',
      icon: FileText,
      tone: 'bg-blue-600 text-white',
      onClick: handleCSV,
    },
    {
      label: 'بازیابی اطلاعات',
      desc: 'بارگذاری فایل پشتیبان JSON ذخیره‌شده',
      icon: History,
      tone: 'bg-teal-700 text-white',
      onClick: () => fileRef.current?.click(),
    },
    {
      label: 'اشتراک‌گذاری گزارش',
      desc: 'ارسال یا کپی خلاصه وضعیت مالی',
      icon: Share2,
      tone: 'bg-indigo-600 text-white',
      onClick: handleShare,
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-white">پشتیبان‌گیری و بازیابی</h2>
        <p className="text-xs text-[var(--text-on-dark-muted)]">
          اطلاعات شما در حافظه امن دستگاه نگهداری می‌شود؛ از این بخش فایل پشتیبان بگیرید.
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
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
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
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
        ایجاد پشتیبان
      </button>

      {lastStatus && (
        <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3.5 text-sm font-bold flex items-center justify-center gap-2 shadow-md">
          <CheckCircle2 className="w-5 h-5" />
          {lastStatus}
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
