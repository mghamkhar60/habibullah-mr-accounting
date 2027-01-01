import { FormEvent, useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Coins,
  CreditCard,
  FileDown,
  MessageCircle,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AppState, DebtItem } from '../../types';
import {
  formatDate,
  formatMoney,
  getCurrencyLabel,
  getDueStatus,
  getTodayISO,
  parseNumericInput,
  toWhatsappReminderUrl,
} from '../../utils/format';
import { printDebtsPDF } from '../../utils/printReport';
import { saveContactToPhone } from '../../utils/contacts';
import { Modal } from '../Modal';
import { ShamsiDateInput } from '../ShamsiDateInput';
import { getSupplierSuggestions, PartyAutocomplete } from '../PartyAutocomplete';

interface DebtsPageProps {
  state: AppState;
  onPayDebt: (debtId: string, amount: number, reason: string, date: string) => void;
  onAddDebt: (
    supplierName: string,
    phone: string,
    amount: number,
    description: string,
    dueDate?: string
  ) => void;
  onDeleteDebt: (debtId: string) => void;
  onNotify: (msg: string) => void;
}

export function DebtsPage({ state, onPayDebt, onAddDebt, onDeleteDebt, onNotify }: DebtsPageProps) {
  const { currency, dateSystem } = state.settings;
  const totalDebts = state.debts.reduce((s, d) => s + d.amount, 0);
  const supplierSuggestions = useMemo(() => getSupplierSuggestions(state), [state]);

  const [payTarget, setPayTarget] = useState<DebtItem | null>(null);
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payReason, setPayReason] = useState('پرداخت بخشی از بدهی');
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payError, setPayError] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAmountStr, setNewAmountStr] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [addError, setAddError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<DebtItem | null>(null);

  const openPayModal = (item?: DebtItem) => {
    const target = item || state.debts[0] || null;
    if (!target) return;
    setPayTarget(target);
    setPayAmountStr(String(target.amount));
    setPayReason('پرداخت بخشی از بدهی');
    setPayDate(getTodayISO());
    setPayError('');
  };

  const handleConfirmPay = (e: FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const rawAmt = parseNumericInput(payAmountStr);
    if (rawAmt <= 0) {
      setPayError('لطفاً مبلغ پرداختی معتبر بیشتر از صفر وارد کنید.');
      return;
    }
    const amt = Math.min(rawAmt, payTarget.amount);
    setPayError('');
    onPayDebt(payTarget.id, amt, payReason.trim() || 'پرداخت بدهی', payDate);
    setPayTarget(null);
  };

  const handleConfirmAdd = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseNumericInput(newAmountStr);
    if (!newName.trim()) {
      setAddError('لطفاً نام شرکت یا فروشنده را وارد کنید.');
      return;
    }
    if (amt <= 0) {
      setAddError('مبلغ بدهی باید بیشتر از صفر باشد.');
      return;
    }
    setAddError('');
    onAddDebt(
      newName.trim(),
      newPhone.trim(),
      amt,
      newDesc.trim() || 'ثبت بدهی',
      newDueDate || undefined
    );
    setNewName('');
    setNewPhone('');
    setNewAmountStr('');
    setNewDesc('');
    setNewDueDate('');
    setShowAdd(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">بدهی‌ها</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)]">
            حساب شرکت‌ها و فروشندگانی که به آن‌ها بدهکار هستید
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => printDebtsPDF(state)}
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
            افزودن بدهی
          </button>
        </div>
      </div>

      {/* Debt Cards */}
      {state.debts.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
          هیچ بدهی فعالی ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-3">
          {state.debts.map((debt) => {
            const dueStatus = debt.dueDate ? getDueStatus(debt.dueDate).state : null;
            const waUrl = debt.phone
              ? toWhatsappReminderUrl(
                  debt.phone,
                  `سلام ${debt.supplierName} عزیز، درباره حساب بدهی به مبلغ ${formatMoney(
                    debt.amount,
                    currency,
                    state.settings.exchangeRates
                  )} در ${state.settings.appName} پیام می‌دهم.`
                )
              : '';
            return (
            <div
              key={debt.id}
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
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                    {debt.supplierName}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                    {debt.phone ? `${debt.phone} · ` : ''}
                    {formatDate(debt.updatedAt, dateSystem)}
                  </p>
                  {debt.description && (
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {debt.description}
                    </p>
                  )}
                  {debt.dueDate && (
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
                          : 'سررسید'}: {formatDate(debt.dueDate, dateSystem)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-base sm:text-lg font-extrabold text-rose-700 tabular-nums whitespace-nowrap">
                  {formatMoney(debt.amount, currency, state.settings.exchangeRates)}
                </span>
                <div className="flex items-center gap-1.5">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center justify-center"
                      title="پیام واتساپ"
                      aria-label="پیام واتساپ"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                  {debt.phone && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = saveContactToPhone(
                          {
                            name: debt.supplierName,
                            phone: debt.phone || '',
                            note: 'فروشنده / شرکت همکار',
                          },
                          state.settings.appName
                        );
                        onNotify(
                          res.ok
                            ? `مخاطب «${debt.supplierName}» برای ذخیره در گوشی دانلود شد`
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
                    onClick={() => openPayModal(debt)}
                    className="h-9 px-3 rounded-lg bg-[var(--accent)] hover:opacity-90 text-white text-xs font-bold cursor-pointer"
                  >
                    پرداخت
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(debt)}
                    className="w-9 h-9 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                    aria-label="حذف بدهی"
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

      {/* Total Debts Card matching mockup */}
      <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">جمع بدهی‌ها</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {formatMoney(totalDebts, currency)}
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={state.debts.length === 0}
        onClick={() => openPayModal()}
        className="btn-primary w-full h-13 rounded-2xl text-base font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
      >
        <CreditCard className="w-5 h-5" />
        پرداخت بدهی
      </button>

      {/* Pay Debt Modal */}
      <Modal
        open={Boolean(payTarget)}
        title="پرداخت بدهی به فروشنده"
        onClose={() => setPayTarget(null)}
      >
        {payTarget && (
          <form onSubmit={handleConfirmPay} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                انتخاب فروشنده
              </label>
              <select
                value={payTarget.id}
                onChange={(e) => {
                  const found = state.debts.find((d) => d.id === e.target.value);
                  if (found) {
                    setPayTarget(found);
                    setPayAmountStr(String(found.amount));
                  }
                }}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-semibold"
              >
                {state.debts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.supplierName} — مانده: {formatMoney(d.amount, currency)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[var(--text-primary)]">
                  مبلغ پرداختی ({getCurrencyLabel(currency)})
                </label>
                <button
                  type="button"
                  onClick={() => setPayAmountStr(String(payTarget.amount))}
                  className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  تسویه کامل
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={payAmountStr}
                onChange={(e) => setPayAmountStr(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                بابت
              </label>
              <input
                type="text"
                value={payReason}
                onChange={(e) => setPayReason(e.target.value)}
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                تاریخ
              </label>
              <ShamsiDateInput
                value={payDate}
                onChange={setPayDate}
                dateSystem={dateSystem}
                label="انتخاب تاریخ پرداخت"
              />
            </div>

            {payError && (
              <p className="text-xs font-bold text-rose-700 bg-rose-100/90 border border-rose-200 rounded-xl px-3 py-2">
                {payError}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary w-full h-12 rounded-xl text-sm font-bold cursor-pointer"
            >
              ثبت پرداخت و صدور رسید
            </button>
          </form>
        )}
      </Modal>

      {/* Add Debt Modal */}
      <Modal open={showAdd} title="افزودن بدهی جدید" onClose={() => setShowAdd(false)}>
        <form onSubmit={handleConfirmAdd} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              نام شرکت یا فروشنده
            </label>
            <PartyAutocomplete
              value={newName}
              onChange={setNewName}
              suggestions={supplierSuggestions}
              onSelectSuggestion={(item) => {
                if (item.phone) setNewPhone(item.phone);
              }}
              placeholder="مثال: شرکت احمدی"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
              شماره تماس (اختیاری)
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
              مبلغ بدهی ({getCurrencyLabel(currency)})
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
                برای تنظیم هشدار سررسید، تاریخ را انتخاب کنید.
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
            ثبت بدهی
          </button>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        title="تایید حذف بدهی"
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4 text-sm">
            <p className="text-[var(--text-primary)]">
              آیا از حذف بدهی <strong>{deleteTarget.supplierName}</strong> مطمئن هستید؟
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
                  onDeleteDebt(deleteTarget.id);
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
