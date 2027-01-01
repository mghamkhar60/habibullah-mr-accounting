// Zero-dependency runtime bridge for Capacitor 7 Android APK.
// Plugins (@capacitor/app, @capacitor/filesystem, @capacitor/share) are installed in CI
// and exposed globally on window.Capacitor.Plugins without breaking local web builds.

interface CapacitorPluginHandle {
  addListener?: (eventName: string, listenerFunc: (event: unknown) => void) => Promise<{ remove: () => void }>;
  writeFile?: (options: {
    path: string;
    data: string;
    directory?: string;
    encoding?: string;
    recursive?: boolean;
  }) => Promise<{ uri: string }>;
  getUri?: (options: { path: string; directory?: string }) => Promise<{ uri: string }>;
  share?: (options: {
    title?: string;
    text?: string;
    url?: string;
    files?: string[];
    dialogTitle?: string;
  }) => Promise<unknown>;
}

export interface NativeBluetoothDevice {
  name: string;
  address: string;
}

interface BluetoothPrinterPluginHandle {
  requestPermissions?: () => Promise<{ granted: boolean }>;
  listPairedDevices?: () => Promise<{ devices: NativeBluetoothDevice[] }>;
  printBase64?: (options: { address: string; base64: string }) => Promise<{ ok: boolean }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    App?: CapacitorPluginHandle;
    Filesystem?: CapacitorPluginHandle;
    Share?: CapacitorPluginHandle;
    BluetoothPrinter?: BluetoothPrinterPluginHandle;
  };
}

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { Capacitor?: CapacitorGlobal };
  return win.Capacitor || null;
}

export function isCapacitorNative(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return cap.isNativePlatform();
  }
  const platform = typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web';
  return platform === 'android' || platform === 'ios';
}

export function getNativePlatform(): 'android' | 'ios' | 'web' {
  const cap = getCapacitor();
  const platform = typeof cap?.getPlatform === 'function' ? cap.getPlatform() : 'web';
  if (platform === 'android' || platform === 'ios') return platform;
  return 'web';
}

export function registerNativeBackButton(handler: () => void): () => void {
  const cap = getCapacitor();
  const appPlugin = cap?.Plugins?.App;
  if (!isCapacitorNative() || !appPlugin?.addListener) {
    return () => {};
  }

  let removed = false;
  let removeFn: (() => void) | null = null;

  appPlugin
    .addListener('backButton', () => {
      handler();
    })
    .then((handle) => {
      if (removed) {
        handle?.remove?.();
      } else {
        removeFn = () => handle?.remove?.();
      }
    })
    .catch(() => {
      // Ignore listener errors in restricted environments
    });

  return () => {
    removed = true;
    removeFn?.();
  };
}

function toBase64Utf8(content: string): string {
  const bytes = new TextEncoder().encode(content);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function saveAndShareNativeFile(opts: {
  title: string;
  text: string;
  content: string;
  filename: string;
  mime: string;
  openShare?: boolean;
}): Promise<{ ok: boolean; uri?: string; shared?: boolean }> {
  const cap = getCapacitor();
  const fs = cap?.Plugins?.Filesystem;
  const share = cap?.Plugins?.Share;

  if (!isCapacitorNative() || !fs?.writeFile) {
    return { ok: false };
  }

  const safeName = opts.filename.replace(/[^a-zA-Z0-9._-]/g, '_');

  try {
    // Save into CACHE for instant share sheet access (no storage permissions needed on Android 10+)
    const base64Data = toBase64Utf8(opts.content);
    const cacheRes = await fs.writeFile({
      path: safeName,
      data: base64Data,
      directory: 'CACHE',
      recursive: true,
    });

    // Best-effort copy to Documents folder so user can also find it in File Manager
    try {
      await fs.writeFile({
        path: `MR-Accounting/${safeName}`,
        data: base64Data,
        directory: 'DOCUMENTS',
        recursive: true,
      });
    } catch {
      // Documents write is optional if scoped storage blocks it
    }

    if (opts.openShare !== false && share?.share && cacheRes?.uri) {
      try {
        await share.share({
          title: opts.title,
          text: opts.text,
          url: cacheRes.uri,
          files: [cacheRes.uri],
          dialogTitle: opts.title,
        });
        return { ok: true, uri: cacheRes.uri, shared: true };
      } catch {
        return { ok: true, uri: cacheRes.uri, shared: false };
      }
    }

    return { ok: true, uri: cacheRes?.uri, shared: false };
  } catch {
    return { ok: false };
  }
}

export async function saveNativeDataUrlAndShare(opts: {
  title: string;
  text: string;
  dataUrl: string;
  filename: string;
}): Promise<{ ok: boolean; shared?: boolean }> {
  const cap = getCapacitor();
  const fs = cap?.Plugins?.Filesystem;
  const share = cap?.Plugins?.Share;

  if (!isCapacitorNative() || !fs?.writeFile) {
    return { ok: false };
  }

  try {
    const base64 = opts.dataUrl.includes(',') ? opts.dataUrl.split(',')[1] : opts.dataUrl;
    const safeName = opts.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const res = await fs.writeFile({
      path: safeName,
      data: base64,
      directory: 'CACHE',
      recursive: true,
    });
    if (share?.share && res?.uri) {
      await share.share({
        title: opts.title,
        text: opts.text,
        url: res.uri,
        files: [res.uri],
        dialogTitle: opts.title,
      });
      return { ok: true, shared: true };
    }
    return { ok: true, shared: false };
  } catch {
    return { ok: false };
  }
}

export async function shareNativeText(title: string, text: string): Promise<boolean> {
  const cap = getCapacitor();
  const share = cap?.Plugins?.Share;
  if (!isCapacitorNative() || !share?.share) return false;
  try {
    await share.share({ title, text, dialogTitle: title });
    return true;
  } catch {
    return false;
  }
}

// Launch RawBT Android Bluetooth thermal printer app with ESC/POS base64 raster bytes
// Uses a hidden anchor element (never window.open) so it works inside iframes & Android WebView
export function openRawBtPrint(base64EscPos: string): boolean {
  try {
    const url = `rawbt:base64,${base64EscPos}`;
    const a = document.createElement('a');
    a.href = url;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1000);
    return true;
  } catch {
    return false;
  }
}

