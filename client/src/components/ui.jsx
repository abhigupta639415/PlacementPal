import { NavLink } from 'react-router-dom';
import { Ticket, CalendarClock, LineChart, Scale, LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';

const STAGE_STYLE = {
  wishlist: { bg: 'bg-rule/40', fg: 'text-ink-soft' },
  applied: { bg: 'bg-ink-soft/15', fg: 'text-ink-soft' },
  oa: { bg: 'bg-brass-soft', fg: 'text-brass' },
  interview: { bg: 'bg-brass-soft', fg: 'text-brass' },
  hr: { bg: 'bg-brass-soft', fg: 'text-brass' },
  offer: { bg: 'bg-seal-soft', fg: 'text-seal' },
  rejected: { bg: 'bg-stamp-soft', fg: 'text-stamp' },
};

export function StageBadge({ stage, label }) {
  const s = STAGE_STYLE[stage] ?? STAGE_STYLE.wishlist;
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${s.bg} ${s.fg}`}>
      {label}
    </span>
  );
}

export function CompanyMark({ name }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-rule bg-sheet font-display text-sm font-semibold text-ink">
      {initial}
    </div>
  );
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none';
  const variants = {
    primary: 'bg-ink text-paper hover:bg-ink/85',
    secondary: 'border border-rule text-ink hover:bg-sheet',
    danger: 'border border-stamp/40 text-stamp hover:bg-stamp-soft',
    ghost: 'text-ink-soft hover:text-ink',
  };
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-ink-soft">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  'w-full rounded border border-rule bg-sheet px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60 focus:border-ink';

export function Empty({ title, hint, action, icon: Icon }) {
  return (
    <div className="ticket-edge rounded-b-lg border border-rule bg-sheet px-6 py-10 text-center">
      {Icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink-soft">
          <Icon size={18} />
        </div>
      ) : null}
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      {hint ? <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

const NAV = [
  { to: '/board', label: 'Board', icon: Ticket },
  { to: '/upcoming', label: 'Upcoming', icon: CalendarClock },
  { to: '/practice', label: 'Practice', icon: LineChart },
  { to: '/compare', label: 'Compare offers', icon: Scale },
];

export function Shell({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-rule bg-sheet">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-ink text-paper">
              <Ticket size={16} strokeWidth={2.5} />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-ink">PlacementPal</span>
          </div>
          {user ? (
            <div className="flex items-center gap-4">
              <span className="hidden text-sm text-ink-soft sm:inline">{user.name}</span>
              <button
                onClick={logout}
                className="flex items-center gap-1 text-sm text-ink-soft hover:text-stamp"
                title="Sign out"
              >
                <LogOut size={15} /> Sign out
              </button>
            </div>
          ) : null}
        </div>
        {user ? (
          <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 pb-2">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-rule/40'
                  }`
                }
              >
                <Icon size={15} /> {label}
              </NavLink>
            ))}
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
