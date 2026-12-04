import { cn } from '../../utils/classNames';

// Slow-drifting colour fields, a faint grid and film grain: the artistic backdrop for every page.
export const Aurora = ({ className, intensity = 'full' }) => (
  <div aria-hidden="true" className={cn('grain pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night-950', className)}>
    <div
      className={cn(
        'absolute -left-[15%] -top-[25%] h-[70vmax] w-[70vmax] animate-drift rounded-full blur-[120px]',
        intensity === 'full' ? 'opacity-50' : 'opacity-30',
      )}
      style={{ background: 'radial-gradient(circle, rgba(139,123,255,0.55), transparent 62%)' }}
    />
    <div
      className={cn(
        'absolute -right-[20%] top-[5%] h-[60vmax] w-[60vmax] animate-driftSlow rounded-full blur-[130px]',
        intensity === 'full' ? 'opacity-45' : 'opacity-25',
      )}
      style={{ background: 'radial-gradient(circle, rgba(255,95,162,0.5), transparent 60%)' }}
    />
    <div
      className={cn(
        'absolute -bottom-[35%] left-[20%] h-[65vmax] w-[65vmax] animate-drift rounded-full blur-[140px]',
        intensity === 'full' ? 'opacity-40' : 'opacity-20',
      )}
      style={{ background: 'radial-gradient(circle, rgba(255,138,91,0.42), transparent 60%)' }}
    />
    <div
      className="absolute inset-0 opacity-[0.25]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
        backgroundSize: '64px 64px',
        maskImage: 'radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%)',
      }}
    />
  </div>
);
