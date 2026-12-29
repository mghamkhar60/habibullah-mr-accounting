import { CheckCircle2, FileDown, Printer, ArrowRight } from 'lucide-react';
import { AppState, PageId } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';

interface ReceiptPageProps {
  state: AppState;
  onNavigate: (page: PageId) => void;
}

export function ReceiptPage({ state, onNavigate }: ReceiptPageProps) {
  const receipt = state.lastReceipt;
  const { currency, dateSystem, appName } = state.settings;

  const handlePrint = () => {
    window.print();
  };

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

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="print-only-sheet glass-panel rounded-2xl p-6 sm:p-8">
        <div className="text-center pb-5 mb-5 border-b border-black/10">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{title}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {appName}
            <span className="mx-1.5">·</span>
            شماره رسید: <span className="font-bold tabular-nums">{receipt.id}</span>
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
            <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-xl bg-white/75 border border-black/8">
              <span className="text-sm font-medium text-[var(--text-secondary)]">شماره تماس</span>
              <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums" dir="ltr">
                {receipt.phone}
              </span>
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
          {state.profile.shopAddress && (
            <p className="text-xs text-[var(--text-muted)] mt-1">{state.profile.shopAddress}</p>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="btn-danger h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            ذخیره PDF
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="btn-primary h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            چاپ رسید
          </button>
        </div>
      </div>

      <div className="flex justify-center no-print">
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
