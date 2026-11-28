import { useState, type ReactNode } from "react";

export const btnPrimary =
  "h-14 rounded-full bg-brass px-8 text-base font-semibold text-ink shadow-[0_0_24px_rgba(201,162,39,.35)] transition active:scale-[.97] disabled:opacity-40";
export const btnGhost =
  "h-12 rounded-full border border-slate px-6 text-sm font-semibold text-parchment transition active:scale-[.97] disabled:opacity-40";
export const btnDanger =
  "grid size-16 place-items-center rounded-full bg-blood text-parchment transition active:scale-95";
export const label = "font-mono text-xs uppercase tracking-[0.18em] text-brass";

/** Image with a styled fallback so a missing asset never shows a broken icon. */
export function Img({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  const [bad, setBad] = useState(false);
  if (bad || !src)
    return (
      <div
        className={`grid place-items-center bg-linear-to-br from-slate to-night font-display text-4xl text-brass/60 ${className}`}
        role="img"
        aria-label={alt}
      >
        {alt.slice(0, 1)}
      </div>
    );
  return <img src={src} alt={alt} className={`object-cover ${className}`} onError={() => setBad(true)} />;
}

const PATHS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20c0-2.8-1.7-4.8-4-5.6" /></>,
  pen: <path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1z" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

/** Phone chrome: bezel, notch, status bar. Screens render inside, below the status bar. */
/** Bottom-sheet confirmation, e.g. before spending a call. */
export function Confirm({
  title,
  confirm,
  cancel,
  onConfirm,
  onCancel,
}: {
  title: string;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/70" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full animate-rise rounded-t-3xl border-t border-slate bg-charcoal p-6 pb-9"
      >
        <p className="font-display text-xl font-bold leading-snug">{title}</p>
        <div className="mt-5 flex flex-col gap-2">
          <button className={btnPrimary} onClick={onConfirm}>
            {confirm}
          </button>
          <button className={btnGhost} onClick={onCancel}>
            {cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-full place-items-center p-4 max-sm:p-0">
      <div className="relative flex h-[844px] max-h-[calc(100vh-2rem)] w-[390px] flex-col overflow-hidden rounded-[48px] border-10 border-black bg-night shadow-[0_0_0_2px_var(--color-slate),0_40px_120px_rgba(0,0,0,.7)] max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:rounded-none max-sm:border-0">
        <div className="absolute left-1/2 top-0 z-30 h-7 w-30 -translate-x-1/2 rounded-b-2xl bg-black max-sm:hidden" />
        <div className="absolute inset-x-0 top-0 z-30 flex justify-between px-8 pt-2.5 text-[13px] font-semibold">
          <span>9:41</span>
          <span className="font-mono text-[11px] tracking-widest">5G ▮▮▮</span>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Full-bleed night-city backdrop with graceful fallback to gradients. */
export function Backdrop({ dim = 0.55 }: { dim?: number }) {
  return (
    <div className="absolute inset-0 -z-0 overflow-hidden bg-night">
      <div className="absolute inset-0 bg-[url(/img/bg.png)] bg-cover bg-center" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_oklab,var(--color-brass)_14%,transparent),transparent_60%)]" />
      <div className="absolute inset-0 bg-night" style={{ opacity: dim }} />
      <div className="absolute inset-0 bg-linear-to-t from-night via-transparent to-night/60" />
    </div>
  );
}

export function TypingDots() {
  return (
    <div className="flex w-fit animate-rise gap-1.5 rounded-3xl rounded-bl-md bg-charcoal px-4 py-3.5">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2 animate-dot rounded-full bg-brass" style={{ animationDelay: `${i * 160}ms` }} />
      ))}
    </div>
  );
}

export function Waveform({ className = "" }: { className?: string }) {
  return (
    <div className={`flex h-8 items-center gap-1 ${className}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="h-full w-1 origin-center animate-wave rounded-full bg-signal" style={{ animationDelay: `${i * 110}ms` }} />
      ))}
    </div>
  );
}
