import { useEffect, useRef, useState } from 'react';
import { Download, FileDown, Loader2, Printer, Share2, X } from 'lucide-react';
import { PaperSizeId } from '../types';
import { downloadBlob, shareTextOrFile } from '../utils/format';
import { generatePdfFromHtml } from '../utils/pdfExport';

export interface ReportPreviewPayload {
  title: string;
  html: string;
  paperSize: PaperSizeId;
  filename: string;
}

interface ReportPreviewModalProps {
  preview: ReportPreviewPayload | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function ReportPreviewModal({ preview, onClose, onNotify }: ReportPreviewModalProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mr-back-intercept', onBack);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mr-back-intercept', onBack);
    };
  }, [preview, onClose]);

  if (!preview) return null;

  const handlePrint = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) {
      onNotify('لطفاً از دکمه «دانلود فایل گزارش» استفاده کنید.');
      return;
    }
    try {
      win.focus();
      win.print();
    } catch {
      onNotify('امکان باز کردن چاپ مستقیم نیست؛ فایل گزارش را دانلود کنید.');
    }
  };

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    try {
      const pdfName = preview.filename.replace(/\.(html|htm)$/i, '') + '.pdf';
      const status = await generatePdfFromHtml({
        html: preview.html,
        title: preview.title,
        paperSize: preview.paperSize,
        filename: pdfName,
      });
      if (status === 'shared') {
        onNotify('فایل واقعی PDF ساخته و برای ارسال/ذخیره باز شد');
      } else if (status === 'downloaded') {
        onNotify('فایل واقعی PDF با موفقیت دانلود شد');
      } else {
        onNotify('خطا در ساخت PDF؛ از دکمه چاپ یا دانلود HTML استفاده کنید.');
      }
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownload = () => {
    const ok = downloadBlob(preview.html, preview.filename, 'text/html;charset=utf-8');
    if (ok) {
      onNotify('فایل HTML گزارش دانلود شد');
    } else {
      onNotify('دانلود مسدود شد؛ لطفاً دکمه اشتراک‌گذاری را بزنید.');
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const shared = await shareTextOrFile({
        title: preview.title,
        text: `${preview.title} — خروجی گزارش دفتر مالی`,
        content: preview.html,
        filename: preview.filename,
        mime: 'text/html;charset=utf-8',
      });
      if (shared === 'shared') {
        onNotify('فایل گزارش با موفقیت ارسال/اشتراک‌گذاری شد');
      } else if (shared === 'downloaded') {
        onNotify('فایل گزارش دانلود شد');
      } else {
        onNotify('اشتراک‌گذاری لغو شد');
      }
    } finally {
      setBusy(false);
    }
  };

  const isThermal = preview.paperSize === 'thermal58' || preview.paperSize === 'thermal80';

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={preview.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-dark border border-white/20 w-full max-w-4xl h-[92vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/15 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
              پیش‌نمایش: {preview.title}
            </h3>
            <p className="text-[11px] text-cyan-200">
              {preview.paperSize === 'thermal58'
                ? 'فرمت حرارتی ۶ سانتی (58mm)'
                : preview.paperSize === 'thermal80'
                ? 'فرمت حرارتی ۸ سانتی (80mm)'
                : 'فرمت برگ A4 / PDF'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="بستن پیش‌نمایش"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="px-4 py-2.5 bg-black/30 border-b border-white/10 flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleDownloadPdf}
            className="btn-success h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            {pdfBusy ? 'در حال ساخت PDF...' : 'دانلود فایل واقعی PDF'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="btn-primary h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            چاپ مستقیم
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="h-10 px-3.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            دانلود HTML
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleShare}
            className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            اشتراک‌گذاری
          </button>
        </div>

        {/* Preview Canvas */}
        <div className="flex-1 bg-slate-200 overflow-hidden flex items-center justify-center p-2 sm:p-4">
          <iframe
            ref={iframeRef}
            title={preview.title}
            srcDoc={preview.html}
            className={`h-full bg-white rounded-xl shadow-lg border border-black/15 ${
              isThermal ? 'w-full max-w-[340px]' : 'w-full'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
