import { FormEvent, useState } from 'react';
import {
  Archive,
  CloudUpload,
  Info,
  Lock,
  Pencil,
  Phone,
  Settings,
} from 'lucide-react';
import { AppState, PageId, UserProfile } from '../../types';
import { APP_IMAGES } from '../../assets';
import { ImageWithFallback } from '../ImageWithFallback';
import { Modal } from '../Modal';

interface ProfilePageProps {
  state: AppState;
  onUpdateProfile: (next: UserProfile) => void;
  onNavigate: (page: PageId) => void;
  onLockNow: () => void;
}

export function ProfilePage({
  state,
  onUpdateProfile,
  onNavigate,
  onLockNow,
}: ProfilePageProps) {
  const { profile, settings } = state;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [showAbout, setShowAbout] = useState(false);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draft);
    setEditing(false);
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      {/* Header Card matching mockup */}
      <div className="glass-dark rounded-3xl p-6 text-center space-y-3">
        <div className="w-24 h-24 mx-auto rounded-full overflow-hidden border-4 border-white/25 shadow-xl">
          <ImageWithFallback
            src={APP_IMAGES.ownerAvatar}
            alt={profile.name}
            fallbackKind="avatar"
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-white">{profile.name}</h2>
          <p className="text-xs text-[var(--text-on-dark-muted)] mt-0.5">{profile.role}</p>
          <p className="text-sm font-bold text-white/90 tabular-nums mt-1" dir="ltr">
            {profile.phone}
          </p>
        </div>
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

      {/* Menu rows matching mockup */}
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
          onClick={() => onNavigate('settings')}
          className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="text-sm font-bold text-white">تنظیمات برنامه</span>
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
        <div className="glass-dark w-full rounded-2xl px-5 py-4 flex items-center justify-between">
          <span className="text-sm font-bold text-white">آدرس فروشگاه</span>
          <span className="text-xs text-[var(--text-on-dark-muted)] flex items-center gap-1.5 truncate max-w-[60%]">
            <Phone className="w-3.5 h-3.5 shrink-0" />
            {profile.shopAddress || 'ثبت نشده'}
          </span>
        </div>
      </div>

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

      <p className="text-center text-xs text-[var(--text-on-dark-muted)] pt-2">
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

      <Modal open={showAbout} title={`درباره ${settings.appName}`} onClose={() => setShowAbout(false)} maxWidth="max-w-sm">
        <div className="space-y-3 text-sm text-[var(--text-primary)] leading-relaxed">
          <p>
            <strong>{settings.appName}</strong> یک برنامه جامع مدیریت مالی و حسابداری مخصوص لاستیک‌فروشی‌ها و فروشگاه‌های خودرویی است.
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            تمامی اطلاعات شما به‌صورت خودکار در حافظه دستگاه ذخیره می‌شود و در بخش پشتیبان‌گیری می‌توانید خروجی JSON، Excel، CSV و PDF تهیه کنید.
          </p>
        </div>
      </Modal>
    </div>
  );
}
