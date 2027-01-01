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
    customers: [
      {
        id: 'cus_ahmad',
        name: 'احمد محمدی',
        phone: '0789123456',
        guardPhone: '0799988776',
        plateNumber: 'KBL-1234',
        note: 'مشتری ثابت',
        createdAt: d0,
      },
      {
        id: 'cus_hassan',
        name: 'حسن رضایی',
        phone: '0770334455',
        plateNumber: 'HRT-5582',
        note: 'خرید عمده Rockpiller',
        createdAt: d2,
      },
      {
        id: 'cus_abdullah',
        name: 'عبدالله کریمی',
        phone: '0744667788',
        plateNumber: 'KBL-9021',
        note: 'مشتری حساب طلب',
        createdAt: d3,
      },
    ],
    inventory: [
      {
        id: 'tire_sicuro_385',
        brand: 'Sicuro',
        size: '385/55R22.5',
        pairs: 19,
        purchasePrice: 28000,
        salePrice: 31500,
        note: 'مخصوص محور جلو و تریلی',
        image: '/src/assets/images/art_tire_sicuro_385_1798643811849.jpg',
      },
      {
        id: 'tire_rockpillar_315',
        brand: 'Rockpillar',
        size: '315/80R22.5',
        pairs: 12,
        purchasePrice: 24500,
        salePrice: 27800,
        note: 'مدل RA78 پرفروش جاده‌ای',
        image: '/src/assets/images/art_tire_rockpillar_ra78_1798643812997.jpg',
      },
      {
        id: 'tire_arivo_315',
        brand: 'Arivo',
        size: '315/80R22.5',
        pairs: 8,
        purchasePrice: 22000,
        salePrice: 25200,
        note: 'آج زیگزاگ فرمان',
        image: '/src/assets/images/art_tire_zigzag_steer_1798643809132.jpg',
      },
      {
        id: 'tire_xran_1200',
        brand: 'X-Ran',
        size: '12.00R24',
        pairs: 4,
        purchasePrice: 31000,
        salePrice: 34800,
        note: 'آج شش‌ضلعی معدنی سنگین',
        image: '/src/assets/images/art_tire_hex_mining_1798643810033.jpg',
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
      pinCode: '1234',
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
      customers: Array.isArray(parsed.customers) ? parsed.customers : defaults.customers,
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : defaults.inventory,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : defaults.transactions,
      debts: Array.isArray(parsed.debts) ? parsed.debts : defaults.debts,
      receivables: Array.isArray(parsed.receivables) ? parsed.receivables : defaults.receivables,
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : defaults.purchases,
      sales: Array.isArray(parsed.sales) ? parsed.sales : defaults.sales,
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

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
