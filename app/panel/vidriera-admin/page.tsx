'use client';

import { useEffect, useState } from 'react';
import { Eye, Megaphone, Search, Star } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency } from '@/lib/wendigo/format';
import { PageHeader, EmptyState } from '@/components/wendigo/page-parts';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Producto, Promocion, PublicacionVidriera } from '@/lib/wendigo/types';

function VidrieraAdminContent() {
  const { empresa } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [publicaciones, setPublicaciones] = useState<PublicacionVidriera[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [busqueda, setBusqueda] = useState('');

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    const [pvs, ps, pms] = await Promise.all([
      DataAdapter.listarPublicaciones(empresa.id),
      DataAdapter.listarProductos(empresa.id),
      DataAdapter.listarPromociones(empresa.id),
    ]);
    setPublicaciones(pvs);
    setProductos(ps);
    setPromociones(pms);
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresa?.id]);

  async function alternarPublicacion(pv: PublicacionVidriera, publicada: boolean) {
    await DataAdapter.actualizarPublicacion(pv.id, { publicada });
    toast({ title: publicada ? 'Producto publicado en la vidriera' : 'Producto retirado de la vidriera' });
    void cargar();
  }

  async function alternarDestacada(pv: PublicacionVidriera, destacada: boolean) {
    await DataAdapter.actualizarPublicacion(pv.id, { destacada });
    void cargar();
  }

  const promoDe = (productoId: string) =>
    promociones.find((pm) => pm.activa && pm.producto_ids.includes(productoId));

  const filtrados = publicaciones.filter((pv) => {
    const p = productos.find((x) => x.id === pv.producto_id);
    return p?.nombre.toLowerCase().includes(busqueda.toLowerCase());
  });

  const noPublicados = productos.filter((p) => !publicaciones.some((pv) => pv.producto_id === p.id));

  async function publicar(productoId: string) {
    if (!empresa) return;
    await DataAdapter.crearPublicacion({ empresa_id: empresa.id, producto_id: productoId, publicada: true, destacada: false });
    toast({ title: 'Producto publicado' });
    void cargar();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vidriera pública"
        description="Elegí qué productos muestra el catálogo público de tu empresa."
        actions={
          empresa && (
            <Button variant="outline" onClick={() => window.open(`/vidriera/${empresa.slug}`, '_blank')}>
              <Eye className="h-4 w-4" /> Ver vidriera
            </Button>
          )
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar producto…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
      </div>

      {cargando ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 w-full" />)}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtrados.map((pv) => {
              const p = productos.find((x) => x.id === pv.producto_id);
              if (!p) return null;
              const promo = promoDe(p.id);
              return (
                <div key={pv.id} className={`rounded-xl border bg-card p-5 shadow-sm transition-opacity ${pv.publicada ? 'border-border' : 'border-dashed border-border opacity-70'}`}>
                  <div className="flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-sm font-bold text-secondary-foreground">
                      {p.nombre.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {pv.publicada && (
                        <Button
                          size="icon"
                          variant={pv.destacada ? 'default' : 'outline'}
                          className="h-8 w-8"
                          onClick={() => alternarDestacada(pv, !pv.destacada)}
                          aria-label="Destacar"
                        >
                          <Star className="h-4 w-4" />
                        </Button>
                      )}
                      <Switch checked={pv.publicada} onCheckedChange={(v) => alternarPublicacion(pv, v)} />
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-bold text-foreground">{p.nombre}</p>
                  <p className="text-xs text-muted-foreground">{p.descripcion}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm font-bold text-primary">{formatCurrency(p.precio_venta)}</span>
                    {promo && <Badge className="text-[10px]">{promo.nombre}</Badge>}
                    {pv.destacada && <Badge variant="outline" className="text-[10px]">Destacado</Badge>}
                  </div>
                </div>
              );
            })}
          </div>

          {noPublicados.length > 0 && (
            <div>
              <p className="mb-3 text-sm font-semibold text-muted-foreground">Productos sin publicar</p>
              <div className="flex flex-wrap gap-2">
                {noPublicados.map((p) => (
                  <Button key={p.id} variant="outline" size="sm" onClick={() => publicar(p.id)} className="gap-1.5">
                    <Megaphone className="h-3.5 w-3.5" /> {p.nombre}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {filtrados.length === 0 && (
            <EmptyState icono={<Megaphone className="h-10 w-10" />} titulo="Sin publicaciones" mensaje="Publicá productos desde la lista de abajo." />
          )}
        </>
      )}
    </div>
  );
}

export default function VidrieraAdminPage() {
  return (
    <RequireSesion roles={['admin']}>
      <VidrieraAdminContent />
    </RequireSesion>
  );
}
