import { FormEvent, useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, Smartphone, UserRound } from 'lucide-react';

interface LocalAccount {
  username: string;
  salt: string;
  passwordHash: string;
  iterations: number;
}

const AUTH_KEY = 'mr_local_auth_v1';
const ITERATIONS = 210000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  return new Uint8Array(hex.match(/.{1,2}/g)?.map((v) => Number.parseInt(v, 16)) || []);
}

async function derivePassword(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('امنیت رمزگذاری در این محیط پشتیبانی نمی‌شود.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

function readAccount(): LocalAccount | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const account = JSON.parse(raw) as LocalAccount;
    return account.username && account.salt && account.passwordHash ? account : null;
  } catch {
    return null;
  }
}

interface LoginScreenProps {
  appName: string;
  subtitle: string;
  onAuthenticated: () => void;
}

export function LoginScreen({ appName, subtitle, onAuthenticated }: LoginScreenProps) {
  const [account, setAccount] = useState<LocalAccount | null>(() => readAccount());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      setError('نام کاربری یا شماره موبایل را درست وارد کنید.');
      return;
    }
    if (password.length < 8) {
      setError('رمز عبور باید حداقل ۸ نویسه داشته باشد.');
      return;
    }

    setBusy(true);
    try {
      if (!account) {
        if (password !== confirmPassword) {
          setError('تکرار رمز عبور با رمز اصلی یکسان نیست.');
          return;
        }
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const passwordHash = await derivePassword(password, salt, ITERATIONS);
        const nextAccount: LocalAccount = {
          username: cleanUsername.toLocaleLowerCase(),
          salt: bytesToHex(salt),
          passwordHash,
          iterations: ITERATIONS,
        };
        localStorage.setItem(AUTH_KEY, JSON.stringify(nextAccount));
        setAccount(nextAccount);
        onAuthenticated();
        return;
      }

      const candidate = await derivePassword(password, hexToBytes(account.salt), account.iterations || ITERATIONS);
      if (cleanUsername.toLocaleLowerCase() !== account.username || candidate !== account.passwordHash) {
        setError('نام کاربری یا رمز عبور اشتباه است.');
        return;
      }
      onAuthenticated();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ورود انجام نشد. دوباره تلاش کنید.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main dir="rtl" className="min-h-screen w-full flex items-center justify-center px-5 py-8 text-white overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at 15% 50%, rgba(0,207,211,.42), transparent 38%), radial-gradient(ellipse at 85% 15%, rgba(0,150,156,.35), transparent 34%), linear-gradient(145deg,#031719 0%,#062f33 52%,#001416 100%)' }}>
      <div className="w-full max-w-md relative">
        <div className="absolute -inset-8 rounded-[3rem] bg-cyan-400/10 blur-3xl pointer-events-none" />
        <section className="relative rounded-[2.5rem] border border-cyan-300/70 bg-cyan-100/[0.09] px-6 py-9 shadow-[0_0_45px_rgba(0,238,232,.2),inset_0_0_35px_rgba(0,220,220,.08)] backdrop-blur-2xl">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-cyan-300 bg-[#062f33]/90 shadow-[0_0_24px_rgba(0,238,232,.55)]">
            <UserRound className="h-10 w-10 text-white" strokeWidth={2.2} />
          </div>
          <h1 className="text-center text-3xl font-black tracking-tight">ورود به حساب</h1>
          <p className="mt-2 mb-8 text-center text-sm text-cyan-50/75">
            {account ? 'برای ادامه، مشخصات حساب خود را وارد کنید' : 'برای شروع، حساب مدیر برنامه را بسازید'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="flex h-16 items-center gap-3 rounded-full border border-cyan-100/45 bg-white/10 px-5 shadow-inner focus-within:border-cyan-300 focus-within:ring-2 focus-within:ring-cyan-300/20">
              <Smartphone className="h-6 w-6 shrink-0 text-white" />
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username"
                placeholder="شماره کاربری یا موبایل" className="min-w-0 flex-1 bg-transparent text-right text-base text-white outline-none placeholder:text-white/65" />
            </label>

            <label className="flex h-16 items-center gap-3 rounded-full border border-cyan-100/45 bg-white/10 px-5 shadow-inner focus-within:border-cyan-300 focus-within:ring-2 focus-within:ring-cyan-300/20">
              <LockKeyhole className="h-6 w-6 shrink-0 text-white" />
              <input value={password} onChange={(e) => setPassword(e.target.value)} type={showPassword ? 'text' : 'password'}
                autoComplete={account ? 'current-password' : 'new-password'} placeholder="رمز عبور"
                className="min-w-0 flex-1 bg-transparent text-right text-base text-white outline-none placeholder:text-white/65" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="p-1 text-white/90" aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}>
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </label>

            {!account && (
              <label className="flex h-16 items-center gap-3 rounded-full border border-cyan-100/45 bg-white/10 px-5">
                <LockKeyhole className="h-6 w-6 shrink-0 text-white/80" />
                <input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password" placeholder="تکرار رمز عبور"
                  className="min-w-0 flex-1 bg-transparent text-right text-base text-white outline-none placeholder:text-white/65" />
              </label>
            )}

            {error && <p role="alert" className="rounded-xl bg-rose-950/55 px-4 py-3 text-center text-sm font-semibold text-rose-100">{error}</p>}

            <button type="submit" disabled={busy}
              className="flex h-16 w-full items-center justify-center gap-3 rounded-full border border-cyan-200 bg-gradient-to-l from-[#00d8cf] via-[#00aaa9] to-[#087c83] text-xl font-black text-white shadow-[0_8px_28px_rgba(0,220,215,.28)] transition active:scale-[.98] disabled:opacity-60">
              <LogIn className="h-7 w-7" />
              {busy ? 'در حال بررسی...' : account ? 'ورود' : 'ساخت حساب و ورود'}
            </button>
          </form>
          <p className="mt-6 text-center text-xs leading-6 text-cyan-50/70">
            {account ? 'اطلاعات ورود فقط روی همین دستگاه نگهداری می‌شود.' : 'این حساب محلی است و برای ساخت و ورود به اینترنت نیاز ندارد.'}
          </p>
        </section>

        <footer className="relative mt-7 text-center">
          <div className="flex items-center gap-3 text-sm font-bold text-white/90">
            <span className="h-px flex-1 bg-cyan-300/60" />
            {appName}
            <span className="h-px flex-1 bg-cyan-300/60" />
          </div>
          <p className="mt-2 text-xs text-cyan-50/65">{subtitle}</p>
        </footer>
      </div>
    </main>
  );
}
