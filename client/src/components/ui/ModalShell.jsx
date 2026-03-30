import { X } from 'lucide-react';

export const ModalShell = ({ title, description, open, onClose, children }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/55 px-3 py-3 backdrop-blur-sm sm:flex sm:items-center sm:justify-center sm:px-4 sm:py-8">
      <div className="card-shell flex h-full w-full max-w-lg flex-col overflow-hidden sm:h-auto sm:max-h-[90vh]">
        <div className="flex items-start justify-between border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <h3 className="font-display text-xl font-semibold text-slate-900">{title}</h3>
            {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
          </div>
          <button className="btn-secondary px-3 py-2" onClick={onClose} type="button">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
      </div>
    </div>
  );
};
