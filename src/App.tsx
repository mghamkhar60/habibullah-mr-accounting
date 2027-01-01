import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  CloudUpload,
  CreditCard,
  FileBarChart2,
  Handshake,
  Home,
  Images,
  Menu,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AppState,
  CustomerRecord,
  CustomTirePhoto,
  DebtItem,
  DeletedPhotoPayload,
  PageId,
  PurchaseRecord,
  ReceivableItem,
  SaleRecord,
  TireItem,
  TirePhotoMeta,
  Transaction,
  TrashItem,
  UserProfile,
} from './types';
import { createInitialState, loadState, saveState } from './data/seed';
import { loadCloudState, saveCloudState } from './lib/cloudSync';
import { findTirePhoto, TireCatalogPhoto } from './data/tireCatalog';
import { getTodayISO, makeId } from './utils/format';
import { setReportPreviewHandler } from './utils/printReport';
import { registerNativeBackButton } from './utils/nativeBridge';
import { getLanguageDir, getTranslations } from './i18n/translations';
import { ProfileAvatar } from './components/ProfileAvatar';
import { LoginScreen } from './components/LoginScreen';
import { GlassMenuBar, GlassMenuItem } from './components/GlassMenuBar';
import { ReportPreviewModal, ReportPreviewPayload } from './components/ReportPreviewModal';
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
import { TrashPage } from './components/Pages/TrashPage';
import { PhotosPage } from './components/Pages/PhotosPage';
import { ProfilePage } from './components/Pages/ProfilePage';
import { AdminPage } from './components/Pages/AdminPage';
import { LockScreen } from './components/LockScreen';
import { supabase } from './lib/supabase';
import { CustomersPage } from './components/Pages/CustomersPage';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof Home;
}

function buildNavGroups(lang: AppSettings['language'], isAdmin = false): { title: string; items: NavItem[] }[] {
  const tr = getTranslations(lang);
  return [
    {
      title: tr.groupDaily,
      items: [
        { id: 'dashboard', label: tr.nav.dashboard, icon: Home },
        { id: 'sale', label: tr.nav.sale, icon: ShoppingCart },
        { id: 'purchase', label: tr.nav.purchase, icon: Store },
        { id: 'new-transaction', label: tr.nav['new-transaction'], icon: PlusCircle },
        { id: 'receipt', label: tr.nav.receipt, icon: Receipt },
      ],
    },
    {
      title: tr.groupAccounts,
      items: [
        { id: 'customers', label: tr.nav.customers, icon: Users },
        { id: 'inventory', label: tr.nav.inventory, icon: Package },
        { id: 'photos', label: tr.nav.photos, icon: Images },
        { id: 'debts', label: tr.nav.debts, icon: CreditCard },
        { id: 'receivables', label: tr.nav.receivables, icon: Handshake },
        { id: 'archive', label: tr.nav.archive, icon: Archive },
      ],
    },
    {
      title: tr.groupManage,
      items: [
        ...(lang === 'fa' ? [] : []),
        { id: 'reports', label: tr.nav.reports, icon: FileBarChart2 },
        { id: 'backup', label: tr.nav.backup, icon: CloudUpload },
        { id: 'trash', label: tr.nav.trash, icon: Trash2 },
        { id: 'settings', label: tr.nav.settings, icon: Settings },
        { id: 'profile', label: tr.nav.profile, icon: UserRound },
        ...(isAdmin ? [{ id: 'admin' as PageId, label: 'پنل مدیریت', icon: ShieldCheck }] : []),
      ],
    },
  ];
}

function buildDockItems(lang: AppSettings['language']): GlassMenuItem<PageId>[] {
  const tr = getTranslations(lang);
  return [
    { id: 'dashboard', label: tr.dock.home, icon: Home },
    { id: 'sale', label: tr.dock.sale, icon: ShoppingCart },
    { id: 'purchase', label: tr.dock.purchase, icon: Store },
    { id: 'reports', label: tr.dock.reports, icon: FileBarChart2 },
    { id: 'settings', label: tr.dock.settings, icon: Settings },
  ];
}

