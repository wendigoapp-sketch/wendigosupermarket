'use client';

import { useEffect, useState } from 'react';
import { Loader2, MapPin, Plus, Power, Search, Store, Pencil, Trash2 } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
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
import { useToast } from '@/hooks/use-toast';
import type { Sucursal } from '@/lib/wendigo/types';

function SucursalesContent() {
  const { toast } = useToast();
  const { empresa, setSucursalActiva } = useSesion();
  const [cargando, setCargando] = useState(true);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  
  // Estados para el formulario (sirven para crear y editar)
  const [idEditando, setIdEditando] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [tipo, setTipo] = useState<'sucursal' | 'deposito'>('sucursal');

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    setSucursales(await DataAdapter.listarSucursales(empresa.id));
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresa?.id]);

  // Función para abrir el diálogo en modo "Crear"
  function abrirCrear() {
    setIdEditando(null);
    setNombre(''); setDireccion(''); setCiudad(''); setTipo('sucursal');
    setDialogoAbierto(true);
  }

  // Función para abrir el diálogo en modo "Editar"
  function abrirEditar(s: Sucursal) {
    setIdEditando(s.id);
    setNombre(s.nombre);
    setDireccion(s.direccion || '');
    setCiudad(s.ciudad || '');
    setTipo(s.tipo || 'sucursal');
    setDialogoAbierto(true);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa) return;
    setGuardando(true);

    try {
      if (idEditando) {
        // MODO EDITAR
        await DataAdapter.actualizarSucursal(idEditando, { nombre, direccion });
        toast({ title: 'Sucursal actualizada', description: nombre });
      } else {
        // MODO CREAR
        await DataAdapter.crearSucursal({
          empresa_id: empresa.id,
          nombre,
          direccion,
          ciudad,
          tipo,
          activa: true,
        });
        toast({ title: 'Sucursal creada', description: nombre });
      }
      setDialogoAbierto(false);
      void cargar();
    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setGuardando(false);
    }
  }

  async function alternar(s: Sucursal) {
    await DataAdapter.actualizarSucursal(s.id, { activa: !s.activa });
    toast({ title: s.activa ? 'Sucursal desactivada' : 'Sucursal activada', description: s.nombre });
    void cargar();
  }

  // Función para ELIMINAR
  async function eliminar(id: string, nombreSuc: string) {
    if (!confirm(`¿Seguro que querés eliminar la sucursal "${nombreSuc}"?`)) return;
    try {
      await DataAdapter.eliminarSucursal(id);
      toast({ title: 'Sucursal eliminada', description: nombreSuc });
      void cargar();
    } catch (error: any) {
      alert("Error al eliminar: " + error.message);
    }
  }

  const filtradas = sucursales.filter((s) => s.nombre.toLowerCase().includes(busqueda.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sucursales"
        description="Puntos de venta y depósitos de la empresa."
        actions={
          <Button onClick={abrirCrear}><Plus className="h-4 w-4" /> Nueva sucursal</Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar sucursal…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
      </div>

      {cargando ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <DataTable
          rows={filtradas}
          rowKey={(s) => s.id}
          columns={[
            {
              key: 'nombre',
              header: 'Sucursal',
              render: (s) => (
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {s.tipo === 'deposito' ? <Store className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{s.nombre}</p>
                    <p className="text-xs capitalize text-muted-foreground">{s.tipo}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'ubicacion',
              header: 'Ubicación',
              render: (s) => (
                <span className="text-sm text-muted-foreground">{s.direccion}, {s.ciudad}</span>
              ),
            },
            {
              key: 'estado',
              header: 'Estado',
              render: (s) => <Badge variant={s.activa ? 'default' : 'secondary'}>{s.activa ? 'Activa' : 'Inactiva'}</Badge>,
            },
            {
              key: 'acciones',
              header: '',
              render: (s) => (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { setSucursalActiva(s.id); toast({ title: 'Sucursal seleccionada', description: s.nombre }); }}
                  >
                    Ver
                  </Button>
                  
                  {/* Botón Editar */}
                  <Button size="sm" variant="outline" onClick={() => abrirEditar(s)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>

                  {/* Botón Activar/Desactivar */}
                  <Button size="sm" variant={s.activa ? 'outline' : 'default'} onClick={() => alternar(s)}>
                    <Power className="h-3.5 w-3.5" />
                  </Button>

                  {/* Botón Eliminar */}
                  <Button size="sm" variant="destructive" onClick={() => eliminar(s.id, s.nombre)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{idEditando ? 'Editar sucursal' : 'Crear sucursal'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardar} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="suc-nombre">Nombre</Label>
              <Input id="suc-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="suc-tipo">Tipo</Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as 'sucursal' | 'deposito')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sucursal">Sucursal de venta</SelectItem>
                  <SelectItem value="deposito">Depósito</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="suc-dir">Dirección</Label>
                <Input id="suc-dir" value={direccion} onChange={(e) => setDireccion(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="suc-ciudad">Ciudad</Label>
                <Input id="suc-ciudad" value={ciudad} onChange={(e) => setCiudad(e.target.value)} required />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} 
              {idEditando ? 'Guardar cambios' : 'Crear'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SucursalesPage() {
  return (
    <RequireSesion roles={['admin']}>
      <SucursalesContent />
    </RequireSesion>
  );
}