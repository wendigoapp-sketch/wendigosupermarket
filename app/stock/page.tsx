
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { AlertTriangle, Box, Camera, Minus, PackageSearch, Plus, Search, Mic, MicOff, Loader2 } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { PageHeader, StatCard } from '@/components/wendigo/page-parts';
import { DataTable } from '@/components/wendigo/data-table';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

import type { Categoria, Inventario, Producto, Sucursal } from '@/lib/wendigo/types';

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

const formularioVacio = {
  nombre: '',
  sku: '',
  codigo_barras: '',
  descripcion: '',
  categoria_id: '',
  precio_costo: '',
  precio_venta: '',
  stock_inicial: '0',
  lote: '',
  fecha_vencimiento: '',
};

function StockContent() {
  const { empresa, sucursalActiva, usuario } = useSesion();
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [inventario, setInventario] = useState<Inventario[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [soloReponer, setSoloReponer] = useState(false);
  const [procesando, setProcesando] = useState<string | null>(null);

  // Estados para escáner y creación/edición de producto
  const [scannerOpen, setScannerOpen] = useState(false);
  const [crearOpen, setCrearOpen] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [escuchando, setEscuchando] = useState(false);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const codigoProcesadoRef = useRef(false);

  const [form, setForm] = useState(formularioVacio);

  const cargarDatos = async () => {
    if (!empresa) return;
    setCargando(true);
    const [ps, inv, cs, sucs] = await Promise.all([
      DataAdapter.listarProductos(empresa.id),
      DataAdapter.listarInventario(empresa.id, sucursalActiva?.id ?? null),
      DataAdapter.listarCategorias(empresa.id),
      DataAdapter.listarSucursales(empresa.id),
    ]);
    setProductos(ps);
    setInventario(inv);
    setCategorias(cs);
    setSucursales(sucs);
    setCargando(false);
  };

  useEffect(() => {
    cargarDatos();
  }, [empresa?.id, sucursalActiva?.id]);

  // BUSCAR PRODUCTO POR CÓDIGO DE BARRAS
  const procesarCodigo = async (codigo: string) => {
    if (!empresa || !codigo.trim()) return;

    setScannerOpen(false);
    codigoProcesadoRef.current = true;

    try {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .eq('empresa_id', empresa.id)
        .eq('codigo_barras', codigo.trim())
        .eq('activo', true)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setProductoEditando(data as Producto);
        setForm({
          nombre: data.nombre || '',
          sku: data.codigo_interno || '',
          codigo_barras: data.codigo_barras || codigo,
          descripcion: data.descripcion || '',
          categoria_id: data.categoria_id || '',
          precio_costo: String(data.precio_compra ?? ''),
          precio_venta: String(data.precio_venta ?? ''),
          stock_inicial: '0',
          lote: '',
          fecha_vencimiento: '',
        });

        toast({
          title: 'Producto encontrado',
          description: `${data.nombre}. Podés modificar sus datos.`,
        });
      } else {
        setProductoEditando(null);
        setForm({
          ...formularioVacio,
          sku: codigo.trim(),
          codigo_barras: codigo.trim(),
        });

        toast({
          title: 'Producto nuevo',
          description: 'Completá los datos para registrarlo.',
        });
      }

      setFotoFile(null);
      setCrearOpen(true);
    } catch (e: any) {
      toast({
        title: 'Error al buscar el producto',
        description: e.message,
        variant: 'destructive',
      });
    }
  };

  // EFECTO ESCÁNER CON HTML5QRCODE (IGUAL QUE CAJA)
  useEffect(() => {
    if (!scannerOpen) return;

    let isMounted = true;
    let scanner: Html5Qrcode | null = null;
    let lastCode = '';
    let lastTime = 0;

    codigoProcesadoRef.current = false;

    const timer = setTimeout(async () => {
      if (!isMounted) return;

      try {
        const reader = document.getElementById('reader');
        if (!reader) return;

        scanner = new Html5Qrcode('reader');

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText) => {
            if (!isMounted || codigoProcesadoRef.current) return;

            const now = Date.now();
            const codigo = decodedText.trim();

            if (codigo === lastCode && now - lastTime < 1500) return;

            lastCode = codigo;
            lastTime = now;

            codigoProcesadoRef.current = true;
            playBeep();

            void procesarCodigo(codigo);
          },
          () => {}
        );

        if (!isMounted) {
          await scanner.stop();
          await scanner.clear();
          return;
        }

        scannerRef.current = scanner;

      } catch (err) {
        console.error('Error al iniciar el escáner:', err);

        if (isMounted) {
          toast({
            title: 'No se pudo iniciar la cámara',
            description: 'Revisá los permisos de cámara del navegador.',
            variant: 'destructive',
          });
        }
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);

      const activo = scannerRef.current;

      if (activo) {
        void activo.stop()
          .then(() => activo.clear())
          .catch(() => {});

        scannerRef.current = null;
      }
    };
  }, [scannerOpen]);

  // RECONOCIMIENTO DE VOZ
  const dictarNombre = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Tu navegador no soporta dictado por voz. Usá Chrome o Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'es-AR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setEscuchando(true);
      toast({ title: 'Escuchando...', description: 'Decí el nombre del producto' });
    };

    recognition.onend = () => setEscuchando(false);

    recognition.onerror = (event: any) => {
      setEscuchando(false);
      if (event.error === 'not-allowed') alert('Permiso de micrófono denegado.');
      else if (event.error !== 'aborted') alert('Error de micrófono: ' + event.error);
    };

    recognition.onresult = (event: any) => {
      const texto = event.results[0][0].transcript;
      setForm(prev => ({ ...prev, nombre: texto }));
      toast({ title: '¡Capturado!', description: texto });
    };

    try {
      recognition.start();
    } catch (e) {
      setEscuchando(false);
    }
  };

  const ajustarStock = async (inv: Inventario, delta: number) => {
    if (!empresa || !sucursalActiva || !usuario) return;

    if (inv.cantidad + delta < 0) {
      toast({ title: 'No podés dejar el stock en negativo', variant: 'destructive' });
      return;
    }

    setProcesando(inv.id);

    try {
      await DataAdapter.registrarMovimientoStock({
        empresa_id: empresa.id,
        sucursal_id: sucursalActiva.id,
        producto_id: inv.producto_id,
        usuario_id: usuario.id,
        tipo: delta > 0 ? 'entrada' : 'salida',
        cantidad: Math.abs(delta),
        motivo: 'Ajuste manual desde inventario',
      });

      setInventario((prev) =>
        prev.map((i) => i.id === inv.id ? { ...i, cantidad: i.cantidad + delta } : i)
      );

      toast({
        title: 'Stock actualizado',
        description: `${delta > 0 ? '+' : ''}${delta} unidades`,
      });
    } catch (e: any) {
      toast({
        title: 'Error al actualizar',
        description: e.message,
        variant: 'destructive',
      });
    } finally {
      setProcesando(null);
    }
  };

  // FUNCIÓN PARA SUBIR LA FOTO
  const subirFoto = async (file: File, productoId: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${productoId}-${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('productos')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('productos').getPublicUrl(filePath);
    return data.publicUrl;
  };

  // CREAR O EDITAR PRODUCTO
  const crearProducto = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!empresa || !sucursalActiva) return;

    setGuardando(true);

    try {
      // SI EL PRODUCTO YA EXISTE, ACTUALIZAMOS SUS DATOS
      if (productoEditando) {
        const { error } = await supabase
          .from('productos')
          .update({
            nombre: form.nombre,
            descripcion: form.descripcion,
            codigo_interno: form.sku || form.codigo_barras,
            codigo_barras: form.codigo_barras || null,
            categoria_id: form.categoria_id || null,
            precio_compra: Number(form.precio_costo),
            precio_venta: Number(form.precio_venta),
          })
          .eq('id', productoEditando.id)
          .eq('empresa_id', empresa.id);

        if (error) throw error;

        if (fotoFile) {
          const url = await subirFoto(fotoFile, productoEditando.id);

          const { error: fotoError } = await supabase
            .from('productos')
            .update({ imagen_url: url })
            .eq('id', productoEditando.id)
            .eq('empresa_id', empresa.id);

          if (fotoError) throw fotoError;
        }

        toast({
          title: 'Producto actualizado',
          description: form.nombre,
        });

        setCrearOpen(false);
        setProductoEditando(null);
        setFotoFile(null);
        setForm(formularioVacio);
        void cargarDatos();
        return;
      }

      // SI NO EXISTE, LO CREAMOS COMO SIEMPRE
      const nuevoProd = await DataAdapter.crearProducto({
        empresa_id: empresa.id,
        categoria_id: form.categoria_id,
        nombre: form.nombre,
        sku: form.sku || form.codigo_barras,
        codigo_barras: form.codigo_barras,
        descripcion: form.descripcion,
        precio_costo: Number(form.precio_costo),
        precio_venta: Number(form.precio_venta),
        unidad: 'unidad',
      });

      // SUBIMOS LA FOTO SI HAY
      if (fotoFile) {
        const url = await subirFoto(fotoFile, nuevoProd.id);
        await supabase.from('productos').update({ imagen_url: url }).eq('id', nuevoProd.id);
      }

      const stockInicial = Number(form.stock_inicial) || 0;

      if (stockInicial > 0) {
        await DataAdapter.registrarMovimientoStock({
          empresa_id: empresa.id,
          sucursal_id: sucursalActiva.id,
          producto_id: nuevoProd.id,
          usuario_id: usuario?.id,
          tipo: 'entrada',
          cantidad: stockInicial,
          motivo: 'Stock inicial al crear producto',
        });
      }

      if (form.fecha_vencimiento && form.lote) {
        await DataAdapter.crearLote({
          empresa_id: empresa.id,
          producto_id: nuevoProd.id,
          sucursal_id: sucursalActiva.id,
          numero_lote: form.lote,
          fecha_vencimiento: form.fecha_vencimiento,
          cantidad: stockInicial,
        });
      }

      toast({ title: 'Producto creado', description: form.nombre });
      setCrearOpen(false);
      setProductoEditando(null);
      setFotoFile(null);
      setForm(formularioVacio);
      void cargarDatos();
    } catch (e: any) {
      alert((productoEditando ? 'Error al actualizar producto: ' : 'Error al crear producto: ') + e.message);
    } finally {
      setGuardando(false);
    }
  };

  const filas = useMemo(
    () =>
      inventario
        .map((i) => ({
          inv: i,
          prod: productos.find((p) => p.id === i.producto_id),
          suc: sucursales.find((s) => s.id === i.sucursal_id),
        }))
        .filter((f): f is { inv: Inventario; prod: Producto; suc: Sucursal } => Boolean(f.prod))
        .filter((f) => {
          const q = busqueda.toLowerCase();
          const coincide =
            !q ||
            f.prod.nombre.toLowerCase().includes(q) ||
            (f.prod.sku || '').toLowerCase().includes(q) ||
            (f.prod.codigo_barras || '').includes(q);

          const cat = categoriaFiltro === 'todas' || f.prod.categoria_id === categoriaFiltro;
          const reponer = !soloReponer || f.inv.cantidad <= f.inv.stock_minimo;

          return coincide && cat && reponer;
        }),
    [inventario, productos, sucursales, busqueda, categoriaFiltro, soloReponer]
  );

  const bajoStock = inventario.filter((i) => i.cantidad <= i.stock_minimo && i.cantidad > 0).length;
  const agotados = inventario.filter((i) => i.cantidad === 0).length;
  const totalUnidades = inventario.reduce((s, i) => s + i.cantidad, 0);

  const abrirNuevoProducto = () => {
    setProductoEditando(null);
    setFotoFile(null);
    setForm(formularioVacio);
    setCrearOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventario"
        description={sucursalActiva ? `Existencias de ${sucursalActiva.nombre}` : 'Existencias por sucursal'}
        actions={
          <Button onClick={abrirNuevoProducto}>
            <Plus className="h-4 w-4" /> Nuevo producto
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard titulo="Registros de stock" valor={String(inventario.length)} icono={<Box className="h-5 w-5" />} cargando={cargando} />
        <StatCard titulo="Unidades totales" valor={String(totalUnidades)} cargando={cargando} />
        <StatCard titulo="Bajo stock" valor={String(bajoStock)} tono={bajoStock ? 'warning' : 'default'} cargando={cargando} />
        <StatCard titulo="Agotados" valor={String(agotados)} tono={agotados ? 'danger' : 'default'} cargando={cargando} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar producto, SKU o código…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-9 pr-12 bg-card"
          />
          <button
            onClick={() => setScannerOpen(true)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Escanear"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>

        <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
          <SelectTrigger className="w-full sm:w-[200px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las categorías</SelectItem>
            {categorias.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <button
          onClick={() => setSoloReponer((v) => !v)}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${soloReponer ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}
        >
          Solo a reponer
        </button>
      </div>

      <Dialog open={scannerOpen} onOpenChange={setScannerOpen}>
        <DialogContent className="sm:max-w-md overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" /> Escanear Código
            </DialogTitle>
            <DialogDescription className="sr-only">Escáner</DialogDescription>
          </DialogHeader>
          <div
            id="reader"
            className="w-full aspect-square overflow-hidden rounded-lg bg-black"
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={crearOpen}
        onOpenChange={(open) => {
          setCrearOpen(open);
          if (!open) {
            setProductoEditando(null);
            setFotoFile(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {productoEditando ? 'Editar producto' : 'Crear nuevo producto'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={crearProducto} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="p-nombre">Nombre del producto</Label>
              <div className="flex gap-2">
                <Input
                  id="p-nombre"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                />
                <Button
                  type="button"
                  variant={escuchando ? 'destructive' : 'outline'}
                  onClick={dictarNombre}
                  className="shrink-0"
                >
                  {escuchando
                    ? <MicOff className="h-4 w-4 animate-pulse" />
                    : <Mic className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="p-sku">SKU (código interno)</Label>
                <Input
                  id="p-sku"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="p-cb">Código de barras</Label>
                <div className="flex gap-2">
                  <Input
                    id="p-cb"
                    value={form.codigo_barras}
                    onChange={(e) => setForm({ ...form, codigo_barras: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setScannerOpen(true)}
                    className="shrink-0"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Categoría</Label>
              <Select
                value={form.categoria_id}
                onValueChange={(v) => setForm({ ...form, categoria_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar…" />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="p-cost">Precio costo</Label>
                <Input
                  id="p-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.precio_costo}
                  onChange={(e) => setForm({ ...form, precio_costo: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="p-vta">Precio venta</Label>
                <Input
                  id="p-vta"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.precio_venta}
                  onChange={(e) => setForm({ ...form, precio_venta: e.target.value })}
                  required
                />
              </div>
            </div>

            {!productoEditando && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="p-stock">Stock inicial</Label>
                    <Input
                      id="p-stock"
                      type="number"
                      min="0"
                      value={form.stock_inicial}
                      onChange={(e) => setForm({ ...form, stock_inicial: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="p-desc">Descripción</Label>
                    <Input
                      id="p-desc"
                      value={form.descripcion}
                      onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="p-lote">Número de Lote</Label>
                    <Input
                      id="p-lote"
                      value={form.lote}
                      onChange={(e) => setForm({ ...form, lote: e.target.value })}
                      placeholder="Ej: LOTE-A"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="p-vence">Fecha de Vencimiento</Label>
                    <Input
                      id="p-vence"
                      type="date"
                      value={form.fecha_vencimiento}
                      onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

            {productoEditando && (
              <div className="space-y-2">
                <Label htmlFor="p-desc">Descripción</Label>
                <Input
                  id="p-desc"
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                />
              </div>
            )}

            {/* CAMPO PARA LA FOTO */}
            <div className="space-y-2">
              <Label htmlFor="p-foto">Foto del producto (opcional)</Label>
              <Input
                id="p-foto"
                type="file"
                accept="image/*"
                onChange={(e) => setFotoFile(e.target.files?.[0] || null)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : productoEditando ? 'Guardar cambios' : 'Guardar producto'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {cargando ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <DataTable
          rows={filas}
          rowKey={(f) => f.inv.id}
          vacioIcono={<PackageSearch className="h-10 w-10" />}
          vacioTitulo="Sin resultados"
          columns={[
            {
              key: 'producto',
              header: 'Producto',
              render: (f) => (
                <div>
                  <p className="text-sm font-semibold text-foreground">{f.prod.nombre}</p>
                  <p className="text-xs text-muted-foreground">{f.prod.sku}</p>
                </div>
              ),
            },
            {
              key: 'cantidad',
              header: 'Existencia',
              render: (f) => <span className="text-sm font-bold">{f.inv.cantidad}</span>,
            },
            {
              key: 'minimo',
              header: 'Mín / Máx',
              render: (f) => (
                <span className="text-xs text-muted-foreground">
                  {f.inv.stock_minimo} / {f.inv.stock_maximo}
                </span>
              ),
            },
            {
              key: 'estado',
              header: 'Estado',
              render: (f) => {
                if (f.inv.cantidad === 0) return <Badge variant="destructive">Agotado</Badge>;
                if (f.inv.cantidad <= f.inv.stock_minimo) {
                  return (
                    <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-800">
                      <AlertTriangle className="h-3 w-3" /> Reponer
                    </Badge>
                  );
                }
                return <Badge variant="outline">OK</Badge>;
              },
            },
            {
              key: 'acciones',
              header: 'Ajustar',
              render: (f) => (
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7"
                    disabled={procesando === f.inv.id}
                    onClick={() => ajustarStock(f.inv, -1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <Button
                    size="icon"
                    variant="default"
                    className="h-7 w-7 bg-emerald-600 hover:bg-emerald-700"
                    disabled={procesando === f.inv.id}
                    onClick={() => ajustarStock(f.inv, 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export default function StockPage() {
  return (
    <RequireSesion roles={['stockeador', 'admin']}>
      <StockContent />
    </RequireSesion>
  );
}
