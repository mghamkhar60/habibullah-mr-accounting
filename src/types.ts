export type PageId =
  | 'dashboard'
  | 'purchase'
  | 'sale'
  | 'receipt'
  | 'customers'
  | 'debts'
  | 'receivables'
  | 'inventory'
  | 'new-transaction'
  | 'archive'
  | 'reports'
  | 'settings'
  | 'backup'
  | 'trash'
  | 'photos'
  | 'profile'
  | 'admin';

export type ThemeId = 'teal' | 'green' | 'purple' | 'red' | 'gold' | 'blue' | 'rose' | 'graphite';
export type MenuStyleId =
  | 'liquid-glass'
  | 'neon-lens'
  | 'bounce'
  | 'neon-wave'
  | 'spotlight'
  | 'floating-button';
export type CurrencyId = 'AFN' | 'USD' | 'IRT';
export type DateSystem = 'shamsi' | 'miladi';
export type FontFamilyId =
  | 'vazirmatn'
  | 'thuluth'
  | 'naskh'
  | 'nastaliq'
  | 'nazanin'
  | 'titr'
  | 'tahoma'
  | 'system';
export type FontSizeId = 'sm' | 'md' | 'lg';
export type LanguageId =
  | 'fa'
  | 'prs'
  | 'ps'
  | 'ar'
  | 'ur'
  | 'en'
  | 'tr'
  | 'ru'
  | 'zh'
  | 'hi'
  | 'de'
  | 'fr'
  | 'es'
  | 'uz'
  | 'tg';
export type PaperSizeId = 'thermal58' | 'thermal80' | 'a4';
export type BluetoothPrintMethod = 'native' | 'auto' | 'web' | 'rawbt';
export type PrintAlign = 'right' | 'center';
export type ReportPeriod = 'week' | 'month' | 'year' | 'all';
export type ReportCategory =
  | 'sales'
  | 'purchases'
  | 'debts'
  | 'receivables'
  | 'inventory'
  | 'profit_loss';

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  guardPhone?: string;
  plateNumber?: string;
  note?: string;
  createdAt: string; // ISO YYYY-MM-DD
}

export interface TireItem {
  id: string;
  brand: string;
  size: string;
  pairs: number;
  purchasePrice: number;
  salePrice: number;
  note?: string;
  image?: string;
}

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
  date: string; // ISO YYYY-MM-DD
  costOfGoods?: number;
  partyName?: string;
  meta?: string;
  createdAt: number;
}

export interface DebtItem {
  id: string;
  supplierName: string;
  phone?: string;
  amount: number;
  description?: string;
  dueDate?: string; // ISO YYYY-MM-DD
  updatedAt: string; // ISO YYYY-MM-DD
}

export interface ReceivableItem {
  id: string;
  customerName: string;
  phone?: string;
  guardPhone?: string;
  plateNumber?: string;
  amount: number;
  description?: string;
  dueDate?: string; // ISO YYYY-MM-DD
  updatedAt: string; // ISO YYYY-MM-DD
}

export interface PurchaseRecord {
  id: string;
  supplierName: string;
  brand: string;
  size: string;
  pairs: number;
  pricePerPair: number;
  total: number;
  paid: number;
  remaining: number;
  date: string;
  returned?: boolean;
  returnedAt?: string;
  note?: string;
}

export interface SaleLineItem {
  tireId?: string;
  brand: string;
  size: string;
  pairs: number;
  pricePerPair: number;
  costPerPair: number;
}

export interface SaleRecord {
  id: string;
  customerName: string;
  customerPhone?: string;
  guardPhone?: string;
  plateNumber?: string;
  brand: string;
  size: string;
  pairs: number;
  pricePerPair: number;
  costPerPair: number;
  items?: SaleLineItem[];
  discount?: number;
  total: number;
  paid: number;
  remaining: number;
  profit: number;
  date: string;
  returned?: boolean;
  returnedAt?: string;
  note?: string;
}

