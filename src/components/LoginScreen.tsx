import { FormEvent, useEffect, useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, Mail, UserRound } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface LoginScreenProps {
  appName: string;
  subtitle: string;
  onAuthenticated: (user: { id: string; email: string }) => void;
}

export function LoginScreen({ appName, subtitle, onAuthenticated }: LoginScreenProps) {
  const [mode, setMode] = useState<'login'|'signup'|'forgot'|'reset'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const enterRecoveryMode = () => {
      if (!alive) return;
      setMode('reset');
      setError('');
      setMessage('لینک بازیابی تأیید شد. رمز جدید و تکرار آن را وارد کنید.');
    };
    // Supabase may process the recovery URL before this component mounts.
    const hash = window.location.hash;
    const query = new URLSearchParams(window.location.search);
    const isRecoveryUrl = hash.includes('type=recovery') || query.get('type') === 'recovery' || query.has('token_hash');
    if (isRecoveryUrl) enterRecoveryMode();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') enterRecoveryMode();
    });
    // If Supabase already exchanged the recovery token, keep the password form open.
    if (isRecoveryUrl) void supabase.auth.getSession().then(({ data }) => {
      if (alive && data.session) enterRecoveryMode();
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage('');
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setError('آدرس ایمیل معتبر وارد کنید.'); return; }
    if (mode === 'forgot') {
      setBusy(true);
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: `${window.location.origin}${window.location.pathname}` });
        if (resetError) throw resetError;
        setMessage('لینک بازنشانی به ایمیل شما ارسال شد. صندوق ورودی و پوشه Spam را بررسی کنید.');
      } catch (e) { setError(e instanceof Error ? e.message : 'ارسال لینک بازنشانی ناموفق بود.'); }
      finally { setBusy(false); }
      return;
    }
    if (password.length < 8) { setError('رمز عبور باید حداقل ۸ نویسه باشد.'); return; }
    if ((mode === 'signup' || mode === 'reset') && password !== confirmPassword) { setError('تکرار رمز عبور یکسان نیست.'); return; }
    if (mode === 'reset') {
      setBusy(true);
      try {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        await supabase.auth.signOut();
        setPassword(''); setConfirmPassword(''); setMode('login');
        setMessage('رمز عبور با موفقیت تغییر کرد. اکنون با رمز جدید وارد شوید.');
      } catch (e) { setError(e instanceof Error ? e.message : 'تغییر رمز عبور ناموفق بود.'); }
      finally { setBusy(false); }
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: cleanEmail, password,
          options: { data: { name: name.trim() } },
        });
        if (authError) throw authError;
        if (!data.user) throw new Error('ثبت‌نام انجام نشد.');
        if (!data.session) {
          setMessage('حساب ساخته شد، اما تأیید ایمیل در تنظیمات Supabase هنوز روشن است. مدیر پروژه باید Email Confirmations را خاموش کند.');
          setMode('login'); return;
        }
        const { error: registerError } = await supabase.rpc('mr_register_user', { p_name: name.trim() });
        if (registerError) throw registerError;
        onAuthenticated({ id: data.user.id, email: cleanEmail }); return;
      }
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (authError) throw authError;
      if (!data.user) throw new Error('ورود انجام نشد.');
      onAuthenticated({ id: data.user.id, email: cleanEmail }); return;
      }
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (authError) throw authError;
      if (!data.user) throw new Error('ورود انجام نشد.');
      if (cleanEmail !== 'mghamkhar60@gmail.com') {
        const { error: registerError } = await supabase.rpc('mr_register_user', { p_name: name.trim() || null });
        if (registerError) throw registerError;
      }
      if (cleanEmail !== 'mghamkhar60@gmail.com') {
        const { data: subscription, error: subscriptionError } = await supabase.from('subscriptions').select('status,expires_at,trial_ends_at,disabled').eq('user_id', data.user.id).maybeSingle();
        if (subscriptionError) throw subscriptionError;
        const validTrial = subscription?.status === 'trial' && !!subscription.trial_ends_at && new Date(subscription.trial_ends_at).getTime() >= Date.now();
        const validActive = subscription?.status === 'active' && (!subscription.expires_at || new Date(subscription.expires_at).getTime() >= Date.now());
        if (!subscription || subscription.disabled || (!validTrial && !validActive)) {
          await supabase.auth.signOut();
          setMessage('دسترسی فروش حساب شما پایان یافته یا غیرفعال است. برای تمدید، کد فعال‌سازی را از مدیر دریافت کنید.'); return;
        }
      }
      onAuthenticated({ id: data.user.id, email: cleanEmail });
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا در ارتباط با سرور.'); }
    finally { setBusy(false); }
  };

  return (
    <main dir="rtl" lang="fa" className="relative min-h-[100svh] w-full overflow-hidden flex items-center justify-center px-4 py-8 text-white"
      style={{background:"radial-gradient(circle at 12% 18%,rgba(0,210,205,.22),transparent 30%),radial-gradient(circle at 88% 82%,rgba(0,130,145,.25),transparent 32%),linear-gradient(145deg,#031719 0%,#062f33 55%,#001416 100%)"}}>
      <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl"/>
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl"/>
      <div className="relative z-10 w-full max-w-[440px]">
        <header className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-200/50 bg-gradient-to-br from-cyan-300 to-teal-700 shadow-[0_10px_35px_rgba(0,210,205,.2)]">
            <span className="text-2xl font-black tracking-tight text-[#03272a]">MR</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">{appName}</h1>
          <p className="mt-1 text-sm text-cyan-100/70">{subtitle}</p>
        </header>

        <section className="rounded-[28px] border border-white/15 bg-white/[0.075] p-5 shadow-[0_24px_80px_rgba(0,0,0,.35)] backdrop-blur-2xl sm:p-8">
          <div className="mb-6">
            <p className="mb-2 text-xs font-bold tracking-wide text-teal-200">{mode === 'login' ? 'خوش آمدید' : mode === 'signup' ? 'ایجاد حساب کاربری' : mode === 'forgot' ? 'بازیابی دسترسی' : 'تعیین رمز تازه'}</p>
            <h2 className="text-2xl font-extrabold">{mode === 'login' ? 'ورود به حساب' : mode === 'signup' ? 'ثبت‌نام کاربر' : mode === 'forgot' ? 'فراموشی رمز عبور' : 'رمز عبور جدید'}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-200/70">{mode === 'login' ? 'برای دسترسی به دفتر مالی، ایمیل و رمز عبور خود را وارد کنید.' : mode === 'signup' ? 'مشخصات خود را وارد کنید تا درخواست ساخت حساب ثبت شود.' : mode === 'forgot' ? 'لینک بازیابی رمز عبور برای ایمیل شما ارسال می‌شود.' : 'رمز تازه‌ای انتخاب کنید و آن را دوباره بنویسید.'}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <label className="block space-y-2">
                <span className="text-xs font-bold text-cyan-100/85">نام و نام خانوادگی</span>
                <div className="flex h-13 items-center gap-3 rounded-2xl border border-white/15 bg-[#001c20]/55 px-4 focus-within:border-teal-300/70 focus-within:ring-2 focus-within:ring-teal-300/10">
                  <UserRound className="h-5 w-5 shrink-0 text-teal-200"/>
                  <input value={name} onChange={e=>setName(e.target.value)} required placeholder="نام خود را وارد کنید" autoComplete="name" className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-400"/>
                </div>
              </label>
            )}

            <label className="block space-y-2">
              <span className="text-xs font-bold text-cyan-100/85">آدرس ایمیل</span>
              <div className="flex h-13 items-center gap-3 rounded-2xl border border-white/15 bg-[#001c20]/55 px-4 focus-within:border-teal-300/70 focus-within:ring-2 focus-within:ring-teal-300/10">
                <Mail className="h-5 w-5 shrink-0 text-teal-200"/>
                <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="example@email.com" dir="ltr" className="h-full min-w-0 flex-1 bg-transparent text-left text-sm text-white outline-none placeholder:text-slate-400"/>
              </div>
            </label>

            {mode !== 'forgot' && (
              <label className="block space-y-2">
                <span className="text-xs font-bold text-cyan-100/85">رمز عبور</span>
                <div className="flex h-13 items-center gap-3 rounded-2xl border border-white/15 bg-[#001c20]/55 px-4 focus-within:border-teal-300/70 focus-within:ring-2 focus-within:ring-teal-300/10">
                  <LockKeyhole className="h-5 w-5 shrink-0 text-teal-200"/>
                  <input required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} type={showPassword?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="حداقل ۸ نویسه" className="h-full min-w-0 flex-1 bg-transparent text-right text-sm text-white outline-none placeholder:text-slate-400"/>
                  <button type="button" onClick={()=>setShowPassword(v=>!v)} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label={showPassword?'پنهان کردن رمز':'نمایش رمز'}>{showPassword?<EyeOff className="h-5 w-5"/>:<Eye className="h-5 w-5"/>}</button>
                </div>
              </label>
            )}

            {(mode==='signup' || mode==='reset') && (
              <label className="block space-y-2">
                <span className="text-xs font-bold text-cyan-100/85">تکرار رمز عبور</span>
                <div className="flex h-13 items-center gap-3 rounded-2xl border border-white/15 bg-[#001c20]/55 px-4 focus-within:border-teal-300/70">
                  <LockKeyhole className="h-5 w-5 shrink-0 text-teal-200"/>
                  <input required minLength={8} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} type={showPassword?'text':'password'} autoComplete="new-password" placeholder="رمز عبور را دوباره وارد کنید" className="h-full min-w-0 flex-1 bg-transparent text-right text-sm text-white outline-none placeholder:text-slate-400"/>
                </div>
              </label>
            )}

            {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-100">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-teal-300/20 bg-teal-400/10 px-4 py-3 text-sm leading-6 text-teal-50">{message}</p>}

            <button type="submit" disabled={busy} className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-cyan-300 via-teal-400 to-teal-600 px-4 text-base font-extrabold text-[#032629] shadow-[0_10px_28px_rgba(0,190,180,.18)] transition hover:brightness-110 active:scale-[.99] disabled:cursor-wait disabled:opacity-60">
              <LogIn className="h-5 w-5"/>
              {busy ? 'لطفاً صبر کنید...' : mode==='login' ? 'ورود به دفتر مالی' : mode==='signup' ? 'ثبت درخواست عضویت' : mode==='forgot' ? 'ارسال لینک بازیابی' : 'ذخیره رمز جدید'}
            </button>
          </form>

          <div className="mt-5 flex flex-col items-center gap-3 text-sm">
            {mode==='login' && <button type="button" onClick={()=>{setMode('forgot');setError('');setMessage('');}} className="font-semibold text-cyan-200 underline-offset-4 hover:text-white hover:underline">رمز عبور را فراموش کرده‌اید؟</button>}
            {mode!=='reset' && <button type="button" onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('');setMessage('');setPassword('');setConfirmPassword('');}} className="font-semibold text-slate-200 hover:text-white">{mode==='signup'?'حساب دارید؟ ورود به حساب':'حساب کاربری ندارید؟ ثبت‌نام کنید'}</button>}
            {(mode==='forgot' || mode==='reset') && <button type="button" onClick={()=>{setMode('login');setError('');setMessage('');setPassword('');setConfirmPassword('');}} className="font-semibold text-slate-200 hover:text-white">بازگشت به صفحه ورود</button>}
          </div>
        </section>
        <p className="mt-5 text-center text-[11px] text-slate-300/50">دسترسی امن به اطلاعات دفتر مالی شما</p>
      </div>
    </main>
  );
}
