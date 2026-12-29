import { AppState } from '../types';
import { getPersianWeekDays } from '../utils/format';

export const TIRE_BRANDS = ['Sicuro', 'Rockpiller', 'Arivo', 'Michelin', 'Bridgestone', 'Hankook', 'Linglong'];
export const TIRE_SIZES = [
  '185/65R15',
  '195/65R15',
  '205/55R16',
  '215/60R16',
  '225/60R17',
  '235/65R17',
  '265/65R17',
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
    inventory: [
      {
        id: 'tire_sicuro_195',
        brand: 'Sicuro',
        size: '195/65R15',
        pairs: 19,
        purchasePrice: 4500,
        salePrice: 5200,
        note: 'پرفروش‌ترین سایز شهری',
      },
      {
        id: 'tire_rockpiller_205',
        brand: 'Rockpiller',
        size: '205/55R16',
        pairs: 12,
        purchasePrice: 5200,
        salePrice: 6100,
        note: 'مناسب موترهای سدان',
      },
      {
        id: 'tire_arivo_225',
        brand: 'Arivo',
        size: '225/60R17',
        pairs: 8,
        purchasePrice: 6800,
        salePrice: 7900,
        note: 'شاسی‌بلند و کراس‌اوور',
      },
      {
        id: 'tire_michelin_215',
        brand: 'Michelin',
        size: '215/60R16',
        pairs: 4,
        purchasePrice: 8200,
        salePrice: 9500,
        note: 'درجه یک وارداتی',
      },
    ],
    debts: [
      {
        id: 'debt_ahmadi',
        supplierName: 'شرکت احمدی',
        phone: '0700112233',
        amount: 45000,
        description: 'خرید عمده لاستیک Sicuro',
        updatedAt: d1,
      },
      {
        id: 'debt_noorzai',
        supplierName: 'شرکت نورزایی',
        phone: '0788445566',
        amount: 25000,
        description: 'مانده فاکتور Rockpiller',
        updatedAt: d3,
      },
      {
        id: 'debt_baradaran',
        supplierName: 'فروشگاه برادران',
        phone: '0799778899',
        amount: 12000,
        description: 'سفارش سری جدید Arivo',
        updatedAt: d4,
      },
    ],
    receivables: [
      {
        id: 'rec_ahmad',
        customerName: 'احمد محمدی',
        phone: '0789123456',
        guardPhone: '0799988776',
        plateNumber: 'KBL-1234',
        amount: 75000,
        description: 'فروش نسیه تایر 195/65R15',
        updatedAt: d2,
      },
      {
        id: 'rec_hassan',
        customerName: 'حسن رضایی',
        phone: '0770334455',
        plateNumber: 'HRT-5582',
        amount: 40000,
        description: 'فروش ۶ جفت Rockpiller',
        updatedAt: d3,
      },
      {
        id: 'rec_abdullah',
        customerName: 'عبدالله کریمی',
        phone: '0744667788',
        plateNumber: 'KBL-9021',
        amount: 30000,
        description: 'مانده خرید ۴ جفت Arivo',
        updatedAt: d5,
      },
    ],
    transactions: [
      {
        id: 'tx_1',
        type: 'income',
        amount: 26000,
        description: 'فروش ۵ جفت لاستیک Sicuro',
        category: 'فروش کالا',
        date: d0,
        costOfGoods: 22500,
        partyName: 'محمد اکبری',
        createdAt: Date.now() - 86400000 * 6,
      },
      {
        id: 'tx_2',
        type: 'expense',
        amount: 18000,
        description: 'پرداخت کرایه انبار و دکان',
        category: 'پرداخت کرایه',
        date: d0,
        partyName: 'مالک دوکان',
        createdAt: Date.now() - 86400000 * 5.8,
      },
      {
        id: 'tx_3',
        type: 'income',
        amount: 30500,
        description: 'فروش ۵ جفت Rockpiller',
        category: 'فروش کالا',
        date: d1,
        costOfGoods: 26000,
        partyName: 'کریم ناصری',
        createdAt: Date.now() - 86400000 * 5,
      },
      {
        id: 'tx_4',
        type: 'expense',
        amount: 30000,
        description: 'خرید ۱۰ جفت Sicuro (پرداخت نقدی)',
        category: 'خرید جنس',
        date: d1,
        partyName: 'شرکت احمدی',
        createdAt: Date.now() - 86400000 * 4.7,
      },
      {
        id: 'tx_5',
        type: 'income',
        amount: 38000,
        description: 'دریافتی از مشتری (بابت طلب)',
        category: 'دریافتی از مشتری',
        date: d2,
        costOfGoods: 28000,
        partyName: 'احمد محمدی',
        createdAt: Date.now() - 86400000 * 4,
      },
      {
        id: 'tx_6',
        type: 'expense',
        amount: 24000,
        description: 'پرداخت بخشی از بدهی شرکت نورزایی',
        category: 'پرداخت بدهی',
        date: d2,
        partyName: 'شرکت نورزایی',
        createdAt: Date.now() - 86400000 * 3.8,
      },
      {
        id: 'tx_7',
        type: 'income',
        amount: 31600,
        description: 'فروش ۴ جفت Arivo 225/60R17',
        category: 'فروش کالا',
        date: d3,
        costOfGoods: 27200,
        partyName: 'سلیمان رحیمی',
        createdAt: Date.now() - 86400000 * 3,
      },
      {
        id: 'tx_8',
        type: 'expense',
        amount: 22000,
        description: 'خرید لاستیک و هزینه باربری',
        category: 'خرید جنس',
        date: d3,
        partyName: 'فروشگاه برادران',
        createdAt: Date.now() - 86400000 * 2.7,
      },
      {
        id: 'tx_9',
        type: 'income',
        amount: 29000,
        description: 'فروش خدمات بالانس و تعویض تایر',
        category: 'فروش خدمات',
        date: d4,
        costOfGoods: 4500,
        partyName: 'مشتریان روزمره',
        createdAt: Date.now() - 86400000 * 2,
      },
      {
        id: 'tx_10',
        type: 'expense',
        amount: 14500,
        description: 'مصارف برق، چای و لوازم کارگاه',
        category: 'مصارف دکان',
        date: d4,
        createdAt: Date.now() - 86400000 * 1.6,
      },
      {
        id: 'tx_11',
        type: 'income',
        amount: 24900,
        description: 'فروش ۴ جفت Sicuro 195/65R15',
        category: 'فروش کالا',
        date: d5,
        costOfGoods: 18000,
        partyName: 'فیصل عزیزی',
        createdAt: Date.now() - 86400000 * 1,
      },
      {
        id: 'tx_12',
        type: 'expense',
        amount: 16500,
        description: 'پرداخت به شرکت احمدی',
        category: 'پرداخت بدهی',
        date: d5,
        partyName: 'شرکت احمدی',
        createdAt: Date.now() - 86400000 * 0.5,
      },
    ],
    purchases: [
      {
        id: 'pur_1',
        supplierName: 'شرکت احمدی',
        brand: 'Sicuro',
        size: '195/65R15',
        pairs: 10,
        pricePerPair: 4500,
        total: 45000,
        paid: 30000,
        remaining: 15000,
        date: d1,
      },
    ],
    sales: [
      {
        id: 'sal_1',
        customerName: 'احمد محمدی',
        customerPhone: '0789123456',
        guardPhone: '0799988776',
        plateNumber: 'KBL-1234',
        brand: 'Sicuro',
        size: '195/65R15',
        pairs: 4,
        pricePerPair: 5000,
        costPerPair: 4500,
        total: 20000,
        paid: 20000,
        remaining: 0,
        profit: 2000,
        date: d2,
      },
    ],
    settings: {
      appName: 'دفتر مالی MR',
      subtitle: 'مدیریت هوشمند لاستیک‌فروشی',
      theme: 'teal',
      menuStyle: 'liquid-glass',
      currency: 'AFN',
      dateSystem: 'shamsi',
      fontFamily: 'vazirmatn',
      fontSize: 'md',
      pinEnabled: false,
      pinCode: '1234',
      notificationsEnabled: true,
    },
    profile: {
      name: 'محمدرضا احمدی',
      role: 'مدیر کل',
      phone: '0790431765',
      email: 'mr.tireshop@example.com',
      shopAddress: 'کابل، جاده میوند، فروشگاه لاستیک MR',
    },
    lastReceipt: {
      id: 'RCP-1042',
      kind: 'income',
      partyName: 'احمد محمدی',
      phone: '0789123456',
      plateNumber: 'KBL-1234',
      amount: 15000,
      reason: 'پرداخت بخشی از طلب',
      date: d5,
    },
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

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    const mergedSettings = { ...defaults.settings, ...(parsed.settings || {}) };
    if (!VALID_MENU_STYLES.has(mergedSettings.menuStyle)) {
      mergedSettings.menuStyle = 'liquid-glass';
    }
    return {
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : defaults.inventory,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : defaults.transactions,
      debts: Array.isArray(parsed.debts) ? parsed.debts : defaults.debts,
      receivables: Array.isArray(parsed.receivables) ? parsed.receivables : defaults.receivables,
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : defaults.purchases,
      sales: Array.isArray(parsed.sales) ? parsed.sales : defaults.sales,
      settings: mergedSettings,
      profile: { ...defaults.profile, ...(parsed.profile || {}) },
      lastReceipt: parsed.lastReceipt !== undefined ? parsed.lastReceipt : defaults.lastReceipt,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}
