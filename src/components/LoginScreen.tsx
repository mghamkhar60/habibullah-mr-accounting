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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset');
        setError('');
        setMessage('رمز عبور جدید خود را وارد کنید.');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage('');
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setError('آدرس ایمیل معتبر وارد کنید.'); return; }
    if (mode === 'forgot') {
      setBusy(true);
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: 'https://mghamkhar60.github.io/habibullah-mr-accounting/' });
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
        if (!data.session || !data.user) {
          setMessage('ثبت‌نام انجام شد. ایمیل خود را تأیید کنید، سپس منتظر تأیید مدیر بمانید.');
          setMode('login'); return;
        }
        const { data: profile } = await supabase.from('profiles').select('approval_status').eq('id', data.user.id).maybeSingle();
        if (profile?.approval_status !== 'approved' && cleanEmail !== 'mghamkhar60@gmail.com') {
          await supabase.auth.signOut();
          setMessage('درخواست شما ثبت شد و پس از تأیید مدیر فعال می‌شود.'); return;
        }
        onAuthenticated({ id: data.user.id, email: cleanEmail }); return;
      }
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (authError) throw authError;
      if (!data.user) throw new Error('ورود انجام نشد.');
      const { data: profile, error: profileError } = await supabase.from('profiles').select('approval_status').eq('id', data.user.id).single();
      if (profileError) throw profileError;
      if (profile.approval_status !== 'approved' && cleanEmail !== 'mghamkhar60@gmail.com') {
        await supabase.auth.signOut();
        setMessage(profile.approval_status === 'rejected' ? 'درخواست عضویت شما رد شده است.' : 'حساب شما هنوز توسط مدیر تأیید نشده است.'); return;
      }
      onAuthenticated({ id: data.user.id, email: cleanEmail });
    } catch (e) { setError(e instanceof Error ? e.message : 'خطا در ارتباط با سرور.'); }
    finally { setBusy(false); }
  };

  return (
    <main dir="rtl" className="min-h-screen w-full flex items-center justify-center px-5 py-8 text-white overflow-hidden" style={{background:'radial-gradient(ellipse at 15% 50%, rgba(0,207,211,.42), transparent 38%), radial-gradient(ellipse at 85% 15%, rgba(0,150,156,.35), transparent 34%), linear-gradient(145deg,#031719 0%,#062f33 52%,#001416 100%)'}}>
      <div className="w-full max-w-md relative"><div className="absolute -inset-8 rounded-[3rem] bg-cyan-400/10 blur-3xl pointer-events-none"/>
        <section className="relative rounded-[2.5rem] border border-cyan-300/70 bg-cyan-100/[0.09] px-6 py-9 shadow-[0_0_45px_rgba(0,238,232,.2)] backdrop-blur-2xl">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-cyan-300 bg-[#062f33]/90"><UserRound className="h-10 w-10"/></div>
          <h1 className="text-center text-3xl font-black">{mode === 'login' ? 'ورود به حساب' : mode === 'signup' ? 'ثبت‌نام کاربر' : mode === 'forgot' ? 'بازنشانی رمز عبور' : 'رمز عبور جدید'}</h1>
          <p className="mt-2 mb-8 text-center text-sm text-cyan-50/75">هر کاربر با ایمیل و رمز عبور خودش وارد می‌شود.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && <input value={name} onChange={e=>setName(e.target.value)} placeholder="نام و نام خانوادگی" className="h-14 w-full rounded-full border border-cyan-100/45 bg-white/10 px-5 text-white outline-none placeholder:text-white/65"/>}
            <label className="flex h-16 items-center gap-3 rounded-full border border-cyan-100/45 bg-white/10 px-5"><Mail className="h-6 w-6"/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="آدرس ایمیل" className="min-w-0 flex-1 bg-transparent text-right text-base text-white outline-none placeholder:text-white/65"/></label>
            {mode !== 'forgot' && <label className="flex h-16 items-center gap-3 rounded-full border border-cyan-100/45 bg-white/10 px-5"><LockKeyhole className="h-6 w-6"/><input required value={password} onChange={e=>setPassword(e.target.value)} type={showPassword?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="رمز عبور" className="min-w-0 flex-1 bg-transparent text-right text-base text-white outline-none placeholder:text-white/65"/><button type="button" onClick={()=>setShowPassword(v=>!v)} className="p-1">{showPassword?<EyeOff className="h-5 w-5"/>:<Eye className="h-5 w-5"/>}</button></label>}
            {(mode==='signup' || mode==='reset') && <input required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} type={showPassword?'text':'password'} placeholder="تکرار رمز عبور" className="h-14 w-full rounded-full border border-cyan-100/45 bg-white/10 px-5 text-white outline-none placeholder:text-white/65"/>}
            {error && <p role="alert" className="rounded-xl bg-rose-950/55 px-4 py-3 text-center text-sm text-rose-100">{error}</p>}
            {message && <p role="status" className="rounded-xl bg-cyan-950/60 px-4 py-3 text-center text-sm text-cyan-50">{message}</p>}
            <button type="submit" disabled={busy} className="flex h-16 w-full items-center justify-center gap-3 rounded-full border border-cyan-200 bg-gradient-to-l from-[#00d8cf] via-[#00aaa9] to-[#087c83] text-xl font-black text-white disabled:opacity-60"><LogIn className="h-7 w-7"/>{busy?'در حال بررسی...':mode==='login'?'ورود':'ثبت‌نام و ارسال درخواست'}</button>
          </form>
          {mode==='login' && <button type="button" onClick={()=>{setMode('forgot');setError('');setMessage('');}} className="mt-4 w-full text-center text-sm font-bold text-cyan-100 underline">رمز عبور را فراموش کرده‌اید؟</button>}
          <button type="button" onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('');setMessage('');setPassword('');setConfirmPassword('');}} className="mt-5 w-full text-center text-sm font-bold text-cyan-100 underline">{mode==='signup'?'قبلاً حساب ساخته‌اید؟ وارد شوید':mode==='login'?'حساب ندارید؟ ثبت‌نام کنید':'بازگشت به ورود'}</button>
        </section>
        <footer className="relative mt-7 text-center text-sm font-bold text-white/90">{appName}<p className="mt-2 text-xs text-cyan-50/65">{subtitle}</p></footer>
      </div>
    </main>
  );
}
