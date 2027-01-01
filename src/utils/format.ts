import { AppState, CurrencyId, DateSystem, ExchangeRates } from '../types';
import {
  isCapacitorNative,
  saveAndShareNativeFile,
  shareNativeText,
} from './nativeBridge';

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

export function convertFromAFN(
  amountAFN: number,
  currency: CurrencyId,
  rates?: ExchangeRates
): number {
  if (!Number.isFinite(amountAFN)) return 0;
  if (currency === 'USD') {
    const afnPerUsd = rates?.afnPerUsd && rates.afnPerUsd > 0 ? rates.afnPerUsd : 70;
    return amountAFN / afnPerUsd;
  }
  if (currency === 'IRT') {
    const irtPerAfn = rates?.irtPerAfn && rates.irtPerAfn > 0 ? rates.irtPerAfn : 1000;
    return amountAFN * irtPerAfn;
  }
  return amountAFN;
}

export function formatMoney(
  value: number,
  currency: CurrencyId,
  rates?: ExchangeRates
): string {
  if (rates && currency !== 'AFN') {
    const converted = convertFromAFN(value, currency, rates);
    const formatted =
      currency === 'USD'
        ? converted.toLocaleString('en-US', { maximumFractionDigits: 2 })
        : formatNumber(converted);
    return `${formatted} ${getCurrencyLabel(currency)}`;
  }
  return `${formatNumber(value)} ${getCurrencyLabel(currency)}`;
}

export function getDueStatus(
  dueDate?: string
): { state: 'none' | 'overdue' | 'soon' | 'ok'; daysDiff: number } {
  if (!dueDate) return { state: 'none', daysDiff: 0 };
  const today = getTodayISO();
  const [ty, tm, td] = today.split('-').map(Number);
  const [dy, dm, dd] = dueDate.split('-').map(Number);
  if ([ty, tm, td, dy, dm, dd].some(Number.isNaN)) return { state: 'none', daysDiff: 0 };
  const tMs = new Date(ty, tm - 1, td, 12, 0, 0).getTime();
  const dMs = new Date(dy, dm - 1, dd, 12, 0, 0).getTime();
  const diff = Math.round((dMs - tMs) / 86400000);
  if (diff < 0) return { state: 'overdue', daysDiff: diff };
  if (diff <= 3) return { state: 'soon', daysDiff: diff };
  return { state: 'ok', daysDiff: diff };
}

export function normalizeWhatsappPhone(phone?: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('93') && digits.length >= 11) return digits;
  if (digits.startsWith('98') && digits.length >= 12) return digits;
  if (digits.startsWith('09') && digits.length === 11) return `98${digits.slice(1)}`;
  if (digits.startsWith('07') && digits.length === 10) return `93${digits.slice(1)}`;
  if (digits.startsWith('0')) return `93${digits.slice(1)}`;
  return digits;
}

export function toWhatsappReminderUrl(phone: string | undefined, message: string): string {
  const clean = normalizeWhatsappPhone(phone);
  const encoded = encodeURIComponent(message);
  return clean ? `https://wa.me/${clean}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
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

export const JALALI_MONTH_NAMES = [
  'حمل',
  'ثور',
  'جوزا',
  'سرطان',
  'اسد',
  'سنبله',
  'میزان',
  'عقرب',
  'قوس',
  'جدی',
  'دلو',
  'حوت',
];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

// Accurate Gregorian -> Jalali conversion (Kazimierz M. Borkowski / standard jalaali algorithm)
export function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    div(gy2 + 3, 4) -
    div(gy2 + 99, 100) +
    div(gy2 + 399, 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + div(days, 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + div(days - 186, 30);
    jd = 1 + ((days - 186) % 30);
  }
  return [jy, jm, jd];
}

// Accurate Jalali -> Gregorian conversion
export function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  let jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    div(jy2, 33) * 8 +
    div((jy2 % 33) + 3, 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * div(days, 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * div(--days, 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    gy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal_a = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  let gm = 0;
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) {
    gd -= sal_a[gm];
  }
  return [gy, gm, gd];
}

export function isJalaliLeapYear(jy: number): boolean {
  const [gy1, gm1, gd1] = jalaliToGregorian(jy, 12, 29);
  const [gy2, gm2, gd2] = jalaliToGregorian(jy + 1, 1, 1);
  const d1 = new Date(gy1, gm1 - 1, gd1, 12, 0, 0);
  const d2 = new Date(gy2, gm2 - 1, gd2, 12, 0, 0);
  return Math.round((d2.getTime() - d1.getTime()) / 86400000) === 2;
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function isoToJalali(iso: string): [number, number, number] {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    const now = new Date();
    return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }
  return gregorianToJalali(parts[0], parts[1], parts[2]);
}

export function jalaliToIso(jy: number, jm: number, jd: number): string {
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

export function formatDate(iso: string, dateSystem: DateSystem): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;

  if (dateSystem === 'miladi') {
    const y = parts[0];
    const m = String(parts[1]).padStart(2, '0');
    const d = String(parts[2]).padStart(2, '0');
    return `${y}/${m}/${d}`;
  }

  const [jy, jm, jd] = gregorianToJalali(parts[0], parts[1], parts[2]);
  return `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
}

