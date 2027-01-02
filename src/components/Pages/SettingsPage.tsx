import { useEffect, useState } from 'react';
import { AppSettings, AppState, LanguageId, ThemeId } from '../../types';
import { LANGUAGE_OPTIONS, getTranslations } from '../../i18n/translations';

interface SettingsPageProps {
  state: AppState;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onLivePreview: (partial: Partial<AppSettings>) => void;
  onNotify: (msg: string) => void;
}

const THEMES: { id: ThemeId; label: string; colors: string[] }[] = [
  { id: 'teal', label: 'فیروزه‌ای', colors: ['#0f969c','#05161a'] },
  { id: 'green', label: 'سبز زمردی', colors: ['#8eb69b','#051f20'] },
  { id: 'purple', label: 'بنفش', colors: ['#9d71e8','#0b0720'] },
  { id: 'red', label: 'یاقوتی', colors: ['#ff69b4','#800021'] },
];

export function SettingsPage({ settings, onSave, onLivePreview, onNotify }: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  useEffect(() => setDraft(settings), [settings]);
  const tr = getTranslations(draft.language || 'fa');
  const change = (partial: Partial<AppSettings>) => {
    const next = { ...draft, ...partial };
    setDraft(next);
    onLivePreview(partial);
  };
  const save = () => { onSave(draft); onNotify('تنظیمات زبان و پوسته ذخیره شد.'); };
  return <div className="mx-auto max-w-3xl space-y-5" dir="rtl">
    <header className="glass-panel rounded-3xl p-5">
      <h2 className="text-xl font-black text-[var(--text-primary)]">تنظیمات برنامه</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">فقط زبان و ظاهر برنامه را از این بخش تغییر دهید.</p>
    </header>
    <section className="glass-panel rounded-2xl p-5 space-y-4">
      <div><h3 className="font-extrabold text-[var(--text-primary)]">🌐 زبان برنامه</h3><p className="text-xs text-[var(--text-muted)] mt-1">زبان دلخواه را انتخاب کنید.</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {LANGUAGE_OPTIONS.map((item) => <button key={item.id} type="button" onClick={() => change({ language: item.id as LanguageId })} className={`rounded-xl border p-3 text-right font-bold text-sm ${draft.language===item.id?'border-teal-500 bg-teal-500/15 text-[var(--text-primary)]':'border-black/10 bg-white/50 text-[var(--text-secondary)]'}`}>
          <span>{item.nativeName}</span><span className="block text-[11px] opacity-60" dir="ltr">{item.name}</span>
        </button>)}
      </div>
    </section>
    <section className="glass-panel rounded-2xl p-5 space-y-4">
      <div><h3 className="font-extrabold text-[var(--text-primary)]">🎨 پوسته و رنگ برنامه</h3><p className="text-xs text-[var(--text-muted)] mt-1">ظاهر دلخواه را انتخاب کنید.</p></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {THEMES.map((theme) => <button key={theme.id} type="button" onClick={() => change({ theme: theme.id })} className={`rounded-2xl border p-3 text-sm font-bold ${draft.theme===theme.id?'border-teal-500 ring-2 ring-teal-500/40':'border-black/10'}`}>
          <span className="mb-3 flex h-14 overflow-hidden rounded-xl"><span className="w-1/2" style={{background:theme.colors[0]}}/><span className="w-1/2" style={{background:theme.colors[1]}}/></span>
          {theme.label}{draft.theme===theme.id?' ✓':''}
        </button>)}
      </div>
    </section>
    <button type="button" onClick={save} className="w-full rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-500 px-5 py-4 font-black text-[#03272a] shadow-lg">ذخیره تنظیمات</button>
  </div>;
}
