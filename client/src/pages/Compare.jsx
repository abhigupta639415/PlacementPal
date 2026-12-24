import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2, Scale } from 'lucide-react';
import { breakdown, parseCtc, rupees } from '@shared/index.js';
import { useData } from '../lib/data.jsx';
import { Button, Field, inputClass, Empty } from '../components/ui.jsx';

function newRow(overrides = {}) {
  return {
    key: crypto.randomUUID(),
    label: '',
    ctcText: '',
    variable: '',
    joiningBonus: '',
    basicPct: 50,
    pfMode: 'capped',
    professionalTax: 2400,
    ...overrides,
  };
}

const METRICS = [
  { key: 'ctc', label: 'CTC', fmt: (v) => rupees(v, { short: true }) },
  { key: 'basic', label: 'Basic pay', fmt: (v) => rupees(v, { short: true }) },
  { key: 'employeePf', label: 'Your PF / year', fmt: (v) => rupees(v, { short: true }) },
  { key: 'gratuity', label: 'Gratuity / year', fmt: (v) => rupees(v, { short: true }) },
  { key: 'incomeTax', label: 'Income tax / year', fmt: (v) => rupees(v, { short: true }) },
  { key: 'monthlyInHand', label: 'Monthly in-hand', fmt: (v) => rupees(v), strong: true },
  { key: 'variableInHand', label: 'Variable in-hand', fmt: (v) => rupees(v, { short: true }) },
  { key: 'yearOneCash', label: 'Year-one cash', fmt: (v) => rupees(v, { short: true }), strong: true },
  { key: 'effectiveTaxRate', label: 'Effective tax rate', fmt: (v) => `${(v * 100).toFixed(1)}%` },
];

export default function Compare() {
  const { applications } = useData();
  const offersFromBoard = applications.filter((a) => a.offer?.ctc > 0);

  const [rows, setRows] = useState(() => [newRow()]);
  // Applications load asynchronously after mount, so pre-fill the board's own offers
  // once they arrive — but only the first time, so it never clobbers what's been typed.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || offersFromBoard.length === 0) return;
    prefilled.current = true;
    setRows(offersFromBoard.map((a) => newRow({ label: a.company, ctcText: String(a.offer.ctc), ...a.offer })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applications]);

  function updateRow(key, patch) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }
  function addRow() {
    setRows((prev) => [...prev, newRow()]);
  }
  function removeRow(key) {
    setRows((prev) => prev.filter((r) => r.key !== key));
  }

  const results = useMemo(
    () =>
      rows.map((r) => {
        const ctc = /^\d+$/.test(String(r.ctcText).trim()) ? Number(r.ctcText) : parseCtc(r.ctcText);
        const b = breakdown({ ...r, ctc: Number.isNaN(ctc) ? 0 : ctc, variable: Number(r.variable) || 0, joiningBonus: Number(r.joiningBonus) || 0, basicPct: Number(r.basicPct) || 0, professionalTax: Number(r.professionalTax) || 0 });
        return { key: r.key, label: r.label || 'Untitled', ...b };
      }),
    [rows],
  );

  const best = results.reduce((a, b) => (b.monthlyInHand > (a?.monthlyInHand ?? -Infinity) ? b : a), null);

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-bold text-ink">Compare offers</h1>
      <p className="mb-4 text-sm text-ink-soft">
        New-regime tax, FY 2026-27. Figures are an estimate — your actual in-hand depends on your employer's exact structure.
      </p>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <div key={r.key} className="ticket-edge rounded-b-lg border border-rule bg-sheet p-3">
            <div className="mb-2 flex items-center gap-2">
              <input
                className={`${inputClass} font-display font-semibold`}
                placeholder="Company"
                value={r.label}
                onChange={(e) => updateRow(r.key, { label: e.target.value })}
              />
              <button onClick={() => removeRow(r.key)} className="shrink-0 text-ink-soft hover:text-stamp">
                <Trash2 size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label='CTC (e.g. "12 LPA")'>
                <input className={inputClass} value={r.ctcText} onChange={(e) => updateRow(r.key, { ctcText: e.target.value })} />
              </Field>
              <Field label="Variable (₹/yr)">
                <input type="number" min="0" className={inputClass} value={r.variable} onChange={(e) => updateRow(r.key, { variable: e.target.value })} />
              </Field>
              <Field label="Basic (%)">
                <input type="number" min="0" max="100" className={inputClass} value={r.basicPct} onChange={(e) => updateRow(r.key, { basicPct: e.target.value })} />
              </Field>
              <Field label="PF">
                <select className={inputClass} value={r.pfMode} onChange={(e) => updateRow(r.key, { pfMode: e.target.value })}>
                  <option value="capped">Capped</option>
                  <option value="full">Full basic</option>
                  <option value="none">None</option>
                </select>
              </Field>
            </div>
          </div>
        ))}
        <button
          onClick={addRow}
          className="ticket-edge flex min-h-32 items-center justify-center gap-1.5 rounded-b-lg border border-dashed border-rule text-sm font-medium text-ink-soft hover:border-ink hover:text-ink"
        >
          <Plus size={16} /> Add an offer
        </button>
      </div>

      {results.every((r) => !r.ctc) ? (
        <Empty icon={Scale} title="Enter a CTC to compare" hint='Try "12 LPA" or "18.5 LPA" — PlacementPal parses the usual campus shorthand.' />
      ) : (
        <div className="ticket-edge overflow-x-auto rounded-b-lg border border-rule bg-sheet">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-rule">
                <th className="px-3 py-2 text-left font-display font-semibold text-ink">Metric</th>
                {results.map((r) => (
                  <th key={r.key} className={`px-3 py-2 text-right font-display font-semibold ${r.key === best?.key ? 'text-seal' : 'text-ink'}`}>
                    {r.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => (
                <tr key={m.key} className="border-b border-rule/60 last:border-0">
                  <td className="px-3 py-2 text-ink-soft">{m.label}</td>
                  {results.map((r) => (
                    <td key={r.key} className={`px-3 py-2 text-right tabular-nums ${m.strong ? 'font-semibold text-ink' : 'text-ink'}`}>
                      {m.fmt(r[m.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
