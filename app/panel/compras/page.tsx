'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Search, Truck } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, formatDate } from '@/lib/wendigo/format';
import { PageHeader, StatCard } from '@/components/wendigo/page-parts';
import { DataTable } from '@/components/wendigo/data-table';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import type { Compra, Producto, Proveedor } from '@/lib/wendigo/types';

function ComprasContent() {
  const { empresa, sucursalActiva } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [dialogoProveedor, setDialogoProveedor] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [formProv, setFormProv] = useState({ nombre: '', cuit: '', telefono: '', email: '' });
  const [compraDetalle, setCompraDetalle] = useState<Compra | null>(null);

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    const [cs, prs, ps] = await Promise.all([
      DataAdapter.listarCompras(empresa.id),
      DataAdapter.listarProveedores(empresa.id),
      DataAdapter.listarProductos(empresa.id),
    ]);
    setCompras(cs);
    setProveedores(prs);
    setProductos(ps);
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresa?.id]);

  async function crearProveedor(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa) return;
    setGuardando(true);
    await DataAdapter.crearProveedor({ empresa_id: empresa.id, ...formProv, activo: true });
    setGuardando(false);
    setDialogoProveedor(false);
    setFormProv({ nombre: '', cuit: '', telefono: '', email: '' });
    toast({ title: 'Proveedor creado', description: formProv.nombre });
    void cargar();
  }

  const totalMes = compras
    .filter((c) => c.fecha.slice(0, 7) === new Date().toISOString().slice(0, 7))
    .reduce((s, c) => s + c.total, 0);

  const filtradas = compras.filter((c) => c.numero.toLowerCase().includes(busqueda.toLowerCase()));
  const filtradosProv = proveedores.filter((p) => p.nombre.toLowerCase().includes(busqueda.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compras y proveedores"
        description="Abastecimiento y registro de compras."
        actions={<Button onClick={() => setDialogoProveedor(true)}><Plus className="h-4 w-4" /> Nuevo proveedor</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard titulo="Compras registradas" valor={String(compras.length)} icono={<Truck className="h-5 w-5" />} cargando={cargando} />
        <StatCard titulo="Compras del mes" valor={formatCurrency(totalMes)} tono="success" cargando={cargando} />
        <StatCard titulo="Proveedores activos" valor={String(proveedores.filter((p) => p.activo).length)} cargando={cargando} />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
      </div>

      <Tabs defaultValue="compras">
        <TabsList>
          <TabsTrigger value="compras">Compras</TabsTrigger>
          <TabsTrigger value="proveedores">Proveedores</TabsTrigger>
        </TabsList>

        <TabsContent value="compras">
          {cargando ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <DataTable
              rows={filtradas}
              rowKey={(c) => c.id}
              columns={[
                { key: 'numero', header: 'Compra', render: (c) => <span className="text-sm font-semibold">{c.numero}</span> },
                { key: 'proveedor', header: 'Proveedor', render: (c) => <span className="text-sm">{proveedores.find((p) => p.id === c.proveedor_id)?.nombre ?? '—'}</span> },
                { key: 'fecha', header: 'Fecha', render: (c) => <span className="text-sm text-muted-foreground">{formatDate(c.fecha)}</span> },
                { key: 'items', header: 'Ítems', render: (c) => <span className="text-sm">{c.detalles.length}</span> },
                { key: 'total', header: 'Total', render: (c) => <span className="text-sm font-bold">{formatCurrency(c.total)}</span> },
                {
                  key: 'acciones',
                  header: '',
                  render: (c) => (
                    <Button size="sm" variant="outline" onClick={() => setCompraDetalle(c)}>
                      Detalle
                    </Button>
                  ),
                },
              ]}
            />
          )}
        </TabsContent>

        <TabsContent value="proveedores">
          {cargando ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <DataTable
              rows={filtradosProv}
              rowKey={(p) => p.id}
              columns={[
                { key: 'nombre', header: 'Proveedor', render: (p) => <span className="text-sm font-semibold">{p.nombre}</span> },
                { key: 'cuit', header: 'CUIT', render: (p) => <span className="text-sm text-muted-foreground">{p.cuit}</span> },
                { key: 'contacto', header: 'Contacto', render: (p) => <span className="text-xs text-muted-foreground">{p.telefono} · {p.email}</span> },
                { key: 'estado', header: 'Estado', render: (p) => <Badge variant={p.activo ? 'default' : 'secondary'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge> },
              ]}
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={compraDetalle !== null} onOpenChange={(open) => !open && setCompraDetalle(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Compra {compraDetalle?.numero}</DialogTitle>
          </DialogHeader>
          {compraDetalle && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                {proveedores.find((p) => p.id === compraDetalle.proveedor_id)?.nombre} · {formatDate(compraDetalle.fecha)}
              </p>
              {compraDetalle.detalles.map((d) => {
                const prod = productos.find((p) => p.id === d.producto_id);
                return (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
                    <span>{prod?.nombre}</span>
                    <span className="text-muted-foreground">
                      {d.cantidad} × {formatCurrency(d.costo_unitario)}
                    </span>
                  </div>
                );
              })}
              <div className="flex justify-between border-t border-border pt-3 text-sm font-bold">
                <span>Total</span>
                <span>{formatCurrency(compraDetalle.total)}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={dialogoProveedor} onOpenChange={setDialogoProveedor}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo proveedor</DialogTitle>
          </DialogHeader>
          <form onSubmit={crearProveedor} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pr-nombre">Nombre</Label>
              <Input id="pr-nombre" value={formProv.nombre} onChange={(e) => setFormProv({ ...formProv, nombre: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="pr-cuit">CUIT</Label>
                <Input id="pr-cuit" value={formProv.cuit} onChange={(e) => setFormProv({ ...formProv, cuit: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pr-tel">Teléfono</Label>
                <Input id="pr-tel" value={formProv.telefono} onChange={(e) => setFormProv({ ...formProv, telefono: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pr-email">Email</Label>
              <Input id="pr-email" type="email" value={formProv.email} onChange={(e) => setFormProv({ ...formProv, email: e.target.value })} />
            </div>
            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear proveedor
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ComprasPage() {
  return (
    <RequireSesion roles={['admin']}>
      <ComprasContent />
    </RequireSesion>
  );
}
