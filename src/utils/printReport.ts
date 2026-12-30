import {
  AppState,
  DebtItem,
  PaperSizeId,
  PurchaseRecord,
  ReceiptData,
  ReceivableItem,
  SaleRecord,
  TireItem,
  Transaction,
} from '../types';
import {
  formatDate,
  formatMoney,
  formatNumber,
  getCurrencyLabel,
  getTodayISO,
} from './format';

function esc(val: string | number | undefined): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printHtmlDocument(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const trigger = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  // Allow fonts/layout to settle before calling print
  if (doc.readyState === 'complete') {
    window.setTimeout(trigger, 280);
  } else {
    iframe.onload = () => window.setTimeout(trigger, 280);
  }
}

function buildReportShell(
  state: AppState,
  title: string,
  subtitle: string,
  summaryCards: { label: string; value: string; tone?: 'green' | 'red' | 'blue' | 'slate' }[],
  bodyHtml: string,
  paperSize: PaperSizeId
): string {
  const isThermal = paperSize === 'thermal58';
  const printDate = formatDate(getTodayISO(), state.settings.dateSystem);
  const shopName = state.settings.appName;
  const shopSub = state.settings.subtitle;
  const shopAddress = state.settings.print.showShopAddress ? state.profile.shopAddress : '';
  const shopPhone = state.profile.phone;
  const footerNote = state.settings.print.showFooterNote ? state.settings.print.footerNote : '';

  const cardsHtml = summaryCards
    .map((c) => {
      const color =
        c.tone === 'green'
          ? '#047857'
          : c.tone === 'red'
          ? '#b91c1c'
          : c.tone === 'blue'
          ? '#0369a1'
          : '#0f172a';
      return `<div class="kpi"><span class="kpi-l">${esc(c.label)}</span><strong class="kpi-v" style="color:${color}">${esc(c.value)}</strong></div>`;
    })
    .join('');

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${esc(title)} — ${esc(shopName)}</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet" />
<style>
  @page {
    size: ${isThermal ? '58mm auto' : 'A4 portrait'};
    margin: ${isThermal ? '2mm' : '12mm'};
  }
  * { box-sizing: border-box; }
  body {
    font-family: "Vazirmatn", Tahoma, Arial, sans-serif;
    direction: rtl;
    margin: 0;
    padding: ${isThermal ? '2mm' : '0'};
    color: #0f172a;
    background: #fff;
    font-size: ${isThermal ? '10px' : '12px'};
    line-height: 1.5;
  }
  .header {
    border-bottom: 2px solid #0e7490;
    padding-bottom: 10px;
    margin-bottom: 14px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    flex-wrap: wrap;
  }
  .title { font-size: ${isThermal ? '13px' : '18px'}; font-weight: 800; color: #062b35; margin: 0; }
  .meta { font-size: ${isThermal ? '9px' : '11px'}; color: #475569; margin: 2px 0 0; }
  .kpis {
    display: grid;
    grid-template-columns: repeat(${isThermal ? '2' : Math.min(summaryCards.length, 4)}, 1fr);
    gap: 8px;
    margin-bottom: 14px;
  }
  .kpi {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 8px 10px;
    background: #f8fafc;
  }
  .kpi-l { display: block; font-size: ${isThermal ? '9px' : '10px'}; color: #475569; font-weight: 600; }
  .kpi-v { display: block; font-size: ${isThermal ? '11px' : '14px'}; font-weight: 800; font-variant-numeric: tabular-nums; margin-top: 2px; }
  h3 { font-size: ${isThermal ? '11px' : '13px'}; font-weight: 800; color: #0e7490; margin: 16px 0 6px; padding-bottom: 4px; border-bottom: 1px solid #cbd5e1; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: ${isThermal ? '9px' : '11px'}; }
  th, td { border: 1px solid #cbd5e1; padding: ${isThermal ? '3px 4px' : '6px 8px'}; text-align: right; }
  th { background: #0e7490; color: #fff; font-weight: 700; }
  tbody tr:nth-child(even) { background: #f8fafc; }
  tfoot td { background: #e0f2fe; font-weight: 800; color: #062b35; }
  .num { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ltr { direction: ltr; display: inline-block; unicode-bidi: embed; }
  .green { color: #047857; font-weight: 700; }
  .red { color: #b91c1c; font-weight: 700; }
  .empty { text-align: center; color: #64748b; padding: 14px; }
  .footer {
    margin-top: 18px;
    padding-top: 10px;
    border-top: 1px dashed #94a3b8;
    font-size: ${isThermal ? '8.5px' : '10px'};
    color: #475569;
    text-align: center;
  }
  .signs {
    display: flex;
    justify-content: space-between;
    margin-top: 24px;
    font-size: 11px;
    color: #334155;
  }
  .sign-box { width: 30%; text-align: center; border-top: 1px solid #64748b; padding-top: 6px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">${esc(title)}</h1>
      <p class="meta">${esc(shopName)}${shopSub ? ` — ${esc(shopSub)}` : ''}</p>
      ${subtitle ? `<p class="meta">${esc(subtitle)}</p>` : ''}
    </div>
    <div style="text-align:left">
      <p class="meta num">تاریخ گزارش: ${esc(printDate)}</p>
      ${shopPhone ? `<p class="meta num">تماس: <span class="ltr">${esc(shopPhone)}</span></p>` : ''}
    </div>
  </div>
  ${summaryCards.length > 0 ? `<div class="kpis">${cardsHtml}</div>` : ''}
  ${bodyHtml}
  ${!isThermal ? `<div class="signs"><div class="sign-box">مهر و امضای فروشنده</div><div class="sign-box">تایید حسابدار</div><div class="sign-box">مهر / امضای طرف حساب</div></div>` : ''}
  <div class="footer">
    ${shopAddress ? `<div>${esc(shopAddress)}</div>` : ''}
    ${footerNote ? `<div style="margin-top:2px;font-weight:700">${esc(footerNote)}</div>` : ''}
  </div>
</body>
</html>`;
}

function salesTableHtml(state: AppState, list: SaleRecord[]): string {
  const { currency, dateSystem } = state.settings;
  if (list.length === 0) return '<p class="empty">هیچ فروشی ثبت نشده است.</p>';
  const totalSum = list.reduce((s, x) => s + x.total, 0);
  const paidSum = list.reduce((s, x) => s + x.paid, 0);
  const remSum = list.reduce((s, x) => s + x.remaining, 0);
  const profitSum = list.reduce((s, x) => s + x.profit, 0);
  const pairsSum = list.reduce((s, x) => s + x.pairs, 0);

  const rows = list
    .map(
      (s, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td class="num">${esc(formatDate(s.date, dateSystem))}</td>
        <td><strong>${esc(s.customerName)}</strong>${s.plateNumber ? `<br/><span class="ltr" style="font-size:9px;color:#475569">${esc(s.plateNumber)}</span>` : ''}</td>
        <td>${esc(s.brand)} <span class="ltr">${esc(s.size)}</span></td>
        <td class="num">${formatNumber(s.pairs)}</td>
        <td class="num">${formatNumber(s.pricePerPair)}</td>
        <td class="num"><strong>${formatNumber(s.total)}</strong></td>
        <td class="num green">${formatNumber(s.paid)}</td>
        <td class="num ${s.remaining > 0 ? 'red' : 'green'}">${formatNumber(s.remaining)}</td>
        <td class="num green">${formatNumber(s.profit)}</td>
      </tr>`
    )
    .join('');

  return `<table>
    <thead><tr>
      <th>#</th><th>تاریخ</th><th>مشتری / پلاک</th><th>لاستیک</th><th>جفت</th>
      <th>قیمت جفت</th><th>جمع کل (${esc(getCurrencyLabel(currency))})</th>
      <th>پرداخت / رسید</th><th>مانده</th><th>سود</th>
    </tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr>
      <td colspan="4">جمع کل (${list.length} فاکتور)</td>
      <td class="num">${formatNumber(pairsSum)}</td>
      <td>—</td>
      <td class="num">${formatNumber(totalSum)}</td>
      <td class="num green">${formatNumber(paidSum)}</td>
      <td class="num red">${formatNumber(remSum)}</td>
      <td class="num green">${formatNumber(profitSum)}</td>
    </tr></tfoot>
  </table>`;
}

function purchasesTableHtml(state: AppState, list: PurchaseRecord[]): string {
  const { currency, dateSystem } = state.settings;
  if (list.length === 0) return '<p class="empty">هیچ خریدی ثبت نشده است.</p>';
  const totalSum = list.reduce((s, x) => s + x.total, 0);
  const paidSum = list.reduce((s, x) => s + x.paid, 0);
  const remSum = list.reduce((s, x) => s + x.remaining, 0);
  const pairsSum = list.reduce((s, x) => s + x.pairs, 0);

  const rows = list
    .map(
      (p, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td class="num">${esc(formatDate(p.date, dateSystem))}</td>
        <td><strong>${esc(p.supplierName)}</strong></td>
        <td>${esc(p.brand)} <span class="ltr">${esc(p.size)}</span></td>
        <td class="num">${formatNumber(p.pairs)}</td>
        <td class="num">${formatNumber(p.pricePerPair)}</td>
        <td class="num"><strong>${formatNumber(p.total)}</strong></td>
        <td class="num green">${formatNumber(p.paid)}</td>
        <td class="num ${p.remaining > 0 ? 'red' : 'green'}">${formatNumber(p.remaining)}</td>
      </tr>`
    )
    .join('');

  return `<table>
    <thead><tr>
      <th>#</th><th>تاریخ</th><th>فروشنده</th><th>لاستیک</th><th>جفت</th>
      <th>قیمت جفت</th><th>جمع کل (${esc(getCurrencyLabel(currency))})</th>
      <th>پرداخت‌شده</th><th>مانده بدهی</th>
    </tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr>
      <td colspan="4">جمع کل (${list.length} فاکتور)</td>
      <td class="num">${formatNumber(pairsSum)}</td>
      <td>—</td>
      <td class="num">${formatNumber(totalSum)}</td>
      <td class="num green">${formatNumber(paidSum)}</td>
      <td class="num red">${formatNumber(remSum)}</td>
    </tr></tfoot>
  </table>`;
}

function debtsTableHtml(state: AppState, list: DebtItem[]): string {
  const { currency, dateSystem } = state.settings;
  if (list.length === 0) return '<p class="empty">هیچ بدهی فعالی ثبت نشده است.</p>';
  const sum = list.reduce((s, x) => s + x.amount, 0);
  const rows = list
    .map(
      (d, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td><strong>${esc(d.supplierName)}</strong></td>
        <td class="num"><span class="ltr">${esc(d.phone || '-')}</span></td>
        <td>${esc(d.description || '-')}</td>
        <td class="num">${esc(formatDate(d.updatedAt, dateSystem))}</td>
        <td class="num red">${formatMoney(d.amount, currency)}</td>
      </tr>`
    )
    .join('');

  return `<table>
    <thead><tr><th>#</th><th>نام فروشنده / شرکت</th><th>تماس</th><th>توضیحات</th><th>تاریخ</th><th>مبلغ بدهی</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="5">جمع کل بدهی‌ها (${list.length} حساب)</td><td class="num red">${formatMoney(sum, currency)}</td></tr></tfoot>
  </table>`;
}

function receivablesTableHtml(state: AppState, list: ReceivableItem[]): string {
  const { currency, dateSystem } = state.settings;
  if (list.length === 0) return '<p class="empty">هیچ طلبی ثبت نشده است.</p>';
  const sum = list.reduce((s, x) => s + x.amount, 0);
  const rows = list
    .map(
      (r, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td><strong>${esc(r.customerName)}</strong></td>
        <td class="num"><span class="ltr">${esc(r.phone || '-')}</span></td>
        <td class="num"><span class="ltr">${esc(r.plateNumber || '-')}</span></td>
        <td>${esc(r.description || '-')}</td>
        <td class="num">${esc(formatDate(r.updatedAt, dateSystem))}</td>
        <td class="num green">${formatMoney(r.amount, currency)}</td>
      </tr>`
    )
    .join('');

  return `<table>
    <thead><tr><th>#</th><th>نام مشتری</th><th>تماس</th><th>پلاک</th><th>توضیحات</th><th>تاریخ</th><th>مبلغ طلب</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="6">جمع کل طلب‌ها (${list.length} حساب)</td><td class="num green">${formatMoney(sum, currency)}</td></tr></tfoot>
  </table>`;
}

function inventoryTableHtml(state: AppState, list: TireItem[]): string {
  const { currency } = state.settings;
  if (list.length === 0) return '<p class="empty">انبار خالی است.</p>';
  const pairsSum = list.reduce((s, x) => s + x.pairs, 0);
  const valueSum = list.reduce((s, x) => s + x.pairs * x.purchasePrice, 0);
  const saleValueSum = list.reduce((s, x) => s + x.pairs * x.salePrice, 0);
  const rows = list
    .map(
      (item, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td><strong>${esc(item.brand)}</strong></td>
        <td class="num"><span class="ltr">${esc(item.size)}</span></td>
        <td class="num">${formatNumber(item.pairs)}</td>
        <td class="num">${formatNumber(item.purchasePrice)}</td>
        <td class="num">${formatNumber(item.salePrice)}</td>
        <td class="num"><strong>${formatNumber(item.pairs * item.purchasePrice)}</strong></td>
      </tr>`
    )
    .join('');

  return `<table>
    <thead><tr><th>#</th><th>برند</th><th>سایز</th><th>تعداد جفت</th><th>قیمت خرید</th><th>قیمت فروش</th><th>ارزش کل خرید (${esc(getCurrencyLabel(currency))})</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr>
      <td colspan="3">جمع کل (${list.length} قلم)</td>
      <td class="num">${formatNumber(pairsSum)} جفت</td>
      <td>—</td>
      <td class="num">${formatNumber(saleValueSum)}</td>
      <td class="num">${formatNumber(valueSum)}</td>
    </tr></tfoot>
  </table>`;
}

function transactionsTableHtml(state: AppState, list: Transaction[]): string {
  const { currency, dateSystem } = state.settings;
  if (list.length === 0) return '<p class="empty">هیچ تراکنشی ثبت نشده است.</p>';
  const incomeSum = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenseSum = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const rows = list
    .map(
      (t, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td class="num">${esc(formatDate(t.date, dateSystem))}</td>
        <td>${t.type === 'income' ? '<span class="green">دریافتی / رسید</span>' : '<span class="red">پرداختی</span>'}</td>
        <td>${esc(t.category)}</td>
        <td>${esc(t.description)}</td>
        <td>${esc(t.partyName || '-')}</td>
        <td class="num ${t.type === 'income' ? 'green' : 'red'}">${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount, currency)}</td>
      </tr>`
    )
    .join('');

  return `<table>
    <thead><tr><th>#</th><th>تاریخ</th><th>نوع</th><th>دسته</th><th>شرح</th><th>طرف حساب</th><th>مبلغ</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr>
      <td colspan="4">جمع دریافتی: ${formatMoney(incomeSum, currency)} | جمع پرداختی: ${formatMoney(expenseSum, currency)}</td>
      <td colspan="3" class="num ${incomeSum - expenseSum >= 0 ? 'green' : 'red'}">مانده: ${formatMoney(incomeSum - expenseSum, currency)}</td>
    </tr></tfoot>
  </table>`;
}

// --- Public Per-Section PDF Exporters ---

export function printSalesPDF(state: AppState, list: SaleRecord[] = state.sales): void {
  const { currency } = state.settings;
  const total = list.reduce((s, x) => s + x.total, 0);
  const paid = list.reduce((s, x) => s + x.paid, 0);
  const remaining = list.reduce((s, x) => s + x.remaining, 0);
  const profit = list.reduce((s, x) => s + x.profit, 0);

  const html = buildReportShell(
    state,
    'گزارش کامل فروش لاستیک',
    `تعداد کل فاکتورها: ${formatNumber(list.length)}`,
    [
      { label: 'جمع کل فروش', value: formatMoney(total, currency), tone: 'blue' },
      { label: 'جمع پرداخت / رسید', value: formatMoney(paid, currency), tone: 'green' },
      { label: 'جمع مانده طلب', value: formatMoney(remaining, currency), tone: 'red' },
      { label: 'سود کل فروش', value: formatMoney(profit, currency), tone: 'green' },
    ],
    salesTableHtml(state, list),
    'a4'
  );
  printHtmlDocument(html);
}

export function printPurchasesPDF(state: AppState, list: PurchaseRecord[] = state.purchases): void {
  const { currency } = state.settings;
  const total = list.reduce((s, x) => s + x.total, 0);
  const paid = list.reduce((s, x) => s + x.paid, 0);
  const remaining = list.reduce((s, x) => s + x.remaining, 0);

  const html = buildReportShell(
    state,
    'گزارش کامل خرید لاستیک',
    `تعداد کل فاکتورها: ${formatNumber(list.length)}`,
    [
      { label: 'جمع کل خرید', value: formatMoney(total, currency), tone: 'blue' },
      { label: 'جمع پرداخت‌شده', value: formatMoney(paid, currency), tone: 'green' },
      { label: 'جمع مانده به فروشنده', value: formatMoney(remaining, currency), tone: 'red' },
    ],
    purchasesTableHtml(state, list),
    'a4'
  );
  printHtmlDocument(html);
}

export function printDebtsPDF(state: AppState, list: DebtItem[] = state.debts): void {
  const { currency } = state.settings;
  const total = list.reduce((s, x) => s + x.amount, 0);
  const html = buildReportShell(
    state,
    'گزارش کامل بدهی‌ها',
    `تعداد کل حساب‌های بدهی: ${formatNumber(list.length)}`,
    [
      { label: 'تعداد طلبکاران', value: `${formatNumber(list.length)} حساب`, tone: 'slate' },
      { label: 'جمع کل بدهی‌ها', value: formatMoney(total, currency), tone: 'red' },
    ],
    debtsTableHtml(state, list),
    'a4'
  );
  printHtmlDocument(html);
}

export function printReceivablesPDF(
  state: AppState,
  list: ReceivableItem[] = state.receivables
): void {
  const { currency } = state.settings;
  const total = list.reduce((s, x) => s + x.amount, 0);
  const html = buildReportShell(
    state,
    'گزارش کامل طلب‌ها',
    `تعداد کل حساب‌های طلب: ${formatNumber(list.length)}`,
    [
      { label: 'تعداد بدهکاران', value: `${formatNumber(list.length)} حساب`, tone: 'slate' },
      { label: 'جمع کل طلب‌ها', value: formatMoney(total, currency), tone: 'green' },
    ],
    receivablesTableHtml(state, list),
    'a4'
  );
  printHtmlDocument(html);
}

export function printInventoryPDF(state: AppState, list: TireItem[] = state.inventory): void {
  const { currency } = state.settings;
  const pairs = list.reduce((s, x) => s + x.pairs, 0);
  const buyVal = list.reduce((s, x) => s + x.pairs * x.purchasePrice, 0);
  const sellVal = list.reduce((s, x) => s + x.pairs * x.salePrice, 0);
  const html = buildReportShell(
    state,
    'گزارش کامل موجودی انبار لاستیک',
    `تعداد اقلام: ${formatNumber(list.length)}`,
    [
      { label: 'تعداد کل جفت', value: `${formatNumber(pairs)} جفت`, tone: 'blue' },
      { label: 'ارزش کل خرید', value: formatMoney(buyVal, currency), tone: 'slate' },
      { label: 'ارزش کل فروش', value: formatMoney(sellVal, currency), tone: 'green' },
    ],
    inventoryTableHtml(state, list),
    'a4'
  );
  printHtmlDocument(html);
}

export function printTransactionsPDF(
  state: AppState,
  list: Transaction[] = state.transactions,
  periodSubtitle = 'کل دوره'
): void {
  const { currency } = state.settings;
  const income = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const html = buildReportShell(
    state,
    'گزارش کامل تراکنش‌ها',
    `بازه زمانی: ${periodSubtitle} | تعداد: ${formatNumber(list.length)}`,
    [
      { label: 'جمع دریافتی / رسید', value: formatMoney(income, currency), tone: 'green' },
      { label: 'جمع پرداختی', value: formatMoney(expense, currency), tone: 'red' },
      {
        label: 'مانده خالص',
        value: formatMoney(income - expense, currency),
        tone: income - expense >= 0 ? 'blue' : 'red',
      },
    ],
    transactionsTableHtml(state, list),
    'a4'
  );
  printHtmlDocument(html);
}

export function printFullSystemPDF(state: AppState): void {
  const { currency } = state.settings;
  const income = state.transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expense = state.transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const totalSales = state.sales.reduce((s, x) => s + x.total, 0);
  const totalPurchases = state.purchases.reduce((s, x) => s + x.total, 0);
  const totalDebts = state.debts.reduce((s, x) => s + x.amount, 0);
  const totalReceivables = state.receivables.reduce((s, x) => s + x.amount, 0);
  const stockValue = state.inventory.reduce((s, x) => s + x.pairs * x.purchasePrice, 0);

  const body = `
    <h3>۱. لیست فروش‌ها (جمع کل: ${formatMoney(totalSales, currency)})</h3>
    ${salesTableHtml(state, state.sales)}
    <h3>۲. لیست خریدها (جمع کل: ${formatMoney(totalPurchases, currency)})</h3>
    ${purchasesTableHtml(state, state.purchases)}
    <h3>۳. طلب‌ها (جمع کل: ${formatMoney(totalReceivables, currency)})</h3>
    ${receivablesTableHtml(state, state.receivables)}
    <h3>۴. بدهی‌ها (جمع کل: ${formatMoney(totalDebts, currency)})</h3>
    ${debtsTableHtml(state, state.debts)}
    <h3>۵. موجودی انبار (ارزش کل: ${formatMoney(stockValue, currency)})</h3>
    ${inventoryTableHtml(state, state.inventory)}
    <h3>۶. آرشیو تراکنش‌ها</h3>
    ${transactionsTableHtml(state, state.transactions)}
  `;

  const html = buildReportShell(
    state,
    'گزارش جامع کامل دفتر مالی',
    'شامل تمامی بخش‌های فروش، خرید، طلب‌ها، بدهی‌ها، انبار و تراکنش‌ها',
    [
      { label: 'کل دریافتی / رسید', value: formatMoney(income, currency), tone: 'green' },
      { label: 'کل پرداختی', value: formatMoney(expense, currency), tone: 'red' },
      { label: 'مانده صندوق', value: formatMoney(income - expense, currency), tone: 'blue' },
      { label: 'ارزش موجودی انبار', value: formatMoney(stockValue, currency), tone: 'slate' },
    ],
    body,
    'a4'
  );
  printHtmlDocument(html);
}

export function printReceiptDocument(
  state: AppState,
  receipt: ReceiptData,
  paperSize: PaperSizeId = state.settings.print.paperSize
): void {
  const { currency, dateSystem, appName, subtitle, print } = state.settings;
  const isThermal = paperSize === 'thermal58';
  const title =
    receipt.kind === 'debt-payment'
      ? 'رسید پرداخت بدهی'
      : receipt.kind === 'sale'
      ? 'فاکتور فروش لاستیک'
      : 'رسید دریافت پول';

  const formattedDate = formatDate(receipt.date, dateSystem);
  const partyLabel = receipt.kind === 'debt-payment' ? 'فروشنده' : 'مشتری';
  const amountLabel = receipt.kind === 'debt-payment' ? 'مبلغ پرداختی' : 'مبلغ دریافتی';

  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${esc(title)} #${esc(receipt.id)}</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet" />
<style>
  @page {
    size: ${isThermal ? '58mm auto' : 'A4 portrait'};
    margin: ${isThermal ? '1.5mm' : '18mm'};
  }
  * { box-sizing: border-box; }
  body {
    font-family: "Vazirmatn", Tahoma, Arial, sans-serif;
    direction: rtl;
    margin: 0;
    padding: ${isThermal ? '2mm' : '0'};
    background: #fff;
    color: #000;
    width: ${isThermal ? '54mm' : '100%'};
    font-size: ${isThermal ? '10.5px' : '13px'};
    line-height: 1.55;
  }
  .box {
    max-width: ${isThermal ? '54mm' : '520px'};
    margin: 0 auto;
    border: ${isThermal ? 'none' : '1.5px solid #0e7490'};
    border-radius: ${isThermal ? '0' : '12px'};
    padding: ${isThermal ? '0' : '24px'};
  }
  .center { text-align: center; }
  .shop { font-size: ${isThermal ? '13.5px' : '20px'}; font-weight: 800; margin: 0; }
  .sub { font-size: ${isThermal ? '9.5px' : '12px'}; margin: 2px 0; color: #111; }
  .sep { border: 0; border-top: 1px dashed #000; margin: ${isThermal ? '6px 0' : '12px 0'}; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; padding: ${isThermal ? '2px 0' : '5px 0'}; }
  .row-total { font-size: ${isThermal ? '12px' : '16px'}; font-weight: 800; padding: ${isThermal ? '4px 0' : '8px 0'}; }
  .num { font-variant-numeric: tabular-nums; }
  .ltr { direction: ltr; display: inline-block; unicode-bidi: embed; }
  .footer { text-align: center; font-size: ${isThermal ? '8.5px' : '11px'}; margin-top: 8px; }
</style>
</head>
<body>
  <div class="box">
    <div class="center">
      <p class="shop">${esc(appName)}</p>
      ${subtitle ? `<p class="sub">${esc(subtitle)}</p>` : ''}
      ${state.profile.phone ? `<p class="sub num">تماس: <span class="ltr">${esc(state.profile.phone)}</span></p>` : ''}
      ${state.profile.whatsapp ? `<p class="sub num">واتساپ: <span class="ltr">${esc(state.profile.whatsapp)}</span></p>` : ''}
    </div>
    <hr class="sep" />
    <div class="center" style="font-weight:800;font-size:${isThermal ? '11.5px' : '15px'}">${esc(title)}</div>
    <div class="row"><span>شماره رسید:</span><strong class="num ltr">${esc(receipt.id)}</strong></div>
    <div class="row"><span>تاریخ:</span><strong class="num">${esc(formattedDate)}</strong></div>
    <hr class="sep" />
    <div class="row"><span>${esc(partyLabel)}:</span><strong>${esc(receipt.partyName)}</strong></div>
    ${receipt.phone ? `<div class="row"><span>شماره تماس:</span><span class="num ltr">${esc(receipt.phone)}</span></div>` : ''}
    ${receipt.plateNumber ? `<div class="row"><span>پلاک موتر:</span><span class="num ltr">${esc(receipt.plateNumber)}</span></div>` : ''}
    ${receipt.itemsSummary ? `<div class="row"><span>کالا:</span><strong>${esc(receipt.itemsSummary)}</strong></div>` : ''}
    <div class="row"><span>بابت:</span><span>${esc(receipt.reason)}</span></div>
    <hr class="sep" />
    ${typeof receipt.totalAmount === 'number' ? `<div class="row"><span>جمع کل فاکتور:</span><strong class="num">${esc(formatMoney(receipt.totalAmount, currency))}</strong></div>` : ''}
    <div class="row row-total"><span>${esc(amountLabel)}:</span><strong class="num">${esc(formatMoney(receipt.amount, currency))}</strong></div>
    ${typeof receipt.remainingAmount === 'number' && receipt.remainingAmount > 0 ? `<div class="row" style="font-weight:800"><span>مانده حساب:</span><strong class="num">${esc(formatMoney(receipt.remainingAmount, currency))}</strong></div>` : `<div class="center" style="font-size:${isThermal ? '9.5px' : '11px'};font-weight:700">✓ تسویه کامل</div>`}
    <hr class="sep" />
    <div class="footer">
      ${print.showShopAddress && state.profile.shopAddress ? `<div>${esc(state.profile.shopAddress)}</div>` : ''}
      ${print.showFooterNote && print.footerNote ? `<div style="margin-top:3px;font-weight:700">${esc(print.footerNote)}</div>` : ''}
    </div>
  </div>
</body>
</html>`;

  printHtmlDocument(html);
}
