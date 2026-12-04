import { CalendarDays, GripVertical, Loader2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PRIORITY_BY_ID, safeColor } from '../utils/constants';
import { cn } from '../utils/classNames';
import { getDueDateState } from '../utils/date';
import { useTaskStore } from '../store/useTaskStore';

export const AvatarStack = ({ assignees = [], size = 'h-6 w-6' }) => (
  <div className="flex -space-x-1.5">
    {assignees.slice(0, 3).map((assignee) => (
      <span
        key={assignee.id}
        className={cn('flex items-center justify-center rounded-full border-2 border-night-900 text-[10px] font-semibold text-white', size)}
        style={{ backgroundColor: safeColor(assignee.color) }}
        title={assignee.name}
      >
        {assignee.name.charAt(0).toUpperCase()}
      </span>
    ))}
    {assignees.length > 3 ? (
      <span className={cn('flex items-center justify-center rounded-full border-2 border-night-900 bg-night-700 text-[10px] font-semibold text-mist-300', size)}>
        +{assignees.length - 3}
      </span>
    ) : null}
  </div>
);

export const TaskCard = ({ task, overlay = false }) => {
  const openTask = useTaskStore((state) => state.openTask);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task },
    disabled: Boolean(task.optimistic) || overlay,
  });

  const priority = PRIORITY_BY_ID[task.priority] || PRIORITY_BY_ID.medium;
  const due = getDueDateState(task.dueDate, task.status);

  return (
    <article
      ref={overlay ? undefined : setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-night-800/70 shadow-card backdrop-blur-xl transition-[border-color,box-shadow,opacity,transform] duration-300',
        !overlay && 'hover:-translate-y-0.5 hover:border-white/20',
        isDragging && 'opacity-30',
        overlay && 'border-white/25 shadow-lift',
        task.optimistic && 'opacity-70',
        due.isOverdue && 'border-rose-400/25',
      )}
    >
      <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full" style={{ background: priority.color, boxShadow: `0 0 14px ${priority.color}` }} />
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(260px circle at 100% 0%, ${priority.color}14, transparent 60%)` }}
      />

      <div className="relative flex items-start gap-1 p-3.5 pl-4">
        <button
          className="min-w-0 flex-1 text-left disabled:cursor-progress"
          onClick={() => openTask(task.id)}
          disabled={task.optimistic}
          type="button"
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: priority.color }}>
              {priority.title}
            </span>
            {task.optimistic ? <Loader2 className="h-3 w-3 animate-spin text-mist-400" /> : null}
          </div>

          <h3 className="mt-1.5 line-clamp-2 break-words text-[15px] font-medium leading-snug text-mist-50">{task.title}</h3>

          {task.description ? (
            <p className="mt-1.5 line-clamp-2 break-words text-[13px] leading-5 text-mist-400">{task.description}</p>
          ) : null}

          {task.labels?.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {task.labels.slice(0, 3).map((label) => {
                const color = safeColor(label.color);
                return (
                  <span
                    key={label.id}
                    className="max-w-[9rem] truncate rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ backgroundColor: `${color}1f`, color }}
                  >
                    {label.name}
                  </span>
                );
              })}
              {task.labels.length > 3 ? <span className="text-[11px] text-mist-500">+{task.labels.length - 3}</span> : null}
            </div>
          ) : null}

          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
            <span className={cn('inline-flex items-center gap-1.5 text-xs', due.tone)}>
              <CalendarDays className="h-3.5 w-3.5" />
              {due.label}
            </span>
            {task.assignees?.length ? (
              <AvatarStack assignees={task.assignees} />
            ) : (
              <span className="text-[11px] text-mist-500">Unassigned</span>
            )}
          </div>
        </button>

        <button
          className="-mr-1 -mt-0.5 cursor-grab rounded-lg p-1 text-mist-500 opacity-60 transition hover:bg-white/[0.06] hover:text-white group-hover:opacity-100 active:cursor-grabbing"
          type="button"
          aria-label={`Drag “${task.title}”`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
};
