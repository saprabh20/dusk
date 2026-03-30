import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { TaskCard } from '../TaskCard';
import { cn } from '../../utils/classNames';
import { useTaskStore } from '../../store/useTaskStore';

export const Column = ({ column, tasks }) => {
  const openCreateModal = useTaskStore((state) => state.openCreateModal);
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'column',
      column,
    },
  });

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'relative flex min-h-[420px] w-[86vw] shrink-0 snap-start flex-col rounded-[2rem] border border-white/60 bg-white/70 p-3.5 shadow-card backdrop-blur transition duration-300 ease-out sm:min-h-[520px] sm:w-[340px] sm:p-4',
        isOver && 'scale-[1.01] border-accent-200 shadow-[0_0_0_2px_rgba(219,232,255,1)]',
      )}
    >
      <div className="sticky top-0 z-10 mb-4 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={cn('h-2.5 w-2.5 rounded-full', column.tone)} />
            <h2 className="font-display text-lg font-semibold text-slate-900">{column.title}</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">{tasks.length}</span>
        </div>
      </div>

      {tasks.length ? (
        <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-1 flex-col gap-3">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        </SortableContext>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50/85 px-6 text-center">
          <button
            className="rounded-2xl bg-white p-3 shadow-sm transition hover:bg-slate-50"
            onClick={() => openCreateModal(column.id)}
            type="button"
          >
            <Plus className="h-5 w-5 text-slate-400" />
          </button>
          <p className="mt-4 text-sm font-semibold text-slate-700">Empty</p>
        </div>
      )}
    </section>
  );
};
