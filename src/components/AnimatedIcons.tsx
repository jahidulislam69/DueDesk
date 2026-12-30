export interface AnimatedIconProps {
  className?: string;
  active?: boolean;
  loop?: boolean;
  strokeWidth?: number;
}

/** Cute bouncy Plus icon that spins 90° and pops on hover/tap */
export function AnimatedPlusIcon({ className = 'w-5 h-5', strokeWidth = 2.4 }: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} icon-plus-spin`}
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

/** Meaningful FAB icon: Calendar deadline card + animated spinning "+" badge */
export function AnimatedAddDeadlineIcon({ className = 'w-5 h-5', strokeWidth = 2.1 }: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M8 2v3.5" />
      <path d="M16 2v3.5" />
      <path d="M21 11.5V6.5a2.5 2.5 0 0 0-2.5-2.5h-13A2.5 2.5 0 0 0 3 6.5v12A2.5 2.5 0 0 0 5.5 21H12" />
      <path d="M3 9.5h18" />
      {/* Animated spinning plus badge */}
      <g className="icon-plus-spin" style={{ transformOrigin: '18px 18px' }}>
        <path d="M18 14.5v7" strokeWidth={2.5} />
        <path d="M14.5 18h7" strokeWidth={2.5} />
      </g>
    </svg>
  );
}

/** Meaningful DueDesk brand logo: Calendar desk + rising check + golden reminder spark */
export function DueDeskLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="dd-logo-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="dd-logo-dot" x1="44" y1="10" x2="56" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#dd-logo-bg)" />
      <rect x="20" y="13" width="4.5" height="9" rx="2.25" fill="#FFFFFF" opacity="0.95" />
      <rect x="39.5" y="13" width="4.5" height="9" rx="2.25" fill="#FFFFFF" opacity="0.95" />
      <rect x="14" y="18" width="36" height="32" rx="9" fill="#FFFFFF" fillOpacity="0.16" stroke="#FFFFFF" strokeWidth="2.6" />
      <path d="M23.5 34.5L29.5 40.5L41.5 27.5" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="15" r="6.5" fill="url(#dd-logo-dot)" stroke="#4F46E5" strokeWidth="2.5" />
    </svg>
  );
}

/** Cute Trash icon whose lid pops open and tilts when hovered or tapped */
export function AnimatedTrashIcon({ className = 'w-4 h-4', strokeWidth = 2 }: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} icon-trash`}
    >
      <g className="icon-trash-lid">
        <path d="M3 6h18" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </g>
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  );
}

/** Cute ringing Bell icon */
export function AnimatedBellIcon({
  className = 'w-4 h-4',
  loop = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${loop ? 'icon-bell-loop' : 'icon-bell-hover'}`}
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

/** Cute twinkling Sparkles icon */
export function AnimatedSparklesIcon({
  className = 'w-4 h-4',
  loop = true,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path
        className={loop ? 'icon-sparkle-main' : ''}
        d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
      />
      <path
        className={loop ? 'icon-sparkle-mini' : ''}
        d="M20 3v4M22 5h-4"
      />
    </svg>
  );
}

/** Smooth stroke-drawn Checkmark icon */
export function AnimatedCheckIcon({ className = 'w-3.5 h-3.5', strokeWidth = 3 }: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path className="icon-draw-check" d="M4 12.5l5.5 5.5L20 6.5" />
    </svg>
  );
}

/** Cute Search icon */
export function AnimatedSearchIcon({ className = 'w-4 h-4', strokeWidth = 2 }: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} transition-transform duration-200 hover:scale-110 hover:-rotate-12`}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

/** Cute Refresh / Sync icon */
export function AnimatedRefreshIcon({
  className = 'w-4 h-4',
  active = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${active ? 'icon-spin-active' : 'transition-transform duration-300 hover:rotate-180'}`}
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

/** Bottom Nav: Today checklist icon with animated check */
export function AnimatedTodayNavIcon({
  className = 'w-5 h-5',
  active = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.4 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${active ? 'animate-tab-pop' : ''}`}
    >
      <rect width="18" height="18" x="3" y="3" rx="5" />
      <path
        key={active ? 'on' : 'off'}
        className={active ? 'icon-draw-check' : ''}
        d="m8.5 12.2 2.4 2.4 4.8-5.2"
      />
    </svg>
  );
}

/** Bottom Nav: Inbox tray */
export function AnimatedInboxNavIcon({
  className = 'w-5 h-5',
  active = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.4 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${active ? 'animate-tab-pop' : ''}`}
    >
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  );
}

/** Bottom Nav: Calendar */
export function AnimatedCalendarNavIcon({
  className = 'w-5 h-5',
  active = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.4 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${active ? 'animate-tab-pop' : ''}`}
    >
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="3" />
      <path d="M3 10h18" />
      <circle cx="8.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Bottom Nav: Settings gear that spins smoothly */
export function AnimatedSettingsNavIcon({
  className = 'w-5 h-5',
  active = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.3 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} transition-transform duration-300`}
      style={{ transform: active ? 'rotate(90deg)' : 'rotate(0deg)' }}
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** Work Type: Handwritten pen that scribbles playfully */
export function AnimatedPenIcon({
  className = 'w-4 h-4',
  loop = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${loop ? 'icon-pen-loop' : 'transition-transform duration-200 hover:-rotate-12'}`}
    >
      <path d="M12 20h9" />
      <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
    </svg>
  );
}

/** Work Type: Timed Quiz stopwatch with ticking hand */
export function AnimatedTimerIcon({
  className = 'w-4 h-4',
  loop = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="10" x2="14" y1="2" y2="2" />
      <line
        x1="12"
        x2="15"
        y1="14"
        y2="11"
        className={loop ? 'icon-timer-hand' : ''}
      />
      <circle cx="12" cy="14" r="8" />
    </svg>
  );
}

/** Work Type: Campus Exam graduation cap with playful bob */
export function AnimatedGradCapIcon({
  className = 'w-4 h-4',
  loop = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${loop ? 'animate-float-slow' : 'transition-transform duration-200 hover:-translate-y-0.5'}`}
    >
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </svg>
  );
}

/** Work Type: Forum post chat bubble with typing dots */
export function AnimatedMessageIcon({
  className = 'w-4 h-4',
  loop = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${loop ? 'animate-badge-bounce' : 'transition-transform duration-200 hover:scale-110'}`}
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <circle cx="9" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Work Type: Computer / Word file icon */
export function AnimatedFileIcon({
  className = 'w-4 h-4',
  loop = false,
  strokeWidth = 2,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${loop ? 'animate-float-slow' : 'transition-transform duration-200 hover:-translate-y-0.5'}`}
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  );
}
