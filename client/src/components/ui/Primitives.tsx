import React from 'react';
import { X } from 'lucide-react';

export function Card({
  children,
  className = '',
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-border bg-white shadow-card ${
        hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated hover:border-[#DEDAD0]' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]">{title}</h1>
          {badge}
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'ocean';
}) {
  const cardSurface: Record<string, string> = {
    neutral: 'bg-gradient-to-br from-white to-[#FAF8F4] border-border',
    accent: 'bg-gradient-to-br from-white via-[#FFF9F6] to-[#FFF0E8] border-[#FAD8C7]',
    success: 'bg-gradient-to-br from-white via-[#F9FDFB] to-[#EAF8F1] border-[#C5EBD9]',
    warning: 'bg-gradient-to-br from-white via-[#FFFDF8] to-[#FEF4E2] border-[#F4DEB3]',
    danger: 'bg-gradient-to-br from-white via-[#FFF9F9] to-[#FCECEB] border-[#F4C8C6]',
    ocean: 'bg-gradient-to-br from-white via-[#F7FBFE] to-[#EAF4FB] border-[#CBE3F4]',
  };

  const toneRing: Record<string, string> = {
    neutral: 'bg-sand text-charcoal',
    accent: 'bg-[#FFE7DA] text-accent',
    success: 'bg-[#D7F2E5] text-success',
    warning: 'bg-[#FBEAC8] text-[#B87711]',
    danger: 'bg-[#FAD9D7] text-danger',
    ocean: 'bg-[#D8ECF9] text-[#1E6D9B]',
  };

  return (
    <div
      className={`rounded-2xl border p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated ${cardSurface[tone]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold text-charcoal tabular-nums">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-charcoal/70">{hint}</p>}
        </div>
        {icon && <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneRing[tone]}`}>{icon}</div>}
      </div>
    </div>
  );
}

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'ocean' | 'berry';

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: BadgeTone }) {
  const styles: Record<BadgeTone, string> = {
    neutral: 'bg-sand text-charcoal border-border',
    accent: 'bg-[#FFF1EB] text-[#D9531E] border-[#FFD8C7]',
    success: 'bg-[#E9F7F1] text-[#217A56] border-[#C5EBD9]',
    warning: 'bg-[#FDF4E4] text-[#A86F15] border-[#F6DFB1]',
    danger: 'bg-[#FCECEB] text-[#B53D39] border-[#F4C8C6]',
    ocean: 'bg-[#EAF4FB] text-[#1E6D9B] border-[#CBE3F4]',
    berry: 'bg-[#FDF0F5] text-[#B43E6B] border-[#F2D3DF]',
  };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function statusTone(status: string): BadgeTone {
  const s = status.toUpperCase();
  if (['AVAILABLE', 'CONFIRMED', 'COMPLETED', 'RESOLVED', 'OPERATIONAL', 'VERIFIED', 'APPROVED', 'COLLECTED', 'IMPLEMENTED'].includes(s)) return 'success';
  if (['IN_USE', 'ACTIVE', 'IN_PROGRESS', 'ASSIGNED', 'READY_FOR_PICKUP', 'PLANNED', 'HIGH', 'SELL'].includes(s)) return 'accent';
  if (['WAITING', 'PENDING', 'NOTIFIED', 'BUSY', 'MEDIUM', 'UNDER_REVIEW', 'EXCHANGE', 'BORROW'].includes(s)) return 'warning';
  if (['MAINTENANCE', 'OUT_OF_ORDER', 'ESCALATED', 'URGENT', 'CRITICAL', 'EMERGENCY', 'REJECTED', 'REMOVED', 'CANCELLED', 'LOST'].includes(s)) return 'danger';
  if (['SPORTS', 'PEER_LEARNING', 'STUDY_ROOM'].includes(s)) return 'ocean';
  if (['CULTURAL', 'EVENT', 'DONATE'].includes(s)) return 'berry';
  return 'neutral';
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary: 'bg-accent text-white hover:bg-accent-hover shadow-sm disabled:opacity-50',
    secondary: 'bg-white text-charcoal border border-border hover:bg-sand disabled:opacity-50',
    ghost: 'bg-transparent text-charcoal hover:bg-sand disabled:opacity-50',
    danger: 'bg-danger text-white hover:bg-[#C24541] disabled:opacity-50',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-lg',
    md: 'h-10 px-4 text-sm rounded-xl',
    lg: 'h-11 px-5 text-sm rounded-xl',
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true">
      <div className="animate-enter w-full max-w-lg rounded-2xl border border-border bg-white p-6 shadow-elevated max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-charcoal">{title}</h2>
            {description && <p className="mt-1 text-xs text-muted">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted transition hover:bg-sand hover:text-charcoal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center bg-gradient-to-b from-white to-ivory/60 p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF1EB] text-accent shadow-sm">{icon}</div>
      <h3 className="mt-4 font-display text-base font-semibold text-charcoal">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function SkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-white/80 p-5">
          <div className="h-3 w-24 rounded bg-sand" />
          <div className="mt-4 h-7 w-16 rounded bg-sand" />
        </div>
      ))}
    </div>
  );
}
