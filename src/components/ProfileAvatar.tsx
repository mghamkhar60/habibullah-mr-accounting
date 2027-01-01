import React from 'react';

interface ProfileAvatarProps {
  avatarUrl?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  avatarUrl,
  alt = 'لوگوی MR',
  size = 'md',
  className = '',
}) => {
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl && avatarUrl.trim()) {
    return (
      <img
        src={avatarUrl}
        alt={alt}
        className={`${sizeClass} rounded-full object-cover border-2 border-cyan-300/60 shadow-lg shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${sizeClass} rounded-full relative flex items-center justify-center shrink-0 overflow-hidden border-2 border-cyan-300/60 shadow-[0_0_20px_rgba(34,211,238,0.28)] select-none ${className}`}
      style={{
        background:
          'radial-gradient(circle at 30% 25%, rgba(56,189,248,0.55), rgba(14,116,144,0.88) 55%, rgba(7,27,36,0.98) 100%)',
      }}
    >
      <svg
        viewBox="0 0 80 80"
        className="w-full h-full"
        role="img"
        aria-label="MR Logo"
      >
        <defs>
          <linearGradient id="mrLogoRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#0e7490" />
          </linearGradient>
          <linearGradient id="mrLogoText" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#a5f3fc" />
          </linearGradient>
        </defs>
        <circle
          cx="40"
          cy="40"
          r="35"
          fill="none"
          stroke="url(#mrLogoRing)"
          strokeWidth="2"
          strokeOpacity="0.65"
        />
        <text
          x="40"
          y="48"
          textAnchor="middle"
          fill="url(#mrLogoText)"
          fontSize="26"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          letterSpacing="1"
        >
          MR
        </text>
      </svg>
    </div>
  );
};
