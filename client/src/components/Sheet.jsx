import { useEffect } from 'react';
import { X } from 'lucide-react';

/** A right-side slide-over panel used for create/edit forms. Closes on Escape or backdrop click. */
export function Sheet({ title, onClose, children, wide = false }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={onClose}>
      <div
        className={`sheet-enter h-dvh w-full ${wide ? 'max-w-xl' : 'max-w-md'} overflow-y-auto border-l border-rule bg-sheet p-5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-ink-soft hover:bg-rule/40 hover:text-ink">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
