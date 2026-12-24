import { useState } from 'react';
import { Trash2, Plus, CalendarPlus, Check } from 'lucide-react';
import { STAGES, SOURCES, EVENT_TYPES, rupees } from '@shared/index.js';
import { Sheet } from './Sheet.jsx';
import { Button, Field, inputClass } from './ui.jsx';
import { useData } from '../lib/data.jsx';
import { downloadIcs } from '../lib/calendar.js';

const emptyOffer = { ctc: '', variable: '', joiningBonus: '', basicPct: 50, pfMode: 'capped', professionalTax: 2400 };

export function ApplicationSheet({ application, onClose }) {
  const { createApplication, updateApplication, deleteApplication } = useData();
  const isNew = !application;
  const [company, setCompany] = useState(application?.company ?? '');
  const [role, setRole] = useState(application?.role ?? '');
  const [source, setSource] = useState(application?.source ?? 'campus');
  const [stage, setStage] = useState(application?.stage ?? 'wishlist');
  const [ctcText, setCtcText] = useState(application?.ctcText ?? '');
  const [notes, setNotes] = useState(application?.notes ?? '');
  const [events, setEvents] = useState(application?.events ?? []);
  const [offer, setOffer] = useState({ ...emptyOffer, ...(application?.offer ?? {}) });
  const [saving, setSaving] = useState(false);
  const [newEvent, setNewEvent] = useState({ type: 'interview', at: '' });

  function addEvent() {
    if (!newEvent.at) return;
    setEvents((prev) => [
      ...prev,
      { id: crypto.randomUUID(), type: newEvent.type, at: new Date(newEvent.at).toISOString(), done: false, notes: '' },
    ]);
    setNewEvent({ type: 'interview', at: '' });
  }

  function toggleEvent(id) {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, done: !e.done } : e)));
  }

  function removeEvent(id) {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  async function onSave(e) {
    e.preventDefault();
    setSaving(true);
    const cleanOffer = offer.ctc ? { ...offer, ctc: Number(offer.ctc) || 0, variable: Number(offer.variable) || 0, joiningBonus: Number(offer.joiningBonus) || 0, basicPct: Number(offer.basicPct) || 0, professionalTax: Number(offer.professionalTax) || 0 } : null;
    const data = { company, role, source, stage, ctcText, notes, events, offer: cleanOffer };
    try {
      if (isNew) await createApplication(data);
      else await updateApplication(application.id, data);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!confirm(`Delete ${application.company}? This can't be undone.`)) return;
    await deleteApplication(application.id);
    onClose();
  }

  return (
    <Sheet title={isNew ? 'New application' : application.company} onClose={onClose} wide>
      <form onSubmit={onSave} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company">
            <input required className={inputClass} value={company} onChange={(e) => setCompany(e.target.value)} autoFocus />
          </Field>
          <Field label="Role">
            <input className={inputClass} value={role} onChange={(e) => setRole(e.target.value)} placeholder="SDE Intern" />
          </Field>
          <Field label="Source">
            <select className={inputClass} value={source} onChange={(e) => setSource(e.target.value)}>
              {SOURCES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Stage">
            <select className={inputClass} value={stage} onChange={(e) => setStage(e.target.value)}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="CTC (as advertised)" hint='e.g. "12 LPA"'>
            <input className={inputClass} value={ctcText} onChange={(e) => setCtcText(e.target.value)} />
          </Field>
        </div>

        <section>
          <h3 className="mb-2 font-display text-sm font-semibold text-ink">Rounds &amp; deadlines</h3>
          <div className="space-y-2">
            {events.length === 0 ? <p className="text-sm text-ink-soft">No events yet.</p> : null}
            {events.map((ev) => (
              <div key={ev.id} className="flex items-center gap-2 rounded border border-rule bg-paper/40 px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => toggleEvent(ev.id)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${ev.done ? 'border-seal bg-seal text-paper' : 'border-rule'}`}
                  title={ev.done ? 'Mark not done' : 'Mark done'}
                >
                  {ev.done ? <Check size={13} /> : null}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${ev.done ? 'text-ink-soft line-through' : 'text-ink'}`}>
                    {EVENT_TYPES.find((t) => t.id === ev.type)?.label ?? ev.type}
                  </p>
                  <p className="text-xs text-ink-soft">{new Date(ev.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                <button type="button" onClick={() => downloadIcs(company, ev)} className="text-ink-soft hover:text-ink" title="Add to calendar">
                  <CalendarPlus size={16} />
                </button>
                <button type="button" onClick={() => removeEvent(ev.id)} className="text-ink-soft hover:text-stamp" title="Remove">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <select className={`${inputClass} w-auto`} value={newEvent.type} onChange={(e) => setNewEvent((p) => ({ ...p, type: e.target.value }))}>
              {EVENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <input
              type="datetime-local"
              className={inputClass}
              value={newEvent.at}
              onChange={(e) => setNewEvent((p) => ({ ...p, at: e.target.value }))}
            />
            <Button type="button" variant="secondary" onClick={addEvent}>
              <Plus size={15} />
            </Button>
          </div>
        </section>

        <section>
          <h3 className="mb-2 font-display text-sm font-semibold text-ink">
            Offer details {offer.ctc ? <span className="font-sans text-xs font-normal text-ink-soft">— used in Compare offers</span> : null}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="CTC (₹/year)">
              <input type="number" min="0" className={inputClass} value={offer.ctc} onChange={(e) => setOffer((p) => ({ ...p, ctc: e.target.value }))} />
            </Field>
            <Field label="Variable (₹/year)">
              <input type="number" min="0" className={inputClass} value={offer.variable} onChange={(e) => setOffer((p) => ({ ...p, variable: e.target.value }))} />
            </Field>
            <Field label="Joining bonus (₹)">
              <input type="number" min="0" className={inputClass} value={offer.joiningBonus} onChange={(e) => setOffer((p) => ({ ...p, joiningBonus: e.target.value }))} />
            </Field>
            <Field label="Basic pay (% of fixed)">
              <input type="number" min="0" max="100" className={inputClass} value={offer.basicPct} onChange={(e) => setOffer((p) => ({ ...p, basicPct: e.target.value }))} />
            </Field>
            <Field label="PF">
              <select className={inputClass} value={offer.pfMode} onChange={(e) => setOffer((p) => ({ ...p, pfMode: e.target.value }))}>
                <option value="capped">Capped at ₹25,000 basic</option>
                <option value="full">On full basic</option>
                <option value="none">No PF</option>
              </select>
            </Field>
            <Field label="Professional tax (₹/year)">
              <input type="number" min="0" className={inputClass} value={offer.professionalTax} onChange={(e) => setOffer((p) => ({ ...p, professionalTax: e.target.value }))} />
            </Field>
          </div>
          {offer.ctc ? <p className="mt-2 text-xs text-ink-soft">CTC {rupees(Number(offer.ctc), { short: true })} entered — open Compare offers to see the in-hand breakdown.</p> : null}
        </section>

        <Field label="Notes">
          <textarea className={`${inputClass} min-h-20`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        <div className="flex items-center justify-between border-t border-rule pt-4">
          {!isNew ? (
            <Button type="button" variant="danger" onClick={onDelete}>
              <Trash2 size={15} /> Delete
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
