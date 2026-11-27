'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Box,
  Building2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
  X,
  AlertTriangle,
} from 'lucide-react';
import { Logo } from './logo';
import { roleLabel, formatDate } from '@/lib/wendigo/format';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import type { Rol, LoteProducto, Producto } from '@/lib/wendigo/types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface SeccionNav {
  href: string;
  label: string;
  icono: React.ComponentType<{ className?: string }>;
  roles: Rol[];
}

const SECCIONES: SeccionNav[] = [
  { href: '/panel', label: 'Dashboard', icono: LayoutDashboard, roles: ['superadmin', 'admin'] },
  { href: '/panel/empresas', label: 'Empresas', icono: Building2, roles: ['superadmin'] },
  { href: '/panel/sucursales', label: 'Sucursales', icono: Store, roles: ['admin'] },
  { href: '/panel/usuarios', label: 'Usuarios', icono: Users, roles: ['superadmin', 'admin'] },
  { href: '/panel/cajas', label: 'Cajas', icono: CreditCard, roles: ['admin'] },
  { href: '/panel/productos', label: 'Productos', icono: Package, roles: ['admin'] },
  { href: '/panel/compras', label: 'Compras y proveedores', icono: Truck, roles: ['admin'] },
  { href: '/panel/promociones', label: 'Promociones', icono: Megaphone, roles: ['admin'] },
  { href: '/panel/vidriera-admin', label: 'Vidriera pública', icono: Megaphone, roles: ['admin'] },
  { href: '/panel/reportes', label: 'Reportes', icono: ClipboardList, roles: ['admin'] },
  { href: '/panel/configuracion', label: 'Configuración', icono: Settings, roles: ['admin'] },
  { href: '/caja', label: 'Punto de venta', icono: ShoppingCart, roles: ['cajero'] },
  { href: '/caja/historial', label: 'Mis operaciones', icono: Receipt, roles: ['cajero'] },
  { href: '/stock', label: 'Inventario', icono: Box, roles: ['stockeador', 'admin'] },
  { href: '/stock/vencimientos', label: 'Vencimientos', icono: ClipboardList, roles: ['stockeador', 'admin'] },
  { href: '/stock/movimientos', label: 'Movimientos de stock', icono: Truck, roles: ['stockeador', 'admin'] },
];

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { usuario, empresa, sucursalActiva, sucursales, setSucursalActiva, cerrarSesion } = useSesion();
  const pathname = usePathname();
  const router = useRouter();
  const [menuAbierto, setMenuAbierto] = useState(false);
  
  // 👈 ESTADOS PARA LAS ALERTAS
  const [lotesPorVencer, setLotesPorVencer] = useState<LoteProducto[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);

  const secciones = useMemo(
    () => (usuario ? SECCIONES.filter((s) => s.roles.includes(usuario.rol)) : []),
    [usuario]
  );

  // 👈 CARGAR ALERTAS
  useEffect(() => {
    if (!empresa) return;
    void (async () => {
      const [lotes, prods] = await Promise.all([
        DataAdapter.listarLotesPorVencer(empresa.id, sucursalActiva?.id ?? null),
        DataAdapter.listarProductos(empresa.id),
      ]);
      setLotesPorVencer(lotes);
      setProductos(prods);
    })();
  }, [empresa?.id, sucursalActiva?.id]);

  const cantidadAlertas = lotesPorVencer.length;

  if (!usuario) return <>{children}</>;

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-card transition-transform lg:translate-x-0',
          menuAbierto ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href="/panel" onClick={() => setMenuAbierto(false)}>
            <Logo />
          </Link>
          <button className="rounded-md p-1 text-muted-foreground hover:bg-muted lg:hidden" onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {secciones.map((s) => {
            const activa = pathname === s.href || pathname.startsWith(s.href + '/');
            const Icono = s.icono;
            return (
              <Link
                key={s.href}
                href={s.href}
                onClick={() => setMenuAbierto(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  activa
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icono className="h-[18px] w-[18px]" />
                {s.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-4">
          <Link
            href={`/vidriera/${empresa?.slug ?? ''}`}
            className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            <Store className="h-4 w-4" />
            Ver vidriera pública
          </Link>
        </div>
      </aside>

      {menuAbierto && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMenuAbierto(false)} />
      )}

      {/* Contenido */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
          <button className="rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:hidden" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden min-w-0 flex-col sm:flex">
            <span className="truncate text-sm font-semibold text-foreground">
              {empresa ? empresa.nombre : 'Panel global Wendigo'}
            </span>
            <span className="text-xs text-muted-foreground">{roleLabel(usuario.rol)}</span>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {usuario.rol === 'admin' && sucursales.length > 0 && (
              <Select value={sucursalActiva?.id ?? ''} onValueChange={setSucursalActiva}>
                <SelectTrigger className="h-9 w-[180px] bg-background sm:w-[220px]">
                  <SelectValue placeholder="Sucursal" />
                </SelectTrigger>
                <SelectContent>
                  {sucursales.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* 👈 CAMPANITA CONECTADA A SUPABASE */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-9 w-9" aria-label="Notificaciones">
                  <Bell className="h-5 w-5" />
                  {cantidadAlertas > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                      {cantidadAlertas}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="text-xs">Notificaciones</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {cantidadAlertas === 0 ? (
                  <div className="px-2 py-3 text-xs text-muted-foreground text-center">
                    Todo en orden. No hay alertas por ahora.
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    {lotesPorVencer.map((lote) => {
                      const prod = productos.find(p => p.id === lote.producto_id);
                      return (
                        <DropdownMenuItem key={lote.id} className="flex items-start gap-2 p-2 cursor-default">
                          <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs font-semibold text-foreground">
                              {prod?.nombre || 'Producto'} (Lote {lote.codigo_lote})
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                             Vence el {formatDate(lote.fecha_vencimiento || '')}
                            </span>
                          </div>
                        </DropdownMenuItem>
                      );
                    })}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {usuario.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </span>
                  <span className="hidden flex-col items-start sm:flex">
                    <span className="text-xs font-semibold text-foreground">{usuario.nombre}</span>
                    <span className="text-[10px] text-muted-foreground">{roleLabel(usuario.rol)}</span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="text-xs">{usuario.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={() => { cerrarSesion(); router.push('/ingresar'); }}>
                  <LogOut className="h-4 w-4" /> Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}