import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  titulo,
  valor,
  detalle,
  icono,
  tono = 'default',
  cargando = false,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
  icono?: ReactNode;
  tono?: 'default' | 'success' | 'warning' | 'danger';
  cargando?: boolean;
}) {
  const tonos = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-red-100 text-red-700',
  };
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{titulo}</p>
            {cargando ? (
              <Skeleton className="mt-2 h-7 w-24" />
            ) : (
              <p className="mt-1 truncate text-2xl font-bold tracking-tight text-foreground">{valor}</p>
            )}
            {detalle && !cargando && <p className="mt-1 truncate text-xs text-muted-foreground">{detalle}</p>}
          </div>
          {icono && (
            <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tonos[tono])}>
              {icono}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  icono,
  titulo,
  mensaje,
  accion,
}: {
  icono?: ReactNode;
  titulo: string;
  mensaje?: string;
  accion?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-6 py-14 text-center">
      {icono && <div className="text-muted-foreground/60">{icono}</div>}
      <p className="text-sm font-semibold text-foreground">{titulo}</p>
      {mensaje && <p className="max-w-sm text-xs text-muted-foreground">{mensaje}</p>}
      {accion && <div className="mt-2">{accion}</div>}
    </div>
  );
}
