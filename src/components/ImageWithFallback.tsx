import { useState } from 'react';
import { CircleDot, User } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackKind?: 'tire' | 'avatar' | 'banner';
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackKind = 'tire',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    if (fallbackKind === 'avatar') {
      return (
        <div
          className={`flex items-center justify-center bg-gradient-to-br from-cyan-700 to-teal-900 text-white ${className}`}
          aria-label={alt}
        >
          <User className="w-1/2 h-1/2 opacity-90" />
        </div>
      );
    }
    if (fallbackKind === 'banner') {
      return (
        <div
          className={`flex items-center justify-center bg-gradient-to-l from-cyan-950 via-teal-900 to-slate-900 text-cyan-200 ${className}`}
          aria-label={alt}
        >
          <CircleDot className="w-16 h-16 opacity-35" />
        </div>
      );
    }
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-cyan-50 to-slate-200 text-slate-600 ${className}`}
        aria-label={alt}
      >
        <CircleDot className="w-10 h-10 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
