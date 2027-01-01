import { FormEvent, useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  FileDown,
  Handshake,
  MessageCircle,
  Plus,
  Trash2,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { AppState, ReceivableItem } from '../../types';
import {
  formatDate,
  formatMoney,
  getCurrencyLabel,
  getDueStatus,
  getTodayISO,
  parseNumericInput,
  toWhatsappReminderUrl,
} from '../../utils/format';
import { printReceivablesPDF } from '../../utils/printReport';
import { saveAllContactsToPhone, saveContactToPhone } from '../../utils/contacts';
import { Modal } from '../Modal';
import { ShamsiDateInput } from '../ShamsiDateInput';
import { getCustomerSuggestions, PartyAutocomplete } from '../PartyAutocomplete';

interface ReceivablesPageProps {
  state: AppState;
  onCollect: (receivableId: string, amount: number, reason: string, date: string) => void;
  onAddReceivable: (
    customerName: string,
    phone: string,
    plateNumber: string,
    amount: number,
    description: string,
    dueDate?: string
  ) => void;
  onDeleteReceivable: (receivableId: string) => void;
  onNotify: (msg: string) => void;
}

export function ReceivablesPage({
  state,
  onCollect,
  onAddReceivable,
  onDeleteReceivable,
  onNotify,
}: ReceivablesPageProps) {
  const { currency, dateSystem } = state.settings;
  const totalReceivables = state.receivables.reduce((s, r) => s + r.amount, 0);
  const customerSuggestions = useMemo(() => getCustomerSuggestions(state), [state]);

  const [collectTarget, setCollectTarget] = useState<ReceivableItem | null>(null);
  const [collectAmountStr, setCollectAmountStr] = useState('');
  const [collectReason, setCollectReason] = useState('پرداخت بخشی از طلب');
  const [collectDate, setCollectDate] = useState(getTodayISO());
  const [collectError, setCollectError] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newAmountStr, setNewAmountStr] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [addError, setAddError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ReceivableItem | null>(null);

  const openCollectModal = (item?: ReceivableItem) => {
    const target = item || state.receivables[0] || null;
    if (!target) return;
    setCollectTarget(target);
    setCollectAmountStr(String(Math.min(15000, target.amount)));
    setCollectReason('پرداخت بخشی از طلب');
    setCollectDate(getTodayISO());
    setCollectError('');
  };

  const handleConfirmCollect = (e: FormEvent) => {
    e.preventDefault();
    if (!collectTarget) return;
    const rawAmt = parseNumericInput(collectAmountStr);
    if (rawAmt <= 0) {
      setCollectError('لطفاً مبلغ دریافتی معتبر بیشتر از صفر وارد کنید.');
      return;
    }
    const amt = Math.min(rawAmt, collectTarget.amount);
    setCollectError('');
    onCollect(collectTarget.id, amt, collectReason.trim() || 'دریافت از مشتری', collectDate);
    setCollectTarget(null);
  };

  const handleConfirmAdd = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseNumericInput(newAmountStr);
    if (!newName.trim()) {
      setAddError('لطفاً نام مشتری را وارد کنید.');
      return;
    }
    if (amt <= 0) {
      setAddError('مبلغ طلب باید بیشتر از صفر باشد.');
      return;
    }
    setAddError('');
    onAddReceivable(
      newName.trim(),
      newPhone.trim(),
      newPlate.trim(),
      amt,
      newDesc.trim() || 'ثبت طلب از مشتری',
      newDueDate || undefined
    );
    setNewName('');
    setNewPhone('');
    setNewPlate('');
    setNewAmountStr('');
    setNewDesc('');
    setNewDueDate('');
    setShowAdd(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">طلب‌ها</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)]">
            مشتریانی که حساب باز یا خرید نسیه نزد فروشگاه دارند
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const res = saveAllContactsToPhone(state);
              onNotify(
                res.count > 0
                  ? `فایل ${res.count} مخاطب ساخته شد — باز کنید تا در گوشی ذخیره شود`
                  : 'هنوز شماره تماسی ثبت نشده است'
              );
            }}
            className="h-11 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            title="ذخیره همه شماره‌ها در گوشی"
          >
            <UserPlus className="w-4 h-4" />
            ذخیره شماره‌ها
          </button>
          <button
            type="button"
            onClick={() => printReceivablesPDF(state)}
            className="btn-danger h-11 px-3.5 rounded-xl text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            خروجی PDF
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="btn-primary h-11 px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            افزودن طلب
          </button>
        </div>
      </div>

      {state.receivables.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
          هیچ طلبی ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-3">
          {state.receivables.map((rec) => {
            const dueStatus = rec.dueDate ? getDueStatus(rec.dueDate).state : null;
            const waUrl = rec.phone
              ? toWhatsappReminderUrl(
                  rec.phone,
                  `سلام ${rec.customerName} عزیز، یادآوری دوستانه از طرف ${state.settings.appName}: مانده حساب شما ${formatMoney(
                    rec.amount,
                    currency,
                    state.settings.exchangeRates
                  )}${
                    rec.dueDate ? ` (سررسید: ${formatDate(rec.dueDate, dateSystem)})` : ''
                  } می‌باشد. سپاس از همکاری شما.`
                )
              : '';
            return (
            <div
              key={rec.id}
              className={`glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 ${
                dueStatus === 'overdue'
                  ? 'border border-rose-400/70'
                  : dueStatus === 'soon'
                  ? 'border border-amber-400/70'
                  : ''
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <UserRound className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                    {rec.customerName}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                    {rec.plateNumber ? `${rec.plateNumber} · ` : ''}
                    {rec.phone ? `${rec.phone} · ` : ''}
                    {formatDate(rec.updatedAt, dateSystem)}
                  </p>
                  {rec.description && (
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {rec.description}
                    </p>
                  )}
                  {rec.dueDate && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                          dueStatus === 'overdue'
                            ? 'bg-rose-100 text-rose-700'
                            : dueStatus === 'soon'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        <CalendarClock className="w-3 h-3" />
                        {dueStatus === 'overdue'
                          ? 'سررسید گذشته'
                          : dueStatus === 'soon'
                          ? 'نزدیک به سررسید'
                          : 'سررسید'}: {formatDate(rec.dueDate, dateSystem)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-base sm:text-lg font-extrabold text-rose-700 tabular-nums whitespace-nowrap">
                  {formatMoney(rec.amount, currency, state.settings.exchangeRates)}
                </span>
                <div className="flex items-center gap-1.5">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                      title="ارسال یادآوری واتساپ"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      یادآوری
                    </a>
                  )}
                  {(rec.phone || rec.guardPhone) && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = saveContactToPhone(
                          {
                            name: rec.customerName,
                            phone: rec.phone || '',
                            guardPhone: rec.guardPhone,
                            plateNumber: rec.plateNumber,
                            note: 'مشتری حساب طلب',
                          },
                          state.settings.appName
                        );
                        onNotify(
                          res.ok
                            ? `مخاطب «${rec.customerName}» برای ذخیره در گوشی دانلود شد`
                            : 'شماره تماس معتبری ثبت نشده است'
                        );
                      }}
                      className="w-9 h-9 rounded-lg bg-cyan-100 hover:bg-cyan-200 text-cyan-800 flex items-center justify-center cursor-pointer"
                      title="ذخیره شماره در گوشی"
                      aria-label="ذخیره شماره در گوشی"
                    >
                      <UserPlus className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openCollectModal(rec)}
                    className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    دریافت
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(rec)}
                    className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                    aria-label="حذف طلب"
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

      {/* Total Receivables Summary Card matching mockup */}
      <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Handshake className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">جمع طلب‌ها</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(totalReceivables, currency)}
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={state.receivables.length === 0}
        onClick={() => openCollectModal()}
        className="btn-success w-full h-13 rounded-2xl text-base font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
      >
        <Banknote className="w-5 h-5" />
        دریافت از مشتری
      </button>

      {/* Collect Payment Modal */}
      <Modal
        open={Boolean(collectTarget)}
        title="دریافت پول از مشتری"
        onClose={() => setCollectTarget(null)}
      >
        {collectTarget && (
          <form onSubmit={handleConfirmCollect} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                انتخاب مشتری
              </label>
              <select
                value={collectTarget.id}
                onChange={(e) => {
                  const found = state.receivables.find((r) => r.id === e.target.value);
                  if (found) {
                    setCollectTarget(found);
                    setCollectAmountStr(String(found.amount));
                  }
                }}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
              >
                {state.receivables.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.customerName} — مانده: {formatMoney(r.amount, currency)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[var(--text-primary)]">
                  مبلغ دریافتی ({getCurrencyLabel(currency)})
                </label>
                <button
                  type="button"
                  onClick={() => setCollectAmountStr(String(collectTarget.amount))}
                  className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  تسویه کامل
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={collectAmountStr}
                onChange={(e) => setCollectAmountStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                از بابت
              </label>
              <input
                type="text"
                value={collectReason}
                onChange={(e) => setCollectReason(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                تاریخ
              </label>
              <ShamsiDateInput
                value={collectDate}
                onChange={setCollectDate}
                dateSystem={dateSystem}
                label="انتخاب تاریخ دریافت"
              />
            </div>

            {collectError && (
              <p className="text-xs font-bold text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-3 py-2">
                {collectError}
              </p>
            )}

            <button
              type="submit"
              className="btn-success w-full h-12 rounded-xl text-sm font-bold cursor-pointer"
            >
              ثبت دریافت و صدور رسید
            </button>
          </form>
        )}
      </Modal>

      {/* Add Receivable Modal */}
      <Modal open={showAdd} title="افزودن طلب جدید" onClose={() => setShowAdd(false)}>
        <form onSubmit={handleConfirmAdd} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              نام مشتری
            </label>
            <PartyAutocomplete
              value={newName}
              onChange={setNewName}
              suggestions={customerSuggestions}
              onSelectSuggestion={(item) => {
                if (item.phone) setNewPhone(item.phone);
                if (item.plateNumber) setNewPlate(item.plateNumber);
              }}
              placeholder="نام کامل مشتری..."
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                شماره تماس
              </label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                پلاک موتر
              </label>
              <input
                type="text"
                value={newPlate}
                onChange={(e) => setNewPlate(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              مبلغ طلب ({getCurrencyLabel(currency)})
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              value={newAmountStr}
              onChange={(e) => setNewAmountStr(e.target.value)}
              className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              توضیحات
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="input-field w-full h-11 px-3 rounded-xl text-sm"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-semibold text-[var(--text-primary)]">
                تاریخ سررسید (اختیاری)
              </label>
              {newDueDate && (
                <button
                  type="button"
                  onClick={() => setNewDueDate('')}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  پاک کردن
                </button>
              )}
            </div>
            <ShamsiDateInput
              value={newDueDate || getTodayISO()}
              onChange={setNewDueDate}
              dateSystem={dateSystem}
              label="انتخاب تاریخ سررسید"
            />
            {!newDueDate && (
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                برای تنظیم هشدار و یادآوری سررسید، تاریخ را انتخاب کنید.
              </p>
            )}
          </div>
          {addError && (
            <p className="text-xs font-bold text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-3 py-2">
              {addError}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary w-full h-12 rounded-xl text-sm font-bold cursor-pointer"
          >
            ثبت طلب
          </button>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        title="تایید حذف طلب"
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4 text-sm">
            <p className="text-[var(--text-primary)]">
              آیا از حذف حساب طلب <strong>{deleteTarget.customerName}</strong> مطمئن هستید؟
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-11 rounded-xl bg-black/8 hover:bg-black/14 font-bold text-[var(--text-primary)] cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteReceivable(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="btn-danger h-11 rounded-xl font-bold cursor-pointer"
              >
                حذف
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
