'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Barcode,
  Camera,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ScanLine,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, medioPagoLabel } from '@/lib/wendigo/format';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/wendigo/page-parts';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import type { Categoria, Inventario, MedioPago, Producto, TurnoCaja, Venta } from '@/lib/wendigo/types';

interface ItemCarrito {
  producto_id: string;
  nombre: string;
  precio_unitario: number;
  cantidad: number;
  descuento: number;
}

const MEDIOS: MedioPago[] = ['efectivo', 'tarjeta_debito', 'tarjeta_credito', 'qr', 'cuenta_corriente'];

const playBeep = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, ctx.currentTime);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch (e) {}
};

// 👈 COMPONENTE DEL TICKET
const Ticket = ({ venta, empresa, sucursal, cajero, items }: any) => {
  if (!venta) return null;
  return (
    <div id="ticket-print" className="hidden print:block print:w-[80mm] print:text-[12px] print:font-mono print:p-2">
      <div className="text-center">
        <h2 className="text-lg font-bold uppercase">{empresa?.nombre || 'WendigoMarket'}</h2>
        <p>{sucursal?.nombre || 'Sucursal'}</p>
        <p>Fecha: {new Date().toLocaleString()}</p>
        <p>Cajero: {cajero?.nombre}</p>
      </div>
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex justify-between font-bold">
        <span>Cant</span>
        <span>Producto</span>
        <span>Total</span>
      </div>
      <div className="my-1 border-t border-dashed border-black" />
      {items?.map((item: any, idx: number) => (
        <div key={idx} className="flex justify-between">
          <span>{item.cantidad}</span>
          <span className="truncate max-w-[120px]">{item.nombre}</span>
          <span>${(item.precio_unitario * item.cantidad).toFixed(2)}</span>
        </div>
      ))}
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex justify-between font-bold text-base">
        <span>TOTAL</span>
        <span>${venta.total?.toFixed(2)}</span>
      </div>
      <div className="flex justify-between">
        <span>Pago</span>
        <span>{medioPagoLabel(venta.metodo_pago)}</span>
      </div>
      <div className="my-4 text-center">
        <p>¡Gracias por su compra!</p>
        <p>WendigoMarket</p>
      </div>
    </div>
  );
};

