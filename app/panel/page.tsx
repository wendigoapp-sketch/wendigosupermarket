'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, formatDateTime } from '@/lib/wendigo/format';
import { PageHeader, StatCard } from '@/components/wendigo/page-parts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import type { Alerta, Inventario, Producto, Sucursal, Venta } from '@/lib/wendigo/types';

function DashboardContent() {
  const { usuario, empresa, sucursalActiva } = useSesion();
  const [cargando, setCargando] = useState(true);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [inventario, setInventario] = useState<Inventario[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);

   useEffect(() => {
    if (!empresa) return;
    setCargando(true);
    void (async () => {
      const [v, p, inv, al, sucs] = await Promise.all([
        DataAdapter.listarVentas(empresa.id, usuario?.rol === 'admin' ? sucursalActiva?.id : null),
        DataAdapter.listarProductos(empresa.id),
        DataAdapter.listarInventario(empresa.id, usuario?.rol === 'admin' ? sucursalActiva?.id : null),
        DataAdapter.listarAlertas(empresa.id),
        DataAdapter.listarSucursales(empresa.id),
      ]);
      
      setVentas(v);
      setProductos(p);
      setInventario(inv);
      setSucursales(sucs);

      // 👈 MEZCLAMOS LAS ALERTAS DE LA DB CON LAS DE STOCK BAJO
      const alertasDeStock = inv
        .filter((i: any) => i.cantidad <= (i.stock_minimo ?? 0))
        .map((i: any) => ({
          id: `stock-${i.id}`,
          empresa_id: empresa.id,
          tipo: 'stock',
          titulo: 'Stock bajo',
          mensaje: `${p.find((prod: any) => prod.id === i.producto_id)?.nombre || 'Producto'} tiene solo ${i.cantidad} unidades (mínimo ${i.stock_minimo ?? 0}).`,
          prioridad: i.cantidad === 0 ? 'critical' : 'warning',
          leida: false,
          severidad: i.cantidad === 0 ? 'critical' : 'warning',
        }));

      // Juntamos las alertas de la DB con las de stock
      setAlertas([...al, ...alertasDeStock] as any);
      setCargando(false);
    })();
  }, [empresa, sucursalActiva, usuario?.rol]);

  const hoy = new Date().toISOString().slice(0, 10);
  const ventasHoy = ventas.filter((v) => v.fecha.slice(0, 10) === hoy);
  const totalHoy = ventasHoy.reduce((s, v) => s + v.total, 0);
  const totalMes = ventas
    .filter((v) => v.fecha.slice(0, 7) === hoy.slice(0, 7))
    .reduce((s, v) => s + v.total, 0);
  const bajoStock = inventario.filter((i) => i.cantidad <= i.stock_minimo);
  const nombreProducto = (id: string) => productos.find((p) => p.id === id)?.nombre ?? 'Producto';
  const ventasRecientes = [...ventas].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6);

  const horas = Array.from({ length: 12 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (11 - i));
    const clave = d.toISOString().slice(0, 10);
    const delDia = ventas.filter((v) => v.fecha.slice(0, 10) === clave);
    return { clave, total: delDia.reduce((s, v) => s + v.total, 0) };
  });
  const maxHora = Math.max(...horas.map((h) => h.total), 1);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hola, ${usuario?.nombre.split(' ')[0]}`}
        description={
          sucursalActiva
            ? `Resumen de ${sucursalActiva.nombre} · ${new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}`
            : 'Panel global de WendigoMarket'
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          titulo="Ventas de hoy"
          valor={formatCurrency(totalHoy)}
          detalle={`${ventasHoy.length} operaciones`}
          icono={<DollarSign className="h-5 w-5" />}
          cargando={cargando}
        />
        <StatCard
          titulo="Ventas del mes"
          valor={formatCurrency(totalMes)}
          icono={<TrendingUp className="h-5 w-5" />}
          tono="success"
          cargando={cargando}
        />
        <StatCard
          titulo="Bajo stock"
          valor={String(bajoStock.length)}
          detalle="productos a reponer"
          icono={<Package className="h-5 w-5" />}
          tono={bajoStock.length > 0 ? 'warning' : 'default'}
          cargando={cargando}
        />
        <StatCard
          titulo="Alertas activas"
          valor={String(alertas.filter((a) => !a.leida).length)}
          detalle="sin leer"
          icono={<Bell className="h-5 w-5" />}
          tono={alertas.some((a) => !a.leida && a.severidad === 'critical') ? 'danger' : 'default'}
          cargando={cargando}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">Ventas de los últimos 12 días</CardTitle>
          </CardHeader>
          <CardContent>
            {cargando ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <div className="flex h-40 items-end gap-1.5">
                {horas.map((h) => (
                  <div key={h.clave} className="group relative flex-1">
                    <div
                      className="rounded-t-md bg-primary/80 transition-all group-hover:bg-primary"
                      style={{ height: `${Math.max((h.total / maxHora) * 140, 4)}px` }}
                    />
                    <span className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-medium text-background opacity-0 transition-opacity group-hover:opacity-100">
                      {formatCurrency(h.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <AlertTriangle className="h-4 w-4" /> Alertas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {cargando ? (
              <>
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </>
            ) : alertas.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">Sin alertas.</p>
            ) : (
              alertas.slice(0, 4).map((a) => (
                <div key={a.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">{a.titulo}</span>
                    <Badge
                      variant={a.severidad === 'critical' ? 'destructive' : 'secondary'}
                      className="text-[10px]"
                    >
                      {a.severidad === 'critical' ? 'Crítica' : 'Aviso'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{a.mensaje}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
              Ventas recientes
              <Link href="/panel/reportes" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                Ver reportes <ArrowRight className="h-3 w-3" />
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {cargando
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
              : ventasRecientes.map((v) => (
                  <div key={v.id} className="flex items-center justify-between rounded-lg px-1 py-1.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <ShoppingCart className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-foreground">{v.numero}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {sucursales.find((s) => s.id === v.sucursal_id)?.nombre} · {formatDateTime(v.fecha)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-foreground">{formatCurrency(v.total)}</span>
                  </div>
                ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
              Productos a reponer
              <Link href="/stock" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                Ver inventario <ArrowRight className="h-3 w-3" />
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {cargando
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
              : bajoStock.length === 0
              ? <p className="py-4 text-center text-xs text-muted-foreground">Todo el stock está por encima del mínimo.</p>
              : bajoStock.slice(0, 5).map((i) => (
                  <div key={i.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">{nombreProducto(i.producto_id)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {i.cantidad} en stock · mínimo {i.stock_minimo}
                      </p>
                    </div>
                    <Badge variant={i.cantidad === 0 ? 'destructive' : 'secondary'} className="shrink-0 text-[10px]">
                      {i.cantidad === 0 ? 'Agotado' : 'Reponer'}
                    </Badge>
                  </div>
                ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function PanelPage() {
  return (
    <RequireSesion roles={['admin', 'superadmin']}>
      <DashboardContent />
    </RequireSesion>
  );
}
