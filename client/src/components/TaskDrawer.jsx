import { Clock3, MessageCircle, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { formatDateLabel, formatRelativeTime } from '../utils/date';
import { STATUS_COLUMNS } from '../utils/constants';

const SelectablePill = ({ item, selected, onClick }) => (
  <button
    className={`chip ${selected ? 'border-transparent text-white' : ''}`}
    style={selected ? { backgroundColor: item.color || '#4f7cff' } : undefined}
    onClick={onClick}
    type="button"
  >
    {item.name}
  </button>
);

const DetailSkeleton = () => (
  <div className="space-y-4 p-6">
    <div className="h-10 animate-pulse rounded-2xl bg-slate-100" />
    <div className="h-32 animate-pulse rounded-3xl bg-slate-100" />
    <div className="h-24 animate-pulse rounded-3xl bg-slate-100" />
  </div>
);

const CommentComposer = ({ taskId }) => {
  const createComment = useTaskStore((state) => state.createComment);
  const [content, setContent] = useState('');

  return (
    <form
      className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!content.trim()) return;
        createComment(taskId, content.trim());
        setContent('');
      }}
    >
      <textarea
        className="field-shell min-h-[96px] border-none bg-white"
        placeholder="Add context, updates, or a blocker..."
        value={content}
        onChange={(event) => setContent(event.target.value)}
      />
      <div className="mt-3 flex justify-end">
        <button className="btn-primary" type="submit">
          Post comment
        </button>
      </div>
    </form>
  );
};

const TaskDrawerContent = ({ detail }) => {
  const { task, comments, activity } = detail;
  const updateTask = useTaskStore((state) => state.updateTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const teamMembers = useTaskStore((state) => state.teamMembers);
  const labels = useTaskStore((state) => state.labels);
  const [form, setForm] = useState(task);

  useEffect(() => {
    setForm(task);
  }, [task]);

  const toggleSelection = (key, id) => {
    const nextIds = form[key].some((item) => item.id === id) ? form[key].filter((item) => item.id !== id).map((item) => item.id) : [...form[key].map((item) => item.id), id];
    updateTask(task.id, { [`${key === 'assignees' ? 'assigneeIds' : 'labelIds'}`]: nextIds });
  };

  return (
    <div className="space-y-6 p-6">
      <div className="rounded-[2rem] border border-slate-100 bg-white p-5 shadow-sm">
        <input
          className="w-full border-none bg-transparent font-display text-2xl font-semibold text-slate-900"
          value={form.title}
          onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          onBlur={() => form.title.trim() && form.title !== task.title && updateTask(task.id, { title: form.title })}
        />
        <textarea
          className="mt-4 min-h-[120px] w-full resize-none rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600"
          value={form.description || ''}
          placeholder="Task details, scope, and context..."
          onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
          onBlur={() => updateTask(task.id, { description: form.description })}
        />

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Status</p>
            <select className="field-shell" value={form.status} onChange={(event) => updateTask(task.id, { status: event.target.value })}>
              {STATUS_COLUMNS.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Priority</p>
            <select className="field-shell" value={form.priority} onChange={(event) => updateTask(task.id, { priority: event.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Due date</p>
            <input className="field-shell" type="date" value={form.dueDate || ''} onChange={(event) => updateTask(task.id, { dueDate: event.target.value || null })} />
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Assignees</p>
            <div className="flex flex-wrap gap-2">
              {teamMembers.map((member) => (
                <SelectablePill
                  key={member.id}
                  item={member}
                  selected={form.assignees?.some((assignee) => assignee.id === member.id)}
                  onClick={() => toggleSelection('assignees', member.id)}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Labels</p>
            <div className="flex flex-wrap gap-2">
              {labels.map((label) => (
                <SelectablePill
                  key={label.id}
                  item={label}
                  selected={form.labels?.some((item) => item.id === label.id)}
                  onClick={() => toggleSelection('labels', label.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
          <span>Due {task.dueDate ? formatDateLabel(task.dueDate) : 'not set'}</span>
          <button className="inline-flex items-center gap-2 text-rose-600 transition hover:text-rose-700" onClick={() => deleteTask(task.id)} type="button">
            <Trash2 className="h-4 w-4" />
            Delete task
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-slate-400" />
            <h3 className="font-display text-lg font-semibold text-slate-900">Comments</h3>
          </div>
          <CommentComposer taskId={task.id} />
          <div className="space-y-3">
            {comments.length ? (
              comments.map((comment) => (
                <article key={comment.id} className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
                  <p className="text-sm leading-6 text-slate-700">{comment.content}</p>
                  <p className="mt-3 text-xs text-slate-400">{formatRelativeTime(comment.createdAt)}</p>
                </article>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-400">
                No comments yet. Add context so the next teammate lands softly.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-slate-400" />
            <h3 className="font-display text-lg font-semibold text-slate-900">Activity</h3>
          </div>
          <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1 sm:max-h-[520px]">
            {activity.length ? (
              activity.map((entry) => (
                <article key={entry.id} className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
                  <p className="text-sm font-medium text-slate-700">{entry.action}</p>
                  <p className="mt-2 text-xs text-slate-400">{formatRelativeTime(entry.createdAt)}</p>
                </article>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-400">
                Activity appears here as tasks move, change, and gather discussion.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const TaskDrawer = () => {
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId);
  const detail = useTaskStore((state) => state.selectedTaskDetail);
  const loading = useTaskStore((state) => state.loading.taskDetail);
  const closeTask = useTaskStore((state) => state.closeTask);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-50 transition duration-300 ease-out ${selectedTaskId ? 'bg-slate-950/28 backdrop-blur-[2px]' : 'bg-transparent'}`}
    >
      <button
        aria-label="Close task drawer"
        className="absolute inset-0 hidden md:block"
        onClick={closeTask}
        type="button"
      />
      <div
        className={`pointer-events-auto absolute inset-x-0 bottom-0 top-16 w-full transform rounded-t-[2rem] bg-slate-100 shadow-2xl transition duration-300 ease-out md:inset-y-0 md:left-auto md:right-0 md:top-0 md:max-w-3xl md:rounded-none ${selectedTaskId ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-y-0 md:translate-x-full'}`}
      >
        <div className="flex h-full flex-col border-l border-white/70 bg-slate-100">
          <div className="flex items-center justify-between border-b border-white/70 bg-white/80 px-5 py-4 backdrop-blur sm:px-6 sm:py-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Task detail</p>
              <h2 className="mt-1 font-display text-lg font-semibold text-slate-900 sm:text-xl">Work item drawer</h2>
            </div>
            <button className="btn-secondary px-3 py-2" onClick={closeTask} type="button">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading || !detail ? <DetailSkeleton /> : <TaskDrawerContent detail={detail} />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskDrawer;
