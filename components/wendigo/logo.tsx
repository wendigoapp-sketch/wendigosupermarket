import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  inverted?: boolean;
}

/** Doble W construida con dos hojas naturales, identidad WendigoMarket. */
export function Logo({ className, iconOnly = false, inverted = false }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        viewBox="0 0 48 48"
        className="h-9 w-9 shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <rect width="48" height="48" rx="12" className={inverted ? 'fill-white' : 'fill-primary'} />
        <path
          d="M10 15 L16 34 L20.5 21 L24 30 L27.5 21 L32 34 L38 15"
          className={inverted ? 'stroke-primary' : 'stroke-white'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M17.5 13 C 15 16.5, 15.5 19.5, 17 21.5 C 20.5 20.5, 21.8 17.2, 21 13.6 C 19.6 12.6, 18.4 12.4, 17.5 13 Z"
          className={inverted ? 'fill-primary/70' : 'fill-white/85'}
        />
        <path
          d="M30.5 13 C 33 16.5, 32.5 19.5, 31 21.5 C 27.5 20.5, 26.2 17.2, 27 13.6 C 28.4 12.6, 29.6 12.4, 30.5 13 Z"
          className={inverted ? 'fill-primary/70' : 'fill-white/85'}
        />
      </svg>
      {!iconOnly && (
        <span className="flex flex-col leading-tight">
          <span className={cn('font-bold tracking-tight', inverted ? 'text-white' : 'text-foreground')}>
            Wendigo<span className={inverted ? 'text-primary-foreground/90' : 'text-primary'}>Market</span>
          </span>
          <span className={cn('text-[10px] font-medium uppercase tracking-widest', inverted ? 'text-white/60' : 'text-muted-foreground')}>
            Soluciones Digitales
          </span>
        </span>
      )}
    </span>
  );
}