export interface ReceiptData {
  id: string;
  kind: 'income' | 'sale' | 'debt-payment';
  partyName: string;
  phone?: string;
  plateNumber?: string;
  amount: number;
  totalAmount?: number;
  remainingAmount?: number;
  reason: string;
  date: string; // ISO YYYY-MM-DD
  itemsSummary?: string;
}

export interface PrintSettings {
  paperSize: PaperSizeId; // 'thermal58' (6cm) | 'thermal80' (8cm) | 'a4'
  bluetoothPrinterName: string;
  bluetoothPrinterAddress?: string;
  bluetoothMethod: BluetoothPrintMethod;
  thermalWidthPx: 384 | 576; // 384 = 58mm/6cm, 576 = 80mm
  printDarkness: 'normal' | 'dark';
  fontScale: 'sm' | 'md' | 'lg';
  align: PrintAlign;
  marginMm: number;
  copies: number;
  // Custom text overrides (empty = use app/profile defaults)
  headerTitle: string;
  headerSubtitle: string;
  headerPhone: string;
  headerWhatsapp: string;
  customAddress: string;
  footerNote: string;
  // Visibility toggles — what to write on the printed sheet
  showHeaderTitle: boolean;
  showHeaderSubtitle: boolean;
  showShopPhone: boolean;
  showWhatsapp: boolean;
  showShopAddress: boolean;
  showReceiptId: boolean;
  showDate: boolean;
  showCustomerPhone: boolean;
  showPlateNumber: boolean;
  showItemsSummary: boolean;
  showReason: boolean;
  showTotalAmount: boolean;
  showRemaining: boolean;
  showSignatures: boolean;
  showFooterNote: boolean;
}

export interface ExchangeRates {
  afnPerUsd: number; // How many AFN equal 1 USD (e.g. 70)
  irtPerAfn: number; // How many Iranian Toman equal 1 AFN (e.g. 1000)
}

export interface AppSettings {
  appName: string;
  subtitle: string;
  theme: ThemeId;
  menuStyle: MenuStyleId;
  language: LanguageId;
  currency: CurrencyId;
  exchangeRates?: ExchangeRates;
  lowStockThreshold?: number;
  dateSystem: DateSystem;
  fontFamily: FontFamilyId;
  fontSize: FontSizeId;
  pinEnabled: boolean;
  pinCode: string;
  backupIntervalHours?: number;
  notificationsEnabled: boolean;
  print: PrintSettings;
}

export interface UserProfile {
  name: string;
  role: string;
  phone: string;
  whatsapp?: string;
  rubika?: string;
  instagram?: string;
  email: string;
  shopAddress: string;
  avatarUrl?: string;
}

export type TrashItemKind =
  | 'sale'
  | 'purchase'
  | 'transaction'
  | 'debt'
  | 'receivable'
  | 'inventory'
  | 'customer'
  | 'photo';

export interface CustomTirePhoto {
  id: string;
  src: string;
  brand: string;
  size: string;
  label: string;
  createdAt: number;
}

export interface DeletedPhotoPayload {
  id: string;
  isCustom: boolean;
  photo?: CustomTirePhoto;
}

export interface TrashItem {
  id: string;
  kind: TrashItemKind;
  label: string;
  summary: string;
  amount?: number;
  deletedAt: string; // ISO timestamp
  payload:
    | SaleRecord
    | PurchaseRecord
    | Transaction
    | DebtItem
    | ReceivableItem
    | TireItem
    | CustomerRecord
    | DeletedPhotoPayload;
}

export interface TirePhotoMeta {
  brand: string;
  size?: string;
  label?: string;
  confirmed?: boolean;
}

export interface AppState {
  customers: CustomerRecord[];
  inventory: TireItem[];
  transactions: Transaction[];
  debts: DebtItem[];
  receivables: ReceivableItem[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  trash: TrashItem[];
  photoMeta: Record<string, TirePhotoMeta>;
  customPhotos: CustomTirePhoto[];
  hiddenPhotoIds: string[];
  settings: AppSettings;
  profile: UserProfile;
  lastReceipt: ReceiptData | null;
}
