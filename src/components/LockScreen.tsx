import { useState } from 'react';
import { Delete, Lock } from 'lucide-react';

interface LockScreenProps {
  appName: string;
  expectedPin: string;
  onUnlock: () => void;
}

export function LockScreen({ appName, expectedPin, onUnlock }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError('رمز عبور اشتباه است');
        setTimeout(() => setPin(''), 350);
      }
    }
  };

  const handleBackspace = () => {
    setPin((p) => p.slice(0, -1));
    setError('');
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-dark w-full max-w-sm rounded-3xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--accent)]/25 border border-[var(--border-glass)] flex items-center justify-center">
          <Lock className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-xl font-bold text-white mb-1">{appName}</h1>
        <p className="text-xs text-[var(--text-on-dark-muted)] mb-6">
          برای ورود رمز ۴ رقمی خود را وارد کنید
        </p>

        <div className="flex items-center justify-center gap-3 mb-3" dir="ltr">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full transition-all ${
                pin.length > idx
                  ? 'bg-white scale-110'
                  : 'bg-white/20 border border-white/30'
              }`}
            />
          ))}
        </div>

        <div className="h-6 mb-4 text-xs font-medium text-rose-300">{error}</div>

        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto" dir="ltr">
          {keys.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xl font-bold tabular-nums transition-all cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xl font-bold tabular-nums transition-all cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-14 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer"
            aria-label="پاک کردن"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
