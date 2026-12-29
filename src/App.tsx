import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  CloudUpload,
  CreditCard,
  FileBarChart2,
  Handshake,
  Home,
  Menu,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  UserRound,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AppState,
  PageId,
  TireItem,
  Transaction,
  UserProfile,
} from './types';
import { createInitialState, loadState, saveState } from './data/seed';
import { getTodayISO, makeId } from './utils/format';
import { APP_IMAGES } from './assets';
import { ImageWithFallback } from './components/ImageWithFallback';
import { LockScreen } from './components/LockScreen';
import { GlassMenuBar, GlassMenuItem } from './components/GlassMenuBar';
import { DashboardPage } from './components/Pages/DashboardPage';
import { PurchasePage, PurchasePayload } from './components/Pages/PurchasePage';
import { SalePage, SalePayload } from './components/Pages/SalePage';
import { ReceiptPage } from './components/Pages/ReceiptPage';
import { DebtsPage } from './components/Pages/DebtsPage';
import { ReceivablesPage } from './components/Pages/ReceivablesPage';
import { InventoryPage } from './components/Pages/InventoryPage';
import {
  NewTransactionPayload,
  TransactionFormPage,
} from './components/Pages/TransactionFormPage';
import { ArchivePage } from './components/Pages/ArchivePage';
import { ReportsPage } from './components/Pages/ReportsPage';
import { SettingsPage } from './components/Pages/SettingsPage';
import { BackupPage } from './components/Pages/BackupPage';
import { ProfilePage } from './components/Pages/ProfilePage';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof Home;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'عملیات روزانه',
    items: [
      { id: 'dashboard', label: 'خانه', icon: Home },
      { id: 'sale', label: 'فروش لاستیک', icon: ShoppingCart },
      { id: 'purchase', label: 'خرید لاستیک', icon: Store },
      { id: 'new-transaction', label: 'ثبت تراکنش', icon: PlusCircle },
      { id: 'receipt', label: 'رسید دریافت پول', icon: Receipt },
    ],
  },
  {
    title: 'حساب‌ها و انبار',
    items: [
      { id: 'inventory', label: 'موجودی انبار', icon: Package },
      { id: 'debts', label: 'بدهی‌ها', icon: CreditCard },
      { id: 'receivables', label: 'طلب‌ها', icon: Handshake },
      { id: 'archive', label: 'آرشیو تراکنش‌ها', icon: Archive },
    ],
  },
  {
    title: 'مدیریت',
    items: [
      { id: 'reports', label: 'گزارش‌ها و PDF', icon: FileBarChart2 },
      { id: 'backup', label: 'پشتیبان‌گیری', icon: CloudUpload },
      { id: 'settings', label: 'تنظیمات', icon: Settings },
      { id: 'profile', label: 'پروفایل کاربری', icon: UserRound },
    ],
  },
];

