import { useMemo, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  FileDown,
  FileSpreadsheet,
  FileText,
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
import {
  printDebtsPDF,
  printFullSystemPDF,
  printInventoryPDF,
  printPurchasesPDF,
  printReceivablesPDF,
  printSalesPDF,
  printTransactionsPDF,
} from '../../utils/printReport';
import { SummaryDonutChart, WeeklyBarChart } from '../Charts';
import { GlassTabBar } from '../GlassMenuBar';
import { ShamsiDateInput } from '../ShamsiDateInput';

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
  const { currency, dateSystem, appName, exchangeRates } = state.settings;
  const [category, setCategory] = useState<ReportCategory>('sales');
  const [period, setPeriod] = useState<ReportPeriod>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const hasCustomRange = Boolean(fromDate || toDate);

  const matchDateFilter = (iso: string) => {
    if (hasCustomRange) {
      if (fromDate && iso < fromDate) return false;
      if (toDate && iso > toDate) return false;
      return true;
    }
    return isInPeriod(iso, period, dateSystem);
  };

  const rangeLabel = hasCustomRange
    ? `${fromDate ? formatDate(fromDate, dateSystem) : 'ابتدا'} تا ${
        toDate ? formatDate(toDate, dateSystem) : 'امروز'
      }`
    : PERIOD_LABELS[period];

  const periodTx = useMemo(
    () => state.transactions.filter((t) => matchDateFilter(t.date)),
    [state.transactions, period, dateSystem, fromDate, toDate]
  );

  const periodSales = useMemo(
    () => state.sales.filter((s) => matchDateFilter(s.date)),
    [state.sales, period, dateSystem, fromDate, toDate]
  );

  const periodPurchases = useMemo(
    () => state.purchases.filter((p) => matchDateFilter(p.date)),
    [state.purchases, period, dateSystem, fromDate, toDate]
  );

  const activeSales = useMemo(() => periodSales.filter((s) => !s.returned), [periodSales]);
  const activePurchases = useMemo(
    () => periodPurchases.filter((p) => !p.returned),
    [periodPurchases]
  );

  const salesTotals = useMemo(
    () => ({
      pairs: activeSales.reduce((s, x) => s + x.pairs, 0),
      total: activeSales.reduce((s, x) => s + x.total, 0),
      paid: activeSales.reduce((s, x) => s + x.paid, 0),
      remaining: activeSales.reduce((s, x) => s + x.remaining, 0),
      profit: activeSales.reduce((s, x) => s + x.profit, 0),
    }),
    [activeSales]
  );

  const summary = useMemo(() => {
    const income = periodTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = periodTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const shopExpenses = periodTx
      .filter(
        (t) =>
          t.type === 'expense' &&
          t.category !== 'خرید جنس' &&
          t.category !== 'پرداخت بدهی' &&
          t.category !== 'مرجوعی فروش'
      )
      .reduce((s, t) => s + t.amount, 0);
    const grossSalesProfit = salesTotals.profit;
    const netProfit = grossSalesProfit - shopExpenses;
    return {
      income,
      expense,
      shopExpenses,
      grossSalesProfit,
      netProfit,
      balance: income - expense,
    };
  }, [periodTx, salesTotals.profit]);

  const purchaseTotals = useMemo(
    () => ({
      pairs: activePurchases.reduce((s, x) => s + x.pairs, 0),
      total: activePurchases.reduce((s, x) => s + x.total, 0),
      paid: activePurchases.reduce((s, x) => s + x.paid, 0),
      remaining: activePurchases.reduce((s, x) => s + x.remaining, 0),
    }),
    [activePurchases]
  );

  const debtsTotal = useMemo(
    () => state.debts.reduce((s, d) => s + d.amount, 0),
    [state.debts]
  );
  const receivablesTotal = useMemo(
    () => state.receivables.reduce((s, r) => s + r.amount, 0),
    [state.receivables]
  );
  const inventoryTotals = useMemo(
    () => ({
      pairs: state.inventory.reduce((s, i) => s + i.pairs, 0),
      value: state.inventory.reduce((s, i) => s + i.pairs * i.purchasePrice, 0),
      saleValue: state.inventory.reduce((s, i) => s + i.pairs * i.salePrice, 0),
    }),
    [state.inventory]
  );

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
    const res = exportExcel(state);
    onNotify(
      res.ok
        ? 'فایل Excel آماده و برای دانلود ارسال شد'
        : 'مرورگر دانلود را مسدود کرد — از بخش پشتیبان‌گیری برای اشتراک‌گذاری فایل Excel استفاده کنید'
    );
  };

  const handleSectionPDF = () => {
    switch (category) {
      case 'sales':
        printSalesPDF(state, periodSales);
        break;
      case 'purchases':
        printPurchasesPDF(state, periodPurchases);
        break;
      case 'debts':
        printDebtsPDF(state, state.debts);
        break;
      case 'receivables':
        printReceivablesPDF(state, state.receivables);
        break;
      case 'inventory':
        printInventoryPDF(state, state.inventory);
        break;
      case 'profit_loss':
        printTransactionsPDF(state, periodTx, rangeLabel);
        break;
    }
    onNotify('صفحه خروجی PDF / چاپ آماده شد');
  };

  const handleFullPDF = () => {
    printFullSystemPDF(state);
    onNotify('گزارش جامع PDF کل سیستم آماده شد');
  };

  const kpiCards = (() => {
    if (category === 'sales') {
      return [
        { label: 'جمع کل فروش', value: formatMoney(salesTotals.total, currency, exchangeRates), tone: 'text-sky-700' },
        { label: 'پرداخت / رسید', value: formatMoney(salesTotals.paid, currency, exchangeRates), tone: 'text-emerald-700' },
        { label: 'مانده طلب', value: formatMoney(salesTotals.remaining, currency, exchangeRates), tone: 'text-rose-700' },
        { label: 'سود کل', value: formatMoney(salesTotals.profit, currency, exchangeRates), tone: 'text-indigo-700' },
      ];
    }
    if (category === 'purchases') {
      return [
        { label: 'جمع کل خرید', value: formatMoney(purchaseTotals.total, currency, exchangeRates), tone: 'text-sky-700' },
        { label: 'پرداخت‌شده', value: formatMoney(purchaseTotals.paid, currency, exchangeRates), tone: 'text-emerald-700' },
        { label: 'مانده بدهی', value: formatMoney(purchaseTotals.remaining, currency, exchangeRates), tone: 'text-rose-700' },
      ];
    }
    if (category === 'debts') {
      return [
        { label: 'تعداد حساب‌ها', value: `${formatNumber(state.debts.length)} حساب`, tone: 'text-[var(--text-primary)]' },
        { label: 'جمع کل بدهی‌ها', value: formatMoney(debtsTotal, currency, exchangeRates), tone: 'text-rose-700' },
      ];
    }
    if (category === 'receivables') {
      return [
        { label: 'تعداد حساب‌ها', value: `${formatNumber(state.receivables.length)} حساب`, tone: 'text-[var(--text-primary)]' },
        { label: 'جمع کل طلب‌ها', value: formatMoney(receivablesTotal, currency, exchangeRates), tone: 'text-emerald-700' },
      ];
    }
    if (category === 'inventory') {
      return [
        { label: 'تعداد کل جفت', value: `${formatNumber(inventoryTotals.pairs)} جفت`, tone: 'text-sky-700' },
        { label: 'ارزش کل خرید', value: formatMoney(inventoryTotals.value, currency, exchangeRates), tone: 'text-[var(--text-primary)]' },
        { label: 'ارزش کل فروش', value: formatMoney(inventoryTotals.saleValue, currency, exchangeRates), tone: 'text-emerald-700' },
      ];
    }
    return [
      { label: 'سود ناخالص فروش', value: formatMoney(summary.grossSalesProfit, currency, exchangeRates), tone: 'text-sky-700' },
      { label: 'هزینه‌های دکان', value: formatMoney(summary.shopExpenses, currency, exchangeRates), tone: 'text-amber-700' },
      {
        label: 'سود خالص واقعی',
        value: `${summary.netProfit < 0 ? '-' : ''}${formatMoney(Math.abs(summary.netProfit), currency, exchangeRates)}`,
        tone: summary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700',
      },
      { label: 'کل دریافتی / رسید', value: formatMoney(summary.income, currency, exchangeRates), tone: 'text-indigo-700' },
    ];
  })();

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header & Period tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-extrabold text-white">گزارش‌های مالی و خروجی PDF</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)]">
            خروجی PDF کامل هر بخش با جمع کل، پرداخت، رسید و مانده — به‌همراه PDF جامع کل سیستم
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
          onSelect={(p) => {
            setPeriod(p);
            setFromDate('');
            setToDate('');
          }}
          styleVariant={state.settings.menuStyle}
          className="w-full sm:w-80 shrink-0"
        />
      </div>

      {/* Custom Shamsi Date Range Filter */}
      <div className="glass-dark rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-end gap-3 no-print">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-[var(--text-on-dark-muted)] mb-1">از تاریخ</p>
          <ShamsiDateInput
            value={fromDate || ''}
            onChange={setFromDate}
            dateSystem={dateSystem}
            label="از تاریخ"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-[var(--text-on-dark-muted)] mb-1">تا تاریخ</p>
          <ShamsiDateInput
            value={toDate || ''}
            onChange={setToDate}
            dateSystem={dateSystem}
            label="تا تاریخ"
          />
        </div>
        {hasCustomRange && (
          <button
            type="button"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
            className="h-11 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            پاک کردن بازه
          </button>
        )}
      </div>

      {/* 6 Report Selector Tiles */}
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

      {/* Full System PDF banner */}
      <div className="glass-dark rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/25 border border-rose-300/40 text-rose-200 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-white">گزارش جامع PDF کل دفتر مالی</p>
            <p className="text-[11px] text-[var(--text-on-dark-muted)]">
              شامل تمام فروش‌ها، خریدها، طلب‌ها، بدهی‌ها، موجودی انبار و تراکنش‌ها با جمع کل
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleFullPDF}
          className="btn-danger h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          PDF جامع کل سیستم
        </button>
      </div>

      {/* Printable Report Sheet */}
      <div className="print-only-sheet glass-panel rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/10">
          <div>
            <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
              {appName} — {REPORT_TILES.find((t) => t.id === category)?.label}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              بازه زمانی: {rangeLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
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
              onClick={handleSectionPDF}
              className="btn-danger h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              خروجی PDF این بخش
            </button>
            <button
              type="button"
              onClick={handleSectionPDF}
              className="btn-primary h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              چاپ
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div
          className={`grid grid-cols-2 ${
            kpiCards.length === 4 ? 'lg:grid-cols-4' : kpiCards.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
          } gap-3`}
        >
          {kpiCards.map((card) => (
            <div key={card.label} className="glass-soft rounded-xl p-4 text-center">
              <p className="text-xs font-medium text-[var(--text-muted)]">{card.label}</p>
              <p className={`text-base sm:text-lg font-extrabold tabular-nums mt-1 ${card.tone}`}>
                {card.value}
              </p>
            </div>
          ))}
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
          {category === 'sales' && (
            <table className="w-full text-sm text-right">
              <thead className="bg-[var(--accent)] text-white">
                <tr>
                  <th className="px-3 py-2.5 font-bold">تاریخ</th>
                  <th className="px-3 py-2.5 font-bold">مشتری</th>
                  <th className="px-3 py-2.5 font-bold">لاستیک</th>
                  <th className="px-3 py-2.5 font-bold">جفت</th>
                  <th className="px-3 py-2.5 font-bold">جمع کل</th>
                  <th className="px-3 py-2.5 font-bold">پرداخت / رسید</th>
                  <th className="px-3 py-2.5 font-bold">مانده</th>
                  <th className="px-3 py-2.5 font-bold">سود</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {periodSales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--text-muted)]">
                      هیچ فروشی در این بازه زمانی ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  periodSales.map((s) => (
                    <tr key={s.id} className={s.returned ? 'opacity-55 line-through' : ''}>
                      <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                        {formatDate(s.date, dateSystem)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {s.customerName}
                        {s.returned && (
                          <span className="mr-1.5 inline-block no-underline px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            مرجوع شده
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {s.brand} <span dir="ltr">{s.size}</span>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{formatNumber(s.pairs)}</td>
                      <td className="px-3 py-2.5 font-bold tabular-nums whitespace-nowrap">
                        {formatMoney(s.total, currency, exchangeRates)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                        {formatMoney(s.paid, currency, exchangeRates)}
                      </td>
                      <td
                        className={`px-3 py-2.5 font-bold tabular-nums whitespace-nowrap ${
                          s.remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatMoney(s.remaining, currency, exchangeRates)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-indigo-700 tabular-nums whitespace-nowrap">
                        {formatMoney(s.profit, currency, exchangeRates)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {activeSales.length > 0 && (
                <tfoot className="bg-sky-50 font-extrabold text-[var(--text-primary)] border-t border-black/15">
                  <tr>
                    <td colSpan={3} className="px-3 py-2.5">
                      جمع کل ({formatNumber(activeSales.length)} فاکتور فعال)
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{formatNumber(salesTotals.pairs)}</td>
                    <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                      {formatMoney(salesTotals.total, currency)}
                    </td>
                    <td className="px-3 py-2.5 text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatMoney(salesTotals.paid, currency)}
                    </td>
                    <td className="px-3 py-2.5 text-rose-700 tabular-nums whitespace-nowrap">
                      {formatMoney(salesTotals.remaining, currency)}
                    </td>
                    <td className="px-3 py-2.5 text-indigo-700 tabular-nums whitespace-nowrap">
                      {formatMoney(salesTotals.profit, currency)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}

          {category === 'purchases' && (
            <table className="w-full text-sm text-right">
              <thead className="bg-[var(--accent)] text-white">
                <tr>
                  <th className="px-3 py-2.5 font-bold">تاریخ</th>
                  <th className="px-3 py-2.5 font-bold">فروشنده</th>
                  <th className="px-3 py-2.5 font-bold">لاستیک</th>
                  <th className="px-3 py-2.5 font-bold">جفت</th>
                  <th className="px-3 py-2.5 font-bold">جمع کل</th>
                  <th className="px-3 py-2.5 font-bold">پرداخت‌شده</th>
                  <th className="px-3 py-2.5 font-bold">مانده بدهی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {periodPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                      هیچ خریدی در این بازه زمانی ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  periodPurchases.map((p) => (
                    <tr key={p.id} className={p.returned ? 'opacity-55 line-through' : ''}>
                      <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                        {formatDate(p.date, dateSystem)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {p.supplierName}
                        {p.returned && (
                          <span className="mr-1.5 inline-block no-underline px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            مرجوع شده
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {p.brand} <span dir="ltr">{p.size}</span>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{formatNumber(p.pairs)}</td>
                      <td className="px-3 py-2.5 font-bold tabular-nums whitespace-nowrap">
                        {formatMoney(p.total, currency, exchangeRates)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                        {formatMoney(p.paid, currency, exchangeRates)}
                      </td>
                      <td
                        className={`px-3 py-2.5 font-bold tabular-nums whitespace-nowrap ${
                          p.remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatMoney(p.remaining, currency, exchangeRates)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {activePurchases.length > 0 && (
                <tfoot className="bg-sky-50 font-extrabold text-[var(--text-primary)] border-t border-black/15">
                  <tr>
                    <td colSpan={3} className="px-3 py-2.5">
                      جمع کل ({formatNumber(activePurchases.length)} فاکتور فعال)
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{formatNumber(purchaseTotals.pairs)}</td>
                    <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                      {formatMoney(purchaseTotals.total, currency)}
                    </td>
                    <td className="px-3 py-2.5 text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatMoney(purchaseTotals.paid, currency)}
                    </td>
                    <td className="px-3 py-2.5 text-rose-700 tabular-nums whitespace-nowrap">
                      {formatMoney(purchaseTotals.remaining, currency)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}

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
              <tfoot className="bg-sky-50 font-extrabold border-t border-black/15">
                <tr>
                  <td colSpan={3} className="px-4 py-2.5">
                    جمع کل بدهی‌ها ({formatNumber(state.debts.length)} حساب)
                  </td>
                  <td className="px-4 py-2.5 text-rose-700 tabular-nums">
                    {formatMoney(debtsTotal, currency)}
                  </td>
                </tr>
              </tfoot>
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
              <tfoot className="bg-sky-50 font-extrabold border-t border-black/15">
                <tr>
                  <td colSpan={3} className="px-4 py-2.5">
                    جمع کل طلب‌ها ({formatNumber(state.receivables.length)} حساب)
                  </td>
                  <td className="px-4 py-2.5 text-emerald-700 tabular-nums">
                    {formatMoney(receivablesTotal, currency)}
                  </td>
                </tr>
              </tfoot>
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
              <tfoot className="bg-sky-50 font-extrabold border-t border-black/15">
                <tr>
                  <td colSpan={2} className="px-4 py-2.5">
                    جمع کل ({formatNumber(state.inventory.length)} قلم)
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{formatNumber(inventoryTotals.pairs)} جفت</td>
                  <td className="px-4 py-2.5">—</td>
                  <td className="px-4 py-2.5 tabular-nums">
                    {formatMoney(inventoryTotals.value, currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}

          {category === 'profit_loss' && (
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
                {periodTx.map((t) => (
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
                        {t.type === 'income' ? 'دریافتی / رسید' : 'پرداختی'}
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
              <tfoot className="bg-sky-50 font-extrabold border-t border-black/15">
                <tr>
                  <td colSpan={2} className="px-4 py-2.5">
                    جمع دریافتی: {formatMoney(summary.income, currency)} | جمع پرداختی:{' '}
                    {formatMoney(summary.expense, currency)}
                  </td>
                  <td colSpan={2} className="px-4 py-2.5 tabular-nums text-left">
                    مانده: {formatMoney(summary.balance, currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
