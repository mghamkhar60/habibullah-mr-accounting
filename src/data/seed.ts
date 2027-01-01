import { AppState } from '../types';
import { getPersianWeekDays } from '../utils/format';

export const TIRE_BRANDS = [
  'Sicuro',
  'Rockpillar',
  'Arivo',
  'X-Ran',
  'Michelin',
  'Bridgestone',
  'Hankook',
  'Linglong',
];
export const TIRE_SIZES = [
  '315/80R22.5',
  '385/65R22.5',
  '385/55R22.5',
  '295/80R22.5',
  '12.00R24',
  '11R22.5',
  '185/65R15',
  '195/65R15',
  '205/55R16',
  '215/60R16',
  '225/60R17',
];

export const TRANSACTION_CATEGORIES = [
  'فروش کالا',
  'خرید جنس',
  'دریافتی از مشتری',
  'پرداخت بدهی',
  'پرداخت کرایه',
  'فروش خدمات',
  'مصارف دکان',
  'سایر',
];

export function createInitialState(): AppState {
  const week = getPersianWeekDays();
  const d0 = week[0].iso;
  const d1 = week[1].iso;
  const d2 = week[2].iso;
  const d3 = week[3].iso;
  const d4 = week[4].iso;
  const d5 = week[5].iso;

  return {
    customers: [],
    inventory: [],
    debts: [],
    receivables: [],
    transactions: [],
    purchases: [],
    sales: [],
    trash: [],
    photoMeta: {},
    customPhotos: [],
    hiddenPhotoIds: [],
    settings: {
      appName: 'دفتر مالی MR',
      subtitle: 'لاستیک‌فروشی حبیب‌الله نورزایی',
      theme: 'teal',
      menuStyle: 'liquid-glass',
      language: 'fa',
      currency: 'AFN',
      exchangeRates: {
        afnPerUsd: 70,
        irtPerAfn: 1000,
      },
      lowStockThreshold: 3,
      dateSystem: 'shamsi',
      fontFamily: 'vazirmatn',
      fontSize: 'md',
      pinEnabled: false,
      pinCode: '',
      backupIntervalHours: 6,
      notificationsEnabled: true,
      print: {
        paperSize: 'thermal58',
        bluetoothPrinterName: '',
        bluetoothPrinterAddress: '',
        bluetoothMethod: 'auto',
        thermalWidthPx: 384,
        printDarkness: 'normal',
        fontScale: 'md',
        align: 'right',
        marginMm: 2,
        copies: 1,
        headerTitle: '',
        headerSubtitle: '',
        headerPhone: '',
        headerWhatsapp: '',
        customAddress: '',
        footerNote: 'از خرید شما سپاسگزاریم — لاستیک‌فروشی حبیب‌الله نورزایی',
        showHeaderTitle: true,
        showHeaderSubtitle: true,
        showShopPhone: true,
        showWhatsapp: true,
        showShopAddress: true,
        showReceiptId: true,
        showDate: true,
        showCustomerPhone: true,
        showPlateNumber: true,
        showItemsSummary: true,
        showReason: true,
        showTotalAmount: true,
        showRemaining: true,
        showSignatures: true,
        showFooterNote: true,
      },
    },
    profile: {
      name: 'محمدرضا احمدی',
      role: 'مدیر کل',
      phone: '0790431765',
      whatsapp: '0728134272',
      rubika: '09011925082',
      instagram: '',
      email: 'mghamkhar60@gmail.com',
      shopAddress: 'هرات، اسلام قلعه، گمرک، پارکینگ خارجی‌ها، روبروی درب خروج گمرک',
    },
    lastReceipt: null,
  };
}

export const STORAGE_KEY = 'mr_tire_financial_ledger_v1';

const VALID_MENU_STYLES = new Set([
  'liquid-glass',
  'neon-lens',
  'bounce',
  'neon-wave',
  'spotlight',
  'floating-button',
]);

export function loadState(userId?: string): AppState {
  try {
    const raw = localStorage.getItem(userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    const mergedSettings = {
      ...defaults.settings,
      ...(parsed.settings || {}),
      exchangeRates: {
        afnPerUsd: 70,
        irtPerAfn: 1000,
        ...(parsed.settings?.exchangeRates || {}),
      },
      lowStockThreshold:
        typeof parsed.settings?.lowStockThreshold === 'number' &&
        parsed.settings.lowStockThreshold >= 0
          ? parsed.settings.lowStockThreshold
          : defaults.settings.lowStockThreshold,
      print: {
        ...defaults.settings.print,
        ...(parsed.settings?.print || {}),
      },
    };
    if (!VALID_MENU_STYLES.has(mergedSettings.menuStyle)) {
      mergedSettings.menuStyle = 'liquid-glass';
    }
    return {
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      receivables: Array.isArray(parsed.receivables) ? parsed.receivables : [],
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      trash: Array.isArray(parsed.trash) ? parsed.trash : [],
      photoMeta:
        parsed.photoMeta && typeof parsed.photoMeta === 'object' ? parsed.photoMeta : {},
      customPhotos: Array.isArray(parsed.customPhotos) ? parsed.customPhotos : [],
      hiddenPhotoIds: Array.isArray(parsed.hiddenPhotoIds) ? parsed.hiddenPhotoIds : [],
      settings: mergedSettings,
      profile: { ...defaults.profile, ...(parsed.profile || {}) },
      lastReceipt: parsed.lastReceipt !== undefined ? parsed.lastReceipt : defaults.lastReceipt,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState, userId?: string): boolean {
  try {
    if (!userId) return false;
    localStorage.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
