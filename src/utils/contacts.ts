import { AppState } from '../types';
import { downloadBlob, getTodayISO } from './format';

export interface ContactEntry {
  name: string;
  phone: string;
  guardPhone?: string;
  plateNumber?: string;
  note?: string;
}

export function normalizePhone(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d+]/g, '')
    .trim();
}

function escapeVCard(val?: string): string {
  return String(val ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

function buildSingleVCard(entry: ContactEntry, orgName?: string): string {
  const cleanPhone = normalizePhone(entry.phone);
  const cleanGuard = normalizePhone(entry.guardPhone);
  const notes: string[] = [];
  if (entry.plateNumber) notes.push(`پلاک موتر: ${entry.plateNumber}`);
  if (entry.note) notes.push(entry.note);

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN;CHARSET=UTF-8:${escapeVCard(entry.name)}`,
    `N;CHARSET=UTF-8:;${escapeVCard(entry.name)};;;`,
  ];

  if (orgName) {
    lines.push(`ORG;CHARSET=UTF-8:${escapeVCard(orgName)}`);
  }
  if (cleanPhone) {
    lines.push(`TEL;TYPE=CELL,VOICE:${cleanPhone}`);
  }
  if (cleanGuard) {
    lines.push(`TEL;TYPE=HOME,VOICE:${cleanGuard}`);
  }
  if (notes.length > 0) {
    lines.push(`NOTE;CHARSET=UTF-8:${escapeVCard(notes.join(' | '))}`);
  }
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function collectAllContacts(state: AppState): ContactEntry[] {
  const map = new Map<string, ContactEntry>();

  const upsert = (entry: ContactEntry) => {
    const cleanName = entry.name.trim();
    const cleanPhone = normalizePhone(entry.phone);
    if (!cleanName || (!cleanPhone && !normalizePhone(entry.guardPhone))) return;
    const key = cleanName.toLowerCase();
    const prev = map.get(key);
    if (!prev) {
      map.set(key, {
        name: cleanName,
        phone: cleanPhone,
        guardPhone: normalizePhone(entry.guardPhone) || undefined,
        plateNumber: entry.plateNumber?.trim() || undefined,
        note: entry.note,
      });
    } else {
      map.set(key, {
        name: prev.name,
        phone: prev.phone || cleanPhone,
        guardPhone: prev.guardPhone || normalizePhone(entry.guardPhone) || undefined,
        plateNumber: prev.plateNumber || entry.plateNumber?.trim() || undefined,
        note: prev.note || entry.note,
      });
    }
  };

  (state.customers || []).forEach((c) => {
    upsert({
      name: c.name,
      phone: c.phone || '',
      guardPhone: c.guardPhone,
      plateNumber: c.plateNumber,
      note: c.note || 'مشتری ذخیره‌شده',
    });
  });

  state.sales.forEach((s) => {
    upsert({
      name: s.customerName,
      phone: s.customerPhone || '',
      guardPhone: s.guardPhone,
      plateNumber: s.plateNumber,
      note: 'مشتری لاستیک‌فروشی',
    });
  });

  state.receivables.forEach((r) => {
    upsert({
      name: r.customerName,
      phone: r.phone || '',
      guardPhone: r.guardPhone,
      plateNumber: r.plateNumber,
      note: 'مشتری حساب طلب',
    });
  });

  state.debts.forEach((d) => {
    upsert({
      name: d.supplierName,
      phone: d.phone || '',
      note: 'فروشنده / شرکت همکار',
    });
  });

  return Array.from(map.values());
}

export function buildVCardContent(entries: ContactEntry[], orgName?: string): string {
  return entries.map((e) => buildSingleVCard(e, orgName)).join('\r\n');
}

export function saveContactToPhone(
  entry: ContactEntry,
  orgName = 'مشتری لاستیک‌فروشی'
): { ok: boolean; content: string; filename: string } {
  const cleanPhone = normalizePhone(entry.phone);
  if (!entry.name.trim() || (!cleanPhone && !normalizePhone(entry.guardPhone))) {
    return { ok: false, content: '', filename: '' };
  }
  const vcf = buildSingleVCard(entry, orgName);
  const safeName = entry.name.trim().replace(/[^\u0600-\u06FF\w\s-]/g, '').replace(/\s+/g, '-').slice(0, 32) || 'contact';
  const filename = `contact-${safeName}.vcf`;
  const ok = downloadBlob(vcf, filename, 'text/vcard;charset=utf-8');
  return { ok, content: vcf, filename };
}

export function saveAllContactsToPhone(
  state: AppState
): { ok: boolean; count: number; content: string; filename: string } {
  const entries = collectAllContacts(state);
  if (entries.length === 0) {
    return { ok: false, count: 0, content: '', filename: '' };
  }
  const vcf = buildVCardContent(entries, state.settings.appName);
  const filename = `mr-customers-${getTodayISO()}.vcf`;
  const ok = downloadBlob(vcf, filename, 'text/vcard;charset=utf-8');
  return { ok, count: entries.length, content: vcf, filename };
}
