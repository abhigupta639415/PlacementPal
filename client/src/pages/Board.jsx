import { useState } from 'react';
import { Plus, Briefcase } from 'lucide-react';
import { STAGES } from '@shared/index.js';
import { useData } from '../lib/data.jsx';
import { Button, CompanyMark, Empty } from '../components/ui.jsx';
import { ApplicationSheet } from '../components/ApplicationSheet.jsx';

export default function Board() {
  const { applications, loaded } = useData();
  const [open, setOpen] = useState(null); // 'new' | application | null

  const byStage = Object.fromEntries(STAGES.map((s) => [s.id, []]));
  for (const app of applications) (byStage[app.stage] ??= []).push(app);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Your pipeline</h1>
          <p className="text-sm text-ink-soft">{applications.length} compan{applications.length === 1 ? 'y' : 'ies'} tracked this season.</p>
        </div>
        <Button onClick={() => setOpen('new')}>
          <Plus size={15} /> Add application
        </Button>
      </div>

      {loaded && applications.length === 0 ? (
        <Empty
          icon={Briefcase}
          title="No applications yet"
          hint="Add the first company you're applying to, and PlacementPal will track every round from here."
          action={<Button onClick={() => setOpen('new')}>Add your first application</Button>}
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((stage) => (
            <div key={stage.id} className="w-64 shrink-0">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="font-display text-sm font-semibold text-ink">{stage.label}</h2>
                <span className="text-xs text-ink-soft">{byStage[stage.id].length}</span>
              </div>
              <div className="ticket-edge space-y-2 rounded-b-lg border border-rule bg-sheet/60 p-2 min-h-24">
                {byStage[stage.id].map((app) => (
                  <button
                    key={app.id}
                    onClick={() => setOpen(app)}
                    className="flex w-full items-start gap-2.5 rounded border border-rule bg-sheet p-2.5 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow"
                  >
                    <CompanyMark name={app.company} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{app.company}</p>
                      <p className="truncate text-xs text-ink-soft">{app.role || '—'}</p>
                      {app.ctcText ? <p className="mt-0.5 text-xs text-ink-soft">{app.ctcText}</p> : null}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {open ? <ApplicationSheet application={open === 'new' ? null : open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
