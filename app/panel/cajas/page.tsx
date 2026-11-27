'use client';

import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Loader2, Plus, Search, Check } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, formatDateTime } from '@/lib/wendigo/format';
import { PageHeader, StatCard } from '@/components/wendigo/page-parts';
import { DataTable } from '@/components/wendigo/data-table';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import type { AsignacionCaja, Caja, Sucursal, TurnoCaja, Usuario, MovimientoCaja } from '@/lib/wendigo/types';

function CajasContent() {
  const { empresa, sucursalActiva } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [cajas, setCajas] = useState<Caja[]>([]);
  const [asignaciones, setAsignaciones] = useState<AsignacionCaja[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [turnos, setTurnos] = useState<TurnoCaja[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoCaja[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [asignarDialogo, setAsignarDialogo] = useState<Caja | null>(null);
  const [guardando, setGuardando] = useState(false);
  
  const [codigo, setCodigo] = useState('');
  const [sucursalNuevaId, setSucursalNuevaId] = useState('');
  const [cajerosSeleccionados, setCajerosSeleccionados] = useState<string[]>([]);
  const [cajeroAsignarId, setCajeroAsignarId] = useState('');

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    
    const [cs, as, us, ts, sucs] = await Promise.all([
      DataAdapter.listarCajas(empresa.id, sucursalActiva?.id ?? null), // 👈 Filtramos cajas por sucursal
      DataAdapter.listarAsignacionesCajas(empresa.id),
      DataAdapter.listarUsuarios(empresa.id),
      DataAdapter.listarTurnos(empresa.id, sucursalActiva?.id ?? null), // 👈 Filtramos turnos
      DataAdapter.listarSucursales(empresa.id),
    ]);
    
    // Filtramos las asignaciones para que solo traiga las de las cajas visibles
    const cajaIds = cs.map(c => c.id);
    const asignacionesFiltradas = as.filter(a => cajaIds.includes(a.caja_id));
    
    setCajas(cs);
    setAsignaciones(asignacionesFiltradas);
    setUsuarios(us);
    setTurnos(ts);
    setSucursales(sucs);
    setCargando(false);
  }

  // 👈 Recargamos cuando cambia la sucursal activa
  useEffect(() => {
    void cargar();
  }, [empresa?.id, sucursalActiva?.id]);

  function abrirCrear() {
    setCodigo('');
    setSucursalNuevaId(sucursalActiva?.id || ''); // 👈 Autocompleta con la sucursal activa
    setCajerosSeleccionados([]);
    setGuardando(false);
    setDialogoAbierto(true);
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa) return;
    setGuardando(true);

    try {
      const nuevaCaja = await DataAdapter.crearCaja({ 
        empresa_id: empresa.id, 
        sucursal_id: sucursalNuevaId, 
        codigo, 
        activa: true 
      });

      if (cajerosSeleccionados.length > 0) {
        await DataAdapter.asignarMultiplesCajeros(nuevaCaja.id, cajerosSeleccionados);
      }

      toast({ title: 'Caja creada', description: `${codigo} con ${cajerosSeleccionados.length} cajeros` });
    } catch (error: any) {
      alert("Error al crear caja: " + error.message);
    } finally {
      setGuardando(false);
      setDialogoAbierto(false);
      void cargar();
    }
  }

  async function asignar() {
    if (!asignarDialogo || !cajeroAsignarId) return;
    await DataAdapter.asignarCaja(asignarDialogo.id, cajeroAsignarId);
    setAsignarDialogo(null);
    setCajeroAsignarId('');
    toast({ title: 'Cajero asignado a la caja' });
    void cargar();
  }

  const nombreSucursal = (id: string) => sucursales.find((s) => s.id === id)?.nombre ?? id;
  const nombreUsuario = (id: string) => usuarios.find((u) => u.id === id)?.nombre ?? '—';
  
  // 👈 Filtramos cajeros por la sucursal activa
  const cajeros = usuarios.filter((u) => 
    u.rol === 'cajero' && u.activo && (!sucursalActiva || u.sucursal_id === sucursalActiva.id)
  );

  function toggleCajero(id: string) {
    setCajerosSeleccionados(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }

  const turnosVisibles = useMemo(
    () =>
      [...turnos]
        .sort((a, b) => b.abierto_en.localeCompare(a.abierto_en))
        .filter((t) => !sucursalActiva || t.sucursal_id === sucursalActiva.id),
    [turnos, sucursalActiva]
  );

  async function verMovimientos(turno: TurnoCaja) {
    const ms = await DataAdapter.listarMovimientosCaja([turno.id]);
    setMovimientos(ms);
  }

  const filtradas = cajas.filter((c) => c.codigo.toLowerCase().includes(busqueda.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cajas"
        description="Puntos de venta, asignaciones y turnos."
        actions={<Button onClick={abrirCrear}><Plus className="h-4 w-4" /> Nueva caja</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard titulo="Cajas totales" valor={String(cajas.length)} icono={<CreditCard className="h-5 w-5" />} cargando={cargando} />
        <StatCard titulo="Cajas activas" valor={String(cajas.filter((c) => c.activa).length)} tono="success" icono={<CreditCard className="h-5 w-5" />} cargando={cargando} />
        <StatCard titulo="Turnos abiertos" valor={String(turnos.filter((t) => !t.cerrado_en).length)} tono="warning" icono={<CreditCard className="h-5 w-5" />} cargando={cargando} />
      </div>

      <Tabs defaultValue="cajas">
        <TabsList>
          <TabsTrigger value="cajas">Cajas</TabsTrigger>
          <TabsTrigger value="turnos">Turnos</TabsTrigger>
        </TabsList>

        <TabsContent value="cajas" className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar caja…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
          </div>
          {cargando ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <DataTable
              rows={filtradas}
              rowKey={(c) => c.id}
              columns={[
                {
                  key: 'codigo',
                  header: 'Caja',
                  render: (c) => (
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <CreditCard className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-semibold text-foreground">{c.codigo}</p>
                    </div>
                  ),
                },
                { key: 'sucursal', header: 'Sucursal', render: (c) => <span className="text-sm text-muted-foreground">{nombreSucursal(c.sucursal_id)}</span> },
                {
                  key: 'cajero',
                  header: 'Cajero asignado',
                  render: (c) => {
                    const a = asignaciones.find((x) => x.caja_id === c.id && x.activa);
                    return <span className="text-sm">{a ? nombreUsuario(a.usuario_id) : <em className="text-muted-foreground">Sin asignar</em>}</span>;
                  },
                },
                {
                  key: 'estado',
                  header: 'Estado',
                  render: (c) => <Badge variant={c.activa ? 'default' : 'secondary'}>{c.activa ? 'Activa' : 'Inactiva'}</Badge>,
                },
                {
                  key: 'acciones',
                  header: '',
                  render: (c) => (
                    <Button size="sm" variant="outline" onClick={() => setAsignarDialogo(c)}>
                      Asignar cajero
                    </Button>
                  ),
                },
              ]}
            />
          )}
        </TabsContent>

        <TabsContent value="turnos">
          {cargando ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <DataTable
              rows={turnosVisibles}
              rowKey={(t) => t.id}
              columns={[
                { key: 'caja', header: 'Caja', render: (t) => <span className="text-sm font-medium">{cajas.find((c) => c.id === t.caja_id)?.codigo}</span> },
                { key: 'usuario', header: 'Cajero', render: (t) => <span className="text-sm">{nombreUsuario(t.usuario_id)}</span> },
                { key: 'apertura', header: 'Apertura', render: (t) => <span className="text-sm text-muted-foreground">{formatDateTime(t.abierto_en)}</span> },
                { key: 'cierre', header: 'Cierre', render: (t) => <span className="text-sm text-muted-foreground">{t.cerrado_en ? formatDateTime(t.cerrado_en) : <Badge className="text-[10px]">Abierto</Badge>}</span> },
                { key: 'apertura_m', header: 'Monto inicial', render: (t) => <span className="text-sm">{formatCurrency(t.monto_apertura)}</span> },
                { key: 'cierre_m', header: 'Monto final', render: (t) => <span className="text-sm font-semibold">{t.monto_cierre != null ? formatCurrency(t.monto_cierre) : '—'}</span> },
                {
                  key: 'acciones',
                  header: '',
                  render: (t) => (
                    <Button size="sm" variant="outline" onClick={() => verMovimientos(t)}>
                      Movimientos
                    </Button>
                  ),
                },
              ]}
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={movimientos.length > 0} onOpenChange={(open) => !open && setMovimientos([])}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Movimientos del turno</DialogTitle>
          </DialogHeader>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {movimientos.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <div>
                  <p className="text-xs font-semibold capitalize text-foreground">{m.tipo}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDateTime(m.fecha)}</p>
                </div>
                <span className={`text-sm font-bold ${m.monto >= 0 ? 'text-emerald-700' : 'text-destructive'}`}>
                  {formatCurrency(m.monto)}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear caja</DialogTitle>
          </DialogHeader>
          <form onSubmit={crear} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="caja-codigo">Código identificador</Label>
              <Input id="caja-codigo" placeholder="CAJA-04" value={codigo} onChange={(e) => setCodigo(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Sucursal</Label>
              <Select value={sucursalNuevaId} onValueChange={setSucursalNuevaId} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                <SelectContent>
                  {sucursales.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Cajeros asignados a esta caja</Label>
              <div className="max-h-40 overflow-y-auto rounded-lg border border-border p-2 space-y-1">
                {cajeros.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-2">No hay cajeros creados en esta sucursal.</p>
                ) : (
                  cajeros.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => toggleCajero(u.id)}
                      className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm transition-colors ${
                        cajerosSeleccionados.includes(u.id) ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-muted'
                      }`}
                    >
                      <span>{u.nombre}</span>
                      {cajerosSeleccionados.includes(u.id) && <Check className="h-4 w-4" />}
                    </button>
                  ))
                )}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={guardando || !sucursalNuevaId}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear caja
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={asignarDialogo !== null} onOpenChange={(open) => !open && setAsignarDialogo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar cajero a {asignarDialogo?.codigo}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Cajero</Label>
              <Select value={cajeroAsignarId} onValueChange={setCajeroAsignarId}>
                <SelectTrigger><SelectValue placeholder="Seleccionar cajero…" /></SelectTrigger>
                <SelectContent>
                  {cajeros.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={asignar} disabled={!cajeroAsignarId}>Asignar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function CajasPage() {
  return (
    <RequireSesion roles={['admin']}>
      <CajasContent />
    </RequireSesion>
  );
}