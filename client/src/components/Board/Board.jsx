import { DndContext, DragOverlay, MouseSensor, TouchSensor, closestCorners, useSensor, useSensors } from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import { useMemo, useState } from 'react';
import { Column } from './Column';
import { TaskCard } from '../TaskCard';
import { STATUS_COLUMNS } from '../../utils/constants';
import { useTaskStore } from '../../store/useTaskStore';

const applyFilters = (tasks, filters) =>
  tasks.filter((task) => {
    const matchesSearch =
      !filters.search ||
      [task.title, task.description, ...(task.labels || []).map((label) => label.name)]
        .join(' ')
        .toLowerCase()
        .includes(filters.search.toLowerCase());
    const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
    const matchesAssignee =
      filters.assignee === 'all' || task.assignees?.some((assignee) => assignee.id === filters.assignee);
    const matchesLabel = filters.label === 'all' || task.labels?.some((label) => label.id === filters.label);

    return matchesSearch && matchesPriority && matchesAssignee && matchesLabel;
  });

export const Board = () => {
  const tasks = useTaskStore((state) => state.tasks);
  const filters = useTaskStore((state) => state.filters);
  const moveTask = useTaskStore((state) => state.moveTask);
  const openCreateModal = useTaskStore((state) => state.openCreateModal);
  const [activeTask, setActiveTask] = useState(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 140, tolerance: 6 } }),
  );

  const filteredTasks = useMemo(() => applyFilters(tasks, filters), [filters, tasks]);
  const groupedTasks = useMemo(
    () =>
      STATUS_COLUMNS.reduce((accumulator, column) => {
        accumulator[column.id] = filteredTasks.filter((task) => task.status === column.id);
        return accumulator;
      }, {}),
    [filteredTasks],
  );

  return (
    <DndContext
      collisionDetection={closestCorners}
      sensors={sensors}
      modifiers={[snapCenterToCursor]}
      onDragStart={({ active }) => setActiveTask(active.data.current?.task || null)}
      onDragEnd={({ active, over }) => {
        setActiveTask(null);
        if (!over) return;
        const nextStatus = over.data.current?.column?.id || over.data.current?.task?.status;
        if (!nextStatus) return;
        moveTask(active.id, nextStatus);
      }}
      onDragCancel={() => setActiveTask(null)}
    >
      <section className="space-y-4">
        {filteredTasks.length === 0 ? (
          <div className="card-shell flex min-h-[360px] flex-col items-center justify-center px-6 text-center sm:min-h-[420px]">
            <p className="font-display text-2xl font-semibold text-slate-900 sm:text-3xl">No tasks</p>
            <p className="mt-2 text-sm text-slate-500">Create one to start.</p>
            <button className="btn-primary mt-6" onClick={() => openCreateModal()} type="button">
              New task
            </button>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 [scrollbar-width:none] sm:pb-5">
            {STATUS_COLUMNS.map((column) => (
              <Column key={column.id} column={column} tasks={groupedTasks[column.id] || []} />
            ))}
          </div>
        )}
      </section>

      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
        {activeTask ? (
          <div className="w-[300px] rotate-2 opacity-95 sm:w-[340px]">
            <TaskCard task={activeTask} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
