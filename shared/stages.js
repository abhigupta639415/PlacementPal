// The placement pipeline, in order. `rejected` sits outside the sequence.
export const STAGES = [
  { id: 'wishlist', label: 'Wishlist', short: 'Want' },
  { id: 'applied', label: 'Applied', short: 'Applied' },
  { id: 'oa', label: 'Online test', short: 'OA' },
  { id: 'interview', label: 'Interviews', short: 'Intvw' },
  { id: 'hr', label: 'HR round', short: 'HR' },
  { id: 'offer', label: 'Offer', short: 'Offer' },
  { id: 'rejected', label: 'Closed', short: 'Closed' },
];
export const STAGE_IDS = STAGES.map((s) => s.id);
export const PIPELINE = STAGES.filter((s) => s.id !== 'rejected');
export const stageIndex = (id) => PIPELINE.findIndex((s) => s.id === id);

export const EVENT_TYPES = [
  { id: 'deadline', label: 'Apply by' },
  { id: 'oa', label: 'Online test' },
  { id: 'interview', label: 'Interview' },
  { id: 'hr', label: 'HR round' },
  { id: 'other', label: 'Other' },
];
export const EVENT_TYPE_IDS = EVENT_TYPES.map((e) => e.id);

export const SOURCES = [
  { id: 'campus', label: 'On-campus' },
  { id: 'off-campus', label: 'Off-campus' },
  { id: 'referral', label: 'Referral' },
  { id: 'other', label: 'Other' },
];
export const SOURCE_IDS = SOURCES.map((s) => s.id);

/** How many applications reached each pipeline stage (or further). */
export function funnel(applications) {
  const counts = Object.fromEntries(PIPELINE.map((s) => [s.id, 0]));
  for (const a of applications) {
    // A rejected application still "reached" the furthest stage it was in.
    const reached = a.stage === 'rejected' ? furthestStage(a) : a.stage;
    const idx = stageIndex(reached);
    for (let i = 0; i <= idx; i++) counts[PIPELINE[i].id]++;
  }
  return counts;
}

export function furthestStage(app) {
  let best = 0;
  for (const h of app.stageHistory ?? []) best = Math.max(best, stageIndex(h.stage));
  return PIPELINE[Math.max(0, best)].id;
}

/** Upcoming, not-done events across applications, soonest first. */
export function upcoming(applications, { from = new Date(), days = 14 } = {}) {
  const start = from.getTime() - 6 * 3600 * 1000; // keep things from earlier today
  const end = from.getTime() + days * 24 * 3600 * 1000;
  const out = [];
  for (const app of applications) {
    if (app.stage === 'rejected') continue;
    for (const ev of app.events ?? []) {
      const t = new Date(ev.at).getTime();
      if (!ev.done && t >= start && t <= end) out.push({ ...ev, app });
    }
  }
  return out.sort((a, b) => new Date(a.at) - new Date(b.at));
}
