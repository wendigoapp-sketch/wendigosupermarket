'use client';

import { useEffect, useState } from 'react';
import { Loader2, Megaphone, Plus } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatDate } from '@/lib/wendigo/format';
import { PageHeader, EmptyState } from '@/components/wendigo/page-parts';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useToast } from '@/hooks/use-toast';
import type { Producto, Promocion } from '@/lib/wendigo/types';

function PromocionesContent() {
  const { empresa } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({
    nombre: '', tipo: 'descuento' as Promocion['tipo'], valor: '',
    desde: '', hasta: '', productos: [] as string[],
  });

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    const [prs, ps] = await Promise.all([
      DataAdapter.listarPromociones(empresa.id),
      DataAdapter.listarProductos(empresa.id),
    ]);
    setPromociones(prs);
    setProductos(ps);
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresa?.id]);

  function toggleProducto(id: string) {
    setForm((f) => ({
      ...f,
      productos: f.productos.includes(id) ? f.productos.filter((p) => p !== id) : [...f.productos, id],
    }));
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa) return;
    setGuardando(true);
    await DataAdapter.crearPromocion({
      empresa_id: empresa.id,
      nombre: form.nombre,
      tipo: form.tipo,
      valor: Number(form.valor) || 0,
      desde: form.desde,
      hasta: form.hasta,
      activa: true,
      producto_ids: form.productos,
    });
    setGuardando(false);
    setDialogoAbierto(false);
    setForm({ nombre: '', tipo: 'descuento', valor: '', desde: '', hasta: '', productos: [] });
    toast({ title: 'Promoción creada', description: form.nombre });
    void cargar();
  }

  const tipoLabel = (t: Promocion['tipo']) =>
    t === '2x1' ? '2x1' : t === 'descuento' ? 'Descuento' : 'Precio especial';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promociones"
        description="Ofertas visibles en la vidriera y aplicables en caja."
        actions={<Button onClick={() => setDialogoAbierto(true)}><Plus className="h-4 w-4" /> Nueva promoción</Button>}
      />

      {cargando ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 w-full" />)}
        </div>
      ) : promociones.length === 0 ? (
        <EmptyState icono={<Megaphone className="h-10 w-10" />} titulo="Sin promociones" mensaje="Creá la primera promoción para mostrarla en la vidriera." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {promociones.map((pm) => (
            <div key={pm.id} className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Megaphone className="h-5 w-5" />
                </span>
                <Badge variant={pm.activa ? 'default' : 'secondary'}>{pm.activa ? 'Activa' : 'Pausada'}</Badge>
              </div>
              <p className="mt-3 text-sm font-bold text-foreground">{pm.nombre}</p>
              <p className="text-xs text-muted-foreground">
                {tipoLabel(pm.tipo)}
                {pm.tipo === 'descuento' && pm.valor > 0 ? ` ${pm.valor}%` : ''}
                {pm.tipo === 'precio_especial' && pm.valor > 0 ? `: ${formatCurrencyCorto(pm.valor)}` : ''}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {formatDate(pm.desde)} — {formatDate(pm.hasta)}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {pm.producto_ids.length} producto(s)
              </p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nueva promoción</DialogTitle>
          </DialogHeader>
          <form onSubmit={crear} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pm-nombre">Nombre</Label>
              <Input id="pm-nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v as Promocion['tipo'] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="descuento">Descuento %</SelectItem>
                    <SelectItem value="2x1">2x1</SelectItem>
                    <SelectItem value="precio_especial">Precio especial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pm-valor">{form.tipo === 'descuento' ? 'Porcentaje' : form.tipo === 'precio_especial' ? 'Precio' : 'Valor'}</Label>
                <Input id="pm-valor" type="number" min="0" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} disabled={form.tipo === '2x1'} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="pm-desde">Desde</Label>
                <Input id="pm-desde" type="date" value={form.desde} onChange={(e) => setForm({ ...form, desde: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pm-hasta">Hasta</Label>
                <Input id="pm-hasta" type="date" value={form.hasta} onChange={(e) => setForm({ ...form, hasta: e.target.value })} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Productos incluidos</Label>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-border p-3">
                {productos.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={form.productos.includes(p.id)} onCheckedChange={() => toggleProducto(p.id)} />
                    {p.nombre}
                  </label>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear promoción
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatCurrencyCorto(v: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(v);
}

export default function PromocionesPage() {
  return (
    <RequireSesion roles={['admin']}>
      <PromocionesContent />
    </RequireSesion>
  );
}
