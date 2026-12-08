import React from 'react';

/**
 * Custom StaySphere Hostel Emblem — pitched hostel roof, warm glowing dorm windows,
 * welcoming arched doorway, and subtle sphere halo (zero letter "S").
 */
export function StaySphereLogo({ size = 38, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="StaySphere Hostel Logo"
    >
      <defs>
        <linearGradient id="ss-bg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7138" />
          <stop offset="55%" stopColor="#FF8854" />
          <stop offset="100%" stopColor="#E65A28" />
        </linearGradient>
        <linearGradient id="ss-roof" x1="10" y1="12" x2="38" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF7F2" />
          <stop offset="100%" stopColor="#FFE1D2" />
        </linearGradient>
      </defs>
      {/* Rounded badge base */}
      <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#ss-bg)" />
      {/* Subtle sphere halo behind hostel */}
      <circle cx="24" cy="24" r="16" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="3 3" />
      {/* Cozy chimney */}
      <rect x="31" y="13" width="4" height="7" rx="1.5" fill="#FFE8DC" />
      {/* Pitched hostel roof */}
      <path
        d="M10 22.5L24 11.5L38 22.5"
        stroke="url(#ss-roof)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Hostel main facade */}
      <path
        d="M13.5 22V35C13.5 36.1 14.4 37 15.5 37H32.5C33.6 37 34.5 36.1 34.5 35V22L24 14L13.5 22Z"
        fill="#FFFBF8"
      />
      {/* Warm dorm windows (left & right upper + lower) */}
      <rect x="16.5" y="21.5" width="4.2" height="4.2" rx="1.2" fill="#FFB347" />
      <rect x="27.3" y="21.5" width="4.2" height="4.2" rx="1.2" fill="#FFB347" />
      <rect x="16.5" y="27.8" width="4.2" height="4.2" rx="1.2" fill="#2E9B70" fillOpacity="0.85" />
      <rect x="27.3" y="27.8" width="4.2" height="4.2" rx="1.2" fill="#2E9B70" fillOpacity="0.85" />
      {/* Welcoming arched hostel doorway */}
      <path d="M21.5 37V30.5C21.5 29.1 22.6 28 24 28C25.4 28 26.5 29.1 26.5 30.5V37H21.5Z" fill="#FF7138" />
    </svg>
  );
}

/**
 * Cozy Hostel Campus SVG Illustration for Hero & Dashboard Welcome Cards
 */
export function HostelCampusIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft warm sun & sky glow */}
      <circle cx="258" cy="48" r="26" fill="#FFE4B5" fillOpacity="0.85" />
      <circle cx="258" cy="48" r="38" fill="#FFE4B5" fillOpacity="0.28" />
      {/* Floating cozy clouds */}
      <rect x="34" y="34" width="46" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="46" y="27" width="24" height="12" rx="6" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="155" y="24" width="38" height="12" rx="6" fill="#FFFFFF" fillOpacity="0.8" />

      {/* Ground hill */}
      <path d="M10 165C70 148 250 148 310 165V178H10V165Z" fill="#DCEFE5" />
      <path d="M40 166C110 156 210 156 280 166" stroke="#B7DFCA" strokeWidth="2" strokeLinecap="round" />

      {/* Left Wing Hostel Building */}
      <rect x="46" y="92" width="66" height="72" rx="8" fill="#FFFDF9" stroke="#E8DFD3" strokeWidth="2" />
      <path d="M40 96L79 68L118 96" stroke="#FF936C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="58" y="106" width="14" height="14" rx="3" fill="#FFD166" />
      <rect x="84" y="106" width="14" height="14" rx="3" fill="#FFD166" />
      <rect x="58" y="130" width="14" height="14" rx="3" fill="#BCE3D0" />
      <rect x="84" y="130" width="14" height="14" rx="3" fill="#FFD166" />

      {/* Central Main Hostel Block */}
      <rect x="108" y="72" width="104" height="92" rx="10" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="2" />
      <path d="M100 76L160 36L220 76" fill="#FF7138" fillOpacity="0.14" stroke="#FF7138" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* Upper gable window */}
      <circle cx="160" cy="60" r="8" fill="#FFD166" stroke="#FF7138" strokeWidth="2" />
      {/* Dorm Windows */}
      <rect x="122" y="88" width="16" height="16" rx="4" fill="#FFD166" />
      <rect x="152" y="88" width="16" height="16" rx="4" fill="#FFE9B3" />
      <rect x="182" y="88" width="16" height="16" rx="4" fill="#FFD166" />
      <rect x="122" y="114" width="16" height="16" rx="4" fill="#BCE3D0" />
      <rect x="182" y="114" width="16" height="16" rx="4" fill="#BCE3D0" />
      {/* Warm Main Entrance */}
      <path d="M148 164V134C148 127.4 153.4 122 160 122C166.6 122 172 127.4 172 134V164H148Z" fill="#FF7138" />
      <circle cx="166" cy="144" r="2" fill="#FFFDF9" />

      {/* Right Courtyard Tree & Bike Shelter */}
      <rect x="234" y="128" width="44" height="36" rx="6" fill="#FFF7EE" stroke="#E8DFD3" strokeWidth="2" />
      <path d="M229 130L256 112L283 130" stroke="#2E9B70" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="256" cy="147" r="7" stroke="#FF7138" strokeWidth="2" />
      {/* Cozy Trees */}
      <rect x="27" y="138" width="5" height="26" rx="2" fill="#A67C52" />
      <circle cx="29.5" cy="128" r="15" fill="#2E9B70" fillOpacity="0.85" />
      <rect x="288" y="140" width="5" height="24" rx="2" fill="#A67C52" />
      <circle cx="290.5" cy="130" r="13" fill="#4DB88C" />
    </svg>
  );
}

