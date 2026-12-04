import { Clock3, Loader2, MessageCircle, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { cn } from '../utils/classNames';
import { LIMITS, PRIORITIES, STATUS_COLUMNS } from '../utils/constants';
import { formatRelativeTime, getDueDateState } from '../utils/date';
import { useEscape } from './ui/ModalShell';
import { SelectablePill } from './ui/Pill';

const DetailSkeleton = () => (
  <div className="space-y-4 p-6">
    <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-white/[0.05]" />
    <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" />
    <div className="h-24 animate-pulse rounded-2xl bg-white/[0.04]" />
  </div>
);

const Section = ({ icon: Icon, title, children, count }) => (
  <section className="space-y-3">
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-mist-500" />
      <h3 className="font-display text-2xl text-white">{title}</h3>
      {count ? <span className="font-mono text-[11px] text-mist-500">{count}</span> : null}
    </div>
    {children}
  </section>
);

const ChoiceRow = ({ options, value, onChange, label }) => (
  <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
    {options.map((option) => {
      const selected = option.id === value;
      return (
        <button
          key={option.id}
          role="radio"
          aria-checked={selected}
          onClick={() => !selected && onChange(option.id)}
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

const CommentComposer = ({ taskId }) => {
  const createComment = useTaskStore((state) => state.createComment);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const trimmed = content.trim();
    if (!trimmed || sending) return;
    setSending(true);
    const ok = await createComment(taskId, trimmed);
    setSending(false);
    if (ok) setContent('');
  };

  return (
    <form
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2 transition focus-within:border-dusk-violet/50"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <label htmlFor="comment" className="sr-only">Add a comment</label>
      <textarea
        id="comment"
        className="min-h-[72px] w-full resize-none bg-transparent px-2.5 py-2 text-sm text-mist-50 placeholder:text-mist-500"
        placeholder="Add an update, a question or a blocker…  (⌘/Ctrl + Enter to send)"
        maxLength={LIMITS.comment}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            send();
          }
        }}
      />
      <div className="flex items-center justify-between px-2 pb-1">
        <span className="font-mono text-[10px] text-mist-500">{content.length}/{LIMITS.comment}</span>
        <button className="btn-primary px-4 py-1.5 text-xs" disabled={!content.trim() || sending} type="submit">
          {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          Post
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
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const editing = useRef({ title: false, description: false });

  // Pull in server values, but never overwrite text the user is in the middle of typing.
  useEffect(() => {
    if (!editing.current.title) setTitle(task.title);
    if (!editing.current.description) setDescription(task.description || '');
  }, [task.title, task.description]);

  useEffect(() => setConfirmDelete(false), [task.id]);

  const saveTitle = () => {
    editing.current.title = false;
    const next = title.trim();
    if (!next) setTitle(task.title);
    else if (next !== task.title) updateTask(task.id, { title: next });
  };

  const saveDescription = () => {
    editing.current.description = false;
    if (description.trim() !== (task.description || '').trim()) updateTask(task.id, { description: description.trim() });
  };

  const toggle = (key, id) => {
    const current = (key === 'assigneeIds' ? task.assignees : task.labels).map((item) => item.id);
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    updateTask(task.id, { [key]: next });
  };

  const due = getDueDateState(task.dueDate, task.status);
  const column = STATUS_COLUMNS.find((item) => item.id === task.status);

  return (
    <div className="space-y-8 p-6 sm:p-8">
      <div>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: column?.color, boxShadow: `0 0 12px ${column?.color}` }} />
          <span className="eyebrow">{column?.title}</span>
          <span className={cn('ml-auto text-xs', due.tone)}>{task.dueDate ? `Due ${due.label}` : ''}</span>
        </div>
        <label htmlFor="drawer-title" className="sr-only">Title</label>
        <textarea
          id="drawer-title"
          rows={1}
          className="mt-3 w-full resize-none overflow-hidden bg-transparent font-display text-4xl leading-tight text-white [field-sizing:content] placeholder:text-mist-500 sm:text-5xl"
          maxLength={LIMITS.title}
          value={title}
          onFocus={() => (editing.current.title = true)}
          onChange={(event) => setTitle(event.target.value.replace(/\n/g, ' '))}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          onBlur={saveTitle}
        />
        <label htmlFor="drawer-description" className="sr-only">Notes</label>
        <textarea
          id="drawer-description"
          className="field mt-4 min-h-[120px] resize-y leading-6"
          value={description}
          maxLength={LIMITS.description}
          placeholder="Add notes, scope and context…"
          onFocus={() => (editing.current.description = true)}
          onChange={(event) => setDescription(event.target.value)}
          onBlur={saveDescription}
        />
      </div>

      <div className="grid gap-6 rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div>
          <span className="label">Column</span>
          <ChoiceRow label="Column" options={STATUS_COLUMNS} value={task.status} onChange={(status) => updateTask(task.id, { status })} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <span className="label">Priority</span>
            <ChoiceRow label="Priority" options={PRIORITIES} value={task.priority} onChange={(priority) => updateTask(task.id, { priority })} />
          </div>
          <div>
            <label htmlFor="drawer-due" className="label">Due date</label>
            <input
              id="drawer-due"
              className="field"
              type="date"
              value={task.dueDate || ''}
              onChange={(event) => updateTask(task.id, { dueDate: event.target.value || null })}
            />
          </div>
        </div>
        <div>
          <span className="label">Assignees</span>
          <div className="flex flex-wrap gap-1.5">
            {teamMembers.length ? (
              teamMembers.map((member) => (
                <SelectablePill
                  key={member.id}
                  item={member}
                  selected={task.assignees?.some((assignee) => assignee.id === member.id)}
                  onClick={() => toggle('assigneeIds', member.id)}
                />
              ))
            ) : (
              <p className="text-sm text-mist-500">No team members yet.</p>
            )}
          </div>
        </div>
        <div>
          <span className="label">Labels</span>
          <div className="flex flex-wrap gap-1.5">
            {labels.length ? (
              labels.map((label) => (
                <SelectablePill
                  key={label.id}
                  item={label}
                  selected={task.labels?.some((item) => item.id === label.id)}
                  onClick={() => toggle('labelIds', label.id)}
                />
              ))
            ) : (
              <p className="text-sm text-mist-500">No labels yet.</p>
            )}
          </div>
        </div>
      </div>

      <Section icon={MessageCircle} title="Comments" count={comments.length}>
        <div className="space-y-2.5">
          {comments.map((comment) => (
            <article key={comment.id} className={cn('rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4', comment.optimistic && 'opacity-60')}>
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-mist-100">{comment.content}</p>
              <p className="mt-2 font-mono text-[10px] text-mist-500">{comment.optimistic ? 'sending…' : formatRelativeTime(comment.createdAt)}</p>
            </article>
          ))}
        </div>
        <CommentComposer taskId={task.id} />
      </Section>

      <Section icon={Clock3} title="Activity">
        {activity.length ? (
          <ol className="relative ml-1.5 space-y-4 border-l border-white/[0.08] pl-5">
            {activity.map((entry) => (
              <li key={entry.id} className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-dusk-coral to-dusk-violet" />
                <p className="break-words text-sm text-mist-200">{entry.action}</p>
                <p className="mt-0.5 font-mono text-[10px] text-mist-500">{formatRelativeTime(entry.createdAt)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-mist-500">Changes to this task will appear here.</p>
        )}
      </Section>

      <div className="flex items-center justify-between rounded-2xl border border-rose-400/10 bg-rose-500/[0.04] px-4 py-3">
        <p className="text-sm text-mist-400">{confirmDelete ? 'Delete this task for good?' : `Created ${formatRelativeTime(task.createdAt)}`}</p>
        {confirmDelete ? (
          <div className="flex gap-2">
            <button className="rounded-full px-3 py-1.5 text-sm text-mist-300 hover:bg-white/10" onClick={() => setConfirmDelete(false)} type="button">
              Cancel
            </button>
            <button className="rounded-full bg-rose-500/80 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-rose-500" onClick={() => deleteTask(task.id)} type="button">
              Delete
            </button>
          </div>
        ) : (
          <button className="inline-flex items-center gap-2 text-sm text-rose-300 transition hover:text-rose-200" onClick={() => setConfirmDelete(true)} type="button">
            <Trash2 className="h-4 w-4" /> Delete task
          </button>
        )}
      </div>
    </div>
  );
};

const TaskDrawer = () => {
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId);
  const detail = useTaskStore((state) => state.selectedTaskDetail);
  const loading = useTaskStore((state) => state.loading.taskDetail);
  const closeTask = useTaskStore((state) => state.closeTask);
  const open = Boolean(selectedTaskId);

  useEscape(open, closeTask);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className={cn('fixed inset-0 z-50', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
      <button
        aria-label="Close task"
        tabIndex={-1}
        className={cn('absolute inset-0 bg-night-950/60 backdrop-blur-sm transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')}
        onClick={closeTask}
        type="button"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Task details"
        className={cn(
          'glass-strong absolute inset-x-0 bottom-0 top-10 flex flex-col overflow-hidden rounded-t-[2rem] shadow-lift transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:inset-y-3 md:left-auto md:right-3 md:top-3 md:w-[min(760px,calc(100vw-1.5rem))] md:rounded-[2rem]',
          open ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-x-[110%] md:translate-y-0',
        )}
      >
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-dusk-rose/15 blur-[90px]" />
        <div className="relative flex items-center justify-between border-b border-white/[0.06] px-6 py-4 sm:px-8">
          <p className="eyebrow">Task detail</p>
          <button className="btn-icon" onClick={closeTask} type="button" aria-label="Close task">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="relative flex-1 overflow-y-auto">
          {open ? loading || !detail ? <DetailSkeleton /> : <TaskDrawerContent detail={detail} /> : null}
        </div>
      </aside>
    </div>
  );
};

export default TaskDrawer;
