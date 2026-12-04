import { LogOut, Plus, Tags, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { displayName, useAuth } from '../auth/AuthProvider';
import { useTaskStore } from '../store/useTaskStore';
import { Logo } from './ui/Logo';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const UserMenu = () => {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const avatar = user?.user_metadata?.avatar_url;
  const name = displayName(user);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1 pr-3 transition hover:border-white/20"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        type="button"
      >
        {avatar && /^https:\/\//.test(avatar) ? (
          <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full object-cover" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-dusk-coral to-dusk-violet text-xs font-semibold text-white">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="hidden text-sm text-mist-100 sm:inline">{name}</span>
      </button>

      {open ? (
        <div role="menu" className="glass-strong absolute right-0 z-50 mt-2 w-64 animate-floatIn rounded-2xl p-2 shadow-lift">
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-medium text-white">{user?.user_metadata?.full_name || name}</p>
            <p className="truncate text-xs text-mist-400">{user?.email}</p>
          </div>
          <div className="my-1 h-px bg-white/[0.08]" />
          <button
            role="menuitem"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-mist-200 transition hover:bg-white/[0.06] hover:text-white"
            onClick={signOut}
            type="button"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
};

const Stat = ({ label, value, accent }) => (
  <div className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 transition duration-300 hover:border-white/15">
    <div className="absolute -right-6 -top-6 h-16 w-16 rounded-full opacity-30 blur-2xl transition duration-500 group-hover:opacity-60" style={{ background: accent }} />
    <p className="eyebrow">{label}</p>
    <p className="mt-1 font-display text-4xl leading-none text-white">{value}</p>
  </div>
);

export const Navbar = () => {
  const { user } = useAuth();
  const analytics = useTaskStore((state) => state.analytics);
  const openCreateModal = useTaskStore((state) => state.openCreateModal);
  const openMemberModal = useTaskStore((state) => state.openMemberModal);
  const openLabelModal = useTaskStore((state) => state.openLabelModal);

  const total = analytics?.totalTasks ?? 0;
  const done = analytics?.completedTasks ?? 0;
  const progress = total ? Math.round((done / total) * 100) : 0;

  return (
    <header className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Logo to="/board" />
        <div className="flex items-center gap-2">
          <button className="btn-icon sm:hidden" onClick={openMemberModal} type="button" aria-label="Manage members">
            <Users className="h-4 w-4" />
          </button>
          <button className="btn-icon sm:hidden" onClick={openLabelModal} type="button" aria-label="Manage labels">
            <Tags className="h-4 w-4" />
          </button>
          <button className="btn-ghost hidden py-2 sm:inline-flex" onClick={openMemberModal} type="button">
            <Users className="h-4 w-4" /> Members
          </button>
          <button className="btn-ghost hidden py-2 sm:inline-flex" onClick={openLabelModal} type="button">
            <Tags className="h-4 w-4" /> Labels
          </button>
          <UserMenu />
        </div>
      </div>

      <div className="glass relative overflow-hidden rounded-[2rem] px-6 py-6 sm:px-8 sm:py-7">
        <div className="absolute -left-20 -top-28 h-72 w-72 rounded-full bg-dusk-violet/25 blur-[90px]" />
        <div className="absolute -bottom-32 right-10 h-72 w-72 rounded-full bg-dusk-rose/20 blur-[90px]" />
        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="mt-2 font-display text-5xl leading-[0.95] text-white sm:text-6xl">
              {greeting()}, <span className="italic text-dusk">{displayName(user)}.</span>
            </h1>
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-dusk-coral via-dusk-rose to-dusk-violet transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-sm text-mist-400">
                {total ? `${progress}% of the board is done` : 'A fresh board, ready for ideas'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <div className="grid grid-cols-4 gap-2.5">
              <Stat label="Tasks" value={total} accent="#8b7bff" />
              <Stat label="Done" value={done} accent="#4ade9b" />
              <Stat label="Soon" value={analytics?.dueSoonTasks ?? 0} accent="#ffb454" />
              <Stat label="Late" value={analytics?.overdueTasks ?? 0} accent="#ff5fa2" />
            </div>
            <button className="btn-primary rounded-2xl px-6 py-4 text-[15px]" onClick={() => openCreateModal()} type="button">
              <Plus className="h-5 w-5" />
              New task
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
