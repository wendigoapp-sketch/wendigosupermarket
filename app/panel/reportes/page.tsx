'use client';

import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, TrendingUp } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, formatDate, formatDateTime, medioPagoLabel } from '@/lib/wendigo/format';
import { PageHeader, StatCard, EmptyState } from '@/components/wendigo/page-parts';
import { DataTable } from '@/components/wendigo/data-table';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { Compra, Gasto, MovimientoStock, Producto, Venta } from '@/lib/wendigo/types';

function ReportesContent() {
  const { empresa } = useSesion();
  const [cargando, setCargando] = useState(true);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [movs, setMovs] = useState<MovimientoStock[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);

  useEffect(() => {
    if (!empresa) return;
    setCargando(true);
    void (async () => {
      const [vs, cs, gs, ms, ps] = await Promise.all([
        DataAdapter.listarVentas(empresa.id),
        DataAdapter.listarCompras(empresa.id),
        DataAdapter.listarGastos(empresa.id),
        DataAdapter.listarMovimientosStock(empresa.id),
        DataAdapter.listarProductos(empresa.id),
      ]);
      setVentas(vs); setCompras(cs); setGastos(gs); setMovs(ms); setProductos(ps);
      setCargando(false);
    })();
  }, [empresa?.id]);

  const masVendidos = useMemo(() => {
    const conteo = new Map<string, { cantidad: number; total: number }>();
    for (const v of ventas) {
      for (const d of v.detalles) {
        const actual = conteo.get(d.producto_id) ?? { cantidad: 0, total: 0 };
        conteo.set(d.producto_id, {
          cantidad: actual.cantidad + d.cantidad,
          total: actual.total + d.cantidad * d.precio_unitario,
        });
      }
    }
    return Array.from(conteo.entries())
      .map(([pid, datos]) => ({ pid, ...datos }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 10);
  }, [ventas]);

  const totalVentas = ventas.reduce((s, v) => s + v.total, 0);
  const totalCompras = compras.reduce((s, c) => s + c.total, 0);
  const totalGastos = gastos.reduce((s, g) => s + g.monto, 0);

  if (cargando) {
    return (
      <div className="space-y-6">
        <PageHeader title="Reportes" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Reportes" description="Resumen de la actividad comercial de toda la empresa." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard titulo="Total facturado" valor={formatCurrency(totalVentas)} detalle={`${ventas.length} ventas`} icono={<TrendingUp className="h-5 w-5" />} />
        <StatCard titulo="Total compras" valor={formatCurrency(totalCompras)} detalle={`${compras.length} compras`} />
        <StatCard titulo="Total gastos" valor={formatCurrency(totalGastos)} detalle={`${gastos.length} registros`} />
      </div>

      <Tabs defaultValue="ventas">
        <TabsList className="flex-wrap">
          <TabsTrigger value="ventas">Ventas</TabsTrigger>
          <TabsTrigger value="compras">Compras</TabsTrigger>
          <TabsTrigger value="gastos">Gastos</TabsTrigger>
          <TabsTrigger value="stock">Mov. stock</TabsTrigger>
          <TabsTrigger value="top">Más vendidos</TabsTrigger>
        </TabsList>

        <TabsContent value="ventas">
          <DataTable
            rows={[...ventas].sort((a, b) => b.fecha.localeCompare(a.fecha))}
            rowKey={(v) => v.id}
            columns={[
              { key: 'numero', header: 'Venta', render: (v) => <span className="text-sm font-semibold">{v.numero}</span> },
              { key: 'fecha', header: 'Fecha', render: (v) => <span className="text-xs text-muted-foreground">{formatDateTime(v.fecha)}</span> },
              { key: 'items', header: 'Ítems', render: (v) => <span className="text-sm">{v.detalles.reduce((s, d) => s + d.cantidad, 0)}</span> },
              { key: 'pago', header: 'Pago', render: (v) => <Badge variant="outline" className="text-[10px]">{v.pagos.map((p) => medioPagoLabel(p.medio)).join(', ')}</Badge> },
              { key: 'total', header: 'Total', render: (v) => <span className="text-sm font-bold">{formatCurrency(v.total)}</span> },
            ]}
          />
        </TabsContent>

        <TabsContent value="compras">
          <DataTable
            rows={compras}
            rowKey={(c) => c.id}
            columns={[
              { key: 'numero', header: 'Compra', render: (c) => <span className="text-sm font-semibold">{c.numero}</span> },
              { key: 'fecha', header: 'Fecha', render: (c) => <span className="text-xs text-muted-foreground">{formatDate(c.fecha)}</span> },
              { key: 'items', header: 'Ítems', render: (c) => <span className="text-sm">{c.detalles.length}</span> },
              { key: 'total', header: 'Total', render: (c) => <span className="text-sm font-bold">{formatCurrency(c.total)}</span> },
            ]}
          />
        </TabsContent>

        <TabsContent value="gastos">
          <DataTable
            rows={gastos}
            rowKey={(g) => g.id}
            columns={[
              { key: 'concepto', header: 'Concepto', render: (g) => <span className="text-sm font-semibold">{g.concepto}</span> },
              { key: 'categoria', header: 'Categoría', render: (g) => <Badge variant="outline" className="text-[10px]">{g.categoria}</Badge> },
              { key: 'fecha', header: 'Fecha', render: (g) => <span className="text-xs text-muted-foreground">{formatDate(g.fecha)}</span> },
              { key: 'monto', header: 'Monto', render: (g) => <span className="text-sm font-bold">{formatCurrency(g.monto)}</span> },
            ]}
          />
        </TabsContent>

        <TabsContent value="stock">
          <DataTable
            rows={movs}
            rowKey={(m) => m.id}
            columns={[
              { key: 'fecha', header: 'Fecha', render: (m) => <span className="text-xs text-muted-foreground">{formatDateTime(m.fecha)}</span> },
              { key: 'producto', header: 'Producto', render: (m) => <span className="text-sm">{productos.find((p) => p.id === m.producto_id)?.nombre}</span> },
              { key: 'tipo', header: 'Tipo', render: (m) => <Badge variant="outline" className="text-[10px] capitalize">{m.tipo}</Badge> },
              { key: 'cantidad', header: 'Cantidad', render: (m) => <span className={`text-sm font-bold ${m.tipo === 'salida' ? 'text-destructive' : 'text-emerald-700'}`}>{m.tipo === 'salida' ? '−' : '+'}{Math.abs(m.cantidad)}</span> },
              { key: 'motivo', header: 'Motivo', render: (m) => <span className="text-xs text-muted-foreground">{m.motivo}</span> },
            ]}
          />
        </TabsContent>

        <TabsContent value="top">
          {masVendidos.length === 0 ? (
            <EmptyState icono={<ClipboardList className="h-10 w-10" />} titulo="Sin ventas aún" />
          ) : (
            <DataTable
              rows={masVendidos}
              rowKey={(m) => m.pid}
              columns={[
                { key: 'pos', header: '#', render: (m) => <span className="text-sm font-bold text-primary">{masVendidos.indexOf(m) + 1}</span> },
                { key: 'producto', header: 'Producto', render: (m) => <span className="text-sm font-medium">{productos.find((p) => p.id === m.pid)?.nombre}</span> },
                { key: 'cantidad', header: 'Unidades', render: (m) => <span className="text-sm">{m.cantidad}</span> },
                { key: 'total', header: 'Facturado', render: (m) => <span className="text-sm font-bold">{formatCurrency(m.total)}</span> },
              ]}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ReportesPage() {
  return (
    <RequireSesion roles={['admin']}>
      <ReportesContent />
    </RequireSesion>
  );
}
