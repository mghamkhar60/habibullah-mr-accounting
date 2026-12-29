export type PageId =
  | 'dashboard'
  | 'purchase'
  | 'sale'
  | 'receipt'
  | 'debts'
  | 'receivables'
  | 'inventory'
  | 'new-transaction'
  | 'archive'
  | 'reports'
  | 'settings'
  | 'backup'
  | 'profile';

export type ThemeId = 'teal' | 'green' | 'purple' | 'gold';
export type MenuStyleId =
  | 'liquid-glass'
  | 'neon-lens'
  | 'bounce'
  | 'neon-wave'
  | 'spotlight'
  | 'floating-button';
export type CurrencyId = 'AFN' | 'USD' | 'IRT';
export type DateSystem = 'shamsi' | 'miladi';
export type FontFamilyId = 'vazirmatn' | 'tahoma' | 'system';
export type FontSizeId = 'sm' | 'md' | 'lg';
export type ReportPeriod = 'week' | 'month' | 'year' | 'all';
export type ReportCategory =
  | 'sales'
  | 'purchases'
  | 'debts'
  | 'receivables'
  | 'inventory'
  | 'profit_loss';

export interface TireItem {
  id: string;
  brand: string;
  size: string;
  pairs: number;
  purchasePrice: number;
  salePrice: number;
  note?: string;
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
  total: number;
  paid: number;
  remaining: number;
  profit: number;
  date: string;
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

export interface AppSettings {
  appName: string;
  subtitle: string;
  theme: ThemeId;
  menuStyle: MenuStyleId;
  currency: CurrencyId;
  dateSystem: DateSystem;
  fontFamily: FontFamilyId;
  fontSize: FontSizeId;
  pinEnabled: boolean;
  pinCode: string;
  notificationsEnabled: boolean;
}

export interface UserProfile {
  name: string;
  role: string;
  phone: string;
  email: string;
  shopAddress: string;
}

export interface AppState {
  inventory: TireItem[];
  transactions: Transaction[];
  debts: DebtItem[];
  receivables: ReceivableItem[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  settings: AppSettings;
  profile: UserProfile;
  lastReceipt: ReceiptData | null;
}
