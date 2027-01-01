import {
  AppState,
  CustomerRecord,
  DebtItem,
  FontFamilyId,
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

const PRINT_FONT_LINKS =
  '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Lalezar&family=Noto+Naskh+Arabic:wght@400;600;700&family=Noto+Nastaliq+Urdu:wght@400;700&family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet" />';

function getPrintFontCss(font: FontFamilyId): string {
  switch (font) {
    case 'thuluth':
      return '"Aref Ruqaa", "B Thuluth", "Amiri", "Vazirmatn", serif';
    case 'naskh':
      return '"Noto Naskh Arabic", "B Naskh", "Amiri", "Vazirmatn", serif';
    case 'nastaliq':
      return '"Noto Nastaliq Urdu", "IranNastaliq", "Amiri", serif';
    case 'nazanin':
      return '"B Nazanin", "Amiri", "Noto Naskh Arabic", "Vazirmatn", serif';
    case 'titr':
      return '"B Titr", "Lalezar", "Vazirmatn", sans-serif';
    case 'tahoma':
      return 'Tahoma, "Vazirmatn", Arial, sans-serif';
    case 'system':
      return 'system-ui, -apple-system, "Segoe UI", "Vazirmatn", sans-serif';
    default:
      return '"Vazirmatn", Tahoma, Arial, sans-serif';
  }
}

export interface PrintableDocument {
  title: string;
  html: string;
  paperSize: PaperSizeId;
  filename: string;
}

type PreviewHandler = (doc: PrintableDocument) => void;
let previewHandler: PreviewHandler | null = null;

export function setReportPreviewHandler(handler: PreviewHandler | null): void {
  previewHandler = handler;
}

function printHtmlDocument(
  html: string,
  title = 'گزارش مالی',
  paperSize: PaperSizeId = 'a4',
  filename = `mr-report-${getTodayISO()}.html`
): void {
  if (previewHandler) {
    previewHandler({ title, html, paperSize, filename });
    return;
  }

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
      }, 2000);
    }
  };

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
  const { print, fontFamily } = state.settings;
  const isThermal = paperSize === 'thermal58' || paperSize === 'thermal80';
  const pageSizeCss =
    paperSize === 'thermal58' ? '58mm auto' : paperSize === 'thermal80' ? '80mm auto' : 'A4 portrait';
  const marginMm = typeof print.marginMm === 'number' ? Math.max(0, Math.min(25, print.marginMm)) : 2;
  const scaleFactor = print.fontScale === 'sm' ? 0.9 : print.fontScale === 'lg' ? 1.14 : 1;
  const baseFontPx = (isThermal ? 10 : 12) * scaleFactor;
  const printDate = formatDate(getTodayISO(), state.settings.dateSystem);
  const shopName = (print.headerTitle || '').trim() || state.settings.appName;
  const shopSub = (print.headerSubtitle || '').trim() || state.settings.subtitle;
  const shopAddress = print.showShopAddress
    ? (print.customAddress || '').trim() || state.profile.shopAddress
    : '';
  const shopPhone = print.showShopPhone !== false
    ? (print.headerPhone || '').trim() || state.profile.phone
    : '';
  const shopWhatsapp = print.showWhatsapp !== false
    ? (print.headerWhatsapp || '').trim() || state.profile.whatsapp || ''
    : '';
  const footerNote = print.showFooterNote ? print.footerNote : '';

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
${PRINT_FONT_LINKS}
<style>
  @page {
    size: ${pageSizeCss};
    margin: ${isThermal ? `${marginMm}mm` : `${Math.max(6, marginMm + 8)}mm`};
  }
  * { box-sizing: border-box; }
  body {
    font-family: ${getPrintFontCss(fontFamily)};
    direction: rtl;
    margin: 0;
    padding: ${isThermal ? `${marginMm}mm` : '0'};
    color: #0f172a;
    background: #fff;
    font-size: ${baseFontPx.toFixed(1)}px;
    line-height: 1.55;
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
    ${print.align === 'center' ? 'text-align:center;justify-content:center;' : ''}
  }
  .title { font-size: ${isThermal ? '1.3em' : '1.5em'}; font-weight: 800; color: #062b35; margin: 0; }
  .meta { font-size: 0.9em; color: #475569; margin: 2px 0 0; }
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
  .kpi-l { display: block; font-size: 0.85em; color: #475569; font-weight: 600; }
  .kpi-v { display: block; font-size: 1.15em; font-weight: 800; font-variant-numeric: tabular-nums; margin-top: 2px; }
  h3 { font-size: 1.08em; font-weight: 800; color: #0e7490; margin: 16px 0 6px; padding-bottom: 4px; border-bottom: 1px solid #cbd5e1; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 0.9em; }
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
    font-size: 0.85em;
    color: #475569;
    text-align: center;
  }
  .signs {
    display: flex;
    justify-content: space-between;
    margin-top: 24px;
    font-size: 0.95em;
    color: #334155;
  }
  .sign-box { width: 30%; text-align: center; border-top: 1px solid #64748b; padding-top: 6px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      ${print.showHeaderTitle !== false ? `<h1 class="title">${esc(title)}</h1>` : ''}
      ${print.showHeaderTitle !== false || print.showHeaderSubtitle !== false ? `<p class="meta">${esc(shopName)}${print.showHeaderSubtitle !== false && shopSub ? ` — ${esc(shopSub)}` : ''}</p>` : ''}
      ${subtitle ? `<p class="meta">${esc(subtitle)}</p>` : ''}
    </div>
    <div style="text-align:${print.align === 'center' ? 'center' : 'left'}">
      ${print.showDate !== false ? `<p class="meta num">تاریخ گزارش: ${esc(printDate)}</p>` : ''}
      ${shopPhone ? `<p class="meta num">تماس: <span class="ltr">${esc(shopPhone)}</span></p>` : ''}
      ${shopWhatsapp ? `<p class="meta num">واتساپ: <span class="ltr">${esc(shopWhatsapp)}</span></p>` : ''}
    </div>
  </div>
  ${summaryCards.length > 0 ? `<div class="kpis">${cardsHtml}</div>` : ''}
  ${bodyHtml}
  ${!isThermal && print.showSignatures !== false ? `<div class="signs"><div class="sign-box">مهر و امضای فروشنده</div><div class="sign-box">تایید حسابدار</div><div class="sign-box">مهر / امضای طرف حساب</div></div>` : ''}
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
      (s, i) => `<tr style="${s.returned ? 'opacity:0.6;text-decoration:line-through' : ''}">
        <td class="num">${i + 1}</td>
        <td class="num">${esc(formatDate(s.date, dateSystem))}</td>
        <td><strong>${esc(s.customerName)}</strong>${s.returned ? ' <span class="red">(مرجوعی)</span>' : ''}${s.plateNumber ? `<br/><span class="ltr" style="font-size:9px;color:#475569">${esc(s.plateNumber)}</span>` : ''}</td>
        <td>${esc(s.brand)} <span class="ltr">${esc(s.size)}</span>${s.discount ? `<br/><span style="font-size:9px;color:#0369a1">تخفیف: ${formatNumber(s.discount)}</span>` : ''}</td>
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
  printHtmlDocument(html, 'گزارش کامل فروش لاستیک', 'a4', `mr-sales-${getTodayISO()}.html`);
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
  printHtmlDocument(html, 'گزارش کامل خرید لاستیک', 'a4', `mr-purchases-${getTodayISO()}.html`);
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
  printHtmlDocument(html, 'گزارش کامل بدهی‌ها', 'a4', `mr-debts-${getTodayISO()}.html`);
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
  printHtmlDocument(html, 'گزارش کامل طلب‌ها', 'a4', `mr-receivables-${getTodayISO()}.html`);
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
  printHtmlDocument(html, 'گزارش موجودی انبار', 'a4', `mr-inventory-${getTodayISO()}.html`);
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
  printHtmlDocument(html, 'گزارش کامل تراکنش‌ها', 'a4', `mr-transactions-${getTodayISO()}.html`);
}

export function printCustomerStatementPDF(
  state: AppState,
  customer: CustomerRecord,
  sales: SaleRecord[],
  receivables: ReceivableItem[]
): void {
  const { currency } = state.settings;
  const activeSales = sales.filter((s) => !s.returned);
  const totalBought = activeSales.reduce((s, x) => s + x.total, 0);
  const totalPaid = activeSales.reduce((s, x) => s + x.paid, 0);
  const totalReceivable = receivables.reduce((s, x) => s + x.amount, 0);

  const body = `
    <h3>مشخصات مشتری</h3>
    <table>
      <tbody>
        <tr><td><strong>نام مشتری</strong></td><td>${esc(customer.name)}</td><td><strong>شماره تماس</strong></td><td class="num ltr">${esc(customer.phone)}</td></tr>
        <tr><td><strong>پلاک موتر</strong></td><td class="num ltr">${esc(customer.plateNumber || '-')}</td><td><strong>شماره نگهبان</strong></td><td class="num ltr">${esc(customer.guardPhone || '-')}</td></tr>
      </tbody>
    </table>
    <h3>فاکتورهای فروش (${formatNumber(sales.length)})</h3>
    ${salesTableHtml(state, sales)}
    <h3>مانده حساب و طلب‌های فعال</h3>
    ${receivablesTableHtml(state, receivables)}
  `;

  const html = buildReportShell(
    state,
    `صورت‌حساب مشتری: ${customer.name}`,
    `شماره تماس: ${customer.phone}${customer.plateNumber ? ` | پلاک: ${customer.plateNumber}` : ''}`,
    [
      { label: 'جمع کل خریدها', value: formatMoney(totalBought, currency), tone: 'blue' },
      { label: 'جمع پرداختی‌ها', value: formatMoney(totalPaid, currency), tone: 'green' },
      { label: 'مانده بدهی مشتری', value: formatMoney(totalReceivable, currency), tone: totalReceivable > 0 ? 'red' : 'green' },
    ],
    body,
    'a4'
  );
  printHtmlDocument(
    html,
    `صورت‌حساب ${customer.name}`,
    'a4',
    `mr-customer-${customer.id}-${getTodayISO()}.html`
  );
}

export function printFullSystemPDF(state: AppState): void {
  const { currency } = state.settings;
  const income = state.transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expense = state.transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const totalSales = state.sales.filter((x) => !x.returned).reduce((s, x) => s + x.total, 0);
  const totalPurchases = state.purchases.filter((x) => !x.returned).reduce((s, x) => s + x.total, 0);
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
  printHtmlDocument(html, 'گزارش جامع کل دفتر مالی', 'a4', `mr-full-report-${getTodayISO()}.html`);
}

export function printReceiptDocument(
  state: AppState,
  receipt: ReceiptData,
  paperSize: PaperSizeId = state.settings.print.paperSize
): void {
  const { currency, dateSystem, appName, subtitle, print, fontFamily } = state.settings;
  const isThermal = paperSize === 'thermal58' || paperSize === 'thermal80';
  const thermalMm = paperSize === 'thermal80' ? '80mm' : '58mm';
  const thermalInnerMm = paperSize === 'thermal80' ? '74mm' : '54mm';
  const marginMm = typeof print.marginMm === 'number' ? Math.max(0, Math.min(25, print.marginMm)) : 2;
  const scaleFactor = print.fontScale === 'sm' ? 0.88 : print.fontScale === 'lg' ? 1.16 : 1;
  const baseFontPx = (isThermal ? 10.5 : 13) * scaleFactor;
  const centerAll = print.align === 'center';

  const headerTitle = (print.headerTitle || '').trim() || appName;
  const headerSubtitle = (print.headerSubtitle || '').trim() || subtitle;
  const shopPhone = (print.headerPhone || '').trim() || state.profile.phone;
  const shopWhatsapp = (print.headerWhatsapp || '').trim() || state.profile.whatsapp || '';
  const shopAddress = (print.customAddress || '').trim() || state.profile.shopAddress;

  const title =
    receipt.kind === 'debt-payment'
      ? 'رسید پرداخت بدهی'
      : receipt.kind === 'sale'
      ? 'فاکتور فروش لاستیک'
      : 'رسید دریافت پول';

  const formattedDate = formatDate(receipt.date, dateSystem);
  const partyLabel = receipt.kind === 'debt-payment' ? 'فروشنده' : 'مشتری';
  const amountLabel = receipt.kind === 'debt-payment' ? 'مبلغ پرداختی' : 'مبلغ دریافتی';

  const rowHtml = (label: string, value: string, extraClass = '') =>
    centerAll
      ? `<div class="center ${extraClass}"><span>${label}: </span><strong>${value}</strong></div>`
      : `<div class="row ${extraClass}"><span>${label}:</span>${value}</div>`;

  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${esc(title)} #${esc(receipt.id)}</title>
${PRINT_FONT_LINKS}
<style>
  @page {
    size: ${isThermal ? `${thermalMm} auto` : 'A4 portrait'};
    margin: ${isThermal ? `${marginMm}mm` : `${Math.max(8, marginMm + 10)}mm`};
  }
  * { box-sizing: border-box; }
  body {
    font-family: ${getPrintFontCss(fontFamily)};
    direction: rtl;
    margin: 0;
    padding: ${isThermal ? `${marginMm}mm` : '0'};
    background: #fff;
    color: #000;
    width: ${isThermal ? thermalInnerMm : '100%'};
    font-size: ${baseFontPx.toFixed(1)}px;
    line-height: 1.55;
  }
  .box {
    max-width: ${isThermal ? thermalInnerMm : '540px'};
    margin: 0 auto;
    border: ${isThermal ? 'none' : '1.5px solid #0e7490'};
    border-radius: ${isThermal ? '0' : '12px'};
    padding: ${isThermal ? '0' : '24px'};
  }
  .center { text-align: center; }
  .shop { font-size: ${isThermal ? '1.3em' : '1.55em'}; font-weight: 800; margin: 0; }
  .sub { font-size: 0.92em; margin: 2px 0; color: #111; }
  .sep { border: 0; border-top: 1px dashed #000; margin: ${isThermal ? '6px 0' : '12px 0'}; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; padding: ${isThermal ? '2px 0' : '5px 0'}; }
  .row-total { font-size: 1.18em; font-weight: 800; padding: ${isThermal ? '4px 0' : '8px 0'}; }
  .num { font-variant-numeric: tabular-nums; }
  .ltr { direction: ltr; display: inline-block; unicode-bidi: embed; }
  .footer { text-align: center; font-size: 0.85em; margin-top: 8px; }
  .signs { display: flex; justify-content: space-between; margin-top: 22px; font-size: 0.88em; gap: 16px; }
  .sign-box { flex: 1; text-align: center; border-top: 1px solid #475569; padding-top: 6px; }
</style>
</head>
<body>
  <div class="box">
    <div class="center">
      ${print.showHeaderTitle !== false ? `<p class="shop">${esc(headerTitle)}</p>` : ''}
      ${print.showHeaderSubtitle !== false && headerSubtitle ? `<p class="sub">${esc(headerSubtitle)}</p>` : ''}
      ${print.showShopPhone !== false && shopPhone ? `<p class="sub num">تماس: <span class="ltr">${esc(shopPhone)}</span></p>` : ''}
      ${print.showWhatsapp !== false && shopWhatsapp ? `<p class="sub num">واتساپ: <span class="ltr">${esc(shopWhatsapp)}</span></p>` : ''}
    </div>
    <hr class="sep" />
    <div class="center" style="font-weight:800;font-size:1.12em">${esc(title)}</div>
    ${print.showReceiptId !== false ? rowHtml('شماره رسید', `<strong class="num ltr">${esc(receipt.id)}</strong>`) : ''}
    ${print.showDate !== false ? rowHtml('تاریخ', `<strong class="num">${esc(formattedDate)}</strong>`) : ''}
    <hr class="sep" />
    ${rowHtml(esc(partyLabel), `<strong>${esc(receipt.partyName)}</strong>`)}
    ${print.showCustomerPhone !== false && receipt.phone ? rowHtml('شماره تماس', `<span class="num ltr">${esc(receipt.phone)}</span>`) : ''}
    ${print.showPlateNumber !== false && receipt.plateNumber ? rowHtml('پلاک موتر', `<span class="num ltr">${esc(receipt.plateNumber)}</span>`) : ''}
    ${print.showItemsSummary !== false && receipt.itemsSummary ? rowHtml('کالا', `<strong>${esc(receipt.itemsSummary)}</strong>`) : ''}
    ${print.showReason !== false && receipt.reason ? rowHtml('بابت', `<span>${esc(receipt.reason)}</span>`) : ''}
    <hr class="sep" />
    ${print.showTotalAmount !== false && typeof receipt.totalAmount === 'number' ? rowHtml('جمع کل فاکتور', `<strong class="num">${esc(formatMoney(receipt.totalAmount, currency))}</strong>`) : ''}
    ${rowHtml(esc(amountLabel), `<strong class="num">${esc(formatMoney(receipt.amount, currency))}</strong>`, 'row-total')}
    ${print.showRemaining !== false ? (typeof receipt.remainingAmount === 'number' && receipt.remainingAmount > 0 ? rowHtml('مانده حساب', `<strong class="num">${esc(formatMoney(receipt.remainingAmount, currency))}</strong>`) : `<div class="center" style="font-size:0.92em;font-weight:700">✓ تسویه کامل</div>`) : ''}
    ${!isThermal && print.showSignatures !== false ? `<div class="signs"><div class="sign-box">مهر و امضای فروشنده</div><div class="sign-box">امضای ${esc(partyLabel)}</div></div>` : ''}
    <hr class="sep" />
    <div class="footer">
      ${print.showShopAddress && shopAddress ? `<div>${esc(shopAddress)}</div>` : ''}
      ${print.showFooterNote && print.footerNote ? `<div style="margin-top:3px;font-weight:700">${esc(print.footerNote)}</div>` : ''}
    </div>
  </div>
</body>
</html>`;

  printHtmlDocument(
    html,
    `${title} #${receipt.id}`,
    paperSize,
    `mr-receipt-${receipt.id}-${getTodayISO()}.html`
  );
}