export function formatDateWithMonthName(iso: string, dateSystem: DateSystem): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  if (dateSystem === 'miladi') {
    return formatDate(iso, 'miladi');
  }
  const [jy, jm, jd] = gregorianToJalali(parts[0], parts[1], parts[2]);
  return `${jd} ${JALALI_MONTH_NAMES[jm - 1]} ${jy}`;
}

export function getJalaliWeekdayIndex(jy: number, jm: number, jd: number): number {
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  const dt = new Date(gy, gm - 1, gd, 12, 0, 0);
  // Saturday = 0, Sunday = 1, ..., Friday = 6
  return (dt.getDay() + 1) % 7;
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
  if (dateSystem === 'shamsi') {
    const [sy, sm, sd] = isoToJalali(days[0].iso);
    const [ey, em, ed] = isoToJalali(days[6].iso);
    if (sy === ey && sm === em) {
      return `${sd} - ${ed} ${JALALI_MONTH_NAMES[em - 1]} ${ey}`;
    }
    return `${sd} ${JALALI_MONTH_NAMES[sm - 1]} - ${ed} ${JALALI_MONTH_NAMES[em - 1]} ${ey}`;
  }
  return `${formatDate(days[0].iso, dateSystem)} - ${formatDate(days[6].iso, dateSystem)}`;
}

export function isInPeriod(
  iso: string,
  period: 'week' | 'month' | 'year' | 'all',
  dateSystem: DateSystem = 'shamsi'
): boolean {
  if (period === 'all') return true;
  if (!iso) return false;
  const today = getTodayISO();
  if (period === 'week') {
    const days = getPersianWeekDays();
    return iso >= days[0].iso && iso <= days[6].iso;
  }
  if (dateSystem === 'shamsi') {
    const [ty, tm] = isoToJalali(today);
    const [iy, im] = isoToJalali(iso);
    if (period === 'month') return ty === iy && tm === im;
    if (period === 'year') return ty === iy;
  } else {
    if (period === 'month') return iso.slice(0, 7) === today.slice(0, 7);
    if (period === 'year') return iso.slice(0, 4) === today.slice(0, 4);
  }
  return true;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface ExportResult {
  ok: boolean;
  content: string;
  filename: string;
  mime: string;
}

export function downloadBlob(content: BlobPart, filename: string, mime: string): boolean {
  if (isCapacitorNative() && typeof content === 'string') {
    void saveAndShareNativeFile({
      title: filename,
      text: filename,
      content,
      filename,
      mime,
      openShare: true,
    });
    return true;
  }

  try {
    const blob = new Blob([content], { type: mime });
    const nav = navigator as Navigator & {
      msSaveOrOpenBlob?: (b: Blob, name: string) => boolean;
    };
    if (nav.msSaveOrOpenBlob) {
      return nav.msSaveOrOpenBlob(blob, filename);
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
      URL.revokeObjectURL(url);
    }, 60000);
    return true;
  } catch {
    return false;
  }
}

