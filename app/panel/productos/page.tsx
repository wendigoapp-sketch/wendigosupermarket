'use client';

import { useEffect, useState } from 'react';
import { Loader2, Package, Plus, Search } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency } from '@/lib/wendigo/format';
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
import { useToast } from '@/hooks/use-toast';
import type { Categoria, Inventario, Producto, Sucursal } from '@/lib/wendigo/types';

function ProductosContent() {
  const { empresa, sucursalActiva } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [inventario, setInventario] = useState<Inventario[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas');
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({
    nombre: '', sku: '', codigo_barras: '', descripcion: '', categoria_id: '',
    precio_costo: '', precio_venta: '',
  });

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    const [ps, cs, inv] = await Promise.all([
      DataAdapter.listarProductos(empresa.id),
      DataAdapter.listarCategorias(empresa.id),
      DataAdapter.listarInventario(empresa.id, sucursalActiva?.id ?? null),
    ]);
    setProductos(ps);
    setCategorias(cs);
    setInventario(inv);
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresa?.id, sucursalActiva?.id]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa) return;
    setGuardando(true);
    await DataAdapter.crearProducto({
      empresa_id: empresa.id,
      categoria_id: form.categoria_id,
      nombre: form.nombre,
      sku: form.sku,
      codigo_barras: form.codigo_barras,
      descripcion: form.descripcion,
      precio_costo: Number(form.precio_costo),
      precio_venta: Number(form.precio_venta),
      unidad: 'unidad',
      activo: true,
    });
    setGuardando(false);
    setDialogoAbierto(false);
    setForm({ nombre: '', sku: '', codigo_barras: '', descripcion: '', categoria_id: '', precio_costo: '', precio_venta: '' });
    toast({ title: 'Producto creado', description: form.nombre });
    void cargar();
  }

  const stockDe = (productoId: string) =>
    inventario.filter((i) => i.producto_id === productoId).reduce((s, i) => s + i.cantidad, 0);

  const filtrados = productos.filter((p) => {
    const q = busqueda.toLowerCase();
    const coincide =
      p.nombre.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.codigo_barras.includes(q);
    const cat = categoriaFiltro === 'todas' || p.categoria_id === categoriaFiltro;
    return coincide && cat;
  });

  const bajoStock = inventario.filter((i) => i.cantidad <= i.stock_minimo).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Productos"
        description="Catálogo, precios y códigos de barras."
        actions={<Button onClick={() => setDialogoAbierto(true)}><Plus className="h-4 w-4" /> Nuevo producto</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard titulo="Productos activos" valor={String(productos.length)} icono={<Package className="h-5 w-5" />} cargando={cargando} />
        <StatCard titulo="Categorías" valor={String(categorias.length)} cargando={cargando} />
        <StatCard titulo="Bajo stock" valor={String(bajoStock)} tono={bajoStock ? 'warning' : 'default'} cargando={cargando} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por nombre, SKU o código…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
        </div>
        <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
          <SelectTrigger className="w-full sm:w-[200px] bg-card"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las categorías</SelectItem>
            {categorias.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {cargando ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <DataTable
          rows={filtrados}
          rowKey={(p) => p.id}
          columns={[
            {
              key: 'producto',
              header: 'Producto',
              render: (p) => (
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-secondary-foreground">
                    {p.nombre.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{p.nombre}</p>
                    <p className="text-xs text-muted-foreground">{p.sku} · {p.codigo_barras}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'categoria',
              header: 'Categoría',
              render: (p) => <Badge variant="outline">{categorias.find((c) => c.id === p.categoria_id)?.nombre ?? '—'}</Badge>,
            },
            { key: 'costo', header: 'Costo', render: (p) => <span className="text-sm text-muted-foreground">{formatCurrency(p.precio_costo)}</span> },
            { key: 'venta', header: 'Venta', render: (p) => <span className="text-sm font-bold">{formatCurrency(p.precio_venta)}</span> },
            {
              key: 'stock',
              header: 'Stock',
              render: (p) => {
                const s = stockDe(p.id);
                return <Badge variant={s === 0 ? 'destructive' : 'secondary'}>{s}</Badge>;
              },
            },
          ]}
        />
      )}

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nuevo producto</DialogTitle>
          </DialogHeader>
          <form onSubmit={crear} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="p-nombre">Nombre</Label>
              <Input id="p-nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="p-sku">SKU</Label>
                <Input id="p-sku" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-cb">Código de barras</Label>
                <Input id="p-cb" value={form.codigo_barras} onChange={(e) => setForm({ ...form, codigo_barras: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Categoría</Label>
              <Select value={form.categoria_id} onValueChange={(v) => setForm({ ...form, categoria_id: v })} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar…" /></SelectTrigger>
                <SelectContent>
                  {categorias.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="p-cost">Precio de costo</Label>
                <Input id="p-cost" type="number" min="0" step="0.01" value={form.precio_costo} onChange={(e) => setForm({ ...form, precio_costo: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-vta">Precio de venta</Label>
                <Input id="p-vta" type="number" min="0" step="0.01" value={form.precio_venta} onChange={(e) => setForm({ ...form, precio_venta: e.target.value })} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-desc">Descripción</Label>
              <Input id="p-desc" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
            </div>
            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear producto
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ProductosPage() {
  return (
    <RequireSesion roles={['admin']}>
      <ProductosContent />
    </RequireSesion>
  );
}
