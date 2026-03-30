import { useEffect, useState } from 'react';
import { ModalShell } from './ui/ModalShell';
import { useTaskStore } from '../store/useTaskStore';

const isPastDate = (value) => {
  if (!value) return false;
  const selected = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return selected < today;
};

const createInitialForm = (status = 'todo') => ({
  title: '',
  description: '',
  status,
  priority: 'medium',
  dueDate: '',
  assigneeIds: [],
  labelIds: [],
});

const TaskForm = ({ title, description, members, labels, initialStatus, open, onSubmit }) => {
  const [form, setForm] = useState(createInitialForm(initialStatus));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setForm(createInitialForm(initialStatus));
      setErrors({});
    }
  }, [initialStatus, open]);

  const toggleSelection = (key, value) =>
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value],
    }));

  const handleSubmit = (event) => {
    event.preventDefault();

    const nextErrors = {};
    const trimmedTitle = form.title.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Title is required.';
    }

    if (form.dueDate && isPastDate(form.dueDate)) {
      nextErrors.dueDate = 'Choose today or a future date.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    onSubmit({
      ...form,
      title: trimmedTitle,
      status: form.status || initialStatus || 'todo',
      priority: form.priority || 'medium',
      dueDate: form.dueDate || null,
    });
  };

  return (
    <form className="space-y-4 pb-2" onSubmit={handleSubmit}>
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">Title</label>
        <input
          className="field-shell"
          value={form.title}
          onChange={(event) => {
            setForm({ ...form, title: event.target.value });
            if (errors.title) {
              setErrors((current) => ({ ...current, title: '' }));
            }
          }}
        />
        {errors.title ? <p className="mt-2 text-sm text-rose-600">{errors.title}</p> : null}
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">Description</label>
        <textarea className="field-shell min-h-[110px]" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Status</label>
          <select className="field-shell" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Priority</label>
          <select className="field-shell" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
            <option value="">Select priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Due date</label>
          <input
            className="field-shell"
            type="date"
            value={form.dueDate}
            onChange={(event) => {
              setForm({ ...form, dueDate: event.target.value });
              if (errors.dueDate) {
                setErrors((current) => ({ ...current, dueDate: '' }));
              }
            }}
          />
          {errors.dueDate ? <p className="mt-2 text-sm text-rose-600">{errors.dueDate}</p> : null}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">Assignees</label>
        <div className="flex flex-wrap gap-2">
          {members.length ? (
            members.map((member) => (
              <button
                key={member.id}
                className={`chip ${form.assigneeIds.includes(member.id) ? 'border-transparent text-white' : ''}`}
                style={form.assigneeIds.includes(member.id) ? { backgroundColor: member.color } : undefined}
                onClick={() => toggleSelection('assigneeIds', member.id)}
                type="button"
              >
                {member.name}
              </button>
            ))
          ) : (
            <p className="text-sm text-slate-400">Add team members to assign ownership.</p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">Labels</label>
        <div className="flex flex-wrap gap-2">
          {labels.length ? (
            labels.map((label) => (
              <button
                key={label.id}
                className="chip"
                style={form.labelIds.includes(label.id) ? { backgroundColor: `${label.color}`, color: 'white', borderColor: 'transparent' } : undefined}
                onClick={() => toggleSelection('labelIds', label.id)}
                type="button"
              >
                {label.name}
              </button>
            ))
          ) : (
            <p className="text-sm text-slate-400">Create labels to add sharper organization.</p>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button className="btn-primary" type="submit">
          {title}
        </button>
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
    <ModalShell open={open} onClose={close} title="Create task" description="Capture the work, set ownership, and keep momentum high.">
      <TaskForm
        title="Create task"
        description="Add the essentials for a new task."
        members={members}
        labels={labels}
        initialStatus={createTaskStatus}
        open={open}
        onSubmit={(form) => createTask(form)}
      />
    </ModalShell>
  );
};
