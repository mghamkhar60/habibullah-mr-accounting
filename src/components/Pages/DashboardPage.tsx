import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CalendarClock,
  CreditCard,
  FileBarChart2,
  Handshake,
  Images,
  Package,
  PlusCircle,
  Printer,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AppState, PageId, ReportPeriod } from '../../types';
import {
  getAllVisiblePhotos,
  getDisplayPhotoSrc,
  getResolvedPhotoMeta,
  SHOP_BANNER_POSTER,
} from '../../data/tireCatalog';
import {
  formatDate,
  formatMoney,
  formatNumber,
  getDueStatus,
  getPersianWeekDays,
  getWeekRangeLabel,
  isInPeriod,
} from '../../utils/format';
import { getTranslations } from '../../i18n/translations';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';
import { SummaryDonutChart, WeeklyBarChart } from '../Charts';
import { GlassTabBar } from '../GlassMenuBar';

interface DashboardPageProps {
  state: AppState;
  onNavigate: (page: PageId) => void;
  onOpenPhotos: (photoId?: string) => void;
}

const PERIOD_LABELS: Record<ReportPeriod, string> = {
  week: 'هفته جاری',
  month: 'ماه جاری',
  year: 'سال جاری',
  all: 'همه سوابق',
};

export function DashboardPage({ state, onNavigate, onOpenPhotos }: DashboardPageProps) {
  const [period, setPeriod] = useState<ReportPeriod>('week');
  const { currency, dateSystem, appName, subtitle, exchangeRates, language } = state.settings;
  const tr = getTranslations(language || 'fa');
  const lowThreshold = state.settings.lowStockThreshold ?? 3;
  const lowStockItems = useMemo(
    () => state.inventory.filter((i) => i.pairs <= lowThreshold),
    [state.inventory, lowThreshold]
  );
  const dueDebts = useMemo(
    () =>
      state.debts.filter((d) => {
        const st = getDueStatus(d.dueDate);
        return st.state === 'overdue' || st.state === 'soon';
      }),
    [state.debts]
  );
  const dueReceivables = useMemo(
    () =>
      state.receivables.filter((r) => {
        const st = getDueStatus(r.dueDate);
        return st.state === 'overdue' || st.state === 'soon';
      }),
    [state.receivables]
  );
  const visiblePhotos = useMemo(
    () => getAllVisiblePhotos(state.customPhotos, state.hiddenPhotoIds),
    [state.customPhotos, state.hiddenPhotoIds]
  );
  const featuredStrip = useMemo(() => {
    const art = visiblePhotos.filter((p) => Boolean(p.artSrc));
    const custom = visiblePhotos.filter((p) => Boolean(p.isCustom));
    return [...custom, ...art, ...visiblePhotos].filter(
      (p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx
    ).slice(0, 6);
  }, [visiblePhotos]);

  const filteredTx = useMemo(
    () => state.transactions.filter((t) => isInPeriod(t.date, period, dateSystem)),
    [state.transactions, period, dateSystem]
  );

  const stats = useMemo(() => {
    const income = filteredTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = filteredTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const allIncome = state.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const allExpense = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const totalBalance = allIncome - allExpense;

    const totalCostOfGoods = filteredTx
      .filter((t) => t.type === 'income' && t.costOfGoods)
      .reduce((s, t) => s + (t.costOfGoods || 0), 0);
    const profit =
      totalCostOfGoods > 0 ? income - totalCostOfGoods : income - expense;

    const totalDebts = state.debts.reduce((s, d) => s + d.amount, 0);
    const totalReceivables = state.receivables.reduce((s, r) => s + r.amount, 0);
    const totalStockValue = state.inventory.reduce(
      (s, i) => s + i.pairs * i.purchasePrice,
      0
    );
    const totalPairs = state.inventory.reduce((s, i) => s + i.pairs, 0);

    return {
      income,
      expense,
      totalBalance,
      profit,
      totalDebts,
      totalReceivables,
      totalStockValue,
      totalPairs,
    };
  }, [filteredTx, state.transactions, state.debts, state.receivables, state.inventory]);

  const weeklyBarData = useMemo(() => {
    const weekDays = getPersianWeekDays();
    return weekDays.map((day) => {
      const dayTxs = state.transactions.filter((t) => t.date === day.iso);
      return {
        label: day.label,
        income: dayTxs
          .filter((t) => t.type === 'income')
          .reduce((s, t) => s + t.amount, 0),
        expense: dayTxs
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + t.amount, 0),
      };
    });
  }, [state.transactions]);

  const recentTx = useMemo(
    () =>
      [...state.transactions]
        .sort((a, b) => (b.date === a.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)))
        .slice(0, 5),
    [state.transactions]
  );

  const quickActions: {
    id: PageId;
    label: string;
    desc: string;
    icon: typeof Store;
    tone: string;
  }[] = [
    {
      id: 'sale',
      label: 'فروش لاستیک',
      desc: 'ثبت فاکتور و رسید',
      icon: ShoppingCart,
      tone: 'bg-emerald-600 text-white',
    },
    {
      id: 'purchase',
      label: 'خرید لاستیک',
      desc: 'افزایش موجودی انبار',
      icon: Store,
      tone: 'bg-sky-600 text-white',
    },
    {
      id: 'new-transaction',
      label: 'ثبت تراکنش',
      desc: 'دریافتی یا پرداختی',
      icon: PlusCircle,
      tone: 'bg-teal-600 text-white',
    },
    {
      id: 'receivables',
      label: 'طلب‌ها',
      desc: formatMoney(stats.totalReceivables, currency),
      icon: Handshake,
      tone: 'bg-indigo-600 text-white',
    },
    {
      id: 'debts',
      label: 'بدهی‌ها',
      desc: formatMoney(stats.totalDebts, currency),
      icon: CreditCard,
      tone: 'bg-rose-600 text-white',
    },
    {
      id: 'inventory',
      label: 'موجودی انبار',
      desc: `${formatNumber(stats.totalPairs)} جفت`,
      icon: Package,
      tone: 'bg-amber-600 text-white',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hero Banner matching the MR Tire Shop mockup */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[#042d38] shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[168px]">
          <div className="md:col-span-7 p-6 flex flex-col justify-between gap-4 z-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400 to-teal-700 flex items-center justify-center text-white font-extrabold text-lg shadow-lg shrink-0">
                  MR
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-white truncate">
                    {appName}
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-on-dark-muted)] truncate">
                    {subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white tabular-nums">
                <Calendar className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>{getWeekRangeLabel(dateSystem)}</span>
              </div>

              <GlassTabBar
                options={[
                  { id: 'week' as ReportPeriod, label: 'هفته جاری' },
                  { id: 'month' as ReportPeriod, label: 'ماه جاری' },
                  { id: 'year' as ReportPeriod, label: 'سال جاری' },
                  { id: 'all' as ReportPeriod, label: 'همه سوابق' },
                ]}
                activeId={period}
                onSelect={setPeriod}
                styleVariant={state.settings.menuStyle}
                className="w-full sm:w-auto"
              />
            </div>
          </div>

          <div className="md:col-span-5 relative min-h-[140px] md:min-h-full overflow-hidden">
            <ImageWithFallback
              src={APP_IMAGES.heroTires}
              alt="لاستیک‌های مدرن فروشگاه MR"
              fallbackKind="banner"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#042d38]/30 to-[#042d38] pointer-events-none" />
          </div>
        </div>
      </section>

      {/* 4 KPI Cards matching the mockup */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)]">موجودی کل</p>
            <p
              className={`text-base sm:text-lg font-extrabold tabular-nums truncate ${
                stats.totalBalance >= 0 ? 'text-[var(--text-primary)]' : 'text-rose-700'
              }`}
            >
              {stats.totalBalance < 0 ? '-' : ''}
              {formatNumber(Math.abs(stats.totalBalance))}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {currency === 'AFN' ? 'افغانی' : currency === 'USD' ? 'دالر' : 'تومان'}
            </p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              دریافتی ({PERIOD_LABELS[period]})
            </p>
            <p className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums truncate">
              {formatNumber(stats.income)}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {currency === 'AFN' ? 'افغانی' : currency === 'USD' ? 'دالر' : 'تومان'}
            </p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              پرداختی ({PERIOD_LABELS[period]})
            </p>
            <p className="text-base sm:text-lg font-extrabold text-rose-700 tabular-nums truncate">
              {formatNumber(stats.expense)}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {currency === 'AFN' ? 'افغانی' : currency === 'USD' ? 'دالر' : 'تومان'}
            </p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)]">سود و زیان</p>
            <p
              className={`text-base sm:text-lg font-extrabold tabular-nums truncate ${
                stats.profit >= 0 ? 'text-indigo-700' : 'text-rose-700'
              }`}
            >
              {stats.profit < 0 ? '-' : ''}
              {formatNumber(Math.abs(stats.profit))}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {currency === 'AFN' ? 'افغانی' : currency === 'USD' ? 'دالر' : 'تومان'}
            </p>
          </div>
        </div>
      </section>

      {/* Low Stock & Due Date Smart Alerts */}
      {(lowStockItems.length > 0 || dueDebts.length > 0 || dueReceivables.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lowStockItems.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="rounded-2xl bg-amber-50/95 border border-amber-300 px-4 py-3 text-right flex items-start gap-3 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-amber-950">
                  {tr.common.lowStockAlert} ({lowStockItems.length} قلم)
                </p>
                <p className="text-[11px] font-semibold text-amber-900 truncate mt-0.5">
                  {lowStockItems.map((i) => `${i.brand} (${i.pairs} جفت)`).join(' · ')}
                </p>
              </div>
            </button>
          )}
          {(dueDebts.length > 0 || dueReceivables.length > 0) && (
            <button
              type="button"
              onClick={() => onNavigate(dueReceivables.length > 0 ? 'receivables' : 'debts')}
              className="rounded-2xl bg-rose-50/95 border border-rose-300 px-4 py-3 text-right flex items-start gap-3 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <CalendarClock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-rose-950">
                  {tr.common.dueAlert}
                </p>
                <p className="text-[11px] font-semibold text-rose-900 truncate mt-0.5">
                  {dueReceivables.length > 0 ? `${dueReceivables.length} طلب سررسیددار ` : ''}
                  {dueDebts.length > 0 ? `${dueDebts.length} بدهی سررسیددار` : ''}
                </p>
              </div>
            </button>
          )}
        </section>
      )}

      {/* Quick Action Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => onNavigate(act.id)}
              className="glass-panel rounded-2xl p-3.5 text-right flex flex-col gap-2.5 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${act.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {act.label}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums truncate mt-0.5">
                  {act.desc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Charts Split */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 glass-panel rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              نمودار مالی این هفته
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
            >
              <FileBarChart2 className="w-4 h-4" />
              گزارش کامل
            </button>
          </div>
          <div className="flex-1 flex items-center">
            <WeeklyBarChart data={weeklyBarData} currency={currency} height={220} />
          </div>
        </div>

        <div className="xl:col-span-5 glass-panel rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] mb-4">
              خلاصه مالی ({PERIOD_LABELS[period]})
            </h2>
            <SummaryDonutChart
              income={stats.income}
              expense={stats.expense}
              currency={currency}
            />
          </div>
          <div className="mt-5 pt-4 border-t border-black/10 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[var(--text-muted)]">ارزش کل انبار</p>
              <p className="font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                {formatMoney(stats.totalStockValue, currency)}
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)]">خالص طلب / بدهی</p>
              <p className="font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                {formatMoney(stats.totalReceivables - stats.totalDebts, currency)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="glass-panel rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">آخرین تراکنش‌ها</h2>
          <button
            type="button"
            onClick={() => onNavigate('archive')}
            className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
          >
            مشاهده همه
          </button>
        </div>

        {recentTx.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--text-muted)]">
            هنوز تراکنشی ثبت نشده است.
          </div>
        ) : (
          <div className="divide-y divide-black/8">
            {recentTx.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="w-5 h-5" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {tx.description}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                      {tx.category}
                      <span className="mx-1.5">·</span>
                      {formatDate(tx.date, dateSystem)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                    tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Artistic Tire Studio Photos Strip */}
      <section className="glass-dark rounded-2xl p-4 sm:p-5 space-y-3 border border-white/15 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-300" />
            <h2 className="text-base font-extrabold text-white">
              گالری عکس‌های هنری و واقعی لاستیک‌ها
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenPhotos()}
            className="h-9 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-300/40 text-cyan-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Images className="w-4 h-4" />
            مشاهده همه ({visiblePhotos.length})
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {featuredStrip.map((photo) => {
            const meta = getResolvedPhotoMeta(photo, state.photoMeta);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => onOpenPhotos(photo.id)}
                className="group relative aspect-square rounded-xl overflow-hidden border border-white/15 hover:border-cyan-300 transition-all cursor-pointer"
                title={`${meta.brand} — کلیک برای مشاهده همه عکس‌ها`}
              >
                <ImageWithFallback
                  src={getDisplayPhotoSrc(photo, true)}
                  alt={meta.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/85 to-transparent text-[10px] font-bold text-white text-center truncate">
                  {meta.brand}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Shop Showcase Banner using the user's real shop poster */}
      <section className="glass-dark rounded-2xl overflow-hidden border border-white/15 shadow-lg">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center">
          <div className="md:col-span-5 bg-[#042d38] overflow-hidden">
            <ImageWithFallback
              src={SHOP_BANNER_POSTER}
              alt="پوستر لاستیک‌فروشی حبیب‌الله نورزایی"
              className="w-full h-48 md:h-full object-cover object-center"
            />
          </div>
          <div className="md:col-span-7 p-5 space-y-3">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                لاستیک‌فروشی حبیب‌الله نورزایی
              </h2>
              <p className="text-xs text-[var(--text-on-dark-muted)] mt-1">
                برندهای تخصصی: <span className="font-bold text-cyan-200" dir="ltr">SICURO · ROCKPILLAR · ARIVO · X-RAN</span>
              </p>
              {state.profile.shopAddress && (
                <p className="text-xs text-white/80 mt-1.5 leading-relaxed">
                  {state.profile.shopAddress}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="h-9 px-3.5 rounded-xl bg-white/12 hover:bg-white/22 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-cyan-300" />
                تنظیم چاپگر ۶ سانتی / بلوتوث
              </button>
              <button
                type="button"
                onClick={() => onNavigate('trash')}
                className="h-9 px-3.5 rounded-xl bg-white/12 hover:bg-white/22 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-rose-300" />
                سطل زباله
                {state.trash.length > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {state.trash.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
