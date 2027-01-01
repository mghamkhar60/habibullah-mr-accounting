import { AppState, FontFamilyId, ReceiptData } from '../types';
import { formatDate, formatMoney } from './format';
import {
  isNativeBluetoothPluginAvailable,
  openRawBtPrint,
  printNativeBluetoothBase64,
  uint8ToBase64,
} from './nativeBridge';

export { listNativePairedPrinters } from './nativeBridge';
export type { NativeBluetoothDevice } from './nativeBridge';

export function isNativeBluetoothAvailable(): boolean {
  return isNativeBluetoothPluginAvailable();
}

function getCanvasFontFamily(font: FontFamilyId): string {
  switch (font) {
    case 'thuluth':
      return '"Aref Ruqaa", "B Thuluth", "Amiri", "Vazirmatn", serif';
    case 'naskh':
      return '"Noto Naskh Arabic", "B Naskh", "Amiri", "Vazirmatn", serif';
    case 'nastaliq':
      return '"Noto Nastaliq Urdu", "IranNastaliq", "Amiri", serif';
    case 'nazanin':
      return '"B Nazanin", "Amiri", "Noto Naskh Arabic", "Vazirmatn", serif';
    case 'titr':
      return '"B Titr", "Lalezar", "Vazirmatn", sans-serif';
    case 'tahoma':
      return 'Tahoma, "Vazirmatn", Arial, sans-serif';
    case 'system':
      return 'system-ui, -apple-system, "Segoe UI", "Vazirmatn", sans-serif';
    default:
      return '"Vazirmatn", Tahoma, Arial, sans-serif';
  }
}

// Common BLE GATT Service & Characteristic UUIDs for 58mm/6cm & 80mm thermal printers
const PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000af30-0000-1000-8000-00805f9b34fb',
];

const PRINTER_WRITE_CHARS = [
  '00002af1-0000-1000-8000-00805f9b34fb',
  '0000ff02-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '49535343-8841-43f4-a8d4-ecbe34729bb3',
  '0000fec7-0000-1000-8000-00805f9b34fb',
];

interface BLEDeviceLike {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<BLEServerLike>;
    disconnect: () => void;
  };
}

interface BLEServerLike {
  getPrimaryServices: () => Promise<BLEServiceLike[]>;
}

interface BLEServiceLike {
  getCharacteristics: () => Promise<BLECharacteristicLike[]>;
}

interface BLECharacteristicLike {
  uuid: string;
  properties: {
    write: boolean;
    writeWithoutResponse: boolean;
  };
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
  writeValue: (data: BufferSource) => Promise<void>;
}

let activeDevice: BLEDeviceLike | null = null;
let activeChar: BLECharacteristicLike | null = null;

export function isBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function getConnectedPrinterName(): string {
  if (activeDevice?.gatt?.connected && activeDevice.name) {
    return activeDevice.name;
  }
  return '';
}

export async function connectBluetoothPrinter(): Promise<{ name: string }> {
  if (!isBluetoothSupported()) {
    throw new Error(
      'مرورگر فعلی از بلوتوث مستقیم پشتیبانی نمی‌کند. از دکمه چاپ ۶ سانتی (PDF/مرورگر) یا کروم اندروید/دسکتاپ استفاده کنید.'
    );
  }

  const bt = (navigator as unknown as { bluetooth: { requestDevice: (opts: unknown) => Promise<BLEDeviceLike> } }).bluetooth;
  const device = await bt.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICES,
  });

  if (!device.gatt) {
    throw new Error('دستگاه بلوتوث قابلیت اتصال GATT ندارد.');
  }

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let foundChar: BLECharacteristicLike | null = null;
  for (const service of services) {
    try {
      const chars = await service.getCharacteristics();
      const preferred = chars.find(
        (c) =>
          PRINTER_WRITE_CHARS.includes(c.uuid.toLowerCase()) &&
          (c.properties.write || c.properties.writeWithoutResponse)
      );
      if (preferred) {
        foundChar = preferred;
        break;
      }
      if (!foundChar) {
        const fallback = chars.find(
          (c) => c.properties.write || c.properties.writeWithoutResponse
        );
        if (fallback) foundChar = fallback;
      }
    } catch {
      // Skip unreadable service
    }
  }

  if (!foundChar) {
    throw new Error('کانال چاپ (Write Characteristic) روی این دستگاه بلوتوث پیدا نشد.');
  }

  activeDevice = device;
  activeChar = foundChar;

  return { name: device.name || 'چاپگر حرارتی بلوتوث' };
}

