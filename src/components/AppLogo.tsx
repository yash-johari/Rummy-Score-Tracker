interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function AppLogo({ size = 'md' }: AppLogoProps) {
  const iconDims =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textClass =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
        ? 'text-2xl sm:text-3xl'
        : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <div
        className={`${iconDims} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 via-slate-900 to-amber-500/20 ring-1 ring-amber-400/35 shadow-inner`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="h-[68%] w-[68%]"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Minimal card silhouette */}
          <rect
            x="5"
            y="3.5"
            width="26"
            height="29"
            rx="4.5"
            fill="#111827"
            stroke="#fbbf24"
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
          {/* Spade emblem in emerald-gold */}
          <path
            d="M18 9.2C18 9.2 11.2 14.6 11.2 18.8C11.2 21.1 12.9 22.8 15 22.8C16.1 22.8 17 22.3 17.5 21.6C17.2 23.1 16.5 24.4 15.1 25.4H20.9C19.5 24.4 18.8 23.1 18.5 21.6C19 22.3 19.9 22.8 21 22.8C23.1 22.8 24.8 21.1 24.8 18.8C24.8 14.6 18 9.2 18 9.2Z"
            fill="url(#spadeGrad)"
          />
          <defs>
            <linearGradient
              id="spadeGrad"
              x1="11"
              y1="9"
              x2="25"
              y2="25"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#fde68a" />
              <stop offset="0.55" stopColor="#f59e0b" />
              <stop offset="1" stopColor="#10b981" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <span
        className={`${textClass} font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Rummy Score
      </span>
    </div>
  );
}
