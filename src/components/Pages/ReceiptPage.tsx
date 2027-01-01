import { useState } from 'react';
import {
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  FileDown,
  Printer,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { AppState, PageId } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { printReceiptDocument } from '../../utils/printReport';
import { saveContactToPhone } from '../../utils/contacts';
import {
  getConnectedPrinterName,
  isBluetoothSupported,
  isNativeBluetoothAvailable,
  printReceiptBluetooth,
  printReceiptNativeBluetooth,
  printReceiptRawBt,
  renderReceiptToPngDataUrl,
} from '../../utils/bluetoothPrinter';
import { isCapacitorNative, saveNativeDataUrlAndShare } from '../../utils/nativeBridge';

interface ReceiptPageProps {
  state: AppState;
  onNavigate: (page: PageId) => void;
  onNotify: (msg: string) => void;
}

export function ReceiptPage({ state, onNavigate, onNotify }: ReceiptPageProps) {
  const receipt = state.lastReceipt;
  const { currency, dateSystem, appName, subtitle, print } = state.settings;
  const [btBusy, setBtBusy] = useState(false);
  const [btMsg, setBtMsg] = useState('');

  if (!receipt) {
    return (
      <div className="glass-panel rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
        <p className="text-base font-bold text-[var(--text-primary)]">هنوز رسیدی ثبت نشده است</p>
        <p className="text-sm text-[var(--text-muted)]">
          پس از ثبت فروش لاستیک یا دریافت/پرداخت پول، رسید اینجا نمایش داده می‌شود.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="btn-primary h-11 px-6 rounded-xl text-sm font-bold cursor-pointer"
        >
          بازگشت به خانه
        </button>
      </div>
    );
  }

  const title =
    receipt.kind === 'debt-payment'
      ? 'رسید پرداخت بدهی'
      : receipt.kind === 'sale'
      ? 'فاکتور و رسید فروش لاستیک'
      : 'رسید دریافت پول';

  const statusText =
    receipt.kind === 'debt-payment'
      ? 'پرداخت با موفقیت ثبت شد'
      : receipt.kind === 'sale'
      ? 'فروش با موفقیت ثبت شد'
      : 'دریافت با موفقیت ثبت شد';

  const handlePrintA4 = () => {
    printReceiptDocument(state, receipt, 'a4');
  };

  const handlePrint6cm = () => {
    printReceiptDocument(state, receipt, 'thermal58');
  };

  const handleBluetoothPrint = async () => {
    const method = state.settings.print.bluetoothMethod || 'auto';
    const hasNativeAddress = Boolean(state.settings.print.bluetoothPrinterAddress);
    const useNative =
      method === 'native' ||
      (method === 'auto' && isNativeBluetoothAvailable() && hasNativeAddress);

    if (useNative) {
      setBtBusy(true);
      setBtMsg('');
      try {
        await printReceiptNativeBluetooth(
          state,
          receipt,
          state.settings.print.bluetoothPrinterAddress
        );
        setBtMsg(
          `رسید مستقیماً به چاپگر «${state.settings.print.bluetoothPrinterName || 'بلوتوث'}» ارسال و چاپ شد ✓`
        );
        onNotify('چاپ مستقیم بلوتوثی انجام شد');
        return;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'خطا در اتصال مستقیم بلوتوث. مطمئن شوید چاپگر روشن و با گوشی Pair است.';
        setBtMsg(msg);
        return;
      } finally {
        setBtBusy(false);
      }
    }

    if (
      method === 'rawbt' ||
      (method === 'auto' && (isCapacitorNative() || !isBluetoothSupported()))
    ) {
      const ok = printReceiptRawBt(state, receipt);
      if (ok) {
        setBtMsg('رسید به اپ چاپگر بلوتوث (RawBT) ارسال شد. در صورت نصب نبودن اپ RawBT، از دکمه «عکس رسید» استفاده کنید.');
        onNotify('رسید برای چاپ بلوتوث ارسال شد');
      } else {
        setBtMsg('امکان ارسال به RawBT وجود نداشت.');
      }
      return;
    }

    setBtBusy(true);
    setBtMsg('');
    try {
      await printReceiptBluetooth(state, receipt);
      setBtMsg('رسید با موفقیت به چاپگر بلوتوث ارسال شد.');
      onNotify('چاپ بلوتوثی انجام شد');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'برای چاپ مستقیم بلوتوث، ابتدا از بخش تنظیمات به چاپگر متصل شوید.';
      setBtMsg(msg);
    } finally {
      setBtBusy(false);
    }
  };

  const handleShareImage = async () => {
    const dataUrl = renderReceiptToPngDataUrl(state, receipt);
    if (isCapacitorNative()) {
      const res = await saveNativeDataUrlAndShare({
        title: `رسید ${receipt.id}`,
        text: `${title} — ${receipt.partyName}`,
        dataUrl,
        filename: `mr-receipt-${receipt.id}.png`,
      });
      if (res.ok) {
        onNotify('تصویر رسید برای چاپ یا ارسال در واتساپ آماده شد');
        return;
      }
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `mr-receipt-${receipt.id}.png`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 500);
    onNotify('تصویر رسید دانلود شد (می‌توانید با اپ چاپگر بلوتوث چاپ کنید)');
  };

  const btName = getConnectedPrinterName();

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="print-only-sheet glass-panel rounded-2xl p-6 sm:p-8">
        <div className="text-center pb-5 mb-5 border-b border-black/10">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{title}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {appName}
            {subtitle ? ` · ${subtitle}` : ''}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
            شماره رسید: <span className="font-bold">{receipt.id}</span>
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
            <span className="text-sm font-medium text-[var(--text-secondary)]">
              {receipt.kind === 'debt-payment' ? 'نام فروشنده' : 'نام مشتری'}
            </span>
            <span className="text-sm font-bold text-[var(--text-primary)]">
              {receipt.partyName}
            </span>
          </div>

          {receipt.phone && (
            <div className="flex items-center justify-between gap-3 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
              <span className="text-sm font-medium text-[var(--text-secondary)]">شماره تماس</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums" dir="ltr">
                  {receipt.phone}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const res = saveContactToPhone(
                      {
                        name: receipt.partyName,
                        phone: receipt.phone || '',
                        plateNumber: receipt.plateNumber,
                      },
                      appName
                    );
                    onNotify(
                      res.ok
                        ? `مخاطب «${receipt.partyName}» برای ذخیره در گوشی دانلود شد`
                        : 'شماره تماس معتبر نیست'
                    );
                  }}
                  className="h-7 px-2 rounded-lg bg-cyan-100 hover:bg-cyan-200 text-cyan-900 text-[11px] font-bold inline-flex items-center gap-1 no-print cursor-pointer"
                  title="ذخیره در گوشی"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  ذخیره
                </button>
              </div>
            </div>
          )}

          {receipt.plateNumber && (
            <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
              <span className="text-sm font-medium text-[var(--text-secondary)]">پلاک موتر</span>
              <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums" dir="ltr">
                {receipt.plateNumber}
              </span>
            </div>
          )}

          {receipt.itemsSummary && (
            <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
              <span className="text-sm font-medium text-[var(--text-secondary)]">شرح کالا</span>
              <span className="text-sm font-bold text-[var(--text-primary)] text-left">
                {receipt.itemsSummary}
              </span>
            </div>
          )}

          {typeof receipt.totalAmount === 'number' && (
            <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                مبلغ کل فاکتور
              </span>
              <span className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                {formatMoney(receipt.totalAmount, currency)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 py-3.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-sm font-bold text-emerald-900">
              {receipt.kind === 'debt-payment' ? 'مبلغ پرداختی' : 'مبلغ دریافتی'}
            </span>
            <span className="text-xl font-extrabold text-emerald-700 tabular-nums">
              {formatMoney(receipt.amount, currency)}
            </span>
          </div>

          {typeof receipt.remainingAmount === 'number' && receipt.remainingAmount > 0 && (
            <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-rose-50 border border-rose-200">
              <span className="text-sm font-medium text-rose-900">مانده حساب</span>
              <span className="text-sm font-extrabold text-rose-700 tabular-nums">
                {formatMoney(receipt.remainingAmount, currency)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
            <span className="text-sm font-medium text-[var(--text-secondary)]">از بابت</span>
            <span className="text-sm font-bold text-[var(--text-primary)]">{receipt.reason}</span>
          </div>

          <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
            <span className="text-sm font-medium text-[var(--text-secondary)]">تاریخ</span>
            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
              {formatDate(receipt.date, dateSystem)}
            </span>
          </div>
        </div>

        <div className="mt-7 flex flex-col items-center gap-2 text-center">
          <CheckCircle2 className="w-14 h-14 text-emerald-600" />
          <p className="text-base font-extrabold text-[var(--text-primary)]">{statusText}</p>
          {print.showShopAddress && state.profile.shopAddress && (
            <p className="text-xs text-[var(--text-muted)] mt-1">{state.profile.shopAddress}</p>
          )}
        </div>

        {/* Print & PDF Action Buttons: 6cm Thermal / A4 PDF / Direct Bluetooth / Share Image */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 no-print">
          <button
            type="button"
            onClick={handlePrint6cm}
            className="btn-primary h-12 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            چاپ ۶ سانتی (58mm)
          </button>
          <button
            type="button"
            onClick={handlePrintA4}
            className="btn-danger h-12 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            خروجی PDF (A4)
          </button>
          <button
            type="button"
            disabled={btBusy}
            onClick={handleBluetoothPrint}
            className="btn-success h-12 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            <Bluetooth className="w-4 h-4" />
            {btBusy
              ? 'در حال ارسال...'
              : isNativeBluetoothAvailable() && state.settings.print.bluetoothPrinterAddress
              ? `چاپ مستقیم (${state.settings.print.bluetoothPrinterName || 'بلوتوث'})`
              : isCapacitorNative() || !isBluetoothSupported()
              ? 'چاپ بلوتوث (RawBT)'
              : btName
              ? 'چاپ بلوتوث'
              : 'ارسال به بلوتوث'}
          </button>
          <button
            type="button"
            onClick={handleShareImage}
            className="h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            عکس رسید (برای اپ چاپ / واتساپ)
          </button>
        </div>

        {btMsg && (
          <div className="mt-3 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-bold text-sky-900 flex items-center justify-between gap-2 no-print">
            <span>{btMsg}</span>
            {!btName && (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                تنظیمات چاپ
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-5 no-print">
        {receipt.kind === 'sale' && (
          <button
            type="button"
            onClick={() => onNavigate('sale')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-white/90 hover:text-white cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            بازگشت به لیست فروش‌ها
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-white/90 hover:text-white cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به صفحه اصلی
        </button>
      </div>
    </div>
  );
}
