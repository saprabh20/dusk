import { CalendarDays, GripVertical } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PRIORITY_STYLES } from '../utils/constants';
import { cn } from '../utils/classNames';
import { formatDateLabel, getDueDateState } from '../utils/date';
import { useTaskStore } from '../store/useTaskStore';

const AvatarStack = ({ assignees = [] }) => (
  <div className="flex -space-x-2">
    {assignees.slice(0, 3).map((assignee) => (
      <div
        key={assignee.id}
        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white"
        style={{ backgroundColor: assignee.color }}
        title={assignee.name}
      >
        {assignee.name.charAt(0).toUpperCase()}
      </div>
    ))}
    {assignees.length > 3 ? (
      <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-bold text-slate-600">
        +{assignees.length - 3}
      </div>
    ) : null}
  </div>
);

export const TaskCard = ({ task }) => {
  const openTask = useTaskStore((state) => state.openTask);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: {
      type: 'task',
      task,
    },
  });

  const dueState = getDueDateState(task.dueDate);

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        'card-shell w-full overflow-hidden p-4 transition-[transform,box-shadow,border-color,background-color] duration-300 ease-out hover:-translate-y-1 hover:border-accent-100 hover:shadow-soft sm:p-5',
        isDragging && 'scale-[1.01] rotate-[1deg] opacity-75 shadow-soft',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn('inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1', PRIORITY_STYLES[task.priority])}>
          {task.priority}
        </span>
        <button
          className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing"
          type="button"
          aria-label="Drag task"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      <button className="mt-3 block w-full text-left" onClick={() => openTask(task.id)} type="button">
        <h3 className="line-clamp-2 break-words text-sm font-semibold text-slate-900 sm:text-[15px]">{task.title}</h3>

        {task.description ? <p className="mt-3 line-clamp-3 break-words text-sm leading-6 text-slate-500">{task.description}</p> : null}

        {task.labels?.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {task.labels.slice(0, 3).map((label) => (
              <span
                key={label.id}
                className="max-w-full truncate rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: `${label.color}18`, color: label.color }}
              >
                {label.name}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          <div className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1', dueState.tone)}>
            <CalendarDays className="h-3.5 w-3.5" />
            <span>{task.dueDate ? formatDateLabel(task.dueDate) : 'No due date'}</span>
          </div>
          {task.assignees?.length ? <AvatarStack assignees={task.assignees} /> : <span className="text-slate-400">Unassigned</span>}
        </div>
      </button>
    </div>
  );
};