export async function shareTextOrFile(opts: {
  title: string;
  text: string;
  content: string;
  filename: string;
  mime: string;
}): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (isCapacitorNative()) {
    const res = await saveAndShareNativeFile({
      title: opts.title,
      text: opts.text,
      content: opts.content,
      filename: opts.filename,
      mime: opts.mime,
      openShare: true,
    });
    if (res.ok) return res.shared ? 'shared' : 'downloaded';
    const textShared = await shareNativeText(opts.title, opts.text);
    if (textShared) return 'shared';
  }

  try {
    const file = new File([opts.content], opts.filename, { type: opts.mime });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: opts.title,
        text: opts.text,
        files: [file],
      });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    // Fall through to text share or download
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title: opts.title, text: opts.text });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
  }

  const ok = downloadBlob(opts.content, opts.filename, opts.mime);
  return ok ? 'downloaded' : 'cancelled';
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function buildJSONBackup(state: AppState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: '2.1',
      data: state,
    },
    null,
    2
  );
}

export function exportJSONBackup(state: AppState): ExportResult {
  const content = buildJSONBackup(state);
  const filename = `mr-financial-backup-${getTodayISO()}.json`;
  const mime = 'application/json;charset=utf-8';
  const ok = downloadBlob(content, filename, mime);
  return { ok, content, filename, mime };
}

function escapeCSV(val: string | number | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCSV(state: AppState): ExportResult {
  const header = ['تاریخ', 'نوع', 'دسته‌بندی', 'شرح', 'طرف حساب', `مبلغ (${state.settings.currency})`];
  const rows = state.transactions.map((t) => [
    formatDate(t.date, state.settings.dateSystem),
    t.type === 'income' ? 'دریافتی' : 'پرداختی',
    t.category,
    t.description,
    t.partyName || '-',
    t.type === 'income' ? t.amount : -t.amount,
  ]);
  const content = '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCSV).join(',')).join('\r\n');
  const filename = `mr-transactions-${getTodayISO()}.csv`;
  const mime = 'text/csv;charset=utf-8';
  const ok = downloadBlob(content, filename, mime);
  return { ok, content, filename, mime };
}

function escapeHtml(val: string | number | undefined): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportExcel(state: AppState): ExportResult {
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

  const saleRows = state.sales
    .map(
      (s) => `
      <tr>
        <td>${escapeHtml(formatDate(s.date, state.settings.dateSystem))}</td>
        <td>${escapeHtml(s.customerName)}</td>
        <td>${escapeHtml(s.customerPhone || '-')}</td>
        <td>${escapeHtml(s.plateNumber || '-')}</td>
        <td>${escapeHtml(`${s.brand} ${s.size}`)}</td>
        <td>${escapeHtml(s.pairs)}</td>
        <td>${formatNumber(s.total)}</td>
        <td>${formatNumber(s.paid)}</td>
        <td>${formatNumber(s.remaining)}</td>
        <td style="color:#059669">${formatNumber(s.profit)}</td>
      </tr>`
    )
    .join('');

  const purchaseRows = state.purchases
    .map(
      (p) => `
      <tr>
        <td>${escapeHtml(formatDate(p.date, state.settings.dateSystem))}</td>
        <td>${escapeHtml(p.supplierName)}</td>
        <td>${escapeHtml(`${p.brand} ${p.size}`)}</td>
        <td>${escapeHtml(p.pairs)}</td>
        <td>${formatNumber(p.pricePerPair)}</td>
        <td>${formatNumber(p.total)}</td>
        <td>${formatNumber(p.paid)}</td>
        <td style="color:#dc2626">${formatNumber(p.remaining)}</td>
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

  const content = `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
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
      <h3>لیست فروش‌ها</h3>
      <table>
        <thead><tr><th>تاریخ</th><th>مشتری</th><th>شماره</th><th>پلاک</th><th>لاستیک</th><th>تعداد جفت</th><th>جمع کل</th><th>پرداختی</th><th>مانده</th><th>سود</th></tr></thead>
        <tbody>${saleRows}</tbody>
      </table>
      <h3>لیست خریدها</h3>
      <table>
        <thead><tr><th>تاریخ</th><th>فروشنده</th><th>لاستیک</th><th>تعداد جفت</th><th>قیمت جفت</th><th>جمع کل</th><th>پرداختی</th><th>مانده</th></tr></thead>
        <tbody>${purchaseRows}</tbody>
      </table>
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
    </html>`;
  const filename = `mr-financial-report-${getTodayISO()}.xls`;
  const mime = 'application/vnd.ms-excel;charset=utf-8';
  const ok = downloadBlob(content, filename, mime);
  return { ok, content, filename, mime };
}