export type ModuleTheme =
  | 'sunrise'
  | 'ocean'
  | 'sage'
  | 'berry'
  | 'amber'
  | 'terracotta'
  | 'slate';

const THEME_STYLES: Record<ModuleTheme, { wrapper: string; pill: string; iconBg: string }> = {
  sunrise: {
    wrapper: 'bg-gradient-to-r from-[#FFF3EC] via-[#FFF9F4] to-[#FFF2E2] border-[#FAD9C6]',
    pill: 'bg-white/90 text-[#D9531E] border-[#FFD3BD]',
    iconBg: 'bg-white text-accent shadow-sm',
  },
  ocean: {
    wrapper: 'bg-gradient-to-r from-[#EEF7FB] via-[#F6FBFE] to-[#EEF4FF] border-[#CFE5F5]',
    pill: 'bg-white/90 text-[#1E6D9B] border-[#C4E1F5]',
    iconBg: 'bg-white text-[#2382B8] shadow-sm',
  },
  sage: {
    wrapper: 'bg-gradient-to-r from-[#ECF8F2] via-[#F5FCF8] to-[#EFF7E8] border-[#C5EBD9]',
    pill: 'bg-white/90 text-[#217A56] border-[#BBE5D1]',
    iconBg: 'bg-white text-success shadow-sm',
  },
  berry: {
    wrapper: 'bg-gradient-to-r from-[#FDF1F5] via-[#FFF7FA] to-[#F7F1FD] border-[#F2D3DF]',
    pill: 'bg-white/90 text-[#B43E6B] border-[#EFC6D6]',
    iconBg: 'bg-white text-[#C84B7A] shadow-sm',
  },
  amber: {
    wrapper: 'bg-gradient-to-r from-[#FEF6E8] via-[#FFFBF3] to-[#FFF2E4] border-[#F5DFB5]',
    pill: 'bg-white/90 text-[#A86F15] border-[#F0D39A]',
    iconBg: 'bg-white text-warning shadow-sm',
  },
  terracotta: {
    wrapper: 'bg-gradient-to-r from-[#FFF0EB] via-[#FFF8F5] to-[#FCEEE9] border-[#F7CFC1]',
    pill: 'bg-white/90 text-[#C94B25] border-[#F4C2B1]',
    iconBg: 'bg-white text-accent shadow-sm',
  },
  slate: {
    wrapper: 'bg-gradient-to-r from-[#F3F4F6] via-[#FAF9F6] to-[#F4EFEA] border-[#E0DDD4]',
    pill: 'bg-white/90 text-charcoal border-[#D9D5CA]',
    iconBg: 'bg-white text-charcoal shadow-sm',
  },
};

export function CozyModuleBanner({
  theme = 'sunrise',
  eyebrow,
  title,
  description,
  icon,
  actions,
  rightArt,
}: {
  theme?: ModuleTheme;
  eyebrow: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  actions?: React.ReactNode;
  rightArt?: React.ReactNode;
}) {
  const s = THEME_STYLES[theme];
  return (
    <div className={`mb-6 relative overflow-hidden rounded-3xl border p-5 sm:p-6 shadow-card ${s.wrapper}`}>
      <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4 max-w-2xl">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.iconBg}`}>
            {icon}
          </div>
          <div>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${s.pill}`}>
              {eyebrow}
            </span>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]">
              {title}
            </h1>
            <p className="mt-1 text-sm text-charcoal/75 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {rightArt}
          {actions}
        </div>
      </div>
    </div>
  );
}
