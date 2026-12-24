import { useMemo, useState } from 'react';
import { Flame, Check } from 'lucide-react';
import { streaks, heatmap, isoDay, TOPICS } from '@shared/index.js';
import { useData } from '../lib/data.jsx';
import { Button, Field, inputClass } from '../components/ui.jsx';

const LEVEL_CLASS = ['bg-rule/50', 'bg-seal-soft', 'bg-seal/40', 'bg-seal/70', 'bg-seal'];

function Stat({ label, value }) {
  return (
    <div className="ticket-edge rounded-b-lg border border-rule bg-sheet px-4 py-3 text-center">
      <p className="font-display text-2xl font-bold text-ink">{value}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}

export default function Practice() {
  const { practiceEntries, upsertPractice } = useData();
  const today = isoDay(new Date());
  const stats = useMemo(() => streaks(practiceEntries, today), [practiceEntries, today]);
  const grid = useMemo(() => heatmap(practiceEntries, { weeks: 20, today }), [practiceEntries, today]);

  const todayEntry = practiceEntries.find((e) => e.date === today);
  const [count, setCount] = useState(todayEntry?.count ?? 1);
  const [topics, setTopics] = useState(todayEntry?.topics ?? []);
  const [saving, setSaving] = useState(false);

  function toggleTopic(t) {
    setTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  async function logToday(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertPractice(today, { count: Number(count) || 0, topics, notes: '' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-bold text-ink">DSA practice</h1>
      <p className="mb-4 text-sm text-ink-soft">One small streak, kept every day, beats a big push once a month.</p>

      <div className="mb-5 grid grid-cols-4 gap-2">
        <Stat label="Current streak" value={`${stats.current}d`} />
        <Stat label="Longest streak" value={`${stats.longest}d`} />
        <Stat label="Problems solved" value={stats.total} />
        <Stat label="Active days" value={stats.activeDays} />
      </div>

      <div className="ticket-edge mb-5 rounded-b-lg border border-rule bg-sheet p-4">
        <h2 className="mb-2 flex items-center gap-1.5 font-display text-sm font-semibold text-ink">
          <Flame size={15} className="text-brass" /> Log today {stats.doneToday ? <Check size={14} className="text-seal" /> : null}
        </h2>
        <form onSubmit={logToday} className="space-y-3">
          <Field label="Problems solved">
            <input type="number" min="0" max="100" className={`${inputClass} w-24`} value={count} onChange={(e) => setCount(e.target.value)} />
          </Field>
          <Field label="Topics (optional)">
            <div className="flex flex-wrap gap-1.5">
              {TOPICS.map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => toggleTopic(t)}
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    topics.includes(t) ? 'border-seal bg-seal-soft text-seal' : 'border-rule text-ink-soft'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </Field>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : stats.doneToday ? 'Update today' : 'Save today'}
          </Button>
        </form>
      </div>

      <div className="ticket-edge overflow-x-auto rounded-b-lg border border-rule bg-sheet p-4">
        <div className="flex gap-1">
          {grid.map((col, i) => (
            <div key={i} className="flex flex-col gap-1">
              {col.map((cell) => (
                <div
                  key={cell.date}
                  title={`${cell.date}: ${cell.count} solved`}
                  className={`h-3 w-3 rounded-sm ${cell.future ? 'bg-transparent' : LEVEL_CLASS[cell.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">Last {grid.length} weeks · darker means more problems solved that day.</p>
      </div>
    </div>
  );
}
