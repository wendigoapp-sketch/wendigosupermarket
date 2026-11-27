import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from './page-parts';

interface Columna<T> {
  key: string;
  header: ReactNode;
  render: (fila: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Columna<T>[];
  rows: T[];
  rowKey: (fila: T) => string;
  cargando?: boolean;
  vacioTitulo?: string;
  vacioMensaje?: string;
  vacioIcono?: ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  cargando = false,
  vacioTitulo = 'Sin resultados',
  vacioMensaje,
  vacioIcono,
}: DataTableProps<T>) {
  if (cargando) {
    return (
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <EmptyState icono={vacioIcono} titulo={vacioTitulo} mensaje={vacioMensaje} />;
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {columns.map((c) => (
                <TableHead key={c.key} className={cn('text-xs font-semibold uppercase tracking-wide text-muted-foreground', c.className)}>
                  {c.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((fila) => (
              <TableRow key={rowKey(fila)} className="hover:bg-muted/30">
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.className}>
                    {c.render(fila)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
