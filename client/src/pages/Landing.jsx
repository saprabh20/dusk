import {
  ArrowRight,
  ArrowUpRight,
  GripVertical,
  KanbanSquare,
  MessagesSquare,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Tags,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { Aurora } from '../components/ui/Aurora';
import { Logo } from '../components/ui/Logo';

const previewColumns = [
  {
    title: 'To Do',
    color: '#a99cff',
    cards: [
      { title: 'Sketch onboarding flow', tag: 'Design', tagColor: '#e879f9', people: ['#ff8a5b', '#8b7bff'] },
      { title: 'Collect beta feedback', tag: 'Research', tagColor: '#5cc8ff', people: ['#4ade9b'] },
    ],
  },
  {
    title: 'In Progress',
    color: '#5cc8ff',
    cards: [{ title: 'Drag-and-drop polish', tag: 'Frontend', tagColor: '#ff8a5b', people: ['#ff5fa2', '#5cc8ff', '#ffb454'], hot: true }],
  },
  {
    title: 'In Review',
    color: '#ffb454',
    cards: [{ title: 'Row-level security audit', tag: 'Security', tagColor: '#4ade9b', people: ['#8b7bff'] }],
  },
  {
    title: 'Done',
    color: '#4ade9b',
    cards: [
      { title: 'Launch landing page', tag: 'Marketing', tagColor: '#ff5fa2', people: ['#ffb454'] },
      { title: 'OAuth sign-in', tag: 'Auth', tagColor: '#a99cff', people: ['#ff8a5b'] },
    ],
  },
];

const features = [
  { icon: KanbanSquare, title: 'Drag, drop, done', copy: 'Four calm columns. Pick a card up, set it down, and the board saves itself instantly.' },
  { icon: MessagesSquare, title: 'Every task tells a story', copy: 'Comments and an automatic activity trail keep the why next to the what.' },
  { icon: Tags, title: 'People & labels', copy: 'Colour-coded teammates and labels make a crowded board readable at a glance.' },
  { icon: ScanSearch, title: 'Find anything fast', copy: 'Search and filter by priority, person or label without leaving the flow.' },
  { icon: Sparkles, title: 'Due dates that nudge', copy: 'Soon and overdue work glows gently, so nothing slips quietly past.' },
  { icon: ShieldCheck, title: 'Private by design', copy: 'Sign in with Google, GitHub or email. Row-level security keeps your board yours.' },
];

const steps = [
  { n: 'i.', title: 'Sign in', copy: 'One click with Google or GitHub, or a magic link to your inbox. No passwords to remember.' },
  { n: 'ii.', title: 'Shape the board', copy: 'Add tasks, invite your roster as members, paint everything with labels.' },
  { n: 'iii.', title: 'Move the work', copy: 'Drag cards from idea to done and watch the story write itself.' },
];

const PreviewCard = ({ card, delay }) => (
  <div
    className="glass rounded-2xl p-3.5 shadow-card"
    style={{ animation: `bob 7s ease-in-out ${delay}s infinite` }}
  >
    <div className="flex items-start justify-between gap-2">
      <span className="rounded-full px-2 py-0.5 font-mono text-[10px]" style={{ color: card.tagColor, background: `${card.tagColor}1f` }}>
        {card.tag}
      </span>
      <GripVertical className="h-3.5 w-3.5 text-mist-500" />
    </div>
    <p className="mt-2.5 text-[13px] font-medium leading-snug text-mist-50">{card.title}</p>
    <div className="mt-3 flex items-center justify-between">
      <div className="h-1 w-14 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full" style={{ width: card.hot ? '70%' : '35%', background: card.tagColor }} />
      </div>
      <div className="flex -space-x-1.5">
        {card.people.map((color) => (
          <span key={color} className="h-5 w-5 rounded-full border-2 border-night-900" style={{ background: color }} />
        ))}
      </div>
    </div>
  </div>
);

const BoardPreview = () => (
  <div className="relative mx-auto w-full max-w-5xl text-left [perspective:1800px]">
    <div className="absolute -inset-8 rounded-[3rem] bg-gradient-to-r from-dusk-coral/20 via-dusk-rose/20 to-dusk-violet/20 blur-3xl" />
    <div className="glass-strong relative rounded-[2rem] p-4 shadow-lift transition duration-700 [transform:rotateX(14deg)] hover:[transform:rotateX(4deg)] sm:p-5">
      <div className="mb-4 flex items-center gap-2 px-1">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b8b]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#ffb454]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#4ade9b]" />
        <span className="ml-3 font-mono text-[11px] text-mist-500">dusk / product launch</span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {previewColumns.map((column, columnIndex) => (
          <div key={column.title} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-2.5">
            <div className="mb-2.5 flex items-center gap-2 px-1">
              <span className="h-2 w-2 rounded-full" style={{ background: column.color, boxShadow: `0 0 12px ${column.color}` }} />
              <span className="text-xs font-medium text-mist-300">{column.title}</span>
              <span className="ml-auto font-mono text-[10px] text-mist-500">{column.cards.length}</span>
            </div>
            <div className="space-y-2.5">
              {column.cards.map((card, cardIndex) => (
                <PreviewCard key={card.title} card={card} delay={(columnIndex + cardIndex) * 0.6} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const Landing = () => {
  const { session } = useAuth();
  const primaryHref = session ? '/board' : '/signin';
  const primaryLabel = session ? 'Open your board' : 'Start your board';

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Aurora />

      <header className="sticky top-0 z-40 border-b border-white/[0.05] bg-night-950/40 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <div className="hidden items-center gap-8 text-sm text-mist-300 md:flex">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#flow" className="transition hover:text-white">How it flows</a>
          </div>
          <Link to={primaryHref} className="btn-ghost py-2">
            {session ? 'Open board' : 'Sign in'}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </nav>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-10 pt-16 text-center sm:px-8 sm:pt-24">
          <div className="mx-auto inline-flex animate-floatIn items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-dusk-rose" />
            <span className="eyebrow text-mist-300">Plan by day · finish by dusk</span>
          </div>

          <h1 className="mx-auto mt-8 max-w-5xl animate-floatIn font-display text-[3.4rem] leading-[0.95] tracking-tight text-white [animation-delay:80ms] sm:text-7xl lg:text-[7.5rem]">
            Make the work
            <br />
            <span className="italic text-dusk animate-shimmer">feel like art.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-xl animate-floatIn text-base leading-7 text-mist-300 [animation-delay:160ms] sm:text-lg">
            Dusk is a quiet, beautiful Kanban board for small teams. Plan the week, move the cards, and keep every
            decision in one place.
          </p>

          <div className="mt-10 flex animate-floatIn flex-col items-center justify-center gap-3 [animation-delay:240ms] sm:flex-row">
            <Link to={primaryHref} className="btn-primary px-7 py-3 text-[15px]">
              {primaryLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#flow" className="btn-ghost px-6 py-3 text-[15px]">
              See how it flows
            </a>
          </div>

          <div className="mt-20 animate-floatIn [animation-delay:320ms]">
            <BoardPreview />
          </div>
        </section>

        <div className="relative my-16 overflow-hidden border-y border-white/[0.06] bg-white/[0.015] py-6">
          <div className="flex w-max animate-marquee whitespace-nowrap">
            {Array.from({ length: 2 }).map((_, copy) => (
              <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
                {['Plan', 'Move', 'Review', 'Ship', 'Celebrate', 'Repeat'].map((word) => (
                  <span key={word} className="flex items-center font-display text-4xl italic text-mist-100/80 sm:text-5xl">
                    <span className="px-8">{word}</span>
                    <span className="text-dusk not-italic">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Features</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.02] text-white sm:text-6xl">
              Everything a board needs, <span className="italic text-dusk">nothing it doesn&apos;t.</span>
            </h2>
          </div>

          <div className="mt-14 grid gap-px overflow-hidden rounded-[2rem] border border-white/[0.08] bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, copy }) => (
              <article key={title} className="group relative bg-night-950/80 p-8 transition duration-500 hover:bg-night-900/60">
                <div className="absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100" style={{ background: 'radial-gradient(400px circle at 0% 0%, rgba(139,123,255,0.12), transparent 60%)' }} />
                <div className="relative">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-mist-100 transition duration-500 group-hover:scale-110 group-hover:text-dusk-rose">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-6 font-display text-3xl text-white">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-mist-400">{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="flow" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
          <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div>
              <p className="eyebrow">How it flows</p>
              <h2 className="mt-4 font-display text-5xl leading-[1.02] text-white sm:text-6xl">
                Three moves from <span className="italic text-dusk">blank page</span> to shipped.
              </h2>
              <p className="mt-6 max-w-md text-mist-400">
                No setup wizard, no learning curve. If you have ever moved a sticky note across a wall, you already know how
                to use it.
              </p>
            </div>
            <ol className="space-y-4">
              {steps.map((step) => (
                <li key={step.n} className="glass group flex gap-6 rounded-3xl p-7 transition duration-500 hover:-translate-y-1 hover:border-white/15">
                  <span className="font-display text-5xl italic leading-none text-dusk">{step.n}</span>
                  <div>
                    <h3 className="font-display text-3xl text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-mist-400">{step.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8">
          <div className="relative overflow-hidden rounded-[2.5rem] p-px">
            <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-dusk-coral via-dusk-rose to-dusk-violet [background-size:200%_100%]" />
            <div className="relative overflow-hidden rounded-[2.45rem] bg-night-950/90 px-8 py-16 text-center sm:py-24">
              <div className="absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-dusk-rose/20 blur-[100px]" />
              <h2 className="relative mx-auto max-w-3xl font-display text-5xl leading-[1.02] text-white sm:text-7xl">
                Your next great week starts <span className="italic text-dusk">on a blank board.</span>
              </h2>
              <Link to={primaryHref} className="btn-primary relative mt-10 px-8 py-3.5 text-[15px]">
                {primaryLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-mist-500 sm:flex-row sm:px-8">
          <Logo />
          <p>Built with React, Express and Supabase.</p>
        </div>
      </footer>
    </div>
  );
};
