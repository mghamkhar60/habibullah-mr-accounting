import { FormEvent, useMemo, useState } from 'react';
import {
  CarFront,
  FileDown,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react';
import { AppState, CustomerRecord } from '../../types';
import {
  formatDate,
  formatMoney,
  getTodayISO,
  makeId,
  toWhatsappReminderUrl,
} from '../../utils/format';
import {
  normalizePhone,
  saveAllContactsToPhone,
  saveContactToPhone,
} from '../../utils/contacts';
import { printCustomerStatementPDF } from '../../utils/printReport';
import { getTranslations } from '../../i18n/translations';
import { Modal } from '../Modal';

interface CustomersPageProps {
  state: AppState;
  onSaveCustomer: (customer: CustomerRecord, isNew: boolean) => void;
  onDeleteCustomer: (id: string) => void;
  onNotify: (msg: string) => void;
}

function toWhatsappUrl(phone: string, name: string): string {
  let digits = normalizePhone(phone).replace(/^\+/, '');
  if (digits.startsWith('0')) {
    digits = '93' + digits.slice(1);
  }
  const text = encodeURIComponent(`سلام ${name} عزیز`);
  return `https://wa.me/${digits}?text=${text}`;
}

export function CustomersPage({
  state,
  onSaveCustomer,
  onDeleteCustomer,
  onNotify,
}: CustomersPageProps) {
  const tr = getTranslations(state.settings.language);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guardPhone, setGuardPhone] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [note, setNote] = useState('');

  const { currency, dateSystem, exchangeRates } = state.settings;

  const getCustomerSummary = (c: CustomerRecord) => {
    const cleanName = c.name.trim().toLowerCase();
    const cleanPhone = normalizePhone(c.phone);
    const sales = state.sales.filter(
      (s) =>
        s.customerName.trim().toLowerCase() === cleanName ||
        (cleanPhone && normalizePhone(s.customerPhone || '') === cleanPhone)
    );
    const receivables = state.receivables.filter(
      (r) =>
        r.customerName.trim().toLowerCase() === cleanName ||
        (cleanPhone && normalizePhone(r.phone || '') === cleanPhone)
    );
    const activeSales = sales.filter((s) => !s.returned);
    const totalBought = activeSales.reduce((acc, s) => acc + s.total, 0);
    const totalPaid = activeSales.reduce((acc, s) => acc + s.paid, 0);
    const balance = receivables.reduce((acc, r) => acc + r.amount, 0);
    return { sales, receivables, totalBought, totalPaid, balance };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...(state.customers || [])]
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.guardPhone && c.guardPhone.includes(q)) ||
          (c.plateNumber && c.plateNumber.toLowerCase().includes(q)) ||
          (c.note && c.note.toLowerCase().includes(q))
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.customers, search]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setGuardPhone('');
    setPlateNumber('');
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (c: CustomerRecord) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setGuardPhone(c.guardPhone || '');
    setPlateNumber(c.plateNumber || '');
    setNote(c.note || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    if (!cleanName || !cleanPhone) {
      onNotify('لطفاً نام مشتری و شماره تلفن را وارد کنید');
      return;
    }

    const record: CustomerRecord = editing
      ? {
          ...editing,
          name: cleanName,
          phone: cleanPhone,
          guardPhone: normalizePhone(guardPhone) || undefined,
          plateNumber: plateNumber.trim() || undefined,
          note: note.trim() || undefined,
        }
      : {
          id: makeId('cus'),
          name: cleanName,
          phone: cleanPhone,
          guardPhone: normalizePhone(guardPhone) || undefined,
          plateNumber: plateNumber.trim() || undefined,
          note: note.trim() || undefined,
          createdAt: getTodayISO(),
        };

    onSaveCustomer(record, !editing);
    setModalOpen(false);
  };

  const handleExportAllVcf = () => {
    const res = saveAllContactsToPhone(state);
    onNotify(
      res.count > 0
        ? `فایل ${res.count} مخاطب برای ذخیره در گوشی آماده شد`
        : 'هنوز هیچ شماره تماسی ثبت نشده است'
    );
  };

  const handleSaveSingleVcf = (c: CustomerRecord) => {
    const res = saveContactToPhone(
      {
        name: c.name,
        phone: c.phone,
        guardPhone: c.guardPhone,
        plateNumber: c.plateNumber,
        note: c.note,
      },
      state.settings.appName
    );
    onNotify(
      res.ok ? `مخاطب «${c.name}» برای ذخیره در گوشی آماده شد` : 'شماره تماس معتبر نیست'
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-cyan-300" />
            {tr.customersTitle}
          </h2>
          <p className="text-xs text-[var(--text-on-dark-muted)] mt-0.5">
            ذخیره دایمی نام، شماره تماس، شماره نگهبان و پلاک مشتریان — با تماس مستقیم، واتساپ و ذخیره در مخاطبین گوشی
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllVcf}
            className="h-11 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            ذخیره همه در گوشی (VCF)
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="btn-success h-11 px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tr.addCustomer}
          </button>
        </div>
      </div>

      {/* Quick Inline Summary + Search */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr.searchPlaceholder}
            className="input-field w-full h-11 pr-10 pl-4 rounded-2xl text-sm"
          />
        </div>
        <div className="glass-dark rounded-2xl px-4 h-11 flex items-center justify-center gap-2 text-xs font-bold text-cyan-100 whitespace-nowrap">
          <UserRound className="w-4 h-4 text-cyan-300" />
          تعداد مشتریان ذخیره‌شده:
          <span className="text-white text-sm font-extrabold tabular-nums">
            {(state.customers || []).length}
          </span>
        </div>
      </div>

      {/* Customers List */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
          <Users className="w-12 h-12 mx-auto text-[var(--text-muted)] opacity-50" />
          <p className="text-base font-extrabold text-[var(--text-primary)]">
            {state.customers.length === 0
              ? 'هنوز مشتری ذخیره‌شده‌ای وجود ندارد'
              : 'مشتری با این مشخصات پیدا نشد'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            با ثبت فروش جدید یا زدن دکمه «افزودن مشتری جدید»، اسم و شماره مشتری به‌صورت خودکار اینجا ذخیره می‌شود.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="btn-primary h-10 px-5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tr.addCustomer}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((c) => {
            const summary = getCustomerSummary(c);
            return (
              <div
                key={c.id}
                className="glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedCustomer(c)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCustomer(c);
                    }
                  }}
                  className="flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 font-extrabold text-base">
                      {c.name.trim().slice(0, 1) || 'م'}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                        {c.name}
                      </h3>
                      <p
                        className="text-sm font-bold text-sky-800 tabular-nums flex items-center gap-1.5"
                        dir="ltr"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {c.phone}
                      </p>
                      {c.guardPhone && (
                        <p className="text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums" dir="ltr">
                          نگهبان: {c.guardPhone}
                        </p>
                      )}
                      {c.plateNumber && (
                        <p className="text-[11px] font-bold text-[var(--text-muted)] flex items-center gap-1">
                          <CarFront className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span dir="ltr">{c.plateNumber}</span>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-bold">
                        <span className="text-sky-700 tabular-nums">
                          {summary.sales.length} فاکتور
                        </span>
                        {summary.balance > 0 && (
                          <span className="text-rose-600 tabular-nums">
                            مانده: {formatMoney(summary.balance, currency, exchangeRates)}
                          </span>
                        )}
                      </div>
                      {c.note && (
                        <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">{c.note}</p>
                      )}
                    </div>
                  </div>
                  <span className="h-7 px-2.5 rounded-lg bg-sky-100 text-sky-800 text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0">
                    <ReceiptText className="w-3 h-3" />
                    پرونده
                  </span>
                </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/8">
                <a
                  href={`tel:${normalizePhone(c.phone)}`}
                  className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  تماس
                </a>
                <a
                  href={toWhatsappUrl(c.phone, c.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  واتساپ
                </a>
                <button
                  type="button"
                  onClick={() => handleSaveSingleVcf(c)}
                  className="h-9 px-3 rounded-lg bg-cyan-100 hover:bg-cyan-200 text-cyan-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="ذخیره در مخاطبین گوشی"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  ذخیره گوشی
                </button>
                <div className="flex items-center gap-1.5 mr-auto">
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="w-9 h-9 rounded-lg bg-black/8 hover:bg-black/14 text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
                    aria-label="ویرایش مشتری"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomer(c.id)}
                    className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                    aria-label="حذف مشتری"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'ویرایش مشخصات مشتری' : 'افزودن مشتری جدید'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
              نام و نام خانوادگی مشتری *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: احمد محمدی"
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
              شماره تلفن مشتری *
            </label>
            <input
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0789123456"
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums text-left"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                شماره نگهبان / دوم
              </label>
              <input
                type="tel"
                dir="ltr"
                value={guardPhone}
                onChange={(e) => setGuardPhone(e.target.value)}
                placeholder="0799988776"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                شماره پلاک موتر
              </label>
              <input
                type="text"
                dir="ltr"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="KBL-1234"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums text-left"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
              توضیحات (اختیاری)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: خریدار عمده یا آدرس مشتری..."
              className="input-field w-full p-3 rounded-xl text-sm resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-11 rounded-xl bg-black/8 hover:bg-black/14 text-sm font-bold text-[var(--text-primary)] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="btn-success h-11 rounded-xl text-sm font-bold cursor-pointer"
            >
              {editing ? 'ذخیره تغییرات' : 'ذخیره مشتری'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Full Account Ledger Modal */}
      {selectedCustomer && (() => {
        const { sales, receivables, totalBought, totalPaid, balance } =
          getCustomerSummary(selectedCustomer);
        const reminderMsg =
          balance > 0
            ? `سلام ${selectedCustomer.name} عزیز، از ${state.settings.appName} پیام می‌دهیم. مانده حساب شما مبلغ ${formatMoney(balance, currency, exchangeRates)} می‌باشد. لطفاً در صورت امکان جهت تسویه هماهنگ بفرمایید. با سپاس.`
            : `سلام ${selectedCustomer.name} عزیز، از خرید شما از ${state.settings.appName} سپاسگزاریم.`;
        return (
          <Modal
            open={true}
            title={`پرونده حساب: ${selectedCustomer.name}`}
            onClose={() => setSelectedCustomer(null)}
            maxWidth="max-w-2xl"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-center">
                  <p className="text-[11px] font-bold text-sky-700">کل خرید</p>
                  <p className="text-sm font-extrabold text-sky-900 tabular-nums mt-0.5">
                    {formatMoney(totalBought, currency, exchangeRates)}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center">
                  <p className="text-[11px] font-bold text-emerald-700">پرداختی</p>
                  <p className="text-sm font-extrabold text-emerald-900 tabular-nums mt-0.5">
                    {formatMoney(totalPaid, currency, exchangeRates)}
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-center">
                  <p className="text-[11px] font-bold text-rose-700">مانده حساب</p>
                  <p className="text-sm font-extrabold text-rose-900 tabular-nums mt-0.5">
                    {formatMoney(balance, currency, exchangeRates)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printCustomerStatementPDF(state, selectedCustomer, sales, receivables)
                  }
                  className="btn-primary h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  صورت‌حساب PDF مشتری
                </button>
                <a
                  href={`tel:${normalizePhone(selectedCustomer.phone)}`}
                  className="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  تماس
                </a>
                <a
                  href={toWhatsappReminderUrl(selectedCustomer.phone, reminderMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  {balance > 0 ? 'یادآوری واتساپ' : 'پیام واتساپ'}
                </a>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-[var(--text-primary)]">
                  تاریخچه خریدها ({sales.length})
                </h4>
                {sales.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-3 text-center bg-black/5 rounded-xl">
                    هنوز فاکتوری برای این مشتری ثبت نشده است.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {sales.map((s) => (
                      <div
                        key={s.id}
                        className={`rounded-xl border border-black/10 p-3 flex items-center justify-between gap-2 text-xs ${
                          s.returned ? 'bg-rose-50/70 opacity-75' : 'bg-white/75'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-[var(--text-primary)] truncate">
                            {s.brand} {s.size} — {s.pairs} جفت
                            {s.returned && <span className="text-rose-600 mr-1">(مرجوعی)</span>}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                            {formatDate(s.date, dateSystem)}
                          </p>
                        </div>
                        <div className="text-left tabular-nums shrink-0">
                          <p className="font-extrabold text-[var(--text-primary)]">
                            {formatMoney(s.total, currency, exchangeRates)}
                          </p>
                          <p className={s.remaining > 0 ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>
                            {s.remaining > 0
                              ? `مانده: ${formatMoney(s.remaining, currency, exchangeRates)}`
                              : 'تسویه'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {receivables.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-[var(--text-primary)]">
                    طلب‌های باز ({receivables.length})
                  </h4>
                  <div className="space-y-2">
                    {receivables.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-amber-950">{r.description || 'مانده حساب فروش'}</p>
                          <p className="text-[11px] text-amber-800 tabular-nums">
                            {r.dueDate
                              ? `سررسید: ${formatDate(r.dueDate, dateSystem)}`
                              : `بروزرسانی: ${formatDate(r.updatedAt, dateSystem)}`}
                          </p>
                        </div>
                        <strong className="text-rose-700 tabular-nums">
                          {formatMoney(r.amount, currency, exchangeRates)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
