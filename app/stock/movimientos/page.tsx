'use client';

import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Loader2, Repeat, Plus } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatDateTime } from '@/lib/wendigo/format';
import { PageHeader } from '@/components/wendigo/page-parts';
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
import type { MovimientoStock, Producto, Sucursal, Transferencia } from '@/lib/wendigo/types';

const TIPOS: { valor: MovimientoStock['tipo']; label: string }[] = [
  { valor: 'entrada', label: 'Entrada' },
  { valor: 'salida', label: 'Salida' },
  { valor: 'ajuste', label: 'Ajuste (±)' },
];

function MovimientosContent() {
  const { usuario, empresa, sucursalActiva } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [movs, setMovs] = useState<MovimientoStock[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [transferencias, setTransferencias] = useState<Transferencia[]>([]);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [dialogoTransf, setDialogoTransf] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({
    tipo: 'entrada' as MovimientoStock['tipo'],
    producto_id: '',
    cantidad: '1',
    motivo: '',
  });
  const [formT, setFormT] = useState({ origen_id: '', destino_id: '', producto_id: '', cantidad: '1' });

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    const [ms, ps, sucs, trs] = await Promise.all([
      DataAdapter.listarMovimientosStock(empresa.id, sucursalActiva?.id ?? null),
      DataAdapter.listarProductos(empresa.id),
      DataAdapter.listarSucursales(empresa.id),
      DataAdapter.listarTransferencias(empresa.id),
    ]);
    setMovs(ms); setProductos(ps); setSucursales(sucs); setTransferencias(trs);
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresa?.id, sucursalActiva?.id]);

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa || !usuario || !form.producto_id) return;
    setGuardando(true);
    const destino = form.tipo === 'entrada' ? (sucursalActiva?.id ?? sucursales[0]?.id) : (sucursalActiva?.id ?? sucursales[0]?.id);
    await DataAdapter.registrarMovimientoStock({
      empresa_id: empresa.id,
      sucursal_id: destino!,
      producto_id: form.producto_id,
      tipo: form.tipo,
      cantidad: Number(form.cantidad),
      motivo: form.motivo || 'Registro manual',
      fecha: new Date().toISOString(),
      usuario_id: usuario.id,
    });
    setGuardando(false);
    setDialogoAbierto(false);
    setForm({ tipo: 'entrada', producto_id: '', cantidad: '1', motivo: '' });
    toast({ title: 'Movimiento registrado', description: 'El inventario fue actualizado.' });
    void cargar();
  }

  async function crearTransferencia(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa || !formT.origen_id || !formT.destino_id || !formT.producto_id) return;
    setGuardando(true);
    await DataAdapter.crearTransferencia({
      empresa_id: empresa.id,
      origen_id: formT.origen_id,
      destino_id: formT.destino_id,
      fecha: new Date().toISOString(),
      estado: 'pendiente',
      detalles: [{ producto_id: formT.producto_id, cantidad: Number(formT.cantidad) }],
    });
    setGuardando(false);
    setDialogoTransf(false);
    setFormT({ origen_id: '', destino_id: '', producto_id: '', cantidad: '1' });
    toast({ title: 'Transferencia creada', description: 'Quedó pendiente de recepción.' });
    void cargar();
  }

  const estadoBadge = (estado: Transferencia['estado']) => {
    if (estado === 'recibida') return <Badge variant="outline">Recibida</Badge>;
    if (estado === 'en_transito') return <Badge variant="secondary" className="bg-amber-100 text-amber-800">En tránsito</Badge>;
    return <Badge>Pendiente</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Movimientos de stock"
        description="Entradas, salidas, ajustes y transferencias con trazabilidad."
        actions={
          <>
            <Button variant="outline" onClick={() => setDialogoTransf(true)}><Repeat className="h-4 w-4" /> Transferir</Button>
            <Button onClick={() => setDialogoAbierto(true)}><Plus className="h-4 w-4" /> Registrar movimiento</Button>
          </>
        }
      />

      <Tabs defaultValue="movimientos">
        <TabsList>
          <TabsTrigger value="movimientos">Historial</TabsTrigger>
          <TabsTrigger value="transferencias">Transferencias</TabsTrigger>
        </TabsList>

        <TabsContent value="movimientos">
          {cargando ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <DataTable
              rows={[...movs].sort((a, b) => b.fecha.localeCompare(a.fecha))}
              rowKey={(m) => m.id}
              columns={[
                { key: 'fecha', header: 'Fecha', render: (m) => <span className="text-xs text-muted-foreground">{formatDateTime(m.fecha)}</span> },
                { key: 'producto', header: 'Producto', render: (m) => <span className="text-sm font-medium">{productos.find((p) => p.id === m.producto_id)?.nombre}</span> },
                {
                  key: 'tipo',
                  header: 'Tipo',
                  render: (m) => (
                    <Badge variant="outline" className="gap-1 text-[10px] capitalize">
                      {m.tipo === 'entrada' ? <ArrowDownLeft className="h-3 w-3 text-emerald-700" /> : m.tipo === 'salida' ? <ArrowUpRight className="h-3 w-3 text-destructive" /> : <Repeat className="h-3 w-3" />}
                      {m.tipo}
                    </Badge>
                  ),
                },
                {
                  key: 'cantidad',
                  header: 'Cantidad',
                  render: (m) => (
                    <span className={`text-sm font-bold ${m.tipo === 'salida' ? 'text-destructive' : 'text-emerald-700'}`}>
                      {m.tipo === 'salida' ? '−' : '+'}{Math.abs(m.cantidad)}
                    </span>
                  ),
                },
                { key: 'motivo', header: 'Motivo', render: (m) => <span className="text-xs text-muted-foreground">{m.motivo}</span> },
              ]}
            />
          )}
        </TabsContent>

        <TabsContent value="transferencias">
          {cargando ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <DataTable
              rows={transferencias}
              rowKey={(t) => t.id}
              columns={[
                {
                  key: 'ruta',
                  header: 'Origen → Destino',
                  render: (t) => (
                    <span className="text-sm">
                      {sucursales.find((s) => s.id === t.origen_id)?.nombre} → {sucursales.find((s) => s.id === t.destino_id)?.nombre}
                    </span>
                  ),
                },
                { key: 'fecha', header: 'Fecha', render: (t) => <span className="text-xs text-muted-foreground">{formatDateTime(t.fecha)}</span> },
                {
                  key: 'detalle',
                  header: 'Detalle',
                  render: (t) => (
                    <span className="text-xs text-muted-foreground">
                      {t.detalles.map((d) => `${productos.find((p) => p.id === d.producto_id)?.nombre} × ${d.cantidad}`).join(', ')}
                    </span>
                  ),
                },
                { key: 'estado', header: 'Estado', render: (t) => estadoBadge(t.estado) },
              ]}
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar movimiento de stock</DialogTitle>
          </DialogHeader>
          <form onSubmit={registrar} className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <div className="grid grid-cols-3 gap-2">
                {TIPOS.map((t) => (
                  <button
                    type="button"
                    key={t.valor}
                    onClick={() => setForm({ ...form, tipo: t.valor })}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${form.tipo === t.valor ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Producto</Label>
              <Select value={form.producto_id} onValueChange={(v) => setForm({ ...form, producto_id: v })} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                <SelectContent>
                  {productos.map((p) => <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="ms-cant">Cantidad</Label>
                <Input id="ms-cant" type="number" min="1" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ms-motivo">Motivo</Label>
                <Input id="ms-motivo" value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Reposición, merma…" />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Registrar
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogoTransf} onOpenChange={setDialogoTransf}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva transferencia entre depósitos</DialogTitle>
          </DialogHeader>
          <form onSubmit={crearTransferencia} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Origen</Label>
                <Select value={formT.origen_id} onValueChange={(v) => setFormT({ ...formT, origen_id: v })} required>
                  <SelectTrigger><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                  <SelectContent>
                    {sucursales.map((s) => <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Destino</Label>
                <Select value={formT.destino_id} onValueChange={(v) => setFormT({ ...formT, destino_id: v })} required>
                  <SelectTrigger><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                  <SelectContent>
                    {sucursales.map((s) => <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Producto</Label>
              <Select value={formT.producto_id} onValueChange={(v) => setFormT({ ...formT, producto_id: v })} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                <SelectContent>
                  {productos.map((p) => <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tr-cant">Cantidad</Label>
              <Input id="tr-cant" type="number" min="1" value={formT.cantidad} onChange={(e) => setFormT({ ...formT, cantidad: e.target.value })} required />
            </div>
            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear transferencia
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function MovimientosStockPage() {
  return (
    <RequireSesion roles={['stockeador', 'admin']}>
      <MovimientosContent />
    </RequireSesion>
  );
}
