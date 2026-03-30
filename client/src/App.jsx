import { Suspense, lazy, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Board } from './components/Board/Board';
import { CreateTaskModal } from './components/CreateTaskModal';
import { FiltersBar } from './components/FiltersBar';
import { Navbar } from './components/Navbar';
import { QuickCreateModal } from './components/QuickCreateModal';
import { ToastStack } from './components/ui/ToastStack';
import { setAccessTokenGetter } from './services/api';
import { useTaskStore } from './store/useTaskStore';
import { env, getEnvError } from './utils/env';

const TaskDrawer = lazy(() => import('./components/TaskDrawer'));

const envError = getEnvError();
const supabase = !envError ? createClient(env.supabaseUrl, env.supabaseAnonKey) : null;

const BoardSkeleton = () => (
  <div className="grid gap-4 lg:grid-cols-4">
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="rounded-[2rem] border border-white/60 bg-white/70 p-4 shadow-card">
        <div className="mb-4 h-12 animate-pulse rounded-2xl bg-slate-100" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((__, cardIndex) => (
            <div key={cardIndex} className="h-32 animate-pulse rounded-3xl bg-slate-100" />
          ))}
        </div>
      </div>
    ))}
  </div>
);

function App() {
  const fetchBootstrap = useTaskStore((state) => state.fetchBootstrap);
  const loading = useTaskStore((state) => state.loading.bootstrap);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (envError || !supabase) {
      return undefined;
    }

    let ignore = false;

    const init = async () => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        console.error('Supabase session error:', sessionError);
        if (!ignore) {
          setAuthError(`Could not read Supabase session: ${sessionError.message}`);
        }
        return;
      }

      let session = sessionData.session;
      if (!session) {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) {
          console.error('Supabase anonymous sign-in failed:', error);
          if (!ignore) {
            setAuthError(`Anonymous sign-in failed: ${error.message}`);
          }
          return;
        }
        session = data.session;
      }

      if (ignore || !session) return;

      setAccessTokenGetter(() => session.access_token);
      await fetchBootstrap();
      setAuthError('');
      setAuthReady(true);
    };

    init();

    return () => {
      ignore = true;
    };
  }, [fetchBootstrap]);

  if (envError) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="card-shell max-w-2xl p-8 text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose-500">Configuration required</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-slate-900">np-task-board needs env vars.</h1>
          <p className="mt-4 text-sm leading-6 text-slate-600">{envError}</p>
          <pre className="mt-6 overflow-x-auto rounded-3xl bg-slate-950 p-4 text-sm text-slate-100">
{`client/.env
VITE_API_URL=http://127.0.0.1:4000/api
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}
          </pre>
        </div>
      </main>
    );
  }

  if (authError) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="card-shell max-w-2xl p-8 text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose-500">Authentication failed</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-slate-900">np-task-board could not sign in.</h1>
          <p className="mt-4 text-sm leading-6 text-slate-600">{authError}</p>
          <pre className="mt-6 overflow-x-auto rounded-3xl bg-slate-950 p-4 text-sm text-slate-100">
{`Things to check:
1. VITE_SUPABASE_URL points to the correct project
2. VITE_SUPABASE_ANON_KEY is from that same project
3. Anonymous Sign-Ins is enabled in Supabase Auth > Providers
4. Refresh the page after updating client/.env`}
          </pre>
        </div>
      </main>
    );
  }

  if (!authReady || loading) {
    return (
      <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px] space-y-5">
          <div className="h-[280px] animate-pulse rounded-[2rem] bg-white/10" />
          <div className="h-[84px] animate-pulse rounded-[2rem] bg-white/50" />
          <BoardSkeleton />
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="min-h-screen px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <div className="mx-auto max-w-[1600px]">
          <Navbar />
          <div className="h-4 sm:h-5" />
          <FiltersBar />
          <div className="h-3 mb-4 sm:h-4" />
          <Board />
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

export default App;
