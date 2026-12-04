import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

export const useEscape = (active, onEscape) => {
  useEffect(() => {
    if (!active) return undefined;
    const handler = (event) => {
      if (event.key === 'Escape') onEscape();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [active, onEscape]);
};

export const ModalShell = ({ title, description, open, onClose, children, width = 'max-w-lg' }) => {
  const titleId = useId();
  const panelRef = useRef(null);
  useEscape(open, onClose);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previouslyFocused = document.activeElement;
    panelRef.current?.querySelector('input, textarea, select, button')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <button aria-label="Close dialog" className="absolute inset-0 bg-night-950/70 backdrop-blur-md" onClick={onClose} type="button" tabIndex={-1} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`glass-strong relative flex max-h-[92vh] w-full ${width} animate-floatIn flex-col overflow-hidden rounded-t-[2rem] shadow-lift sm:rounded-[2rem]`}
      >
        <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-dusk-violet/20 blur-[70px]" />
        <div className="relative flex items-start justify-between gap-4 px-6 pb-4 pt-6">
          <div>
            <h3 id={titleId} className="font-display text-4xl leading-none text-white">{title}</h3>
            {description ? <p className="mt-2 text-sm text-mist-400">{description}</p> : null}
          </div>
          <button className="btn-icon shrink-0" onClick={onClose} type="button" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="relative flex-1 overflow-y-auto px-6 pb-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
};
