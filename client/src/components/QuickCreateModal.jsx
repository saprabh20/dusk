import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FALLBACK_MEMBER_COLORS } from '../utils/constants';
import { ModalShell } from './ui/ModalShell';
import { useTaskStore } from '../store/useTaskStore';

export const QuickCreateModal = ({ type }) => {
  const isMember = type === 'member';
  const open = useTaskStore((state) => (isMember ? state.isMemberModalOpen : state.isLabelModalOpen));
  const close = useTaskStore((state) => (isMember ? state.closeMemberModal : state.closeLabelModal));
  const submit = useTaskStore((state) => (isMember ? state.createMember : state.createLabel));
  const items = useTaskStore((state) => (isMember ? state.teamMembers : state.labels));
  const remove = useTaskStore((state) => (isMember ? state.deleteMember : state.deleteLabel));
  const [form, setForm] = useState({
    name: '',
    color: FALLBACK_MEMBER_COLORS[0],
  });

  return (
    <ModalShell
      open={open}
      onClose={close}
      title={isMember ? 'Add team member' : 'Create label'}
      description={isMember ? 'Lightweight roster management for task ownership.' : 'Create a reusable color-coded label for sharper board organization.'}
    >
      <div className="space-y-5">
        <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1 sm:max-h-[320px]">
          {items.length ? (
            items.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="truncate text-sm font-medium text-slate-700">{item.name}</span>
                </div>
                <button
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  onClick={() => remove(item.id)}
                  type="button"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-400">
              No {isMember ? 'members' : 'labels'} yet.
            </div>
          )}
        </div>

        <form
          className="space-y-4 border-t border-slate-100 pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit(form);
            setForm({ name: '', color: FALLBACK_MEMBER_COLORS[0] });
          }}
        >
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Name</label>
            <input className="field-shell" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Color</label>
            <div className="flex flex-wrap gap-2">
              {FALLBACK_MEMBER_COLORS.map((color) => (
                <button
                  key={color}
                  className={`h-10 w-10 rounded-full border-4 ${form.color === color ? 'border-slate-900' : 'border-transparent'}`}
                  onClick={() => setForm({ ...form, color })}
                  style={{ backgroundColor: color }}
                  type="button"
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button className="btn-primary" type="submit">
              {isMember ? 'Add member' : 'Add label'}
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
};
