import { AppState, CurrencyId, DateSystem } from '../types';

export const CURRENCY_LABELS: Record<CurrencyId, string> = {
  AFN: 'افغانی',
  USD: 'دالر',
  IRT: 'تومان',
};

export function getCurrencyLabel(currency: CurrencyId): string {
  return CURRENCY_LABELS[currency] || 'افغانی';
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('en-US');
}

export function formatMoney(value: number, currency: CurrencyId): string {
  return `${formatNumber(value)} ${getCurrencyLabel(currency)}`;
}

export function parseNumericInput(raw: string): number {
  const normalized = raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/,/g, '')
    .replace(/[^0-9.]/g, '');
  const firstDot = normalized.indexOf('.');
  const clean =
    firstDot >= 0
      ? normalized.slice(0, firstDot + 1) + normalized.slice(firstDot + 1).replace(/\./g, '')
      : normalized;
  if (!clean) return 0;
  const parsed = Number(clean);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateISO(iso: string, deltaDays: number): string {
  const parts = iso.split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + deltaDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toLatinDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\u200E\u200F\u061C]/g, '');
}

export function formatDate(iso: string, dateSystem: DateSystem): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);

  if (dateSystem === 'miladi') {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}/${m}/${d}`;
  }

  try {
    const formatted = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
    return toLatinDigits(formatted);
  } catch {
    return iso.replace(/-/g, '/');
  }
}

export function getPersianWeekDays(): { iso: string; label: string }[] {
  const labels = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const today = new Date();
  // JS getDay(): Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
  // Persian week starts Saturday (offset 0) -> Friday (offset 6)
  const diffFromSaturday = (today.getDay() + 1) % 7;
  const saturday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - diffFromSaturday);

  return labels.map((label, idx) => {
    const d = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + idx);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return { iso: `${y}-${m}-${day}`, label };
  });
}

export function getWeekRangeLabel(dateSystem: DateSystem): string {
  const days = getPersianWeekDays();
  return `${formatDate(days[0].iso, dateSystem)} - ${formatDate(days[6].iso, dateSystem)}`;
}

export function isInPeriod(iso: string, period: 'week' | 'month' | 'year' | 'all'): boolean {
  if (period === 'all') return true;
  if (!iso) return false;
  const today = getTodayISO();
  if (period === 'week') {
    const days = getPersianWeekDays();
    return iso >= days[0].iso && iso <= days[6].iso;
  }
  if (period === 'month') {
    return iso.slice(0, 7) === today.slice(0, 7);
  }
  if (period === 'year') {
    return iso.slice(0, 4) === today.slice(0, 4);
  }
  return true;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function downloadBlob(content: BlobPart, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportJSONBackup(state: AppState): void {
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: '2.0',
      data: state,
    },
    null,
    2
  );
  downloadBlob(payload, `mr-financial-backup-${getTodayISO()}.json`, 'application/json;charset=utf-8');
}

function escapeCSV(val: string | number | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCSV(state: AppState): void {
  const header = ['تاریخ', 'نوع', 'دسته‌بندی', 'شرح', 'طرف حساب', `مبلغ (${state.settings.currency})`];
  const rows = state.transactions.map((t) => [
    formatDate(t.date, state.settings.dateSystem),
    t.type === 'income' ? 'دریافتی' : 'پرداختی',
    t.category,
    t.description,
    t.partyName || '-',
    t.type === 'income' ? t.amount : -t.amount,
  ]);
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCSV).join(',')).join('\r\n');
  downloadBlob(csv, `mr-transactions-${getTodayISO()}.csv`, 'text/csv;charset=utf-8');
}

function escapeHtml(val: string | number | undefined): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportExcel(state: AppState): void {
  const currency = getCurrencyLabel(state.settings.currency);
  const totalIn = state.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOut = state.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const txRows = state.transactions
    .map(
      (t) => `
      <tr>
        <td>${escapeHtml(formatDate(t.date, state.settings.dateSystem))}</td>
        <td>${t.type === 'income' ? 'دریافتی' : 'پرداختی'}</td>
        <td>${escapeHtml(t.category)}</td>
        <td>${escapeHtml(t.description)}</td>
        <td>${escapeHtml(t.partyName || '-')}</td>
        <td style="color:${t.type === 'income' ? '#059669' : '#dc2626'}">${formatNumber(t.amount)}</td>
      </tr>`
    )
    .join('');

  const invRows = state.inventory
    .map(
      (i) => `
      <tr>
        <td>${escapeHtml(i.brand)}</td>
        <td>${escapeHtml(i.size)}</td>
        <td>${escapeHtml(i.pairs)}</td>
        <td>${formatNumber(i.purchasePrice)}</td>
        <td>${formatNumber(i.salePrice)}</td>
        <td>${formatNumber(i.pairs * i.purchasePrice)}</td>
      </tr>`
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head>
      <meta charset="utf-8" />
      <style>
        body { direction: rtl; font-family: Tahoma, Arial, sans-serif; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 1px solid #94a3b8; padding: 6px 10px; text-align: right; }
        th { background: #0e7490; color: #fff; }
      </style>
    </head>
    <body>
      <h2>${escapeHtml(state.settings.appName)} — گزارش کامل مالی</h2>
      <p>کل دریافتی: ${formatNumber(totalIn)} ${escapeHtml(currency)} | کل پرداختی: ${formatNumber(totalOut)} ${escapeHtml(currency)} | مانده: ${formatNumber(totalIn - totalOut)} ${escapeHtml(currency)}</p>
      <h3>تراکنش‌ها</h3>
      <table>
        <thead><tr><th>تاریخ</th><th>نوع</th><th>دسته</th><th>شرح</th><th>طرف حساب</th><th>مبلغ (${escapeHtml(currency)})</th></tr></thead>
        <tbody>${txRows}</tbody>
      </table>
      <h3>موجودی انبار لاستیک</h3>
      <table>
        <thead><tr><th>برند</th><th>سایز</th><th>تعداد جفت</th><th>قیمت خرید</th><th>قیمت فروش</th><th>ارزش کل</th></tr></thead>
        <tbody>${invRows}</tbody>
      </table>
    </body>
    </html>
  `;
  downloadBlob(html, `mr-financial-report-${getTodayISO()}.xls`, 'application/vnd.ms-excel;charset=utf-8');
}
