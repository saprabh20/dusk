import { Check, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { LIMITS, SWATCHES, safeColor } from '../utils/constants';
import { ModalShell } from './ui/ModalShell';
import { useTaskStore } from '../store/useTaskStore';

export const QuickCreateModal = ({ type }) => {
  const isMember = type === 'member';
  const open = useTaskStore((state) => (isMember ? state.isMemberModalOpen : state.isLabelModalOpen));
  const close = useTaskStore((state) => (isMember ? state.closeMemberModal : state.closeLabelModal));
  const submit = useTaskStore((state) => (isMember ? state.createMember : state.createLabel));
  const items = useTaskStore((state) => (isMember ? state.teamMembers : state.labels));
  const remove = useTaskStore((state) => (isMember ? state.deleteMember : state.deleteLabel));
  const [form, setForm] = useState({ name: '', color: SWATCHES[0] });
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const noun = isMember ? 'member' : 'label';

  const handleSubmit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name || saving) return;
    if (items.some((item) => item.name.toLowerCase() === name.toLowerCase())) return;
    setSaving(true);
    const ok = await submit({ name, color: form.color });
    setSaving(false);
    if (ok) setForm((current) => ({ ...current, name: '' }));
  };

  const duplicate = form.name.trim() && items.some((item) => item.name.toLowerCase() === form.name.trim().toLowerCase());

  return (
    <ModalShell
      open={open}
      onClose={() => {
        setConfirmId(null);
        close();
      }}
      title={isMember ? 'Team' : 'Labels'}
      description={isMember ? 'The people you can assign work to.' : 'Colour-coded tags to organise the board.'}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor={`${type}-name`} className="label">{isMember ? 'Name' : 'Label'}</label>
          <div className="flex gap-2">
            <input
              id={`${type}-name`}
              className="field"
              placeholder={isMember ? 'e.g. Ada Lovelace' : 'e.g. Design'}
              maxLength={LIMITS.name}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <button className="btn-primary shrink-0 rounded-xl" disabled={!form.name.trim() || saving || duplicate} type="submit">
              Add
            </button>
          </div>
          {duplicate ? <p className="mt-2 text-xs text-amber-200">A {noun} with that name already exists.</p> : null}
        </div>
        <div>
          <span className="label">Colour</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
            {SWATCHES.map((color) => (
              <button
                key={color}
                role="radio"
                aria-checked={form.color === color}
                aria-label={color}
                className="flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-110"
                style={{ backgroundColor: color, boxShadow: form.color === color ? `0 0 0 2px #0b0914, 0 0 0 4px ${color}` : undefined }}
                onClick={() => setForm({ ...form, color })}
                type="button"
              >
                {form.color === color ? <Check className="h-4 w-4 text-night-950" /> : null}
              </button>
            ))}
          </div>
        </div>
      </form>

      <div className="mt-6 border-t border-white/[0.07] pt-5">
        <p className="label">{items.length ? `${items.length} ${noun}${items.length === 1 ? '' : 's'}` : `No ${noun}s yet`}</p>
        <ul className="max-h-[280px] space-y-1.5 overflow-y-auto pr-1">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: safeColor(item.color), boxShadow: `0 0 10px ${safeColor(item.color)}` }} />
                <span className="truncate text-sm text-mist-100">{item.name}</span>
              </div>
              {confirmId === item.id ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button className="rounded-lg px-2.5 py-1.5 text-xs text-mist-300 hover:bg-white/10" onClick={() => setConfirmId(null)} type="button">
                    Keep
                  </button>
                  <button
                    className="rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/30"
                    onClick={() => {
                      setConfirmId(null);
                      remove(item.id);
                    }}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <button
                  className="rounded-lg p-1.5 text-mist-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                  onClick={() => setConfirmId(item.id)}
                  type="button"
                  aria-label={`Delete ${item.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </ModalShell>
  );
};