// Native Android Classic Bluetooth SPP thermal printer plugin (registered inside APK)
export function isNativeBluetoothPluginAvailable(): boolean {
  const cap = getCapacitor();
  return Boolean(
    isCapacitorNative() &&
      typeof cap?.Plugins?.BluetoothPrinter?.listPairedDevices === 'function' &&
      typeof cap?.Plugins?.BluetoothPrinter?.printBase64 === 'function'
  );
}

export async function requestNativeBluetoothPermissions(): Promise<boolean> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.BluetoothPrinter;
  if (!plugin?.requestPermissions) return true;
  try {
    const res = await plugin.requestPermissions();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function listNativePairedPrinters(): Promise<NativeBluetoothDevice[]> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.BluetoothPrinter;
  if (!isCapacitorNative() || !plugin?.listPairedDevices) return [];
  if (plugin.requestPermissions) {
    try {
      await plugin.requestPermissions();
    } catch {
      // Proceed and let listPairedDevices surface error if blocked
    }
  }
  const res = await plugin.listPairedDevices();
  return Array.isArray(res?.devices) ? res.devices : [];
}

export async function printNativeBluetoothBase64(address: string, base64: string): Promise<boolean> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.BluetoothPrinter;
  if (!isCapacitorNative() || !plugin?.printBase64) {
    throw new Error('پلاگین چاپ بلوتوث مستقیم فقط در نسخه APK جدید فعال است.');
  }
  const res = await plugin.printBase64({ address, base64 });
  return Boolean(res?.ok !== false);
}

export async function saveNativeBinaryPdfAndShare(opts: {
  title: string;
  text: string;
  base64: string;
  filename: string;
  openShare?: boolean;
}): Promise<{ ok: boolean; uri?: string; shared?: boolean }> {
  const cap = getCapacitor();
  const fs = cap?.Plugins?.Filesystem;
  const share = cap?.Plugins?.Share;

  if (!isCapacitorNative() || !fs?.writeFile) {
    return { ok: false };
  }

  const safeName = opts.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const cleanBase64 = opts.base64.includes(',') ? opts.base64.split(',')[1] : opts.base64;

  try {
    const cacheRes = await fs.writeFile({
      path: safeName,
      data: cleanBase64,
      directory: 'CACHE',
      recursive: true,
    });

    try {
      await fs.writeFile({
        path: `MR-Accounting/${safeName}`,
        data: cleanBase64,
        directory: 'DOCUMENTS',
        recursive: true,
      });
    } catch {
      // Optional copy to Documents
    }

    if (opts.openShare !== false && share?.share && cacheRes?.uri) {
      try {
        await share.share({
          title: opts.title,
          text: opts.text,
          url: cacheRes.uri,
          files: [cacheRes.uri],
          dialogTitle: opts.title,
        });
        return { ok: true, uri: cacheRes.uri, shared: true };
      } catch {
        return { ok: true, uri: cacheRes.uri, shared: false };
      }
    }
    return { ok: true, uri: cacheRes?.uri, shared: false };
  } catch {
    return { ok: false };
  }
}

// Open external link safely without window.open
export function openExternalLink(url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a);
  }, 500);
}