const GLASS_DOCK_ITEMS: GlassMenuItem<PageId>[] = [
  { id: 'dashboard', label: 'خانه', icon: Home },
  { id: 'sale', label: 'فروش', icon: ShoppingCart },
  { id: 'purchase', label: 'خرید', icon: Store },
  { id: 'reports', label: 'گزارش‌ها', icon: FileBarChart2 },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [page, setPage] = useState<PageId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [locked, setLocked] = useState<boolean>(() => state.settings.pinEnabled);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Persist to localStorage on every state update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply theme, font family, and font size to root HTML
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', state.settings.theme);
    html.setAttribute('data-font', state.settings.fontFamily);
    html.setAttribute('data-fontsize', state.settings.fontSize);
    document.title = `${state.settings.appName} — ${state.settings.subtitle}`;
  }, [state.settings]);

  const showToast = (message: string, duration = 3000) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, duration);
  };

  const notify = (message: string) => {
    if (!state.settings.notificationsEnabled) return;
    showToast(message, 3000);
  };

  const navigate = (next: PageId) => {
    setPage(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Handlers ---

  const handlePurchase = (payload: PurchasePayload) => {
    const total = payload.pricePerPair * payload.pairs;
    const remaining = Math.max(0, total - payload.paid);

    setState((prev) => {
      // Update or insert tire inventory
      const idx = prev.inventory.findIndex(
        (i) =>
          i.brand.toLowerCase() === payload.brand.toLowerCase() &&
          i.size.toLowerCase() === payload.size.toLowerCase()
      );
      const nextInventory = [...prev.inventory];
      if (idx >= 0) {
        const existing = nextInventory[idx];
        const newTotalPairs = existing.pairs + payload.pairs;
        const weightedCost =
          newTotalPairs > 0
            ? Math.round(
                (existing.pairs * existing.purchasePrice + payload.pairs * payload.pricePerPair) /
                  newTotalPairs
              )
            : payload.pricePerPair;
        nextInventory[idx] = {
          ...existing,
          pairs: newTotalPairs,
          purchasePrice: weightedCost,
        };
      } else {
        nextInventory.unshift({
          id: makeId('tire'),
          brand: payload.brand,
          size: payload.size,
          pairs: payload.pairs,
          purchasePrice: payload.pricePerPair,
          salePrice: Math.round(payload.pricePerPair * 1.15),
        });
      }

      // Add expense transaction for paid portion
      const nextTransactions = [...prev.transactions];
      if (payload.paid > 0) {
        nextTransactions.unshift({
          id: makeId('tx'),
          type: 'expense',
          amount: payload.paid,
          description: `خرید ${payload.pairs} جفت ${payload.brand} ${payload.size}`,
          category: 'خرید جنس',
          partyName: payload.supplierName,
          date: payload.date,
          createdAt: Date.now(),
        });
      }

      // Add remaining to Debts
      const nextDebts = [...prev.debts];
      if (remaining > 0) {
        const dIdx = nextDebts.findIndex(
          (d) => d.supplierName.toLowerCase() === payload.supplierName.toLowerCase()
        );
        if (dIdx >= 0) {
          nextDebts[dIdx] = {
            ...nextDebts[dIdx],
            amount: nextDebts[dIdx].amount + remaining,
            updatedAt: payload.date,
            phone: payload.supplierPhone || nextDebts[dIdx].phone,
          };
        } else {
          nextDebts.unshift({
            id: makeId('debt'),
            supplierName: payload.supplierName,
            phone: payload.supplierPhone,
            amount: remaining,
            description: `مانده خرید ${payload.brand} ${payload.size}`,
            updatedAt: payload.date,
          });
        }
      }

      return {
        ...prev,
        inventory: nextInventory,
        transactions: nextTransactions,
        debts: nextDebts,
        purchases: [
          {
            id: makeId('pur'),
            supplierName: payload.supplierName,
            brand: payload.brand,
            size: payload.size,
            pairs: payload.pairs,
            pricePerPair: payload.pricePerPair,
            total,
            paid: payload.paid,
            remaining,
            date: payload.date,
          },
          ...prev.purchases,
        ],
      };
    });

    notify(`خرید ${payload.pairs} جفت ${payload.brand} ثبت شد`);
    navigate('inventory');
  };

  const handleSale = (payload: SalePayload) => {
    const tire = state.inventory.find((i) => i.id === payload.tireId);
    if (!tire) return;
    const total = payload.pairs * payload.pricePerPair;
    const remaining = Math.max(0, total - payload.paid);
    const costOfGoods = payload.pairs * tire.purchasePrice;
    const profit = total - costOfGoods;
    const receiptId = `RCP-${Math.floor(1000 + Math.random() * 9000)}`;

    setState((prev) => {
      const nextInventory = prev.inventory.map((i) =>
        i.id === tire.id ? { ...i, pairs: Math.max(0, i.pairs - payload.pairs) } : i
      );

      const nextTransactions = [...prev.transactions];
      if (payload.paid > 0) {
        nextTransactions.unshift({
          id: makeId('tx'),
          type: 'income',
          amount: payload.paid,
          description: `فروش ${payload.pairs} جفت ${tire.brand} ${tire.size}`,
          category: 'فروش کالا',
          partyName: payload.customerName,
          date: payload.date,
          costOfGoods: Math.round((costOfGoods * payload.paid) / Math.max(1, total)),
          createdAt: Date.now(),
        });
      }

      const nextReceivables = [...prev.receivables];
      if (remaining > 0) {
        const rIdx = nextReceivables.findIndex(
          (r) => r.customerName.toLowerCase() === payload.customerName.toLowerCase()
        );
        if (rIdx >= 0) {
          nextReceivables[rIdx] = {
            ...nextReceivables[rIdx],
            amount: nextReceivables[rIdx].amount + remaining,
            phone: payload.customerPhone || nextReceivables[rIdx].phone,
            guardPhone: payload.guardPhone || nextReceivables[rIdx].guardPhone,
            plateNumber: payload.plateNumber || nextReceivables[rIdx].plateNumber,
            updatedAt: payload.date,
          };
        } else {
          nextReceivables.unshift({
            id: makeId('rec'),
            customerName: payload.customerName,
            phone: payload.customerPhone,
            guardPhone: payload.guardPhone,
            plateNumber: payload.plateNumber,
            amount: remaining,
            description: `مانده فروش ${payload.pairs} جفت ${tire.brand} ${tire.size}`,
            updatedAt: payload.date,
          });
        }
      }

      return {
        ...prev,
        inventory: nextInventory,
        transactions: nextTransactions,
        receivables: nextReceivables,
        sales: [
          {
            id: makeId('sal'),
            customerName: payload.customerName,
            customerPhone: payload.customerPhone,
            guardPhone: payload.guardPhone,
            plateNumber: payload.plateNumber,
            brand: tire.brand,
            size: tire.size,
            pairs: payload.pairs,
            pricePerPair: payload.pricePerPair,
            costPerPair: tire.purchasePrice,
            total,
            paid: payload.paid,
            remaining,
            profit,
            date: payload.date,
          },
          ...prev.sales,
        ],
        lastReceipt: {
          id: receiptId,
          kind: 'sale',
          partyName: payload.customerName,
          phone: payload.customerPhone,
          plateNumber: payload.plateNumber,
          amount: payload.paid,
          totalAmount: total,
          remainingAmount: remaining,
          reason: `فروش لاستیک ${tire.brand}`,
          itemsSummary: `${payload.pairs} جفت ${tire.brand} ${tire.size}`,
          date: payload.date,
        },
      };
    });

    notify('فروش ثبت شد و رسید آماده چاپ است');
    navigate('receipt');
  };

  const handleNewTransaction = (payload: NewTransactionPayload) => {
    setState((prev) => ({
      ...prev,
      transactions: [
        {
          id: makeId('tx'),
          type: payload.type,
          amount: payload.amount,
          description: payload.description,
          category: payload.category,
          partyName: payload.partyName || undefined,
          date: payload.date,
          createdAt: Date.now(),
        },
        ...prev.transactions,
      ],
    }));
    notify('تراکنش با موفقیت ثبت شد');
    navigate('archive');
  };

  const handlePayDebt = (debtId: string, amount: number, reason: string, date: string) => {
    const target = state.debts.find((d) => d.id === debtId);
    if (!target) return;
    const remaining = Math.max(0, target.amount - amount);

    setState((prev) => ({
      ...prev,
      debts: prev.debts
        .map((d) => (d.id === debtId ? { ...d, amount: remaining, updatedAt: date } : d))
        .filter((d) => d.amount > 0),
      transactions: [
        {
          id: makeId('tx'),
          type: 'expense',
          amount,
          description: `${reason} — ${target.supplierName}`,
          category: 'پرداخت بدهی',
          partyName: target.supplierName,
          date,
          createdAt: Date.now(),
        },
        ...prev.transactions,
      ],
      lastReceipt: {
        id: `PAY-${Math.floor(1000 + Math.random() * 9000)}`,
        kind: 'debt-payment',
        partyName: target.supplierName,
        phone: target.phone,
        amount,
        remainingAmount: remaining,
        reason,
        date,
      },
    }));
    notify('پرداخت بدهی ثبت شد');
    navigate('receipt');
  };

  const handleAddDebt = (
    supplierName: string,
    phone: string,
    amount: number,
    description: string
  ) => {
    setState((prev) => ({
      ...prev,
      debts: [
        {
          id: makeId('debt'),
          supplierName,
          phone,
          amount,
          description,
          updatedAt: getTodayISO(),
        },
        ...prev.debts,
      ],
    }));
    notify('بدهی جدید اضافه شد');
  };

  const handleCollectReceivable = (
    receivableId: string,
    amount: number,
    reason: string,
    date: string
  ) => {
    const target = state.receivables.find((r) => r.id === receivableId);
    if (!target) return;
    const remaining = Math.max(0, target.amount - amount);

    setState((prev) => ({
      ...prev,
      receivables: prev.receivables
        .map((r) => (r.id === receivableId ? { ...r, amount: remaining, updatedAt: date } : r))
        .filter((r) => r.amount > 0),
      transactions: [
        {
          id: makeId('tx'),
          type: 'income',
          amount,
          description: `${reason} — ${target.customerName}`,
          category: 'دریافتی از مشتری',
          partyName: target.customerName,
          date,
          createdAt: Date.now(),
        },
        ...prev.transactions,
      ],
      lastReceipt: {
        id: `RCP-${Math.floor(1000 + Math.random() * 9000)}`,
        kind: 'income',
        partyName: target.customerName,
        phone: target.phone,
        plateNumber: target.plateNumber,
        amount,
        remainingAmount: remaining,
        reason,
        date,
      },
    }));
    notify('دریافت با موفقیت ثبت شد');
    navigate('receipt');
  };

  const handleAddReceivable = (
    customerName: string,
    phone: string,
    plateNumber: string,
    amount: number,
    description: string
  ) => {
    setState((prev) => ({
      ...prev,
      receivables: [
        {
          id: makeId('rec'),
          customerName,
          phone,
          plateNumber,
          amount,
          description,
          updatedAt: getTodayISO(),
        },
        ...prev.receivables,
      ],
    }));
    notify('طلب جدید اضافه شد');
  };

  const handleSaveTire = (item: TireItem, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      inventory: isNew
        ? [item, ...prev.inventory]
        : prev.inventory.map((i) => (i.id === item.id ? item : i)),
    }));
    notify(isNew ? 'لاستیک جدید به انبار اضافه شد' : 'اطلاعات انبار بروزرسانی شد');
  };

  const handleSaveSettings = (next: AppSettings) => {
    setState((prev) => ({ ...prev, settings: next }));
    showToast('تنظیمات با موفقیت ذخیره شد', 2600);
  };

  const handleLivePreviewSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setState((prev) => ({ ...prev, profile: next }));
    notify('پروفایل کاربری بروزرسانی شد');
  };

  // Optional 4-digit PIN lock screen
  if (locked && state.settings.pinEnabled) {
    return (
      <LockScreen
        appName={state.settings.appName}
        expectedPin={state.settings.pinCode}
        onUnlock={() => setLocked(false)}
      />
    );
  }

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <button
        type="button"
        onClick={() => navigate('profile')}
        className="p-4 flex items-center gap-3 border-b border-white/12 hover:bg-white/5 transition-colors text-right cursor-pointer"
      >
        <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white/25 shrink-0">
          <ImageWithFallback
            src={APP_IMAGES.ownerAvatar}
            alt={state.profile.name}
            fallbackKind="avatar"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-white truncate">{state.profile.name}</p>
          <p className="text-[11px] text-[var(--text-on-dark-muted)] truncate">
            {state.settings.appName}
          </p>
        </div>
      </button>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-2 text-[11px] font-semibold text-[var(--text-on-dark-muted)]/80">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full h-11 px-3 rounded-xl flex items-center gap-3 text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      active
                        ? state.settings.menuStyle === 'neon-lens'
                          ? 'glass-neon-lens text-white'
                          : state.settings.menuStyle === 'spotlight'
                          ? 'bg-gradient-to-l from-[var(--menu-glow-strong)] to-[var(--menu-glow-soft)] border-r-2 border-[var(--menu-glow)] text-white'
                          : state.settings.menuStyle === 'neon-wave'
                          ? 'bg-[var(--menu-glow-soft)] border border-[var(--menu-glow)] text-white shadow-[0_0_14px_-2px_var(--menu-glow-soft)]'
                          : state.settings.menuStyle === 'bounce' ||
                            state.settings.menuStyle === 'floating-button'
                          ? 'bg-[var(--accent)] border border-[var(--menu-glow)] text-white shadow-[0_8px_18px_-4px_var(--menu-glow-strong)] -translate-x-1'
                          : 'glass-liquid-pill text-white'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop RTL Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 glass-dark border-l border-white/12 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex justify-start no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="w-72 max-w-[82vw] h-full glass-dark border-l border-white/20 flex flex-col">
            <div className="flex justify-end p-2 border-b border-white/10">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                aria-label="بستن منو"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 glass-dark border-b border-white/12 flex items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
            aria-label="باز کردن منو"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="text-base font-extrabold text-white truncate cursor-pointer"
          >
            {state.settings.appName}
          </button>

          <button
            type="button"
            onClick={() => navigate('profile')}
            className="w-9 h-9 rounded-full overflow-hidden border border-white/30 shrink-0 cursor-pointer"
            aria-label="پروفایل کاربری"
          >
            <ImageWithFallback
              src={APP_IMAGES.ownerAvatar}
              alt={state.profile.name}
              fallbackKind="avatar"
              className="w-full h-full object-cover"
            />
          </button>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-32 lg:pb-32 max-w-6xl w-full mx-auto">
          {page === 'dashboard' && <DashboardPage state={state} onNavigate={navigate} />}
          {page === 'purchase' && <PurchasePage state={state} onSubmit={handlePurchase} />}
          {page === 'sale' && <SalePage state={state} onSubmit={handleSale} />}
          {page === 'receipt' && <ReceiptPage state={state} onNavigate={navigate} />}
          {page === 'debts' && (
            <DebtsPage
              state={state}
              onPayDebt={handlePayDebt}
              onAddDebt={handleAddDebt}
              onDeleteDebt={(id) => {
                setState((prev) => ({
                  ...prev,
                  debts: prev.debts.filter((d) => d.id !== id),
                }));
                notify('بدهی حذف شد');
              }}
            />
          )}
          {page === 'receivables' && (
            <ReceivablesPage
              state={state}
              onCollect={handleCollectReceivable}
              onAddReceivable={handleAddReceivable}
              onDeleteReceivable={(id) => {
                setState((prev) => ({
                  ...prev,
                  receivables: prev.receivables.filter((r) => r.id !== id),
                }));
                notify('طلب حذف شد');
              }}
            />
          )}
          {page === 'inventory' && (
            <InventoryPage
              state={state}
              onSaveTire={handleSaveTire}
              onDeleteTire={(id) => {
                setState((prev) => ({
                  ...prev,
                  inventory: prev.inventory.filter((i) => i.id !== id),
                }));
                notify('لاستیک از انبار حذف شد');
              }}
            />
          )}
          {page === 'new-transaction' && (
            <TransactionFormPage state={state} onSubmit={handleNewTransaction} />
          )}
          {page === 'archive' && (
            <ArchivePage
              state={state}
              onNavigate={navigate}
              onUpdateTx={(tx: Transaction) => {
                setState((prev) => ({
                  ...prev,
                  transactions: prev.transactions.map((t) => (t.id === tx.id ? tx : t)),
                }));
                notify('تراکنش ویرایش شد');
              }}
              onDeleteTx={(id: string) => {
                setState((prev) => ({
                  ...prev,
                  transactions: prev.transactions.filter((t) => t.id !== id),
                }));
                notify('تراکنش حذف شد');
              }}
              onClearAllTx={() => {
                setState((prev) => ({ ...prev, transactions: [] }));
                notify('همه تراکنش‌ها حذف شدند');
              }}
            />
          )}
          {page === 'reports' && <ReportsPage state={state} onNotify={notify} />}
          {page === 'settings' && (
            <SettingsPage
              settings={state.settings}
              onSave={handleSaveSettings}
              onLivePreview={handleLivePreviewSettings}
            />
          )}
          {page === 'backup' && (
            <BackupPage
              state={state}
              onRestoreState={(next) => {
                setState(next);
                notify('اطلاعات با موفقیت بازیابی شد');
              }}
              onResetDemo={() => {
                setState(createInitialState());
                notify('داده‌های نمونه اولیه بازیابی شد');
              }}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}
          {page === 'profile' && (
            <ProfilePage
              state={state}
              onUpdateProfile={handleUpdateProfile}
              onNavigate={navigate}
              onLockNow={() => setLocked(true)}
            />
          )}
        </main>

        {/* Floating 6-Style Glass Navigation Dock (Mobile + Desktop) */}
        <div className="fixed bottom-3 inset-x-0 lg:right-64 xl:right-72 z-30 flex justify-center px-3 pointer-events-none no-print">
          <div className="w-full max-w-md pointer-events-auto">
            <GlassMenuBar
              items={GLASS_DOCK_ITEMS}
              activeId={page}
              onSelect={navigate}
              styleVariant={state.settings.menuStyle}
              ariaLabel="ناوبری شیشه‌ای اصلی"
            />
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 lg:top-6 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-emerald-600 text-white px-5 py-3 shadow-xl flex items-center gap-2 text-sm font-bold whitespace-nowrap no-print">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {toast}
        </div>
      )}
    </div>
  );
}
