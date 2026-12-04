import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useSensor, useSensors } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Column } from './Column';
import { TaskCard } from '../TaskCard';
import { STATUS_COLUMNS } from '../../utils/constants';
import { useTaskStore } from '../../store/useTaskStore';

const applyFilters = (tasks, filters) => {
  const query = filters.search.trim().toLowerCase();
  return tasks.filter((task) => {
    const matchesSearch =
      !query ||
      [task.title, task.description, ...(task.labels || []).map((label) => label.name)].join(' ').toLowerCase().includes(query);
    const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
    const matchesAssignee = filters.assignee === 'all' || task.assignees?.some((assignee) => assignee.id === filters.assignee);
    const matchesLabel = filters.label === 'all' || task.labels?.some((label) => label.id === filters.label);
    return matchesSearch && matchesPriority && matchesAssignee && matchesLabel;
  });
};

// Drop onto whatever column (or card) is under the pointer. `closestCorners` picked a nearby card in the
// *same* column when the target column was tall or empty, so the drop silently did nothing.
// Keyboard drags have no pointer, so they fall back to rectangle overlap.
const collisionDetection = (args) => {
  const underPointer = pointerWithin(args);
  return underPointer.length ? underPointer : rectIntersection(args);
};

const EmptyBoard = ({ onCreate }) => (
  <div className="glass relative overflow-hidden rounded-[2rem] px-6 py-20 text-center">
    <div className="absolute left-1/2 top-0 h-56 w-[30rem] -translate-x-1/2 rounded-full bg-dusk-violet/20 blur-[90px]" />
    <p className="eyebrow relative">An empty canvas</p>
    <h2 className="relative mt-3 font-display text-5xl text-white sm:text-6xl">
      Every board starts with <span className="italic text-dusk">one card.</span>
    </h2>
    <p className="relative mx-auto mt-4 max-w-md text-mist-400">Add your first task, then drag it across the columns as the work moves.</p>
    <button className="btn-primary relative mt-8 px-7 py-3" onClick={onCreate} type="button">
      <Plus className="h-4 w-4" /> Create the first task
    </button>
  </div>
);

export const Board = () => {
  const tasks = useTaskStore((state) => state.tasks);
  const filters = useTaskStore((state) => state.filters);
  const moveTask = useTaskStore((state) => state.moveTask);
  const openCreateModal = useTaskStore((state) => state.openCreateModal);
  const clearFilters = useTaskStore((state) => state.clearFilters);
  const [activeTask, setActiveTask] = useState(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const filteredTasks = useMemo(() => applyFilters(tasks, filters), [filters, tasks]);
  const groupedTasks = useMemo(
    () => Object.fromEntries(STATUS_COLUMNS.map((column) => [column.id, filteredTasks.filter((task) => task.status === column.id)])),
    [filteredTasks],
  );

  if (!tasks.length) return <EmptyBoard onCreate={() => openCreateModal()} />;

  return (
    <DndContext
      collisionDetection={collisionDetection}
      sensors={sensors}
      onDragStart={({ active }) => setActiveTask(active.data.current?.task || null)}
      onDragEnd={({ active, over }) => {
        setActiveTask(null);
        if (!over) return;
        const nextStatus = over.data.current?.column?.id || over.data.current?.task?.status;
        if (nextStatus) moveTask(active.id, nextStatus);
      }}
      onDragCancel={() => setActiveTask(null)}
    >
      {filteredTasks.length === 0 ? (
        <div className="glass flex flex-col items-center rounded-[2rem] px-6 py-16 text-center">
          <SearchX className="h-8 w-8 text-mist-400" />
          <h2 className="mt-4 font-display text-4xl text-white">Nothing matches</h2>
          <p className="mt-2 text-sm text-mist-400">Try a different search or loosen the filters.</p>
          <button className="btn-ghost mt-6" onClick={clearFilters} type="button">Clear filters</button>
        </div>
      ) : (
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-6 sm:mx-0 sm:px-0 xl:grid xl:grid-cols-4 xl:overflow-visible">
          {STATUS_COLUMNS.map((column, index) => (
            <Column key={column.id} column={column} index={index} tasks={groupedTasks[column.id] || []} />
          ))}
        </div>
      )}

      <DragOverlay dropAnimation={{ duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
        {activeTask ? (
          <div className="w-[300px] rotate-[2.5deg] scale-[1.03] sm:w-[330px]">
            <TaskCard task={activeTask} overlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
