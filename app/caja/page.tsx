'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarClock, Loader2, PlayCircle, Wallet } from 'lucide-react';
import { Logo } from '@/components/wendigo/logo';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, formatDateTime } from '@/lib/wendigo/format';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { Caja, MovimientoCaja, TurnoCaja, Venta } from '@/lib/wendigo/types';

function CajaHomeContent() {
  const { usuario, empresa, sucursalActiva } = useSesion();
  const router = useRouter();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [turno, setTurno] = useState<TurnoCaja | null>(null);
  const [caja, setCaja] = useState<Caja | null>(null);
  const [misVentas, setMisVentas] = useState<Venta[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoCaja[]>([]);
  const [montoApertura, setMontoApertura] = useState('');
  const [abriendo, setAbriendo] = useState(false);

  async function cargar() {
    if (!usuario || !empresa) return;
    setCargando(true);
    
    // 1. Buscamos si ya tiene un turno abierto
    const turnoAbierto = await DataAdapter.turnoAbiertoDeUsuario(usuario.id);
    
    // 2. Buscamos las ventas
    const ventas = await DataAdapter.listarVentas(empresa.id, sucursalActiva?.id ?? null);
    setMisVentas(ventas.filter((v) => v.usuario_id === usuario.id));

    if (turnoAbierto) {
      // Si tiene turno, cargamos todo normal
      setTurno(turnoAbierto);
      const cs = await DataAdapter.listarCajas(empresa.id);
      setCaja(cs.find((c) => c.id === turnoAbierto.caja_id) ?? null);
      setMovimientos(await DataAdapter.listarMovimientosCaja([turnoAbierto.id]));
    } else {
      // 👈 SI NO TIENE TURNO, BUSCAMOS LA CAJA ASIGNADA EN LA TABLA DE ASIGNACIONES
      setTurno(null);
      const asignaciones = await DataAdapter.listarAsignacionesCajas(empresa.id);
      const miAsignacion = asignaciones.find((a) => a.usuario_id === usuario.id && a.activa);
      
      if (miAsignacion) {
        const cs = await DataAdapter.listarCajas(empresa.id);
        setCaja(cs.find((c) => c.id === miAsignacion.caja_id) ?? null);
      } else {
        setCaja(null);
      }
    }
    
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario?.id, sucursalActiva?.id]);

  async function abrirTurno(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario || !empresa || !sucursalActiva || !caja) return;
    setAbriendo(true);
    const nuevo = await DataAdapter.abrirTurno({
      empresa_id: empresa.id,
      sucursal_id: sucursalActiva.id,
      caja_id: caja.id,
      usuario_id: usuario.id,
      abierto_en: new Date().toISOString(),
      cerrado_en: null,
      monto_apertura: Number(montoApertura) || 0,
      monto_cierre: null,
    });
    setAbriendo(false);
    toast({ title: 'Turno abierto', description: `Caja ${caja.codigo} · ${formatCurrency(nuevo.monto_apertura)}` });
    void cargar();
  }

  async function cerrarTurno() {
    if (!turno) return;
    const ventasDelTurno = movimientos
      .filter((m) => m.tipo === 'venta')
      .reduce((s, m) => s + m.monto, 0);
    await DataAdapter.cerrarTurno(
      turno.id,
      turno.monto_apertura + ventasDelTurno
    );
    toast({ title: 'Turno cerrado', description: 'Se registró el resumen de operaciones.' });
    void cargar();
  }

  const ventasTurno = turno ? movimientos.filter((m) => m.tipo === 'venta') : [];
  const totalVentasTurno = ventasTurno.reduce((s, m) => s + m.monto, 0);

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeaderCaja />

      {!turno ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <PlayCircle className="h-5 w-5 text-primary" /> Abrir turno
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!caja ? (
              <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                No tenés ninguna caja asignada en esta sucursal. Solicitá al administrador que te asigne una.
              </p>
            ) : (
              <form onSubmit={abrirTurno} className="max-w-sm space-y-4">
                <div className="rounded-lg border border-border px-4 py-3 text-sm">
                  <p className="font-semibold text-foreground">Caja {caja.codigo}</p>
                  <p className="text-xs text-muted-foreground">{sucursalActiva?.nombre}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apertura">Monto inicial en caja</Label>
                  <Input
                    id="apertura"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={montoApertura}
                    onChange={(e) => setMontoApertura(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={abriendo}>
                  {abriendo && <Loader2 className="h-4 w-4 animate-spin" />} Abrir turno
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Turno abierto</p>
                <p className="mt-1 text-sm font-bold text-foreground">{caja?.codigo}</p>
                <p className="text-xs text-muted-foreground">Desde {formatDateTime(turno.abierto_en)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Ventas del turno</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{ventasTurno.length}</p>
                <p className="text-xs text-muted-foreground">{formatCurrency(totalVentasTurno)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Efectivo en caja</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {formatCurrency(turno.monto_apertura + totalVentasTurno)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-muted-foreground">Movimientos del turno</CardTitle>
              </CardHeader>
              <CardContent className="max-h-64 space-y-2 overflow-y-auto">
                {movimientos.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <div>
                      <p className="text-xs font-semibold capitalize text-foreground">{m.tipo}</p>
                      <p className="text-[11px] text-muted-foreground">{formatDateTime(m.fecha)}</p>
                    </div>
                    <span className={`text-sm font-bold ${m.tipo === 'egreso' ? 'text-destructive' : 'text-emerald-700'}`}>
                      {formatCurrency(m.monto)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-muted-foreground">Cerrar turno</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Al cerrar el turno se registrará el resumen de operaciones con el efectivo esperado en caja.
                </p>
                <Button variant="destructive" className="w-full" onClick={cerrarTurno}>
                  <CalendarClock className="h-4 w-4" /> Cerrar turno
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Wallet className="h-4 w-4" /> Mis últimas ventas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {misVentas.length === 0 ? (
            <p className="py-3 text-center text-xs text-muted-foreground">Todavía no registraste ventas.</p>
          ) : (
            [...misVentas].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5).map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <div>
                  <p className="text-xs font-semibold text-foreground">{v.numero}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDateTime(v.fecha)}</p>
                </div>
                <span className="text-sm font-bold text-foreground">{formatCurrency(v.total)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {turno && (
        <Button size="lg" className="w-full" onClick={() => router.push('/caja/vender')}>
          Ir al punto de venta
        </Button>
      )}
    </div>
  );
}

function PageHeaderCaja() {
  const { usuario, sucursalActiva } = useSesion();
  return (
    <div className="flex items-center justify-between">
      <div>
        <Logo />
        <p className="mt-2 text-sm text-muted-foreground">
          {sucursalActiva?.nombre} · {usuario?.nombre}
        </p>
      </div>
      <Badge variant="outline">Módulo de caja</Badge>
    </div>
  );
}

export default function CajaPage() {
  return (
    <RequireSesion roles={['cajero']}>
      <CajaHomeContent />
    </RequireSesion>
  );
}