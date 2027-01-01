import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  Archive,
  Camera,
  Check,
  CloudUpload,
  Copy,
  Info,
  Instagram,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  RotateCcw,
  Settings,
  Trash2,
  UserRound,
} from 'lucide-react';
import { AppState, PageId, UserProfile } from '../../types';
import { compressImageFile } from '../../utils/imageUpload';
import { ProfileAvatar } from '../ProfileAvatar';
import { Modal } from '../Modal';
import { supabase } from '../../lib/supabase';

interface ProfilePageProps {
  state: AppState;
  onUpdateProfile: (next: UserProfile) => void;
  onNavigate: (page: PageId) => void;
  onLockNow: () => void;
  onSignOut: () => void;
}

const CREATOR_NAME = 'محمدرضا احمدی';
const CREATOR_EMAIL = 'mghamkhar60@gmail.com';
const CREATOR_PHONE = '0728134272';
const CREATOR_WHATSAPP = '0782454455';
const CREATOR_WHATSAPP_URL = 'https://wa.me/93782454455';

export function ProfilePage({
  state,
  onUpdateProfile,
  onNavigate,
  onLockNow,
  onSignOut,
}: ProfilePageProps) {
  const { profile, settings } = state;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [showAbout, setShowAbout] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [activationCode, setActivationCode] = useState('');
  const [activationBusy, setActivationBusy] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const dataUrl = await compressImageFile(file);
      onUpdateProfile({
        ...profile,
        avatarUrl: dataUrl,
      });
    } catch {
      // Silently ignore invalid image files
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleResetAvatarToLogo = () => {
    onUpdateProfile({
      ...profile,
      avatarUrl: undefined,
    });
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      phone: draft.phone.trim(),
      whatsapp: (draft.whatsapp || '').trim(),
      rubika: (draft.rubika || '').trim(),
      instagram: (draft.instagram || '').trim(),
      email: draft.email.trim(),
      shopAddress: draft.shopAddress.trim(),
    });
    setEditing(false);
  };

  const cleanInstagram = (profile.instagram || '').replace(/^@/, '').trim();
  const instagramUrl = cleanInstagram
    ? cleanInstagram.startsWith('http')
      ? cleanInstagram
      : `https://instagram.com/${cleanInstagram}`
    : '';
  const displayInstagram = profile.instagram?.trim()
    ? profile.instagram.startsWith('http') || profile.instagram.startsWith('@')
      ? profile.instagram.trim()
      : `@${profile.instagram.trim()}`
    : '';

  return (
    <div className="max-w-xl mx-auto space-y-4">
      {/* Header Card */}
      <div className="glass-dark rounded-3xl p-6 text-center space-y-3">
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarSelected}
          className="hidden"
        />
        <div className="relative w-24 h-24 mx-auto">
          <ProfileAvatar
            avatarUrl={profile.avatarUrl}
            alt={profile.name}
            size="xl"
            className="w-24 h-24 border-4 border-white/25 shadow-xl"
          />
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => avatarInputRef.current?.click()}
            className="absolute -bottom-1 -left-1 w-9 h-9 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-2 border-slate-900 shadow-lg flex items-center justify-center cursor-pointer disabled:opacity-60"
            title="انتخاب عکس پروفایل"
            aria-label="انتخاب عکس پروفایل"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-white">{profile.name}</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)] mt-0.5">{profile.role}</p>
          <p className="text-sm font-bold text-white/90 tabular-nums mt-1" dir="ltr">
            {profile.phone}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => avatarInputRef.current?.click()}
            className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Camera className="w-4 h-4 text-cyan-300" />
            {uploadingAvatar
              ? 'در حال بارگذاری...'
              : profile.avatarUrl
              ? 'تغییر عکس پروفایل'
              : 'افزودن عکس پروفایل'}
          </button>
          {profile.avatarUrl && (
            <button
              type="button"
              onClick={handleResetAvatarToLogo}
              className="h-10 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              لوگوی MR
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setDraft(profile);
              setEditing(true);
            }}
            className="btn-primary h-10 px-5 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            ویرایش اطلاعات
          </button>
        </div>
      </div>

      {/* Menu rows */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => onNavigate('archive')}
          className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="text-sm font-bold text-white">آرشیو اطلاعات</span>
          <Archive className="w-5 h-5 text-cyan-300" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('backup')}
          className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="text-sm font-bold text-white">پشتیبان‌گیری و بازیابی</span>
          <CloudUpload className="w-5 h-5 text-cyan-300" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('trash')}
          className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="text-sm font-bold text-white flex items-center gap-2">
            سطل زباله
            {state.trash.length > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {state.trash.length}
              </span>
            )}
          </span>
          <Trash2 className="w-5 h-5 text-rose-300" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="text-sm font-bold text-white">تنظیمات برنامه و چاپگر</span>
          <Settings className="w-5 h-5 text-cyan-300" />
        </button>
        <button
          type="button"
          onClick={() => setShowAbout(true)}
          className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="text-sm font-bold text-white">درباره برنامه</span>
          <Info className="w-5 h-5 text-cyan-300" />
        </button>
        <div className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-white shrink-0">آدرس فروشگاه</span>
          <span className="text-xs text-[var(--text-on-dark-muted)] flex items-center gap-1.5 truncate max-w-[65%]">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
            {profile.shopAddress || 'ثبت نشده'}
          </span>
        </div>
      </div>

      <div className="glass-dark rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-extrabold text-white">فعال‌سازی یا تمدید دسترسی فروش</h3>
        <div className="flex gap-2">
          <input value={activationCode} onChange={(e)=>setActivationCode(e.target.value.toUpperCase())} dir="ltr" placeholder="MR-XXXXX-XXXXX" className="input-field min-w-0 flex-1 rounded-xl px-3 text-left" />
          <button type="button" disabled={activationBusy || !activationCode.trim()} onClick={async()=>{setActivationBusy(true);try{const {data,error}=await supabase.rpc('redeem_activation_code',{p_code:activationCode.trim()});if(error)throw error;setActivationCode('');window.alert('دسترسی شما فعال شد. پایان اشتراک: '+new Date(data.expiresAt).toLocaleDateString('fa-AF'));}catch(e){window.alert(e instanceof Error?e.message:'فعال‌سازی ناموفق بود.');}finally{setActivationBusy(false);}}} className="btn-primary rounded-xl px-4 text-xs font-bold disabled:opacity-50">{activationBusy?'در حال بررسی':'فعال‌سازی'}</button>
        </div>
      </div>

      <button type="button" onClick={onSignOut} className="w-full h-12 rounded-2xl border border-rose-300/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-100 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer">
        <Lock className="w-4 h-4" /> خروج از حساب کاربری
      </button>

      {settings.pinEnabled && (
        <button
          type="button"
          onClick={onLockNow}
          className="btn-danger w-full h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          قفل کردن برنامه
        </button>
      )}

      {/* Creator & Contact Info at bottom of Profile list */}
      <div className="glass-dark rounded-3xl p-5 space-y-3 border border-white/18">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/25 border border-cyan-300/40 text-cyan-200 flex items-center justify-center shrink-0">
              <UserRound className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-on-dark-muted)]">
                سازنده برنامه
              </p>
              <p className="text-base font-extrabold text-white">{CREATOR_NAME}</p>
            </div>
          </div>
        </div>

        {/* Phone */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/8 px-3.5 py-2.5">
          <a
            href={`tel:${CREATOR_PHONE}`}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-white hover:text-cyan-200 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-sky-500/25 text-sky-300 flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] text-[var(--text-on-dark-muted)]">شماره تماس</p>
              <p className="text-sm font-bold tabular-nums text-right" dir="ltr">
                {CREATOR_PHONE}
              </p>
            </div>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('phone', CREATOR_PHONE)}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="کپی شماره تماس"
          >
            {copiedKey === 'phone' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* WhatsApp */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/8 px-3.5 py-2.5">
          <a
            href={CREATOR_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 min-w-0 flex-1 text-white hover:text-emerald-300 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-emerald-500/25 text-emerald-300 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] text-[var(--text-on-dark-muted)]">واتساپ (WhatsApp)</p>
              <p className="text-sm font-bold tabular-nums text-right" dir="ltr">
                {CREATOR_WHATSAPP}
              </p>
            </div>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('whatsapp', CREATOR_WHATSAPP)}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="کپی شماره واتساپ"
          >
            {copiedKey === 'whatsapp' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Email */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/8 px-3.5 py-2.5">
          <a
            href={`mailto:${CREATOR_EMAIL}`}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-white hover:text-cyan-200 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-500/25 text-amber-300 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] text-[var(--text-on-dark-muted)]">ایمیل</p>
              <p className="text-xs sm:text-sm font-bold truncate text-right" dir="ltr">
                {CREATOR_EMAIL}
              </p>
            </div>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('email', CREATOR_EMAIL)}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="کپی ایمیل"
          >
            {copiedKey === 'email' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Instagram */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/8 px-3.5 py-2.5">
          {instagramUrl ? (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 min-w-0 flex-1 text-white hover:text-pink-300 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-pink-500/25 text-pink-300 flex items-center justify-center shrink-0">
                <Instagram className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-[var(--text-on-dark-muted)]">اینستاگرام (Instagram)</p>
                <p className="text-sm font-bold truncate text-right" dir="ltr">
                  {displayInstagram}
                </p>
              </div>
            </a>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0 flex-1 text-white">
              <span className="w-8 h-8 rounded-lg bg-pink-500/25 text-pink-300 flex items-center justify-center shrink-0">
                <Instagram className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-[var(--text-on-dark-muted)]">اینستاگرام (Instagram)</p>
                <p className="text-xs text-white/75">هنوز ثبت نشده</p>
              </div>
            </div>
          )}
          {instagramUrl ? (
            <button
              type="button"
              onClick={() => handleCopy('instagram', displayInstagram)}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="کپی آیدی اینستاگرام"
            >
              {copiedKey === 'instagram' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft(profile);
                setEditing(true);
              }}
              className="h-8 px-3 rounded-lg bg-white/12 hover:bg-white/22 text-xs font-bold text-white shrink-0 cursor-pointer"
            >
              افزودن آیدی
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-[var(--text-on-dark-muted)] pt-1">
        با MR همیشه یک قدم جلوتر باشید
      </p>

      {/* Edit Modal */}
      <Modal open={editing} title="ویرایش پروفایل کاربری" onClose={() => setEditing(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
              نام و تخلص
            </label>
            <input
              type="text"
              required
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              className="input-field w-full h-11 px-3 rounded-xl text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                سمت
              </label>
              <input
                type="text"
                value={draft.role}
                onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                شماره تماس
              </label>
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                شماره واتساپ
              </label>
              <input
                type="tel"
                value={draft.whatsapp || ''}
                onChange={(e) => setDraft((d) => ({ ...d, whatsapp: e.target.value }))}
                placeholder="0782454455"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                اینستاگرام
              </label>
              <input
                type="text"
                value={draft.instagram || ''}
                onChange={(e) => setDraft((d) => ({ ...d, instagram: e.target.value }))}
                placeholder="@your_page"
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                روبیکا (اختیاری)
              </label>
              <input
                type="tel"
                value={draft.rubika || ''}
                onChange={(e) => setDraft((d) => ({ ...d, rubika: e.target.value }))}
                placeholder="09011925082"
                className="input-field w-full h-11 px-3 rounded-xl text-sm tabular-nums"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
                ایمیل
              </label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                className="input-field w-full h-11 px-3 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1">
              آدرس فروشگاه
            </label>
            <input
              type="text"
              value={draft.shopAddress}
              onChange={(e) => setDraft((d) => ({ ...d, shopAddress: e.target.value }))}
              className="input-field w-full h-11 px-3 rounded-xl text-sm"
            />
          </div>
          <button
            type="submit"
            className="btn-primary w-full h-12 rounded-xl text-sm font-bold cursor-pointer"
          >
            ذخیره تغییرات
          </button>
        </form>
      </Modal>

      <Modal
        open={showAbout}
        title={`درباره ${settings.appName}`}
        onClose={() => setShowAbout(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-3 text-sm text-[var(--text-primary)] leading-relaxed">
          <p>
            <strong>{settings.appName}</strong> یک برنامه جامع مدیریت مالی و حسابداری مخصوص
            لاستیک‌فروشی‌ها و فروشگاه‌های خودرویی است.
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            سازنده برنامه: <strong>{CREATOR_NAME}</strong>
            <br />
            تمامی اطلاعات شما به‌صورت خودکار در حافظه دستگاه ذخیره می‌شود و در بخش پشتیبان‌گیری
            می‌توانید خروجی JSON، Excel، CSV و PDF تهیه کنید.
          </p>
        </div>
      </Modal>
    </div>
  );
}
