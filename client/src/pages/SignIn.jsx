import { ArrowLeft, Loader2, Mail, MailCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { Aurora } from '../components/ui/Aurora';
import { Logo } from '../components/ui/Logo';
import { env } from '../utils/env';

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
  </svg>
);

const GitHubIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
  </svg>
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const friendlyError = (error) => {
  const message = error?.message || 'Something went wrong.';
  if (/provider is not enabled|unsupported provider/i.test(message)) {
    return 'That sign-in provider is not switched on yet. Enable it in Supabase → Authentication → Providers.';
  }
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Please wait a minute and try again.';
  if (/failed to fetch/i.test(message)) return 'Could not reach the sign-in service. Check your connection and try again.';
  return message;
};

export const SignIn = () => {
  const { signInWithProvider, signInWithEmail } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState(location.state?.authError || '');
  const [providerError, setProviderError] = useState('');
  const [enabled, setEnabled] = useState(null);

  // Ask Supabase which providers are switched on, so a disabled one shows a friendly message
  // instead of sending the user to a raw JSON error page.
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${env.supabaseUrl}/auth/v1/settings`, { headers: { apikey: env.supabaseAnonKey }, signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((settings) => settings && setEnabled(settings.external || {}))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const isOff = (provider) => enabled?.[provider] === false;

  const handleProvider = async (provider) => {
    setError('');
    setProviderError('');
    if (isOff(provider)) {
      const name = provider === 'github' ? 'GitHub' : 'Google';
      setProviderError(
        `${name} sign-in hasn't been set up for this app yet. Use the email link below for now. ` +
          `(App owner: enable ${name} in Supabase → Authentication → Providers.)`,
      );
      return;
    }
    setPending(provider);
    const { error: oauthError } = await signInWithProvider(provider);
    // On success the browser is already navigating away to the provider.
    if (oauthError) {
      setProviderError(friendlyError(oauthError));
      setPending('');
    }
  };

  // A plain render helper (not a component) so buttons keep focus across re-renders.
  const providerButton = (provider, label, icon) => (
    <button
      key={provider}
      className={`btn-ghost w-full justify-center py-3.5 ${isOff(provider) ? 'opacity-60 hover:translate-y-0' : ''}`}
      disabled={Boolean(pending)}
      onClick={() => handleProvider(provider)}
      aria-describedby={isOff(provider) ? `${provider}-off` : undefined}
      type="button"
    >
      {pending === provider ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : icon}
      {label}
      {isOff(provider) ? (
        <span id={`${provider}-off`} className="ml-1 rounded-full border border-white/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mist-400">
          Not set up
        </span>
      ) : null}
    </button>
  );

  const handleEmail = async (event) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setPending('email');
    const { error: otpError } = await signInWithEmail(trimmed);
    setPending('');
    if (otpError) setError(friendlyError(otpError));
    else setSentTo(trimmed);
  };

  return (
    <div className="relative grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <Aurora />

      <aside className="relative hidden overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo />
        <div className="relative">
          <div className="absolute -left-10 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute left-24 top-4 h-40 w-40 animate-bob rounded-full bg-gradient-to-br from-dusk-coral/60 to-dusk-rose/30 blur-[2px]" />
          <div className="absolute right-12 -top-10 h-24 w-24 animate-bob rounded-full bg-gradient-to-br from-dusk-violet/70 to-transparent [animation-delay:-3s]" />
          <blockquote className="relative mt-48 max-w-lg">
            <p className="font-display text-6xl leading-[1] text-white">
              Small steps, <span className="italic text-dusk">beautifully</span> arranged.
            </p>
            <footer className="eyebrow mt-6">Dusk · plan by day, finish by dusk</footer>
          </blockquote>
        </div>
        <div className="flex gap-2">
          {['#a99cff', '#5cc8ff', '#ffb454', '#4ade9b'].map((color, index) => (
            <span key={color} className="h-1.5 rounded-full" style={{ background: color, width: `${48 - index * 8}px` }} />
          ))}
        </div>
      </aside>

      <main className="relative flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md animate-floatIn">
          <div className="mb-10 flex items-center justify-between lg:hidden">
            <Logo />
          </div>
          <Link to="/" className="eyebrow inline-flex items-center gap-2 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Back home
          </Link>

          <h1 className="mt-6 font-display text-5xl leading-none text-white sm:text-6xl">
            Welcome <span className="italic text-dusk">in.</span>
          </h1>
          <p className="mt-4 text-mist-400">Sign in to open your board. New here? Signing in creates your account.</p>

          {sentTo ? (
            <div className="glass mt-10 rounded-3xl p-7 text-center" role="status">
              <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-dusk-coral via-dusk-rose to-dusk-violet">
                <MailCheck className="h-6 w-6 text-white" />
              </span>
              <h2 className="mt-5 font-display text-3xl text-white">Check your inbox</h2>
              <p className="mt-2 text-sm leading-6 text-mist-300">
                We sent a sign-in link to <span className="font-medium text-white">{sentTo}</span>. Open it in this browser to
                continue.
              </p>
              <button className="btn-ghost mt-6" onClick={() => setSentTo('')} type="button">
                Use a different email
              </button>
            </div>
          ) : (
            <div className="mt-10 space-y-3">
              {providerButton('google', 'Continue with Google', <GoogleIcon />)}
              {providerButton('github', 'Continue with GitHub', <GitHubIcon />)}
              {providerError ? (
                <p className="animate-floatIn rounded-2xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100" role="alert">
                  {providerError}
                </p>
              ) : null}

              <div className="flex items-center gap-4 py-4">
                <span className="h-px flex-1 bg-white/10" />
                <span className="eyebrow">or with email</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <form onSubmit={handleEmail} className="space-y-3" noValidate>
                <label htmlFor="email" className="sr-only">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    maxLength={254}
                    placeholder="you@studio.com"
                    className="field rounded-full py-3.5 pl-11"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
                <button className="btn-primary w-full py-3.5" disabled={Boolean(pending)} type="submit">
                  {pending === 'email' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Email me a magic link
                </button>
              </form>
            </div>
          )}

          {error ? (
            <p className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200" role="alert">
              {error}
            </p>
          ) : null}

          <p className="mt-10 text-xs leading-5 text-mist-500">
            We only use your sign-in to keep your board private. Your tasks are visible to you alone.
          </p>
        </div>
      </main>
    </div>
  );
};
