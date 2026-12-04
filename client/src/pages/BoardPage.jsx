import { RefreshCw, WifiOff } from 'lucide-react';
import { Suspense, lazy, useEffect } from 'react';
import { Board } from '../components/Board/Board';
import { CreateTaskModal } from '../components/CreateTaskModal';
import { FiltersBar } from '../components/FiltersBar';
import { Navbar } from '../components/Navbar';
import { QuickCreateModal } from '../components/QuickCreateModal';
import { Aurora } from '../components/ui/Aurora';
import { ToastStack } from '../components/ui/ToastStack';
import { useTaskStore } from '../store/useTaskStore';

const TaskDrawer = lazy(() => import('../components/TaskDrawer'));

const BoardSkeleton = () => (
  <div className="flex gap-4 overflow-hidden">
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="glass w-[320px] shrink-0 rounded-[1.75rem] p-3">
        <div className="mb-3 h-11 animate-pulse rounded-2xl bg-white/[0.05]" />
        <div className="space-y-3">
          {Array.from({ length: 3 - (index % 2) }).map((__, cardIndex) => (
            <div key={cardIndex} className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" style={{ animationDelay: `${cardIndex * 120}ms` }} />
          ))}
        </div>
      </div>
    ))}
  </div>
);

const LoadError = ({ message, onRetry }) => (
  <div className="glass mx-auto mt-10 max-w-lg rounded-3xl p-8 text-center">
    <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
      <WifiOff className="h-5 w-5" />
    </span>
    <h2 className="mt-5 font-display text-3xl text-white">The board didn&apos;t load</h2>
    <p className="mt-2 text-sm leading-6 text-mist-400">{message}</p>
    <button className="btn-primary mt-6" onClick={onRetry} type="button">
      <RefreshCw className="h-4 w-4" />
      Try again
    </button>
  </div>
);

export default function BoardPage() {
  const fetchBootstrap = useTaskStore((state) => state.fetchBootstrap);
  const loading = useTaskStore((state) => state.loading.bootstrap);
  const bootstrapError = useTaskStore((state) => state.bootstrapError);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  return (
    <>
      <Aurora intensity="soft" />
      <main className="min-h-screen px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px] space-y-4">
          <Navbar />
          {loading ? (
            <BoardSkeleton />
          ) : bootstrapError ? (
            <LoadError message={bootstrapError} onRetry={fetchBootstrap} />
          ) : (
            <>
              <FiltersBar />
              <Board />
            </>
          )}
        </div>
      </main>

      <CreateTaskModal />
      <QuickCreateModal type="member" />
      <QuickCreateModal type="label" />
      <Suspense fallback={null}>
        <TaskDrawer />
      </Suspense>
      <ToastStack />
    </>
  );
}
