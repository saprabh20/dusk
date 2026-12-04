import { useEffect, useState } from 'react';
import { ModalShell } from './ui/ModalShell';
import { SelectablePill } from './ui/Pill';
import { useTaskStore } from '../store/useTaskStore';
import { LIMITS, PRIORITIES, STATUS_COLUMNS } from '../utils/constants';
import { todayKey } from '../utils/date';

const createInitialForm = (status = 'todo') => ({
  title: '',
  description: '',
  status,
  priority: 'medium',
  dueDate: '',
  assigneeIds: [],
  labelIds: [],
});

const Segmented = ({ options, value, onChange, name }) => (
  <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-1.5">
    {options.map((option) => {
      const selected = option.id === value;
      return (
        <button
          key={option.id}
          role="radio"
          aria-checked={selected}
          onClick={() => onChange(option.id)}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition"
          style={
            selected
              ? { borderColor: `${option.color}90`, background: `${option.color}22`, color: '#fff' }
              : { borderColor: 'rgba(255,255,255,0.09)', color: '#9a93b2' }
          }
          type="button"
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: option.color }} />
          {option.title}
        </button>
      );
    })}
  </div>
);

const TaskForm = ({ members, labels, initialStatus, open, onSubmit }) => {
  const [form, setForm] = useState(createInitialForm(initialStatus));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setForm(createInitialForm(initialStatus));
      setErrors({});
    }
  }, [initialStatus, open]);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: '' }));
  };

  const toggle = (key, id) =>
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(id) ? current[key].filter((item) => item !== id) : [...current[key], id],
    }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const title = form.title.trim();

    if (!title) nextErrors.title = 'Give the task a title.';
    // Compare YYYY-MM-DD strings so "today" is never mistaken for yesterday in western time zones.
    if (form.dueDate && form.dueDate < todayKey()) nextErrors.dueDate = 'Choose today or a future date.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    onSubmit({ ...form, title, description: form.description.trim(), dueDate: form.dueDate || null });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="task-title" className="label">Title</label>
        <input
          id="task-title"
          className="field py-3 text-base"
          placeholder="What needs doing?"
          maxLength={LIMITS.title}
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          aria-invalid={Boolean(errors.title)}
        />
        {errors.title ? <p className="mt-2 text-sm text-rose-300">{errors.title}</p> : null}
      </div>

      <div>
        <label htmlFor="task-description" className="label">Notes</label>
        <textarea
          id="task-description"
          className="field min-h-[96px] resize-y"
          placeholder="Context, links, acceptance criteria…"
          maxLength={LIMITS.description}
          value={form.description}
          onChange={(event) => update('description', event.target.value)}
        />
      </div>

      <div>
        <span className="label">Column</span>
        <Segmented name="Column" options={STATUS_COLUMNS} value={form.status} onChange={(value) => update('status', value)} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="label">Priority</span>
          <Segmented name="Priority" options={PRIORITIES} value={form.priority} onChange={(value) => update('priority', value)} />
        </div>
        <div>
          <label htmlFor="task-due" className="label">Due date</label>
          <input
            id="task-due"
            className="field"
            type="date"
            min={todayKey()}
            value={form.dueDate}
            onChange={(event) => update('dueDate', event.target.value)}
            aria-invalid={Boolean(errors.dueDate)}
          />
          {errors.dueDate ? <p className="mt-2 text-sm text-rose-300">{errors.dueDate}</p> : null}
        </div>
      </div>

      <div>
        <span className="label">Assignees</span>
        <div className="flex flex-wrap gap-1.5">
          {members.length ? (
            members.map((member) => (
              <SelectablePill key={member.id} item={member} selected={form.assigneeIds.includes(member.id)} onClick={() => toggle('assigneeIds', member.id)} />
            ))
          ) : (
            <p className="text-sm text-mist-500">Add team members to assign ownership.</p>
          )}
        </div>
      </div>

      <div>
        <span className="label">Labels</span>
        <div className="flex flex-wrap gap-1.5">
          {labels.length ? (
            labels.map((label) => (
              <SelectablePill key={label.id} item={label} selected={form.labelIds.includes(label.id)} onClick={() => toggle('labelIds', label.id)} />
            ))
          ) : (
            <p className="text-sm text-mist-500">Create labels to colour-code your work.</p>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button className="btn-primary px-7 py-3" type="submit">Create task</button>
      </div>
    </form>
  );
};

export const CreateTaskModal = () => {
  const open = useTaskStore((state) => state.isCreateModalOpen);
  const close = useTaskStore((state) => state.closeCreateModal);
  const createTask = useTaskStore((state) => state.createTask);
  const createTaskStatus = useTaskStore((state) => state.createTaskStatus);
  const members = useTaskStore((state) => state.teamMembers);
  const labels = useTaskStore((state) => state.labels);

  return (
    <ModalShell open={open} onClose={close} title="New task" description="Capture the work, give it an owner, set it in motion." width="max-w-xl">
      <TaskForm members={members} labels={labels} initialStatus={createTaskStatus} open={open} onSubmit={createTask} />
    </ModalShell>
  );
};
