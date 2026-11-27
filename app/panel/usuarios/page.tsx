'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Power, Search, UserRound, Pencil, Trash2 } from 'lucide-react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { roleLabel } from '@/lib/wendigo/format';
import { PageHeader } from '@/components/wendigo/page-parts';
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
import { useToast } from '@/hooks/use-toast';
import type { Rol, Sucursal, Usuario } from '@/lib/wendigo/types';
import { supabase } from '@/lib/supabase';

const ROLES_CREABLES: { rol: Rol; desc: string }[] = [
  { rol: 'cajero', desc: 'Operación de punto de venta' },
  { rol: 'stockeador', desc: 'Stock y reposición' },
];

function UsuariosContent() {
  // 👈 Traemos la sucursalActiva del hook de sesión
  const { usuario, empresa, sucursalActiva } = useSesion(); 
  const { toast } = useToast();
  
  const [cargando, setCargando] = useState(true);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  
  const [sucursalesLocal, setSucursalesLocal] = useState<Sucursal[]>([]);

  const [idEditando, setIdEditando] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<Rol>('cajero');
  const [sucursalId, setSucursalId] = useState<string>('');

  async function cargar() {
    if (!empresa) return;
    setCargando(true);
    
    // 1. Traemos TODOS los usuarios de la empresa
    const todosLosUsuarios = await DataAdapter.listarUsuarios(empresa.id);
    
    // 2. Filtramos: Si hay una sucursal activa, mostramos solo los de esa sucursal (y los admins)
    if (sucursalActiva) {
      const filtrados = todosLosUsuarios.filter(u => 
        u.sucursal_id === sucursalActiva.id || u.rol === 'admin'
      );
      setUsuarios(filtrados);
    } else {
      setUsuarios(todosLosUsuarios);
    }

    // 3. Cargamos las sucursales para el selector del formulario
    const sucs = await DataAdapter.listarSucursales(empresa.id);
    setSucursalesLocal(sucs);
    setCargando(false);
  }

  // 👈 Agregamos sucursalActiva?.id a las dependencias para que recargue al cambiar de sucursal
  useEffect(() => {
    void cargar();
  }, [empresa?.id, sucursalActiva?.id]); 

  function abrirCrear() {
    setIdEditando(null);
    setNombre(''); setEmail(''); setRol('cajero'); 
    setSucursalId(sucursalActiva?.id || ''); // 👈 Autocompleta con la sucursal activa
    setGuardando(false);
    setDialogoAbierto(true);
  }

  function abrirEditar(u: Usuario) {
    setIdEditando(u.id);
    setNombre(u.nombre);
    setEmail(u.email);
    setRol(u.rol);
    setSucursalId(u.sucursal_id || '');
    setGuardando(false);
    setDialogoAbierto(true);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!empresa) return;
    setGuardando(true);

    try {
      if (idEditando) {
        await DataAdapter.actualizarUsuario(idEditando, { 
          nombre, sucursal_id: sucursalId || null, rol 
        });
        toast({ title: 'Usuario actualizado', description: nombre });
      } else {
        const { error } = await supabase.rpc('crear_usuario', {
          p_email: email,
          p_password: 'Wendigo123!',
          p_nombre: nombre,
          p_rol: rol,
          p_sucursal_id: sucursalId || null,
        });
        if (error) throw error;
        toast({ title: 'Usuario creado con éxito', description: `Contraseña: Wendigo123!` });
      }
    } catch (error: any) {
      console.error(error);
      alert("Error: " + error.message);
    } finally {
      setGuardando(false);
      setDialogoAbierto(false);
      void cargar(); 
    }
  }

  async function alternar(u: Usuario) {
    if (u.id === usuario?.id) {
      toast({ title: 'No podés desactivar tu propia cuenta', variant: 'destructive' });
      return;
    }
    await DataAdapter.actualizarUsuario(u.id, { activo: !u.activo });
    toast({ title: u.activo ? 'Usuario desactivado' : 'Usuario activado', description: u.nombre });
    void cargar();
  }

  async function eliminar(id: string, nombreUsr: string) {
    if (!confirm(`¿Seguro que querés eliminar a "${nombreUsr}"?`)) return;
    try {
      await DataAdapter.eliminarUsuario(id);
      toast({ title: 'Usuario eliminado', description: nombreUsr });
      void cargar();
    } catch (error: any) {
      alert("Error al eliminar: " + error.message);
    }
  }

  const filtrados = usuarios.filter(
    (u) =>
      u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      u.email.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios"
        description="Administradores, cajeros y repositorios de la empresa."
        actions={<Button onClick={abrirCrear}><Plus className="h-4 w-4" /> Nuevo usuario</Button>}
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar por nombre o email…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 bg-card" />
      </div>

      {cargando ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <DataTable
          rows={filtrados}
          rowKey={(u) => u.id}
          columns={[
            {
              key: 'usuario',
              header: 'Usuario',
              render: (u) => (
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <UserRound className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{u.nombre}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </div>
                </div>
              ),
            },
            { key: 'rol', header: 'Rol', render: (u) => <Badge variant="outline">{roleLabel(u.rol)}</Badge> },
            {
              key: 'sucursal',
              header: 'Sucursal',
              render: (u) => <span className="text-sm text-muted-foreground">{u.sucursal_id ?? 'Todas'}</span>,
            },
            {
              key: 'estado',
              header: 'Estado',
              render: (u) => <Badge variant={u.activo ? 'default' : 'secondary'}>{u.activo ? 'Activo' : 'Inactivo'}</Badge>,
            },
            {
              key: 'acciones',
              header: '',
              render: (u) => (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => abrirEditar(u)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant={u.activo ? 'outline' : 'default'} onClick={() => alternar(u)}>
                    <Power className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => eliminar(u.id, u.nombre)}>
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
            <DialogTitle>{idEditando ? 'Editar usuario' : 'Crear usuario'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardar} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="usr-nombre">Nombre y apellido</Label>
              <Input id="usr-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="usr-email">Email (usuario de acceso)</Label>
              <Input id="usr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={!!idEditando} />
              {idEditando && <p className="text-xs text-muted-foreground">El email no se puede cambiar.</p>}
            </div>
            <div className="space-y-2">
              <Label>Rol</Label>
              <div className="grid gap-2">
                {ROLES_CREABLES.map((r) => (
                  <button
                    type="button"
                    key={r.rol}
                    onClick={() => setRol(r.rol)}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                      rol === r.rol ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-foreground">{roleLabel(r.rol)}</span>
                    <span className="block text-xs text-muted-foreground">{r.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="usr-suc">Sucursal asignada</Label>
              <select
                id="usr-suc"
                value={sucursalId}
                onChange={(e) => setSucursalId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                required
              >
                <option value="">Seleccionar sucursal...</option>
                {sucursalesLocal.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" className="w-full" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />} 
              {idEditando ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function UsuariosPage() {
  return (
    <RequireSesion roles={['admin']}>
      <UsuariosContent />
    </RequireSesion>
  );
}