function VenderContent() {
  const { usuario, empresa, sucursalActiva } = useSesion();
  const router = useRouter();
  const { toast } = useToast();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [inventario, setInventario] = useState<Inventario[]>([]);
  const [turno, setTurno] = useState<TurnoCaja | null>(null);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [medio, setMedio] = useState<MedioPago>('efectivo');
  const [confirmando, setConfirmando] = useState(false);
  const [ventaExitosa, setVentaExitosa] = useState<Venta | null>(null);
  const [itemsVenta, setItemsVenta] = useState<any[]>([]);
  const buscadorRef = useRef<HTMLInputElement>(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    if (!empresa) return;
    void (async () => {
      const [ps, cs, inv, t] = await Promise.all([
        DataAdapter.listarProductos(empresa.id),
        DataAdapter.listarCategorias(empresa.id),
        DataAdapter.listarInventario(empresa.id, sucursalActiva?.id ?? null),
        usuario ? DataAdapter.turnoAbiertoDeUsuario(usuario.id) : Promise.resolve(null),
      ]);
      setProductos(ps); setCategorias(cs); setInventario(inv); setTurno(t);
    })();
  }, [empresa?.id, sucursalActiva?.id, usuario?.id]);

  useEffect(() => {
    if (!scannerOpen) return;
    let scanner: Html5Qrcode | null = null;
    let isMounted = true;
    let lastCode = '';
    let lastTime = 0;

    const timer = setTimeout(async () => {
      if (!isMounted) return;
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (!document.getElementById("reader-pos")) return;
        try { await navigator.mediaDevices.getUserMedia({ video: true }); } catch (err) { return; }

        scanner = new Html5Qrcode("reader-pos");
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            const now = Date.now();
            if (decodedText === lastCode && now - lastTime < 1500) return;
            lastCode = decodedText;
            lastTime = now;

            const exacto = productos.find((p) => p.codigo_barras === decodedText.trim());
            if (exacto) {
              playBeep();
              agregar(exacto);
            } else {
              toast({ title: 'Producto no encontrado', description: `Código: ${decodedText}`, variant: 'destructive' });
            }
          },
          () => {}
        );
        scannerRef.current = scanner;
      } catch (err) { console.error(err); }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (scannerRef.current) {
        scannerRef.current.stop().then(() => {
          scannerRef.current?.clear();
          scannerRef.current = null;
        }).catch(() => {});
      }
    };
  }, [scannerOpen, productos]);

  const stockDe = (id: string) =>
    inventario.find((i) => i.producto_id === id && i.sucursal_id === (sucursalActiva?.id ?? ''))?.cantidad ?? 0;

  const filtrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return productos.filter((p) => {
      const coincide = !q || p.nombre.toLowerCase().includes(q) || p.codigo_barras.includes(q) || p.sku.toLowerCase().includes(q);
      const cat = categoriaFiltro === 'todas' || p.categoria_id === categoriaFiltro;
      return coincide && cat;
    });
  }, [productos, busqueda, categoriaFiltro]);

  function agregar(p: Producto) {
    const stock = stockDe(p.id);
    setCarrito((c) => {
      const existente = c.find((i) => i.producto_id === p.id);
      if (existente) {
        if (existente.cantidad + 1 > stock) {
          toast({ title: 'Sin stock suficiente', description: p.nombre, variant: 'destructive' });
          return c;
        }
        return c.map((i) => (i.producto_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      if (stock < 1) {
        toast({ title: 'Producto sin stock', description: p.nombre, variant: 'destructive' });
        return c;
      }
      return [...c, { producto_id: p.id, nombre: p.nombre, precio_unitario: p.precio_venta, cantidad: 1, descuento: 0 }];
    });
  }

  function cambiarCantidad(id: string, delta: number) {
    setCarrito((c) =>
      c.map((i) => {
          if (i.producto_id !== id) return i;
          const nueva = i.cantidad + delta;
          if (nueva > stockDe(id)) {
            toast({ title: 'Sin stock suficiente', variant: 'destructive' });
            return i;
          }
          return { ...i, cantidad: nueva };
        }).filter((i) => i.cantidad > 0)
    );
  }

  const subtotal = carrito.reduce((s, i) => s + i.precio_unitario * i.cantidad - i.descuento, 0);

  async function confirmar() {
    if (!usuario || !empresa || !sucursalActiva || !turno || carrito.length === 0) return;
    setConfirmando(true);
    
    try {
      const venta = await DataAdapter.crearVenta({
        empresa_id: empresa.id,
        sucursal_id: sucursalActiva.id,
        caja_id: turno.caja_id,
        usuario_id: usuario.id,
        metodo_pago: medio,
        total: subtotal,
        items: carrito,
      });

      await supabase.from('movimientos_caja').insert([{
        empresa_id: empresa.id,
        sucursal_id: sucursalActiva.id,
        caja_id: turno.caja_id,
        turno_id: turno.id,
        perfil_id: usuario.id,
        tipo: 'venta',
        concepto: `Venta N° ${(venta as any).numero_venta || (venta as any).numero || 'Ticket'}`,
        monto: subtotal,
      }]);

      // 👈 ARMAMOS EL TICKET (UNA SOLA VEZ)
      let ticket = "";
      ticket += `      ${empresa?.nombre.toUpperCase()}\n`;
      ticket += `      ${sucursalActiva?.nombre}\n`;
      ticket += `Fecha: ${new Date().toLocaleString()}\n`;
      ticket += `Cajero: ${usuario?.nombre}\n`;
      ticket += `--------------------------------\n`;
      ticket += `Cant  Producto           Total\n`;
      
      carrito.forEach((item) => {
        const nombreCorto = item.nombre.substring(0, 15).padEnd(15, ' ');
        const totalItem = (item.precio_unitario * item.cantidad).toFixed(2);
        ticket += `${item.cantidad.toString().padEnd(5)} ${nombreCorto} $${totalItem.padStart(6)}\n`;
      });

      ticket += `--------------------------------\n`;
      ticket += `TOTAL:               $${subtotal.toFixed(2)}\n`;
      ticket += `Pago: ${medioPagoLabel(medio)}\n`;
      ticket += `\n      ¡Gracias por su compra!\n`;

      // 👈 DUPLICAMOS EL TICKET (CON UN CORTE EN EL MEDIO)
      const ticketDuplicado = ticket + `\n\n\n\n` + ticket + `\n\n\n\n`;

      // 👈 FORZAMOS UN "RESPIRO" ANTES DE IMPRIMIR
      await new Promise(resolve => setTimeout(resolve, 100)); 
      
      // Enviamos a RawBT
      const rawbtUrl = `rawbt:${encodeURIComponent(ticketDuplicado)}`;
      window.location.href = rawbtUrl;

      setItemsVenta(carrito); // Guardamos los items para el ticket
      setVentaExitosa(venta);
      setCarrito([]);
      setBusqueda('');
      
      setInventario(await DataAdapter.listarInventario(empresa.id, sucursalActiva.id));
    } catch (error: any) {
      alert("Error al confirmar venta: " + error.message);
    } finally {
      setConfirmando(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col lg:flex-row gap-4">
      {/* Estilos de impresión */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          #ticket-print, #ticket-print * { visibility: visible; }
          #ticket-print { position: absolute; left: 0; top: 0; width: 80mm; }
        }
      `}</style>

      {/* Productos */}
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <ScanLine className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            <Input
              ref={buscadorRef}
              autoFocus
              placeholder="Escanear código de barras o buscar producto…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const exacto = productos.find((p) => p.codigo_barras === busqueda.trim());
                  if (exacto) { agregar(exacto); setBusqueda(''); }
                }
              }}
              className="pl-9 pr-12 bg-card text-base"
            />
            <Button size="icon" variant="ghost" onClick={() => setScannerOpen(true)} className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:bg-muted hover:text-foreground" title="Escanear con cámara">
              <Camera className="h-4 w-4" />
            </Button>
          </div>
          <Button variant="outline" onClick={() => router.push('/caja')} className="shrink-0">
            <ArrowLeft className="h-4 w-4" /> Turno
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setCategoriaFiltro('todas')} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${categoriaFiltro === 'todas' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}>Todas</button>
          {categorias.map((c) => (
            <button key={c.id} onClick={() => setCategoriaFiltro(c.id)} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${categoriaFiltro === c.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}>{c.nombre}</button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {filtrados.length === 0 ? (
            <EmptyState icono={<Search className="h-10 w-10" />} titulo="Sin resultados" mensaje="Probá con otro nombre o código de barras." />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filtrados.map((p) => {
                const stock = stockDe(p.id);
                return (
                  <button key={p.id} onClick={() => agregar(p)} disabled={stock < 1} className="rounded-xl border border-border bg-card p-3 text-left shadow-sm transition-all hover:border-primary/50 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-secondary-foreground">{p.nombre.slice(0, 2).toUpperCase()}</span>
                    <p className="mt-2 line-clamp-2 text-xs font-semibold text-foreground">{p.nombre}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-sm font-bold text-primary">{formatCurrency(p.precio_venta)}</span>
                      <Badge variant={stock === 0 ? 'destructive' : stock < 5 ? 'secondary' : 'outline'} className="text-[10px]">{stock}</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Carrito */}
      <div className="flex w-full shrink-0 flex-col lg:w-[380px]">
        <Card className="flex min-h-0 flex-1 flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
              <span className="flex items-center gap-2"><ShoppingCart className="h-4 w-4" /> Venta actual</span>
              {carrito.length > 0 && <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => setCarrito([])}>Vaciar</Button>}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
              {carrito.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">Tocá un producto o escaneá un código para empezar.</p>
              ) : (
                carrito.map((i) => (
                  <div key={i.producto_id} className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">{i.nombre}</p>
                      <p className="text-[11px] text-muted-foreground">{formatCurrency(i.precio_unitario)} c/u</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => cambiarCantidad(i.producto_id, -1)}><Minus className="h-3 w-3" /></Button>
                      <span className="w-7 text-center text-sm font-bold">{i.cantidad}</span>
                      <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => cambiarCantidad(i.producto_id, 1)}><Plus className="h-3 w-3" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setCarrito((c) => c.filter((x) => x.producto_id !== i.producto_id))}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-border pt-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="text-xl font-bold text-foreground">{formatCurrency(subtotal)}</span>
              </div>
              <Select value={medio} onValueChange={(v) => setMedio(v as MedioPago)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{MEDIOS.map((m) => <SelectItem key={m} value={m}>{medioPagoLabel(m)}</SelectItem>)}</SelectContent>
              </Select>
              <Button size="lg" className="w-full" disabled={carrito.length === 0 || confirmando || !turno} onClick={confirmar}>
                {confirmando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Confirmar venta
              </Button>
              {!turno && <p className="text-center text-xs text-destructive">Tenés que abrir un turno para vender.</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MODAL DEL ESCÁNER */}
      <Dialog open={scannerOpen} onOpenChange={setScannerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Camera className="h-5 w-5" /> Escanear Código</DialogTitle></DialogHeader>
          <div id="reader-pos" className="w-full aspect-square overflow-hidden rounded-lg bg-black/5" />
          <p className="text-center text-xs text-muted-foreground">Pasá los productos frente a la cámara. Se irán sumando al carrito.</p>
          <Button className="w-full mt-2" variant="secondary" onClick={() => { setScannerOpen(false); setTimeout(() => buscadorRef.current?.focus(), 100); }}>Terminar escaneo</Button>
        </DialogContent>
      </Dialog>

      {/* Éxito */}
      <Dialog open={ventaExitosa !== null} onOpenChange={(open) => !open && setVentaExitosa(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" /> Venta confirmada
            </DialogTitle>
          </DialogHeader>
          {ventaExitosa && (
            <div className="space-y-4 text-center">
              <p className="text-3xl font-bold text-foreground">{formatCurrency(ventaExitosa.total)}</p>
              <p className="text-sm text-muted-foreground">
                {(ventaExitosa as any).numero_venta || (ventaExitosa as any).numero || 'Ticket'} · {medioPagoLabel((ventaExitosa as any).metodo_pago || (ventaExitosa as any).medio_pago || 'efectivo')}
              </p>
              
              <Button 
                variant="outline"
                className="w-full"
                onClick={() => {
                  let ticket = "";
                  ticket += `      ${empresa?.nombre.toUpperCase()}\n`;
                  ticket += `      ${sucursalActiva?.nombre}\n`;
                  ticket += `Fecha: ${new Date().toLocaleString()}\n`;
                  ticket += `--------------------------------\n`;
                  itemsVenta.forEach((item) => {
                    const nombreCorto = item.nombre.substring(0, 15).padEnd(15, ' ');
                    const totalItem = (item.precio_unitario * item.cantidad).toFixed(2);
                    ticket += `${item.cantidad.toString().padEnd(5)} ${nombreCorto} $${totalItem.padStart(6)}\n`;
                  });
                  ticket += `--------------------------------\n`;
                  ticket += `TOTAL:               $${ventaExitosa.total.toFixed(2)}\n`;
                  ticket += `\n\n\n\n`;
                  const rawbtUrl = `rawbt:${encodeURIComponent(ticket + ticket)}`;
                  window.location.href = rawbtUrl;
                }}
              >
                <Barcode className="h-4 w-4" /> Re-imprimir ticket
              </Button>

              <Button 
                className="w-full" 
                onClick={() => { 
                  setVentaExitosa(null); 
                  buscadorRef.current?.focus(); 
                }}
              >
                Saltar impresión y seguir
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 👈 COMPONENTE DEL TICKET (OCULTO EN PANTALLA) */}
      <Ticket venta={ventaExitosa} empresa={empresa} sucursal={sucursalActiva} cajero={usuario} items={itemsVenta} />
    </div>
  );
}

export default function VenderPage() {
  return (
    <RequireSesion roles={['cajero']}>
      <VenderContent />
    </RequireSesion>
  );
}