export function disconnectBluetoothPrinter(): void {
  try {
    if (activeDevice?.gatt?.connected) {
      activeDevice.gatt.disconnect();
    }
  } finally {
    activeDevice = null;
    activeChar = null;
  }
}

function renderReceiptCanvas(state: AppState, receipt: ReceiptData): HTMLCanvasElement {
  const width = state.settings.print.thermalWidthPx || 384; // 384px = 58mm (6cm), 576px = 80mm
  const { currency, dateSystem, appName, subtitle, print, fontFamily } = state.settings;
  const userScale = print.fontScale === 'sm' ? 0.88 : print.fontScale === 'lg' ? 1.15 : 1;
  const fontScale = (width > 450 ? 1.32 : 1) * userScale;
  const centerAll = print.align === 'center';

  const headerTitle = (print.headerTitle || '').trim() || appName;
  const headerSubtitle = (print.headerSubtitle || '').trim() || subtitle;
  const shopPhone = (print.headerPhone || '').trim() || state.profile.phone;
  const shopWhatsapp = (print.headerWhatsapp || '').trim() || state.profile.whatsapp || '';
  const shopAddress = (print.customAddress || '').trim() || state.profile.shopAddress;

  const title =
    receipt.kind === 'debt-payment'
      ? 'رسید پرداخت بدهی'
      : receipt.kind === 'sale'
      ? 'فاکتور فروش لاستیک'
      : 'رسید دریافت پول';
  const partyLabel = receipt.kind === 'debt-payment' ? 'فروشنده' : 'مشتری';
  const amountLabel = receipt.kind === 'debt-payment' ? 'مبلغ پرداختی' : 'مبلغ دریافتی';

  const lines: {
    text: string;
    right?: string;
    bold?: boolean;
    size?: number;
    align?: 'center' | 'split';
    sep?: boolean;
  }[] = [];

  if (print.showHeaderTitle !== false && headerTitle) {
    lines.push({ text: headerTitle, bold: true, size: 28 * fontScale, align: 'center' });
  }
  if (print.showHeaderSubtitle !== false && headerSubtitle) {
    lines.push({ text: headerSubtitle, size: 18 * fontScale, align: 'center' });
  }
  if (print.showShopPhone !== false && shopPhone) {
    lines.push({ text: `تماس: ${shopPhone}`, size: 17 * fontScale, align: 'center' });
  }
  if (print.showWhatsapp !== false && shopWhatsapp) {
    lines.push({ text: `واتساپ: ${shopWhatsapp}`, size: 17 * fontScale, align: 'center' });
  }
  if (lines.length > 0) lines.push({ text: '', sep: true });

  lines.push({ text: title, bold: true, size: 22 * fontScale, align: 'center' });
  if (print.showReceiptId !== false) {
    lines.push({
      text: centerAll ? `شماره رسید: ${receipt.id}` : 'شماره رسید:',
      right: centerAll ? undefined : receipt.id,
      size: 17 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  if (print.showDate !== false) {
    const dStr = formatDate(receipt.date, dateSystem);
    lines.push({
      text: centerAll ? `تاریخ: ${dStr}` : 'تاریخ:',
      right: centerAll ? undefined : dStr,
      size: 17 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  lines.push({ text: '', sep: true });

  lines.push({
    text: centerAll ? `${partyLabel}: ${receipt.partyName}` : `${partyLabel}:`,
    right: centerAll ? undefined : receipt.partyName,
    bold: true,
    size: 18 * fontScale,
    align: centerAll ? 'center' : 'split',
  });
  if (print.showCustomerPhone !== false && receipt.phone) {
    lines.push({
      text: centerAll ? `تماس: ${receipt.phone}` : 'تماس:',
      right: centerAll ? undefined : receipt.phone,
      size: 17 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  if (print.showPlateNumber !== false && receipt.plateNumber) {
    lines.push({
      text: centerAll ? `پلاک: ${receipt.plateNumber}` : 'پلاک:',
      right: centerAll ? undefined : receipt.plateNumber,
      size: 17 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  if (print.showItemsSummary !== false && receipt.itemsSummary) {
    lines.push({
      text: centerAll ? receipt.itemsSummary : 'کالا:',
      right: centerAll ? undefined : receipt.itemsSummary,
      bold: true,
      size: 17 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  if (print.showReason !== false && receipt.reason) {
    lines.push({
      text: centerAll ? `بابت: ${receipt.reason}` : 'بابت:',
      right: centerAll ? undefined : receipt.reason,
      size: 17 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  lines.push({ text: '', sep: true });

  if (print.showTotalAmount !== false && typeof receipt.totalAmount === 'number') {
    const tStr = formatMoney(receipt.totalAmount, currency);
    lines.push({
      text: centerAll ? `جمع کل: ${tStr}` : 'جمع کل فاکتور:',
      right: centerAll ? undefined : tStr,
      bold: true,
      size: 18 * fontScale,
      align: centerAll ? 'center' : 'split',
    });
  }
  const aStr = formatMoney(receipt.amount, currency);
  lines.push({
    text: centerAll ? `${amountLabel}: ${aStr}` : `${amountLabel}:`,
    right: centerAll ? undefined : aStr,
    bold: true,
    size: 21 * fontScale,
    align: centerAll ? 'center' : 'split',
  });
  if (print.showRemaining !== false) {
    if (typeof receipt.remainingAmount === 'number' && receipt.remainingAmount > 0) {
      const rStr = formatMoney(receipt.remainingAmount, currency);
      lines.push({
        text: centerAll ? `مانده: ${rStr}` : 'مانده حساب:',
        right: centerAll ? undefined : rStr,
        bold: true,
        size: 19 * fontScale,
        align: centerAll ? 'center' : 'split',
      });
    } else {
      lines.push({ text: 'تسویه کامل ✓', bold: true, size: 18 * fontScale, align: 'center' });
    }
  }
  lines.push({ text: '', sep: true });

  if (print.showShopAddress && shopAddress) {
    lines.push({ text: shopAddress, size: 15 * fontScale, align: 'center' });
  }
  if (print.showFooterNote && print.footerNote) {
    lines.push({ text: print.footerNote, bold: true, size: 16 * fontScale, align: 'center' });
  }

  const padX = Math.max(6, Math.min(28, (print.marginMm ?? 2) * 3.5));
  let y = 16;
  for (const l of lines) {
    y += l.sep ? 18 : Math.round((l.size || 18) * 1.65);
  }
  const totalHeight = y + 48;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);
  ctx.fillStyle = '#000000';
  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  const family = getCanvasFontFamily(fontFamily);

  y = 12;
  for (const l of lines) {
    if (l.sep) {
      ctx.save();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(padX, y + 7);
      ctx.lineTo(width - padX, y + 7);
      ctx.stroke();
      ctx.restore();
      y += 18;
      continue;
    }

    const size = Math.round(l.size || 18);
    ctx.font = `${l.bold ? '800' : '600'} ${size}px ${family}`;

    if (l.align === 'split' && l.right !== undefined) {
      ctx.textAlign = 'right';
      ctx.fillText(l.text, width - padX, y);
      ctx.textAlign = 'left';
      ctx.fillText(l.right, padX, y);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(l.text, width / 2, y, width - padX * 2);
    }
    y += Math.round(size * 1.65);
  }

  return canvas;
}

// Render Persian RTL receipt onto a canvas and convert to ESC/POS GS v 0 raster bitmap
// This ensures connected Persian letters print cleanly on cheap 58mm/6cm Bluetooth printers!
export function renderReceiptToEscPos(state: AppState, receipt: ReceiptData): Uint8Array {
  const canvas = renderReceiptCanvas(state, receipt);
  const width = canvas.width;
  const totalHeight = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const threshold = state.settings.print.printDarkness === 'dark' ? 195 : 155;

  const imgData = ctx.getImageData(0, 0, width, totalHeight).data;
  const bytesPerRow = Math.ceil(width / 8);
  const header = [
    0x1b, 0x40, // ESC @ init
    0x1d, 0x76, 0x30, 0x00, // GS v 0 normal density
    bytesPerRow & 0xff, (bytesPerRow >> 8) & 0xff,
    totalHeight & 0xff, (totalHeight >> 8) & 0xff,
  ];
  const raster = new Uint8Array(header.length + bytesPerRow * totalHeight + 4);
  raster.set(header, 0);

  let offset = header.length;
  for (let row = 0; row < totalHeight; row++) {
    for (let bx = 0; bx < bytesPerRow; bx++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = bx * 8 + bit;
        if (x < width) {
          const idx = (row * width + x) * 4;
          const gray = imgData[idx] * 0.299 + imgData[idx + 1] * 0.587 + imgData[idx + 2] * 0.114;
          if (gray < threshold) {
            byte |= 1 << (7 - bit);
          }
        }
      }
      raster[offset++] = byte;
    }
  }

  // Feed 3 lines after receipt
  raster[offset++] = 0x1b;
  raster[offset++] = 0x64;
  raster[offset++] = 0x03;
  raster[offset++] = 0x0a;
  return raster;
}

export function renderReceiptToPngDataUrl(state: AppState, receipt: ReceiptData): string {
  return renderReceiptCanvas(state, receipt).toDataURL('image/png');
}

export function printReceiptRawBt(state: AppState, receipt: ReceiptData): boolean {
  const bytes = renderReceiptToEscPos(state, receipt);
  const base64 = uint8ToBase64(bytes);
  return openRawBtPrint(base64);
}

export async function printReceiptBluetooth(state: AppState, receipt: ReceiptData): Promise<void> {
  if (!activeChar || !activeDevice?.gatt?.connected) {
    throw new Error('ابتدا از بخش تنظیمات چاپ به چاپگر بلوتوث متصل شوید.');
  }
  const payload = renderReceiptToEscPos(state, receipt);
  const CHUNK_SIZE = 180; // Safe BLE MTU payload size

  for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
    const chunk = payload.slice(i, i + CHUNK_SIZE);
    if (activeChar.properties.writeWithoutResponse && activeChar.writeValueWithoutResponse) {
      await activeChar.writeValueWithoutResponse(chunk);
    } else {
      await activeChar.writeValue(chunk);
    }
    await new Promise((r) => setTimeout(r, 12));
  }
}

export async function printTestReceiptBluetooth(state: AppState): Promise<void> {
  await printReceiptBluetooth(state, {
    id: 'TEST-58',
    kind: 'sale',
    partyName: 'مشتری آزمایشی',
    phone: state.profile.phone,
    plateNumber: 'HRT-1234',
    itemsSummary: '1 جفت Sicuro 385/55R22.5',
    totalAmount: 31500,
    amount: 31500,
    remainingAmount: 0,
    reason: 'تست چاپگر حرارتی ۶ سانتی',
    date: (() => {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
    })(),
  });
}

export async function printReceiptNativeBluetooth(
  state: AppState,
  receipt: ReceiptData,
  address?: string
): Promise<void> {
  const targetAddress = (address || state.settings.print.bluetoothPrinterAddress || '').trim();
  if (!targetAddress) {
    throw new Error('ابتدا از تنظیمات چاپ، چاپگر بلوتوث جفت‌شده را انتخاب کنید.');
  }
  const bytes = renderReceiptToEscPos(state, receipt);
  const base64 = uint8ToBase64(bytes);
  await printNativeBluetoothBase64(targetAddress, base64);
}

export async function printTestReceiptNativeBluetooth(
  state: AppState,
  address?: string
): Promise<void> {
  await printReceiptNativeBluetooth(
    state,
    {
      id: 'TEST-BT',
      kind: 'sale',
      partyName: 'مشتری آزمایشی',
      phone: state.profile.phone,
      plateNumber: 'HRT-1234',
      itemsSummary: '1 جفت Sicuro 385/55R22.5',
      totalAmount: 31500,
      amount: 31500,
      remainingAmount: 0,
      reason: 'تست چاپ مستقیم بلوتوث (6cm)',
      date: (() => {
        const n = new Date();
        return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(
          n.getDate()
        ).padStart(2, '0')}`;
      })(),
    },
    address
  );
}

export function printTestReceiptRawBt(state: AppState): boolean {
  return printReceiptRawBt(state, {
    id: 'TEST-58',
    kind: 'sale',
    partyName: 'مشتری آزمایشی',
    phone: state.profile.phone,
    plateNumber: 'HRT-1234',
    itemsSummary: '1 جفت Sicuro 385/55R22.5',
    totalAmount: 31500,
    amount: 31500,
    remainingAmount: 0,
    reason: 'تست چاپگر بلوتوث RawBT (6cm)',
    date: (() => {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
    })(),
  });
}
