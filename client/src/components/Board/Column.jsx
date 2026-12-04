import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { TaskCard } from '../TaskCard';
import { cn } from '../../utils/classNames';
import { useTaskStore } from '../../store/useTaskStore';

export const Column = ({ column, tasks, index }) => {
  const openCreateModal = useTaskStore((state) => state.openCreateModal);
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: 'column', column } });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${column.title} column`}
      className={cn(
        'relative flex min-h-[460px] w-[84vw] shrink-0 snap-start animate-floatIn flex-col rounded-[1.75rem] border bg-white/[0.025] p-2.5 backdrop-blur-xl transition duration-300 sm:w-[330px] xl:w-auto',
        isOver ? 'border-white/25 bg-white/[0.05]' : 'border-white/[0.07]',
      )}
      style={{
        animationDelay: `${index * 70}ms`,
        boxShadow: isOver ? `0 0 0 1px ${column.color}55, 0 30px 80px -30px ${column.color}66` : undefined,
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-6 -top-px h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${column.color}, transparent)` }}
      />
      <header className="flex items-center justify-between px-2.5 pb-3 pt-2">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: column.color, boxShadow: `0 0 14px ${column.color}` }} />
          <div>
            <h2 className="font-display text-2xl leading-none text-white">{column.title}</h2>
            <p className="mt-1 text-[11px] text-mist-500">{column.hint}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[11px] text-mist-300">{tasks.length}</span>
          <button className="btn-icon h-7 w-7" onClick={() => openCreateModal(column.id)} type="button" aria-label={`Add task to ${column.title}`}>
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {tasks.length ? (
        <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-1 flex-col gap-2.5">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        </SortableContext>
      ) : (
        <button
          className="group flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 text-center transition hover:border-white/25 hover:bg-white/[0.02]"
          onClick={() => openCreateModal(column.id)}
          type="button"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-mist-400 transition group-hover:scale-110 group-hover:text-white">
            <Plus className="h-4 w-4" />
          </span>
          <span className="mt-3 font-display text-xl italic text-mist-300">Drop or add a task</span>
        </button>
      )}
    </section>
  );
};
