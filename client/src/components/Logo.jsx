export function Logo({ light = false, size = 'md', showSubtitle = true }) {
  const iconSizes = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11',
    lg: 'w-14 h-14',
  };
  const titleSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${iconSizes[size]} rounded-xl bg-gradient-to-br from-sky-400 via-blue-600 to-navy-800 p-0.5 shadow-lg shadow-blue-500/30 shrink-0`}
      >
        <div className="w-full h-full rounded-[10px] bg-navy-950/85 flex items-center justify-center">
          <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Smart city skyline silhouette */}
            <rect x="4" y="19" width="5" height="12" rx="1" fill="#38BDF8" fillOpacity="0.85" />
            <rect x="11" y="11" width="6" height="20" rx="1" fill="#60A5FA" />
            <rect x="19" y="15" width="6" height="16" rx="1" fill="#3B82F6" />
            <rect x="27" y="21" width="5" height="10" rx="1" fill="#38BDF8" fillOpacity="0.75" />
            {/* AI neural arcs */}
            <path
              d="M6.5 14C10 7 26 7 29.5 15"
              stroke="#7DD3FC"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="2 2.5"
            />
            <circle cx="14" cy="7.5" r="2.2" fill="#38BDF8" />
            <circle cx="22.5" cy="9" r="1.8" fill="#FFFFFF" />
            <circle cx="6.5" cy="14" r="1.4" fill="#60A5FA" />
            {/* Windows */}
            <rect x="13" y="14" width="2" height="2" rx="0.4" fill="#07142C" />
            <rect x="13" y="18" width="2" height="2" rx="0.4" fill="#07142C" />
            <rect x="21" y="18" width="2" height="2" rx="0.4" fill="#07142C" />
            <rect x="21" y="22" width="2" height="2" rx="0.4" fill="#07142C" />
          </svg>
        </div>
      </div>
      <div className="min-w-0">
        <div
          className={`${titleSizes[size]} font-extrabold tracking-tight leading-tight ${
            light ? 'text-white' : 'text-navy-900'
          }`}
        >
          AI Smart City
        </div>
        {showSubtitle && (
          <div
            className={`text-[11px] font-medium tracking-wide uppercase ${
              light ? 'text-sky-300/90' : 'text-blue-700'
            }`}
          >
            Problem Solving Agent
          </div>
        )}
      </div>
    </div>
  );
}
