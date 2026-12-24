// DSA practice log: one entry per calendar day (YYYY-MM-DD, the user's local date).

export const TOPICS = ['Arrays', 'Strings', 'Linked list', 'Stack/Queue', 'Trees', 'Graphs', 'DP', 'Greedy', 'Binary search', 'SQL', 'OOP/LLD', 'Other'];

export const isoDay = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return isoDay(new Date(y, m - 1, d + n));
}

/**
 * Current streak, longest streak and totals.
 * Today with nothing logged yet doesn't break the streak; it just hasn't been extended.
 */
export function streaks(entries, today = isoDay(new Date())) {
  const solved = new Map(entries.filter((e) => e.count > 0).map((e) => [e.date, e.count]));
  let current = 0;
  let day = solved.has(today) ? today : addDays(today, -1);
  while (solved.has(day)) {
    current++;
    day = addDays(day, -1);
  }

  const days = [...solved.keys()].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const total = [...solved.values()].reduce((a, b) => a + b, 0);
  return { current, longest, total, activeDays: solved.size, doneToday: solved.has(today) };
}

/**
 * Weeks × 7 grid for the heatmap, oldest week first, Monday first.
 * Each cell: { date, count, level 0–4, future }.
 */
export function heatmap(entries, { weeks = 26, today = isoDay(new Date()) } = {}) {
  const counts = new Map(entries.map((e) => [e.date, e.count]));
  const [y, m, d] = today.split('-').map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = Monday
  const start = addDays(today, -dow - (weeks - 1) * 7);
  const grid = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(start, w * 7 + i);
      const count = counts.get(date) ?? 0;
      const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
      col.push({ date, count, level, future: date > today });
    }
    grid.push(col);
  }
  return grid;
}
