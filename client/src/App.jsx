import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthProvider';
import { Aurora } from './components/ui/Aurora';
import { LogoMark } from './components/ui/Logo';
import { envError } from './lib/supabase';
import { Landing } from './pages/Landing';
import { SignIn } from './pages/SignIn';

const BoardPage = lazy(() => import('./pages/BoardPage'));

const FullScreenLoader = ({ label = 'Loading' }) => (
  <main className="flex min-h-screen flex-col items-center justify-center gap-4">
    <Aurora intensity="soft" />
    <LogoMark className="h-12 w-12 animate-bob" />
    <p className="eyebrow">{label}…</p>
  </main>
);

const ConfigError = () => (
  <main className="flex min-h-screen items-center justify-center px-4 py-10">
    <Aurora intensity="soft" />
    <div className="glass-strong max-w-2xl rounded-3xl p-8">
      <p className="eyebrow text-dusk-rose">Configuration required</p>
      <h1 className="mt-3 font-display text-4xl text-white">Dusk needs its environment variables.</h1>
      <p className="mt-4 text-sm leading-6 text-mist-300">{envError}</p>
      <pre className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-4 font-mono text-xs text-mist-100">
{`client/.env
VITE_API_URL=http://127.0.0.1:4000/api
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}
      </pre>
    </div>
  </main>
);

const RequireAuth = ({ children }) => {
  const { ready, session } = useAuth();
  const location = useLocation();

  // `ready` only flips once Supabase has finished exchanging any ?code= from an OAuth / magic-link return.
  if (!ready) return <FullScreenLoader label="Signing you in" />;
  if (!session) {
    const params = new URLSearchParams(location.search);
    const authError = params.get('error_description') || (params.has('code') ? 'That sign-in link is invalid or has expired.' : '');
    return <Navigate to="/signin" replace state={{ authError }} />;
  }
  return children;
};

const RedirectIfSignedIn = ({ children }) => {
  const { ready, session } = useAuth();
  if (!ready) return <FullScreenLoader />;
  if (session) return <Navigate to="/board" replace />;
  return children;
};

function App() {
  if (envError) return <ConfigError />;

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="/signin"
        element={
          <RedirectIfSignedIn>
            <SignIn />
          </RedirectIfSignedIn>
        }
      />
      <Route
        path="/board"
        element={
          <RequireAuth>
            <Suspense fallback={<FullScreenLoader label="Opening your board" />}>
              <BoardPage />
            </Suspense>
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
