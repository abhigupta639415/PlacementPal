import { useMemo, useState } from 'react';
import { CalendarClock, CalendarPlus } from 'lucide-react';
import { upcoming, EVENT_TYPES } from '@shared/index.js';
import { useData } from '../lib/data.jsx';
import { Empty, CompanyMark } from '../components/ui.jsx';
import { downloadIcs } from '../lib/calendar.js';
import { ApplicationSheet } from '../components/ApplicationSheet.jsx';

function dayLabel(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((d - today) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return new Date(date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
}

export default function Upcoming() {
  const { applications } = useData();
  const [open, setOpen] = useState(null);
  const events = useMemo(() => upcoming(applications, { days: 30 }), [applications]);

  const groups = [];
  for (const ev of events) {
    const label = dayLabel(ev.at);
    let group = groups.find((g) => g.label === label);
    if (!group) groups.push((group = { label, events: [] }));
    group.events.push(ev);
  }

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-bold text-ink">Upcoming</h1>
      <p className="mb-4 text-sm text-ink-soft">Deadlines and rounds in the next 30 days, soonest first.</p>

      {events.length === 0 ? (
        <Empty icon={CalendarClock} title="Nothing on the calendar" hint="Add a round or deadline from an application on your board to see it here." />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">{group.label}</h2>
              <div className="space-y-2">
                {group.events.map((ev) => (
                  <div key={ev.id} className="ticket-edge flex items-center gap-3 rounded-b-lg border border-rule bg-sheet p-3">
                    <CompanyMark name={ev.app.company} />
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setOpen(ev.app)}>
                      <p className="truncate text-sm font-medium text-ink">
                        {ev.app.company} <span className="font-normal text-ink-soft">— {EVENT_TYPES.find((t) => t.id === ev.type)?.label}</span>
                      </p>
                      <p className="text-xs text-ink-soft">
                        {new Date(ev.at).toLocaleString('en-IN', { timeStyle: 'short' })}
                        {ev.app.role ? ` · ${ev.app.role}` : ''}
                      </p>
                    </div>
                    <button onClick={() => downloadIcs(ev.app.company, ev)} className="shrink-0 text-ink-soft hover:text-ink" title="Add to calendar">
                      <CalendarPlus size={17} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {open ? <ApplicationSheet application={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