export default function App() {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [page, setPage] = useState<PageId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [pinLocked, setPinLocked] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [initialPhotoId, setInitialPhotoId] = useState<string | null>(null);
  const [reportPreview, setReportPreview] = useState<ReportPreviewPayload | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pageRef = useRef<PageId>('dashboard');
  const drawerOpenRef = useRef<boolean>(false);
  const navStackRef = useRef<PageId[]>([]);
  const quotaWarnedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  pageRef.current = page;
  drawerOpenRef.current = drawerOpen;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Register global PDF/Print preview modal handler
  useEffect(() => {
    setReportPreviewHandler((doc) => {
      setReportPreview(doc);
    });
    return () => {
      setReportPreviewHandler(null);
    };
  }, []);

  // Restore the existing Supabase session on app launch.
  useEffect(() => {
    let active = true;
    const restore = async () => {
      const recoveryHash = window.location.hash.includes('type=recovery');
      const recoveryQuery = new URLSearchParams(window.location.search);
      if (recoveryHash || recoveryQuery.get('type') === 'recovery' || recoveryQuery.has('token_hash')) {
        setAuthChecking(false);
        return;
      }
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error || !data.session?.user) { setAuthChecking(false); return; }
      const user = data.session.user;
      const email = (user.email || '').toLowerCase();
      if (email !== 'mghamkhar60@gmail.com') {
        const { data: sub, error: subError } = await supabase.from('subscriptions').select('status,expires_at,trial_ends_at,disabled').eq('user_id', user.id).maybeSingle();
        const expiry = sub?.expires_at || sub?.trial_ends_at;
        const validTrial = sub?.status === 'trial' && !!sub.trial_ends_at && new Date(sub.trial_ends_at).getTime() >= Date.now();
        const validActive = sub?.status === 'active' && (!sub.expires_at || new Date(sub.expires_at).getTime() >= Date.now());
        if (subError || !sub || sub.disabled || (!validTrial && !validActive)) {
          await supabase.auth.signOut();
          setAuthChecking(false);
          return;
        }
      }
      setAuthUserId(user.id);
      setAuthEmail(email);
      setPage(email === 'mghamkhar60@gmail.com' ? 'admin' : 'dashboard');
      const localState = loadState(user.id);
      setState({ ...localState, profile: { ...localState.profile, email } });
      setAuthenticated(true);
      setPinLocked(email !== 'mghamkhar60@gmail.com' && localState.settings.pinEnabled && /^\\d{4}$/.test(localState.settings.pinCode));
      try {
        const cloudState = await loadCloudState(user.id);
        let nextState = cloudState || localState;
        const globalResult = await supabase.from('mr_global_settings').select('data').eq('id', 'main').maybeSingle();
        if (!globalResult.error && globalResult.data?.data) nextState = { ...nextState, settings: { ...nextState.settings, ...globalResult.data.data } };
        if (active) {
          setState({ ...nextState, profile: { ...nextState.profile, email } });
          setPinLocked(email !== 'mghamkhar60@gmail.com' && nextState.settings.pinEnabled && /^\\d{4}$/.test(nextState.settings.pinCode));
        }
      } catch (error) { console.error('MR session restore sync failed:', error); }
      if (active) { setCloudReady(true); setAuthChecking(false); }
    };
    void restore();
    return () => { active = false; };
  }, []);

  // Persist to localStorage on every state update
  useEffect(() => {
    if (!authenticated || !authUserId) return;
    const ok = saveState(state, authUserId);
    if (!ok && !quotaWarnedRef.current) {
      quotaWarnedRef.current = true;
      showToast('حافظه مرورگر پر شده است — تعدادی عکس قدیمی را حذف کنید', 4500);
    } else if (ok) {
      quotaWarnedRef.current = false;
    }
  }, [state, authenticated, authUserId]);

  useEffect(() => {
    if (!authenticated || !authUserId || !cloudReady) return;
    const intervalHours = Math.min(24, Math.max(1, Number(state.settings.backupIntervalHours || 6)));
    const sync = () => { if (!navigator.onLine) return; void saveCloudState(authUserId, stateRef.current).catch((error) => { console.error('MR cloud backup failed:', error); showToast('پشتیبان محلی محفوظ است؛ پشتیبان ابری ناموفق بود.', 4500); }); };
    sync();
    const timer = window.setInterval(sync, intervalHours * 60 * 60 * 1000);
    window.addEventListener('online', sync);
    return () => { window.clearInterval(timer); window.removeEventListener('online', sync); };
  }, [state.settings.backupIntervalHours, authenticated, authUserId, cloudReady]);

  // Lock the sales workspace whenever the app returns from the background.
  useEffect(() => {
    if (!authenticated || authEmail === 'mghamkhar60@gmail.com') return;
    const handleVisibility = () => { if (document.visibilityState === 'hidden' && state.settings.pinEnabled && /^\\d{4}$/.test(state.settings.pinCode)) setPinLocked(true); };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [authenticated, authEmail, state.settings.pinEnabled, state.settings.pinCode]);

  // Apply theme, language direction, font family, and font size to root HTML
  useEffect(() => {
    const html = document.documentElement;
    const lang = state.settings.language || 'fa';
    html.setAttribute('data-theme', state.settings.theme);
    html.setAttribute('data-font', state.settings.fontFamily);
    html.setAttribute('data-fontsize', state.settings.fontSize);
    html.setAttribute('lang', lang);
    html.setAttribute('dir', getLanguageDir(lang));
    document.title = `${state.settings.appName} — ${state.settings.subtitle}`;
  }, [state.settings]);

  // Hardware (Capacitor Android APK) & Browser Back button guard — never exit directly
  useEffect(() => {
    const pushGuard = (targetPage: PageId) => {
      try {
        window.history.pushState({ mrAppGuard: true, page: targetPage }, '');
      } catch {
        // Ignore restricted history API environments
      }
    };

    try {
      window.history.replaceState({ mrAppGuard: true, page: 'dashboard' }, '');
      pushGuard('dashboard');
    } catch {
      // Ignore restricted history environments
    }

    const handleBackAction = (shouldPushGuard: boolean) => {
      // 1. Let active modals / lightboxes / print preview handle Back first
      const interceptEvent = new CustomEvent('mr-back-intercept', { cancelable: true });
      const notCancelled = window.dispatchEvent(interceptEvent);
      if (!notCancelled) {
        if (shouldPushGuard) pushGuard(pageRef.current);
        return;
      }

      // 2. Close mobile drawer if open
      if (drawerOpenRef.current) {
        setDrawerOpen(false);
        if (shouldPushGuard) pushGuard(pageRef.current);
        return;
      }

      // 3. Navigate back inside the app stack (or dashboard)
      if (pageRef.current !== 'dashboard') {
        const stack = navStackRef.current;
        const prevPage = stack.pop() || 'dashboard';
        setPage(prevPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (shouldPushGuard) pushGuard(prevPage);
        return;
      }

      // 4. Already on Dashboard — stay inside app instead of exiting!
      if (shouldPushGuard) pushGuard('dashboard');
      showToast(getTranslations(state.settings.language || 'fa').exitDisabledToast, 2200);
    };

    const onPopState = () => handleBackAction(true);
    window.addEventListener('popstate', onPopState);
    const removeNativeBack = registerNativeBackButton(() => handleBackAction(false));

    return () => {
      window.removeEventListener('popstate', onPopState);
      removeNativeBack();
    };
  }, [state.settings.language]);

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
    if (next !== pageRef.current) {
      navStackRef.current.push(pageRef.current);
      if (navStackRef.current.length > 20) {
        navStackRef.current.shift();
      }
      try {
        window.history.pushState({ mrAppGuard: true, page: next }, '');
      } catch {
        // Ignore restricted history API environments
      }
    }
    setPage(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBackInApp = () => {
    const interceptEvent = new CustomEvent('mr-back-intercept', { cancelable: true });
    const notCancelled = window.dispatchEvent(interceptEvent);
    if (!notCancelled) return;
    if (drawerOpen) {
      setDrawerOpen(false);
      return;
    }
    if (page !== 'dashboard') {
      const prevPage = navStackRef.current.pop() || 'dashboard';
      setPage(prevPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openPhotos = (photoId?: string) => {
    setInitialPhotoId(photoId || null);
    navigate('photos');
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
        const resolvedImage =
          payload.image ||
          existing.image ||
          findTirePhoto(
            payload.brand,
            payload.size,
            prev.photoMeta,
            prev.customPhotos,
            prev.hiddenPhotoIds
          );
        nextInventory[idx] = {
          ...existing,
          pairs: newTotalPairs,
          purchasePrice: weightedCost,
          image: resolvedImage,
        };
      } else {
        nextInventory.unshift({
          id: makeId('tire'),
          brand: payload.brand,
          size: payload.size,
          pairs: payload.pairs,
          purchasePrice: payload.pricePerPair,
          salePrice: Math.round(payload.pricePerPair * 1.15),
          image:
            payload.image ||
            findTirePhoto(
              payload.brand,
              payload.size,
              prev.photoMeta,
              prev.customPhotos,
              prev.hiddenPhotoIds
            ),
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
  };

  const handleSale = (payload: SalePayload) => {
    const rawItems =
      payload.items && payload.items.length > 0
        ? payload.items
        : (() => {
            const tire = state.inventory.find((i) => i.id === payload.tireId);
            if (!tire) return [];
            return [
              {
                tireId: tire.id,
                brand: tire.brand,
                size: tire.size,
                pairs: payload.pairs,
                pricePerPair: payload.pricePerPair,
                costPerPair: tire.purchasePrice,
              },
            ];
          })();

    if (rawItems.length === 0) return;
    const primary = rawItems[0];
    const totalPairs = rawItems.reduce((s, x) => s + x.pairs, 0);
    const subtotal = rawItems.reduce((s, x) => s + x.pairs * x.pricePerPair, 0);
    const discount = Math.max(0, Math.min(subtotal, payload.discount || 0));
    const total = Math.max(0, subtotal - discount);
    const remaining = Math.max(0, total - payload.paid);
    const costOfGoods = rawItems.reduce((s, x) => s + x.pairs * x.costPerPair, 0);
    const profit = total - costOfGoods;
    const receiptId = `RCP-${Math.floor(1000 + Math.random() * 9000)}`;
    const itemsSummary = rawItems
      .map((x) => `${x.pairs} جفت ${x.brand} ${x.size}`)
      .join(' + ');
    const avgPrice = totalPairs > 0 ? Math.round(total / totalPairs) : primary.pricePerPair;
    const avgCost = totalPairs > 0 ? Math.round(costOfGoods / totalPairs) : primary.costPerPair;

    setState((prev) => {
      const deductMap = new Map<string, number>();
      rawItems.forEach((x) => {
        if (x.tireId) {
          deductMap.set(x.tireId, (deductMap.get(x.tireId) || 0) + x.pairs);
        }
      });
      const nextInventory = prev.inventory.map((i) => {
        const dec = deductMap.get(i.id);
        return dec ? { ...i, pairs: Math.max(0, i.pairs - dec) } : i;
      });

      const nextTransactions = [...prev.transactions];
      if (payload.paid > 0) {
        nextTransactions.unshift({
          id: makeId('tx'),
          type: 'income',
          amount: payload.paid,
          description: `فروش ${itemsSummary}`,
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
            description: `مانده فروش ${itemsSummary}`,
            updatedAt: payload.date,
          });
        }
      }

      // Auto-save customer name & phone into Customers directory
      const nextCustomers = [...(prev.customers || [])];
      if (payload.customerName.trim() && (payload.customerPhone || '').trim()) {
        const cIdx = nextCustomers.findIndex(
          (c) => c.name.trim().toLowerCase() === payload.customerName.trim().toLowerCase()
        );
        if (cIdx >= 0) {
          nextCustomers[cIdx] = {
            ...nextCustomers[cIdx],
            phone: payload.customerPhone || nextCustomers[cIdx].phone,
            guardPhone: payload.guardPhone || nextCustomers[cIdx].guardPhone,
            plateNumber: payload.plateNumber || nextCustomers[cIdx].plateNumber,
          };
        } else {
          nextCustomers.unshift({
            id: makeId('cus'),
            name: payload.customerName.trim(),
            phone: payload.customerPhone!.trim(),
            guardPhone: payload.guardPhone?.trim() || undefined,
            plateNumber: payload.plateNumber?.trim() || undefined,
            note: 'ذخیره خودکار از فروش',
            createdAt: payload.date,
          });
        }
      }

      return {
        ...prev,
        customers: nextCustomers,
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
            brand: rawItems.length > 1 ? `${primary.brand} (+${rawItems.length - 1})` : primary.brand,
            size: rawItems.length > 1 ? 'چندقلمی' : primary.size,
            pairs: totalPairs,
            pricePerPair: avgPrice,
            costPerPair: avgCost,
            items: rawItems,
            discount: discount > 0 ? discount : undefined,
            note: payload.note?.trim() || undefined,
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
          reason:
            discount > 0
              ? `فروش لاستیک (تخفیف: ${discount.toLocaleString('en-US')})`
              : `فروش لاستیک ${primary.brand}`,
          itemsSummary,
          date: payload.date,
        },
      };
    });

    notify('فروش ثبت شد و رسید آماده چاپ است');
    navigate('receipt');
  };

  const handleUpdateSale = (updated: SaleRecord) => {
    setState((prev) => {
      const old = prev.sales.find((s) => s.id === updated.id);
      if (!old) return prev;
      const remDelta = updated.remaining - old.remaining;
      const nextReceivables = [...prev.receivables];
      if (remDelta !== 0) {
        const rIdx = nextReceivables.findIndex(
          (r) => r.customerName.trim().toLowerCase() === updated.customerName.trim().toLowerCase()
        );
        if (rIdx >= 0) {
          const nextAmt = Math.max(0, nextReceivables[rIdx].amount + remDelta);
          if (nextAmt > 0) {
            nextReceivables[rIdx] = { ...nextReceivables[rIdx], amount: nextAmt };
          } else {
            nextReceivables.splice(rIdx, 1);
          }
        } else if (remDelta > 0) {
          nextReceivables.unshift({
            id: makeId('rec'),
            customerName: updated.customerName,
            phone: updated.customerPhone,
            guardPhone: updated.guardPhone,
            plateNumber: updated.plateNumber,
            amount: remDelta,
            description: `مانده اصلاح‌شده فاکتور ${updated.brand}`,
            updatedAt: getTodayISO(),
          });
        }
      }
      return {
        ...prev,
        sales: prev.sales.map((s) => (s.id === updated.id ? updated : s)),
        receivables: nextReceivables,
      };
    });
    notify('فاکتور فروش ویرایش شد');
  };

  const handleReturnSale = (id: string) => {
    const target = state.sales.find((s) => s.id === id);
    if (!target || target.returned) return;
    const today = getTodayISO();

    setState((prev) => {
      const nextInventory = prev.inventory.map((inv) => {
        if (target.items && target.items.length > 0) {
          const match = target.items.filter((x) => x.tireId === inv.id);
          if (match.length > 0) {
            const add = match.reduce((s, x) => s + x.pairs, 0);
            return { ...inv, pairs: inv.pairs + add };
          }
          return inv;
        }
        if (
          inv.brand.toLowerCase() === target.brand.toLowerCase() &&
          inv.size.toLowerCase() === target.size.toLowerCase()
        ) {
          return { ...inv, pairs: inv.pairs + target.pairs };
        }
        return inv;
      });

      const nextReceivables = [...prev.receivables];
      if (target.remaining > 0) {
        const rIdx = nextReceivables.findIndex(
          (r) => r.customerName.trim().toLowerCase() === target.customerName.trim().toLowerCase()
        );
        if (rIdx >= 0) {
          const nextAmt = Math.max(0, nextReceivables[rIdx].amount - target.remaining);
          if (nextAmt > 0) {
            nextReceivables[rIdx] = { ...nextReceivables[rIdx], amount: nextAmt };
          } else {
            nextReceivables.splice(rIdx, 1);
          }
        }
      }

      const nextTransactions = [...prev.transactions];
      if (target.paid > 0) {
        nextTransactions.unshift({
          id: makeId('tx'),
          type: 'expense',
          amount: target.paid,
          description: `مرجوعی فروش به ${target.customerName} (${target.pairs} جفت ${target.brand})`,
          category: 'مرجوعی فروش',
          partyName: target.customerName,
          date: today,
          createdAt: Date.now(),
        });
      }

      return {
        ...prev,
        inventory: nextInventory,
        receivables: nextReceivables,
        transactions: nextTransactions,
        sales: prev.sales.map((s) =>
          s.id === id ? { ...s, returned: true, returnedAt: today } : s
        ),
      };
    });

    notify(`فاکتور «${target.customerName}» مرجوع و موجودی به انبار بازگردانده شد`);
  };

  const handleUpdatePurchase = (updated: PurchaseRecord) => {
    setState((prev) => {
      const old = prev.purchases.find((p) => p.id === updated.id);
      if (!old) return prev;
      const remDelta = updated.remaining - old.remaining;
      const nextDebts = [...prev.debts];
      if (remDelta !== 0) {
        const dIdx = nextDebts.findIndex(
          (d) => d.supplierName.trim().toLowerCase() === updated.supplierName.trim().toLowerCase()
        );
        if (dIdx >= 0) {
          const nextAmt = Math.max(0, nextDebts[dIdx].amount + remDelta);
          if (nextAmt > 0) {
            nextDebts[dIdx] = { ...nextDebts[dIdx], amount: nextAmt };
          } else {
            nextDebts.splice(dIdx, 1);
          }
        } else if (remDelta > 0) {
          nextDebts.unshift({
            id: makeId('debt'),
            supplierName: updated.supplierName,
            amount: remDelta,
            description: `مانده اصلاح‌شده خرید ${updated.brand}`,
            updatedAt: getTodayISO(),
          });
        }
      }
      return {
        ...prev,
        purchases: prev.purchases.map((p) => (p.id === updated.id ? updated : p)),
        debts: nextDebts,
      };
    });
    notify('فاکتور خرید ویرایش شد');
  };

  const handleReturnPurchase = (id: string) => {
    const target = state.purchases.find((p) => p.id === id);
    if (!target || target.returned) return;
    const today = getTodayISO();

    setState((prev) => {
      const nextInventory = prev.inventory.map((inv) =>
        inv.brand.toLowerCase() === target.brand.toLowerCase() &&
        inv.size.toLowerCase() === target.size.toLowerCase()
          ? { ...inv, pairs: Math.max(0, inv.pairs - target.pairs) }
          : inv
      );

      const nextDebts = [...prev.debts];
      if (target.remaining > 0) {
        const dIdx = nextDebts.findIndex(
          (d) => d.supplierName.trim().toLowerCase() === target.supplierName.trim().toLowerCase()
        );
        if (dIdx >= 0) {
          const nextAmt = Math.max(0, nextDebts[dIdx].amount - target.remaining);
          if (nextAmt > 0) {
            nextDebts[dIdx] = { ...nextDebts[dIdx], amount: nextAmt };
          } else {
            nextDebts.splice(dIdx, 1);
          }
        }
      }

      const nextTransactions = [...prev.transactions];
      if (target.paid > 0) {
        nextTransactions.unshift({
          id: makeId('tx'),
          type: 'income',
          amount: target.paid,
          description: `مرجوعی خرید به ${target.supplierName} (${target.pairs} جفت ${target.brand})`,
          category: 'مرجوعی خرید',
          partyName: target.supplierName,
          date: today,
          createdAt: Date.now(),
        });
      }

      return {
        ...prev,
        inventory: nextInventory,
        debts: nextDebts,
        transactions: nextTransactions,
        purchases: prev.purchases.map((p) =>
          p.id === id ? { ...p, returned: true, returnedAt: today } : p
        ),
      };
    });

    notify(`خرید از «${target.supplierName}» مرجوع و موجودی انبار اصلاح شد`);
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
    description: string,
    dueDate?: string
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
          dueDate,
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
    description: string,
    dueDate?: string
  ) => {
    setState((prev) => {
      const nextCustomers = [...(prev.customers || [])];
      if (customerName.trim() && phone.trim()) {
        const cIdx = nextCustomers.findIndex(
          (c) => c.name.trim().toLowerCase() === customerName.trim().toLowerCase()
        );
        if (cIdx >= 0) {
          nextCustomers[cIdx] = {
            ...nextCustomers[cIdx],
            phone: phone.trim() || nextCustomers[cIdx].phone,
            plateNumber: plateNumber.trim() || nextCustomers[cIdx].plateNumber,
          };
        } else {
          nextCustomers.unshift({
            id: makeId('cus'),
            name: customerName.trim(),
            phone: phone.trim(),
            plateNumber: plateNumber.trim() || undefined,
            note: 'ذخیره خودکار از طلب',
            createdAt: getTodayISO(),
          });
        }
      }
      return {
        ...prev,
        customers: nextCustomers,
        receivables: [
          {
            id: makeId('rec'),
            customerName,
            phone,
            plateNumber,
            amount,
            description,
            updatedAt: getTodayISO(),
            dueDate,
          },
          ...prev.receivables,
        ],
      };
    });
    notify('طلب جدید اضافه شد');
  };

  const handleSaveCustomer = (customer: CustomerRecord, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      customers: isNew
        ? [customer, ...(prev.customers || [])]
        : (prev.customers || []).map((c) => (c.id === customer.id ? customer : c)),
    }));
    notify(isNew ? `مشتری «${customer.name}» ذخیره شد` : `مشخصات «${customer.name}» بروزرسانی شد`);
  };

  const handleDeleteCustomer = (id: string) => {
    setState((prev) => {
      const target = (prev.customers || []).find((c) => c.id === id);
      if (!target) return prev;
      const trashItem: TrashItem = {
        id: makeId('trash'),
        kind: 'customer',
        label: target.name,
        summary: `شماره: ${target.phone}${target.plateNumber ? ` · پلاک: ${target.plateNumber}` : ''}`,
        deletedAt: new Date().toISOString(),
        payload: target,
      };
      return {
        ...prev,
        customers: (prev.customers || []).filter((c) => c.id !== id),
        trash: [trashItem, ...prev.trash],
      };
    });
    notify('مشتری به سطل زباله منتقل شد');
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
    if (authEmail === 'mghamkhar60@gmail.com') {
      supabase.rpc('admin_update_global_settings', { p_data: next }).then((result) => {
        showToast(result.error ? 'انتشار تنظیمات عمومی ناموفق بود.' : 'تنظیمات برای همه کاربران ذخیره شد.', 3500);
      });
    } else showToast('تنظیمات محلی ذخیره شد؛ تنظیمات عمومی فقط دست مدیر است.', 3500);
  };

  const handleLivePreviewSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setState((prev) => ({ ...prev, profile: next }));
    notify('پروفایل کاربری بروزرسانی شد');
  };

  const handleRestoreTrash = (trashId: string) => {
    const entry = state.trash.find((t) => t.id === trashId);
    if (!entry) return;

    setState((prev) => {
      const nextTrash = prev.trash.filter((t) => t.id !== trashId);
      switch (entry.kind) {
        case 'sale': {
          const item = entry.payload as SaleRecord;
          const exists = prev.sales.some((s) => s.id === item.id);
          return { ...prev, trash: nextTrash, sales: exists ? prev.sales : [item, ...prev.sales] };
        }
        case 'purchase': {
          const item = entry.payload as PurchaseRecord;
          const exists = prev.purchases.some((p) => p.id === item.id);
          return {
            ...prev,
            trash: nextTrash,
            purchases: exists ? prev.purchases : [item, ...prev.purchases],
          };
        }
        case 'transaction': {
          const item = entry.payload as Transaction;
          const exists = prev.transactions.some((t) => t.id === item.id);
          return {
            ...prev,
            trash: nextTrash,
            transactions: exists ? prev.transactions : [item, ...prev.transactions],
          };
        }
        case 'debt': {
          const item = entry.payload as DebtItem;
          const exists = prev.debts.some((d) => d.id === item.id);
          return { ...prev, trash: nextTrash, debts: exists ? prev.debts : [item, ...prev.debts] };
        }
        case 'receivable': {
          const item = entry.payload as ReceivableItem;
          const exists = prev.receivables.some((r) => r.id === item.id);
          return {
            ...prev,
            trash: nextTrash,
            receivables: exists ? prev.receivables : [item, ...prev.receivables],
          };
        }
        case 'inventory': {
          const item = entry.payload as TireItem;
          const exists = prev.inventory.some((i) => i.id === item.id);
          return {
            ...prev,
            trash: nextTrash,
            inventory: exists ? prev.inventory : [item, ...prev.inventory],
          };
        }
        case 'customer': {
          const item = entry.payload as CustomerRecord;
          const list = prev.customers || [];
          const exists = list.some((c) => c.id === item.id);
          return {
            ...prev,
            trash: nextTrash,
            customers: exists ? list : [item, ...list],
          };
        }
        case 'photo': {
          const data = entry.payload as DeletedPhotoPayload;
          if (data.isCustom && data.photo) {
            const exists = prev.customPhotos.some((p) => p.id === data.photo!.id);
            return {
              ...prev,
              trash: nextTrash,
              customPhotos: exists ? prev.customPhotos : [data.photo, ...prev.customPhotos],
            };
          }
          return {
            ...prev,
            trash: nextTrash,
            hiddenPhotoIds: prev.hiddenPhotoIds.filter((id) => id !== data.id),
          };
        }
        default:
          return { ...prev, trash: nextTrash };
      }
    });

    notify(`«${entry.label}» از سطل زباله بازگردانی شد`);
  };

  const handlePermanentDeleteTrash = (trashId: string) => {
    setState((prev) => ({ ...prev, trash: prev.trash.filter((t) => t.id !== trashId) }));
    notify('مورد به‌صورت دائمی حذف شد');
  };

  const handleEmptyTrash = () => {
    setState((prev) => ({ ...prev, trash: [] }));
    notify('سطل زباله خالی شد');
  };

  const handleSavePhotoMeta = (
    photoId: string,
    meta: TirePhotoMeta,
    applyToInventory: boolean,
    photoSrc: string
  ) => {
    const brandLower = meta.brand.trim().toLowerCase();
    setState((prev) => ({
      ...prev,
      photoMeta: {
        ...prev.photoMeta,
        [photoId]: meta,
      },
      customPhotos: prev.customPhotos.map((p) =>
        p.id === photoId
          ? {
              ...p,
              brand: meta.brand,
              size: meta.size || p.size,
              label: meta.label || p.label,
            }
          : p
      ),
      inventory: applyToInventory
        ? prev.inventory.map((item) =>
            item.brand.trim().toLowerCase() === brandLower
              ? { ...item, image: photoSrc }
              : item
          )
        : prev.inventory,
    }));
    notify(
      applyToInventory
        ? `برند «${meta.brand}» ذخیره شد و عکس در لیست موجودی اعمال گردید`
        : `مشخصات برند «${meta.brand}» ذخیره شد`
    );
  };

  const handleAddCustomPhotos = (photos: CustomTirePhoto[], applyToInventory: boolean) => {
    const first = photos[0];
    setState((prev) => ({
      ...prev,
      customPhotos: [...photos, ...prev.customPhotos],
      inventory:
        applyToInventory && first
          ? prev.inventory.map((item) =>
              item.brand.trim().toLowerCase() === first.brand.trim().toLowerCase()
                ? { ...item, image: first.src }
                : item
            )
          : prev.inventory,
    }));
    notify(`${photos.length} عکس جدید به گالری اضافه شد`);
  };

  const handleDeletePhoto = (photo: TireCatalogPhoto, label: string) => {
    setState((prev) => {
      const customMatch = prev.customPhotos.find((p) => p.id === photo.id);
      const payload: DeletedPhotoPayload = customMatch
        ? { id: photo.id, isCustom: true, photo: customMatch }
        : { id: photo.id, isCustom: false };

      const trashItem: TrashItem = {
        id: makeId('trash'),
        kind: 'photo',
        label: label || photo.label,
        summary: `${photo.brand} · ${photo.size}`,
        deletedAt: new Date().toISOString(),
        payload,
      };

      return {
        ...prev,
        customPhotos: customMatch
          ? prev.customPhotos.filter((p) => p.id !== photo.id)
          : prev.customPhotos,
        hiddenPhotoIds: customMatch
          ? prev.hiddenPhotoIds
          : Array.from(new Set([...prev.hiddenPhotoIds, photo.id])),
        trash: [trashItem, ...prev.trash],
      };
    });
    notify('عکس به سطل زباله منتقل شد');
  };

  // Real offline local-account login. No biometric or PIN fallback.
  if (authenticated && authEmail !== 'mghamkhar60@gmail.com' && pinLocked && state.settings.pinEnabled && /^\\d{4}$/.test(state.settings.pinCode)) return <LockScreen appName={state.settings.appName} expectedPin={state.settings.pinCode} onUnlock={() => setPinLocked(false)} />;

  if (authChecking) return <div className='min-h-screen flex items-center justify-center bg-[#031719] text-teal-100'>در حال بررسی نشست کاربری...</div>;

  if (!authenticated) {
    return (
      <LoginScreen
        appName={state.settings.appName}
        subtitle={state.settings.subtitle}
        onAuthenticated={(user) => {
          setAuthUserId(user.id);
          setAuthEmail(user.email.toLowerCase());
          setCloudReady(false);
          const localState = loadState(user.id);
          setState({ ...localState, profile: { ...localState.profile, email: user.email } });
          setAuthenticated(true);
          setPinLocked(false);
          setPage(user.email.toLowerCase() === 'mghamkhar60@gmail.com' ? 'admin' : 'dashboard');
          loadCloudState(user.id).then(async (cloudState) => {
            let nextState = cloudState || localState;
            const globalResult = await supabase.from('mr_global_settings').select('data').eq('id', 'main').maybeSingle();
            if (!globalResult.error && globalResult.data?.data) nextState = { ...nextState, settings: { ...nextState.settings, ...globalResult.data.data } };
            setState({ ...nextState, profile: { ...nextState.profile, email: user.email } });
            setCloudReady(true);
          }).catch((error) => {
            console.error('MR cloud restore failed:', error);
            showToast('اتصال ابری برقرار نشد؛ اطلاعات محلی بارگذاری شد.', 4500);
            setCloudReady(true);
          });
        }}
      />
    );
  }

  if (authEmail === 'mghamkhar60@gmail.com') {
    return (
      <div dir="rtl" className="min-h-screen bg-[#031719] text-white">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#062f33]/95 px-4 py-3 backdrop-blur-xl">
          <div><b className="text-lg">MR | مدیریت سیستم</b><p className="text-xs text-white/60" dir="ltr">{authEmail}</p></div>
          <button type="button" onClick={async()=>{await supabase.auth.signOut();setAuthenticated(false);setCloudReady(false);setAuthUserId(null);setAuthEmail('');setPage('dashboard');setState(createInitialState());navStackRef.current=[];}} className="rounded-xl bg-rose-500/15 px-4 py-2 text-sm font-bold text-rose-200">خروج از مدیریت</button>
        </header>
        <main className="mx-auto max-w-5xl p-4 sm:p-6"><AdminPage onNotify={showToast}/></main>
        {toast && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">{toast}</div>}
      </div>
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
        <ProfileAvatar
          avatarUrl={state.profile.avatarUrl}
          alt={state.profile.name}
          className="w-11 h-11 rounded-full border-2 border-white/25 shrink-0"
        />
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-white truncate">{state.profile.name}</p>
          <p className="text-[11px] text-[var(--text-on-dark-muted)] truncate">
            {state.settings.appName}
          </p>
        </div>
      </button>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {buildNavGroups(state.settings.language || 'fa', authEmail === 'mghamkhar60@gmail.com').map((group) => (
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
                    <span className="truncate flex-1 text-right">{item.label}</span>
                    {item.id === 'trash' && state.trash.length > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                        {state.trash.length}
                      </span>
                    )}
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
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 glass-dark border-b border-white/12 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-1">
            {page !== 'dashboard' && (
              <button
                type="button"
                onClick={handleGoBackInApp}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                aria-label="بازگشت"
                title="بازگشت به صفحه قبلی"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
              aria-label="باز کردن منو"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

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
            className="w-9 h-9 rounded-full overflow-hidden shrink-0 cursor-pointer"
            aria-label="پروفایل کاربری"
          >
            <ProfileAvatar
              avatarUrl={state.profile.avatarUrl}
              alt={state.profile.name}
              className="w-9 h-9 rounded-full border border-white/30"
            />
          </button>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-32 lg:pb-32 max-w-6xl w-full mx-auto">
          {page === 'dashboard' && (
            <DashboardPage
              state={state}
              onNavigate={navigate}
              onOpenPhotos={openPhotos}
            />
          )}
          {page === 'purchase' && (
            <PurchasePage
              state={state}
              onSubmit={handlePurchase}
              onUpdatePurchase={handleUpdatePurchase}
              onReturnPurchase={handleReturnPurchase}
              onOpenPhotos={openPhotos}
              onDeletePurchase={(id) => {
                setState((prev) => {
                  const target = prev.purchases.find((p) => p.id === id);
                  if (!target) return prev;
                  const trashItem: TrashItem = {
                    id: makeId('trash'),
                    kind: 'purchase',
                    label: `خرید از ${target.supplierName}`,
                    summary: `${target.pairs} جفت ${target.brand} ${target.size}`,
                    amount: target.total,
                    deletedAt: new Date().toISOString(),
                    payload: target,
                  };
                  return {
                    ...prev,
                    purchases: prev.purchases.filter((p) => p.id !== id),
                    trash: [trashItem, ...prev.trash],
                  };
                });
                notify('سابقه خرید به سطل زباله منتقل شد');
              }}
            />
          )}
          {page === 'sale' && (
            <SalePage
              state={state}
              onSubmit={handleSale}
              onUpdateSale={handleUpdateSale}
              onReturnSale={handleReturnSale}
              onOpenPhotos={openPhotos}
              onNotify={notify}
              onDeleteSale={(id) => {
                setState((prev) => {
                  const target = prev.sales.find((s) => s.id === id);
                  if (!target) return prev;
                  const trashItem: TrashItem = {
                    id: makeId('trash'),
                    kind: 'sale',
                    label: `فروش به ${target.customerName}`,
                    summary: `${target.pairs} جفت ${target.brand} ${target.size}`,
                    amount: target.total,
                    deletedAt: new Date().toISOString(),
                    payload: target,
                  };
                  return {
                    ...prev,
                    sales: prev.sales.filter((s) => s.id !== id),
                    trash: [trashItem, ...prev.trash],
                  };
                });
                notify('سابقه فروش به سطل زباله منتقل شد');
              }}
              onOpenSaleReceipt={(sale: SaleRecord) => {
                const itemsSummary =
                  sale.items && sale.items.length > 0
                    ? sale.items.map((x) => `${x.pairs} جفت ${x.brand} ${x.size}`).join(' + ')
                    : `${sale.pairs} جفت ${sale.brand} ${sale.size}`;
                setState((prev) => ({
                  ...prev,
                  lastReceipt: {
                    id: `RCP-${sale.id.slice(-4).toUpperCase()}`,
                    kind: 'sale',
                    partyName: sale.customerName,
                    phone: sale.customerPhone,
                    plateNumber: sale.plateNumber,
                    amount: sale.paid,
                    totalAmount: sale.total,
                    remainingAmount: sale.remaining,
                    reason:
                      sale.discount && sale.discount > 0
                        ? `فروش لاستیک (تخفیف: ${sale.discount.toLocaleString('en-US')})`
                        : `فروش لاستیک ${sale.brand}`,
                    itemsSummary,
                    date: sale.date,
                  },
                }));
                navigate('receipt');
              }}
            />
          )}
          {page === 'receipt' && (
            <ReceiptPage state={state} onNavigate={navigate} onNotify={notify} />
          )}
          {page === 'customers' && (
            <CustomersPage
              state={state}
              onSaveCustomer={handleSaveCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onNotify={notify}
            />
          )}
          {page === 'debts' && (
            <DebtsPage
              state={state}
              onPayDebt={handlePayDebt}
              onAddDebt={handleAddDebt}
              onNotify={notify}
              onDeleteDebt={(id) => {
                setState((prev) => {
                  const target = prev.debts.find((d) => d.id === id);
                  if (!target) return prev;
                  const trashItem: TrashItem = {
                    id: makeId('trash'),
                    kind: 'debt',
                    label: `بدهی به ${target.supplierName}`,
                    summary: target.description || 'حساب بدهی',
                    amount: target.amount,
                    deletedAt: new Date().toISOString(),
                    payload: target,
                  };
                  return {
                    ...prev,
                    debts: prev.debts.filter((d) => d.id !== id),
                    trash: [trashItem, ...prev.trash],
                  };
                });
                notify('بدهی به سطل زباله منتقل شد');
              }}
            />
          )}
          {page === 'receivables' && (
            <ReceivablesPage
              state={state}
              onCollect={handleCollectReceivable}
              onAddReceivable={handleAddReceivable}
              onNotify={notify}
              onDeleteReceivable={(id) => {
                setState((prev) => {
                  const target = prev.receivables.find((r) => r.id === id);
                  if (!target) return prev;
                  const trashItem: TrashItem = {
                    id: makeId('trash'),
                    kind: 'receivable',
                    label: `طلب از ${target.customerName}`,
                    summary: target.description || 'حساب طلب',
                    amount: target.amount,
                    deletedAt: new Date().toISOString(),
                    payload: target,
                  };
                  return {
                    ...prev,
                    receivables: prev.receivables.filter((r) => r.id !== id),
                    trash: [trashItem, ...prev.trash],
                  };
                });
                notify('طلب به سطل زباله منتقل شد');
              }}
            />
          )}
          {page === 'inventory' && (
            <InventoryPage
              state={state}
              onSaveTire={handleSaveTire}
              onOpenPhotos={openPhotos}
              onDeleteTire={(id) => {
                setState((prev) => {
                  const target = prev.inventory.find((i) => i.id === id);
                  if (!target) return prev;
                  const trashItem: TrashItem = {
                    id: makeId('trash'),
                    kind: 'inventory',
                    label: `${target.brand} ${target.size}`,
                    summary: `موجودی انبار: ${target.pairs} جفت`,
                    amount: target.pairs * target.purchasePrice,
                    deletedAt: new Date().toISOString(),
                    payload: target,
                  };
                  return {
                    ...prev,
                    inventory: prev.inventory.filter((i) => i.id !== id),
                    trash: [trashItem, ...prev.trash],
                  };
                });
                notify('لاستیک به سطل زباله منتقل شد');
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
                setState((prev) => {
                  const target = prev.transactions.find((t) => t.id === id);
                  if (!target) return prev;
                  const trashItem: TrashItem = {
                    id: makeId('trash'),
                    kind: 'transaction',
                    label: target.description,
                    summary: `${target.type === 'income' ? 'دریافتی' : 'پرداختی'} · ${target.category}`,
                    amount: target.amount,
                    deletedAt: new Date().toISOString(),
                    payload: target,
                  };
                  return {
                    ...prev,
                    transactions: prev.transactions.filter((t) => t.id !== id),
                    trash: [trashItem, ...prev.trash],
                  };
                });
                notify('تراکنش به سطل زباله منتقل شد');
              }}
              onClearAllTx={() => {
                setState((prev) => {
                  const now = new Date().toISOString();
                  const trashItems: TrashItem[] = prev.transactions.map((target) => ({
                    id: makeId('trash'),
                    kind: 'transaction',
                    label: target.description,
                    summary: `${target.type === 'income' ? 'دریافتی' : 'پرداختی'} · ${target.category}`,
                    amount: target.amount,
                    deletedAt: now,
                    payload: target,
                  }));
                  return {
                    ...prev,
                    transactions: [],
                    trash: [...trashItems, ...prev.trash],
                  };
                });
                notify('همه تراکنش‌ها به سطل زباله منتقل شدند');
              }}
            />
          )}
          {page === 'reports' && <ReportsPage state={state} onNotify={notify} />}
          {page === 'settings' && (
            <SettingsPage
              state={state}
              settings={state.settings}
              onSave={handleSaveSettings}
              onLivePreview={handleLivePreviewSettings}
              onNotify={notify}
            />
          )}
          {page === 'trash' && (
            <TrashPage
              state={state}
              onRestoreItem={handleRestoreTrash}
              onPermanentDelete={handlePermanentDeleteTrash}
              onEmptyTrash={handleEmptyTrash}
            />
          )}
          {page === 'photos' && (
            <PhotosPage
              state={state}
              initialPhotoId={initialPhotoId}
              onClearInitialPhoto={() => setInitialPhotoId(null)}
              onSavePhotoMeta={handleSavePhotoMeta}
              onAddCustomPhotos={handleAddCustomPhotos}
              onDeletePhoto={handleDeletePhoto}
              onNotify={notify}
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
              onSignOut={async () => {
                await supabase.auth.signOut();
                setAuthenticated(false);
                setCloudReady(false);
                setAuthUserId(null);
                setAuthEmail('');
                setPage('dashboard');
                setState(createInitialState());
                navStackRef.current = [];
              }}
            />
          )}
          {page === 'admin' && authEmail === 'mghamkhar60@gmail.com' && <AdminPage onNotify={notify} />}
        </main>

        {/* Floating 6-Style Glass Navigation Dock (Mobile + Desktop) */}
        <div className="fixed bottom-3 inset-x-0 lg:right-64 xl:right-72 z-30 flex justify-center px-3 pointer-events-none no-print">
          <div className="w-full max-w-md pointer-events-auto">
            <GlassMenuBar
              items={buildDockItems(state.settings.language || 'fa')}
              activeId={page}
              onSelect={navigate}
              styleVariant={state.settings.menuStyle}
              ariaLabel="ناوبری شیشه‌ای اصلی"
            />
          </div>
        </div>
      </div>

      {/* In-App PDF & Print Preview Modal */}
      <ReportPreviewModal
        preview={reportPreview}
        onClose={() => setReportPreview(null)}
        onNotify={notify}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 lg:top-6 left-1/2 -translate-x-1/2 z-[80] rounded-2xl bg-emerald-600 text-white px-5 py-3 shadow-xl flex items-center gap-2 text-sm font-bold max-w-[92vw] text-center no-print">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
