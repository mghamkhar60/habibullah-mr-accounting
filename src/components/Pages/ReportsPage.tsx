import { useMemo, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  FileDown,
  FileSpreadsheet,
  Handshake,
  Package,
  Printer,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { AppState, ReportCategory, ReportPeriod } from '../../types';
import {
  exportExcel,
  formatDate,
  formatMoney,
  formatNumber,
  getPersianWeekDays,
  isInPeriod,
} from '../../utils/format';
import { SummaryDonutChart, WeeklyBarChart } from '../Charts';
import { GlassTabBar } from '../GlassMenuBar';

interface ReportsPageProps {
  state: AppState;
  onNotify: (msg: string) => void;
}

const REPORT_TILES: { id: ReportCategory; label: string; icon: typeof ShoppingBag }[] = [
  { id: 'sales', label: 'گزارش فروش', icon: ShoppingBag },
  { id: 'purchases', label: 'گزارش خرید', icon: BarChart3 },
  { id: 'debts', label: 'گزارش بدهی‌ها', icon: CreditCard },
  { id: 'receivables', label: 'گزارش طلب‌ها', icon: Handshake },
  { id: 'inventory', label: 'موجودی انبار', icon: Package },
  { id: 'profit_loss', label: 'سود و زیان', icon: TrendingUp },
];

const PERIOD_LABELS: Record<ReportPeriod, string> = {
  week: 'هفتگی',
  month: 'ماهانه',
  year: 'سالانه',
  all: 'کل دوره',
};

export function ReportsPage({ state, onNotify }: ReportsPageProps) {
  const { currency, dateSystem, appName } = state.settings;
  const [category, setCategory] = useState<ReportCategory>('profit_loss');
  const [period, setPeriod] = useState<ReportPeriod>('week');

  const periodTx = useMemo(
    () => state.transactions.filter((t) => isInPeriod(t.date, period)),
    [state.transactions, period]
  );

  const summary = useMemo(() => {
    const income = periodTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = periodTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const cog = periodTx
      .filter((t) => t.type === 'income' && t.costOfGoods)
      .reduce((s, t) => s + (t.costOfGoods || 0), 0);
    const profit = cog > 0 ? income - cog : income - expense;
    return { income, expense, profit, balance: income - expense };
  }, [periodTx]);

  const weeklyBars = useMemo(() => {
    return getPersianWeekDays().map((d) => {
      const txs = state.transactions.filter((t) => t.date === d.iso);
      return {
        label: d.label,
        income: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      };
    });
  }, [state.transactions]);

  const handleExcel = () => {
    exportExcel(state);
    onNotify('فایل Excel با موفقیت دانلود شد');
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header & Period tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-extrabold text-white">گزارش‌های مالی و خروجی PDF</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)]">
            تحلیل فروش، خرید، بدهی‌ها، طلب‌ها، انبار و سود خالص
          </p>
        </div>

        <GlassTabBar
          options={[
            { id: 'week' as ReportPeriod, label: 'هفتگی' },
            { id: 'month' as ReportPeriod, label: 'ماهانه' },
            { id: 'year' as ReportPeriod, label: 'سالانه' },
            { id: 'all' as ReportPeriod, label: 'کل دوره' },
          ]}
          activeId={period}
          onSelect={setPeriod}
          styleVariant={state.settings.menuStyle}
          className="w-full sm:w-80 shrink-0"
        />
      </div>

      {/* 6 Report Selector Tiles matching mockup */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 no-print">
        {REPORT_TILES.map((tile) => {
          const Icon = tile.icon;
          const active = category === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => setCategory(tile.id)}
              className={`rounded-2xl p-3.5 flex flex-col items-center gap-2 text-center transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-white shadow-lg ring-2 ring-white/40'
                  : 'glass-panel hover:brightness-105'
              }`}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-bold whitespace-nowrap">{tile.label}</span>
            </button>
          );
        })}
      </div>

      {/* Printable Report Sheet */}
      <div className="print-only-sheet glass-panel rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/10">
          <div>
            <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
              {appName} — {REPORT_TILES.find((t) => t.id === category)?.label}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              بازه زمانی: {PERIOD_LABELS[period]}
            </p>
          </div>
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleExcel}
              className="btn-success h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              خروجی Excel
            </button>
            <button
              type="button"
              onClick={handlePrintPDF}
              className="btn-danger h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              خروجی PDF
            </button>
            <button
              type="button"
              onClick={handlePrintPDF}
              className="btn-primary h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              چاپ
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="glass-soft rounded-xl p-4 text-center">
            <p className="text-xs font-medium text-[var(--text-muted)]">کل دریافتی</p>
            <p className="text-lg font-extrabold text-emerald-700 tabular-nums mt-1">
              {formatMoney(summary.income, currency)}
            </p>
          </div>
          <div className="glass-soft rounded-xl p-4 text-center">
            <p className="text-xs font-medium text-[var(--text-muted)]">کل پرداختی</p>
            <p className="text-lg font-extrabold text-rose-700 tabular-nums mt-1">
              {formatMoney(summary.expense, currency)}
            </p>
          </div>
          <div className="glass-soft rounded-xl p-4 text-center">
            <p className="text-xs font-medium text-[var(--text-muted)]">سود تخمینی این دوره</p>
            <p
              className={`text-lg font-extrabold tabular-nums mt-1 ${
                summary.profit >= 0 ? 'text-indigo-700' : 'text-rose-700'
              }`}
            >
              {summary.profit < 0 ? '-' : ''}
              {formatMoney(Math.abs(summary.profit), currency)}
            </p>
          </div>
        </div>

        {/* Charts */}
        {category === 'profit_loss' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <WeeklyBarChart data={weeklyBars} currency={currency} height={210} />
            </div>
            <div className="lg:col-span-5">
              <SummaryDonutChart
                income={summary.income}
                expense={summary.expense}
                currency={currency}
              />
            </div>
          </div>
        )}

        {/* Contextual Data Table */}
        <div className="overflow-x-auto rounded-xl border border-black/10 bg-white/75">
          {category === 'debts' && (
            <table className="w-full text-sm text-right">
              <thead className="bg-[var(--accent)] text-white">
                <tr>
                  <th className="px-4 py-2.5 font-bold">نام فروشنده</th>
                  <th className="px-4 py-2.5 font-bold">تلفن</th>
                  <th className="px-4 py-2.5 font-bold">تاریخ</th>
                  <th className="px-4 py-2.5 font-bold">مبلغ بدهی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {state.debts.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-2.5 font-semibold">{d.supplierName}</td>
                    <td className="px-4 py-2.5 tabular-nums" dir="ltr">{d.phone || '-'}</td>
                    <td className="px-4 py-2.5 tabular-nums">{formatDate(d.updatedAt, dateSystem)}</td>
                    <td className="px-4 py-2.5 font-bold text-rose-700 tabular-nums">
                      {formatMoney(d.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {category === 'receivables' && (
            <table className="w-full text-sm text-right">
              <thead className="bg-[var(--accent)] text-white">
                <tr>
                  <th className="px-4 py-2.5 font-bold">نام مشتری</th>
                  <th className="px-4 py-2.5 font-bold">پلاک</th>
                  <th className="px-4 py-2.5 font-bold">تاریخ</th>
                  <th className="px-4 py-2.5 font-bold">مبلغ طلب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {state.receivables.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-semibold">{r.customerName}</td>
                    <td className="px-4 py-2.5 tabular-nums" dir="ltr">{r.plateNumber || '-'}</td>
                    <td className="px-4 py-2.5 tabular-nums">{formatDate(r.updatedAt, dateSystem)}</td>
                    <td className="px-4 py-2.5 font-bold text-emerald-700 tabular-nums">
                      {formatMoney(r.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {category === 'inventory' && (
            <table className="w-full text-sm text-right">
              <thead className="bg-[var(--accent)] text-white">
                <tr>
                  <th className="px-4 py-2.5 font-bold">برند</th>
                  <th className="px-4 py-2.5 font-bold">سایز</th>
                  <th className="px-4 py-2.5 font-bold">تعداد جفت</th>
                  <th className="px-4 py-2.5 font-bold">قیمت خرید</th>
                  <th className="px-4 py-2.5 font-bold">ارزش کل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {state.inventory.map((i) => (
                  <tr key={i.id}>
                    <td className="px-4 py-2.5 font-semibold">{i.brand}</td>
                    <td className="px-4 py-2.5 tabular-nums" dir="ltr">{i.size}</td>
                    <td className="px-4 py-2.5 font-bold tabular-nums">{formatNumber(i.pairs)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{formatMoney(i.purchasePrice, currency)}</td>
                    <td className="px-4 py-2.5 font-bold tabular-nums">
                      {formatMoney(i.pairs * i.purchasePrice, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {(category === 'sales' || category === 'purchases' || category === 'profit_loss') && (
            <table className="w-full text-sm text-right">
              <thead className="bg-[var(--accent)] text-white">
                <tr>
                  <th className="px-4 py-2.5 font-bold">تاریخ</th>
                  <th className="px-4 py-2.5 font-bold">شرح</th>
                  <th className="px-4 py-2.5 font-bold">نوع</th>
                  <th className="px-4 py-2.5 font-bold">مبلغ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {periodTx
                  .filter((t) =>
                    category === 'sales'
                      ? t.type === 'income'
                      : category === 'purchases'
                      ? t.type === 'expense'
                      : true
                  )
                  .map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                        {formatDate(t.date, dateSystem)}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">{t.description}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            t.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {t.type === 'income' ? 'دریافتی' : 'پرداختی'}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-2.5 font-bold tabular-nums whitespace-nowrap ${
                          t.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatMoney(t.amount, currency)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
