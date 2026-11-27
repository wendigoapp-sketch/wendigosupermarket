'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Search } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { daysUntil, formatDate } from '@/lib/wendigo/format';
import { PageHeader, StatCard, EmptyState } from '@/components/wendigo/page-parts';
import { DataTable } from '@/components/wendigo/data-table';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { LoteProducto, Producto } from '@/lib/wendigo/types';

function VencimientosContent() {
  const { empresa, sucursalActiva } = useSesion();
  const [cargando, setCargando] = useState(true);
  const [lotes, setLotes] = useState<LoteProducto[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    if (!empresa) return;
    setCargando(true);
    void (async () => {
      const [ls, ps] = await Promise.all([
        DataAdapter.listarLotes(empresa.id, sucursalActiva?.id ?? null),
        DataAdapter.listarProductos(empresa.id),
      ]);
      setLotes(ls); setProductos(ps);
      setCargando(false);
    })();
  }, [empresa?.id, sucursalActiva?.id]);

  const conEstado = useMemo(
    () =>
      lotes
        .filter((l) => l.fecha_vencimiento)
        .map((l) => ({
          lote: l,
          producto: productos.find((p) => p.id === l.producto_id),
          dias: daysUntil(l.fecha_vencimiento!),
        }))
        .filter((f) => f.producto && f.producto.nombre.toLowerCase().includes(busqueda.toLowerCase()))
        .sort((a, b) => a.dias - b.dias),
    [lotes, productos, busqueda]
  );

  const vencidos = conEstado.filter((f) => f.dias < 0 && f.lote.cantidad > 0).length;
  const proximos = conEstado.filter((f) => f.dias >= 0 && f.dias <= 30 && f.lote.cantidad > 0).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Vencimientos" description="Lotes con fecha de vencimiento y disponibilidad." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard titulo="Lotes cargados" valor={String(lotes.length)} icono={<CalendarClock className="h-5 w-5" />} cargando={cargando} />
        <StatCard titulo="Próximos a vencer (30 días)" valor={String(proximos)} tono={proximos ? 'warning' : 'default'} cargando={cargando} />
        <StatCard titulo="Vencidos con stock" valor={String(vencidos)} tono={vencidos ? 'danger' : 'default'} cargando={cargando} />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar producto…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
      </div>

      {cargando ? (
        <Skeleton className="h-64 w-full" />
      ) : conEstado.length === 0 ? (
        <EmptyState icono={<CalendarClock className="h-10 w-10" />} titulo="Sin lotes con vencimiento" />
      ) : (
        <DataTable
          rows={conEstado}
          rowKey={(f) => f.lote.id}
          columns={[
            {
              key: 'producto',
              header: 'Producto',
              render: (f) => (
                <div>
                  <p className="text-sm font-semibold text-foreground">{f.producto?.nombre}</p>
                  <p className="text-xs text-muted-foreground">Lote {f.lote.codigo_lote}</p>
                </div>
              ),
            },
            { key: 'vence', header: 'Vencimiento', render: (f) => <span className="text-sm">{formatDate(f.lote.fecha_vencimiento!)}</span> },
            { key: 'cantidad', header: 'Cantidad', render: (f) => <span className="text-sm font-bold">{f.lote.cantidad}</span> },
            {
              key: 'estado',
              header: 'Estado',
              render: (f) => {
                if (f.lote.cantidad === 0) return <Badge variant="secondary">Sin stock</Badge>;
                if (f.dias < 0) return <Badge variant="destructive">Vencido</Badge>;
                if (f.dias <= 30) return <Badge variant="secondary" className="bg-amber-100 text-amber-800">Vence en {f.dias} día(s)</Badge>;
                return <Badge variant="outline">Vigente</Badge>;
              },
            },
          ]}
        />
      )}
    </div>
  );
}

export default function VencimientosPage() {
  return (
    <RequireSesion roles={['stockeador', 'admin']}>
      <VencimientosContent />
    </RequireSesion>
  );
}
