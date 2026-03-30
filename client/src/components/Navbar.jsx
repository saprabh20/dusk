import { BarChart3, Plus, Tags, Users } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';

export const Navbar = () => {
  const analytics = useTaskStore((state) => state.analytics);
  const openCreateModal = useTaskStore((state) => state.openCreateModal);
  const openMemberModal = useTaskStore((state) => state.openMemberModal);
  const openLabelModal = useTaskStore((state) => state.openLabelModal);

  const stats = [
    { label: 'Tasks', value: analytics?.totalTasks ?? 0 },
    { label: 'Done', value: analytics?.completedTasks ?? 0 },
    { label: 'Overdue', value: analytics?.overdueTasks ?? 0 },
    { label: 'Soon', value: analytics?.dueSoonTasks ?? 0 },
  ];

  return (
    <header className="relative min-h-[12vh] overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/75 px-5 py-3.5 text-white shadow-soft backdrop-blur-xl sm:px-6 sm:py-4">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(79,124,255,0.28),transparent_28%),linear-gradient(135deg,rgba(15,23,42,0.75),rgba(15,23,42,0.4))]" />
      <div className="relative flex h-full flex-col justify-between gap-2.5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="chip mb-2.5 w-fit border-white/10 bg-white/10 text-slate-200">
              <BarChart3 className="h-3.5 w-3.5" />
              Board
            </div>
            <h1 className="font-display text-[1.7rem] font-bold tracking-tight sm:text-[2rem]">Next Play Task Board</h1>
            <p className="mt-0.5 text-sm text-slate-300">Simple task board.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[460px]">
            <button className="btn-secondary w-full border-white/10 bg-white/10 px-4 py-1.5 text-white hover:bg-white/15" onClick={openMemberModal} type="button">
              <Users className="h-4 w-4" />
              Member
            </button>
            <button className="btn-secondary w-full border-white/10 bg-white/10 px-4 py-1.5 text-white hover:bg-white/15" onClick={openLabelModal} type="button">
              <Tags className="h-4 w-4" />
              Label
            </button>
            <button className="btn-primary w-full px-4 py-1.5 animate-pulseGlow" onClick={() => openCreateModal()} type="button">
              <Plus className="h-4 w-4" />
              Task
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-3xl border border-white/10 bg-white/10 px-4 py-2 backdrop-blur-sm transition duration-300 hover:bg-white/15">
              <p className="text-xs text-slate-300">{stat.label}</p>
              <p className="mt-0.5 font-display text-[1.7rem] font-bold">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
};
