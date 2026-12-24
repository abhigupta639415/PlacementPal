import { eventIcs, EVENT_TYPES } from '@shared/index.js';

/** Trigger a browser download of a .ics calendar invite for one placement event. */
export function downloadIcs(appName, event) {
  const ics = eventIcs({
    id: event.id,
    title: `${appName} — ${EVENT_TYPES.find((t) => t.id === event.type)?.label ?? event.type}`,
    at: event.at,
    description: event.notes,
  });
  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${String(appName).replace(/\W+/g, '-')}-${event.type}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
