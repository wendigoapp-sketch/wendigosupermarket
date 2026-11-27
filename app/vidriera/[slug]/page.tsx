'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Leaf, Megaphone, Search, Store } from 'lucide-react';
import { Logo } from '@/components/wendigo/logo';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { formatCurrency } from '@/lib/wendigo/format';
import { EmptyState } from '@/components/wendigo/page-parts';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { Empresa, Producto, Promocion, PublicacionVidriera } from '@/lib/wendigo/types';

export default function VidrieraPublicaPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? '';
  const [cargando, setCargando] = useState(true);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [publicaciones, setPublicaciones] = useState<PublicacionVidriera[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [categorias, setCategorias] = useState<string[]>([]);

  useEffect(() => {
    if (!slug) return;
    setCargando(true);
    void (async () => {
      const empresas = await DataAdapter.listarEmpresas();
      const encontrada = empresas.find((e) => e.slug === slug && e.activa) ?? null;
      if (!encontrada) {
        setNoEncontrada(true);
        setCargando(false);
        return;
      }
      setEmpresa(encontrada);
      const [pvs, ps, pms] = await Promise.all([
        DataAdapter.listarPublicaciones(encontrada.id),
        DataAdapter.listarProductos(encontrada.id),
        DataAdapter.listarPromociones(encontrada.id),
      ]);
      const publicadas = pvs.filter((pv) => pv.publicada);
      setPublicaciones(publicadas);
      setProductos(ps);
      setPromociones(pms.filter((pm) => pm.activa));
      const cats = Array.from(
        new Set(
          publicadas
            .map((pv) => ps.find((p) => p.id === pv.producto_id)?.categoria_id)
            .filter((c): c is string => Boolean(c))
        )
      );
      setCategorias(cats);
      setCargando(false);
    })();
  }, [slug]);

  const visibles = useMemo(() => {
    const q = busqueda.toLowerCase();
    return publicaciones
      .map((pv) => {
        const p = productos.find((x) => x.id === pv.producto_id);
        if (!p) return null;
        const promo = promociones.find((pm) => pm.producto_ids.includes(p.id));
        return { pub: pv, prod: p, promo } as { pub: PublicacionVidriera; prod: Producto; promo?: Promocion };
      })
      .filter((f): f is { pub: PublicacionVidriera; prod: Producto; promo?: Promocion } => f !== null)
      .filter((f) => !q || f.prod.nombre.toLowerCase().includes(q) || f.prod.descripcion.toLowerCase().includes(q))
      .filter((f) => categoriaFiltro === 'todas' || f.prod.categoria_id === categoriaFiltro)
      .sort((a, b) => Number(b.pub.destacada) - Number(a.pub.destacada));
  }, [publicaciones, productos, promociones, busqueda, categoriaFiltro]);

  const nombreCategoria = (id: string) => {
    switch (id) {
      case 'cat-1': return 'Almacén';
      case 'cat-2': return 'Bebidas';
      case 'cat-3': return 'Limpieza';
      case 'cat-4': return 'Panadería';
      default: return id;
    }
  };

  if (cargando) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <div className="flex justify-center"><Logo /></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 w-full" />)}
          </div>
        </div>
      </div>
    );
  }

  if (noEncontrada || !empresa) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <Logo />
        <p className="text-lg font-semibold text-foreground">Vidriera no disponible</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          La tienda que buscás no existe o no está activa en este momento.
        </p>
      </div>
    );
  }

  const destacados = visibles.filter((f) => f.pub.destacada);

  return (
    <div className="min-h-screen bg-background">
      {/* Encabezado */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 py-8 text-center sm:py-10">
          <Logo />
          <div className="flex items-center gap-2 text-primary">
            <Store className="h-4 w-4" />
            <span className="text-sm font-semibold uppercase tracking-wide">{empresa.nombre}</span>
          </div>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar productos…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="pl-9 bg-background"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            <button
              onClick={() => setCategoriaFiltro('todas')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${categoriaFiltro === 'todas' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}
            >
              Todos
            </button>
            {categorias.map((c) => (
              <button
                key={c}
                onClick={() => setCategoriaFiltro(c)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${categoriaFiltro === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}
              >
                {nombreCategoria(c)}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Promociones activas */}
        {promociones.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2">
            {promociones.map((pm) => (
              <Badge key={pm.id} className="gap-1.5 bg-primary/10 text-primary hover:bg-primary/10">
                <Megaphone className="h-3 w-3" /> {pm.nombre}
              </Badge>
            ))}
          </div>
        )}

        {/* Destacados */}
        {destacados.length > 0 && categoriaFiltro === 'todas' && !busqueda && (
          <section className="mb-10">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
              <Leaf className="h-5 w-5 text-primary" /> Destacados
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {destacados.map((f) => (
                <ProductoCard key={f.prod.id} item={f} destacado />
              ))}
            </div>
          </section>
        )}

        {/* Catálogo */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-foreground">
            {categoriaFiltro === 'todas' && !busqueda ? 'Catálogo' : 'Resultados'}
          </h2>
          {visibles.length === 0 ? (
            <EmptyState icono={<Search className="h-10 w-10" />} titulo="No encontramos productos" mensaje="Probá con otra búsqueda o categoría." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibles.map((f) => (
                <ProductoCard key={f.prod.id} item={f} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 text-center">
          <Logo />
          <p className="text-xs text-muted-foreground">
            {empresa.nombre} · Vendido y distribuido con WendigoMarket
          </p>
        </div>
      </footer>
    </div>
  );
}

function ProductoCard({
  item,
  destacado = false,
}: {
  item: { prod: Producto; promo?: Promocion };
  destacado?: boolean;
}) {
  const { prod, promo } = item;
  let precioFinal = prod.precio_venta;
  if (promo?.tipo === 'descuento') precioFinal = Math.round(prod.precio_venta * (1 - promo.valor / 100));
  if (promo?.tipo === 'precio_especial') precioFinal = promo.valor;

  return (
    <div
      className={`group flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        destacado ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
      }`}
    >
      <div className="flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-secondary to-accent">
        <span className="text-3xl font-black tracking-tight text-primary/70">
          {prod.nombre.slice(0, 2).toUpperCase()}
        </span>
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        {destacado && <Badge className="mb-1.5 w-fit text-[10px]">Destacado</Badge>}
        <p className="text-sm font-bold text-foreground">{prod.nombre}</p>
        <p className="mt-0.5 line-clamp-2 flex-1 text-xs text-muted-foreground">{prod.descripcion}</p>
        <div className="mt-3 flex items-baseline gap-2">
          <span className={`text-lg font-bold ${promo ? 'text-primary' : 'text-foreground'}`}>
            {formatCurrency(precioFinal)}
          </span>
          {promo && precioFinal < prod.precio_venta && (
            <span className="text-xs text-muted-foreground line-through">{formatCurrency(prod.precio_venta)}</span>
          )}
        </div>
        {promo && <Badge variant="outline" className="mt-1.5 w-fit text-[10px] text-primary">{promo.nombre}</Badge>}
      </div>
    </div>
  );
}
