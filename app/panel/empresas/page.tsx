'use client';

import { useEffect, useState } from 'react';
import { Building2, Loader2, Plus, Power, Search } from 'lucide-react';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Empresa } from '@/lib/wendigo/types';

function slugify(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function EmpresasContent() {
  const { toast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [cuit, setCuit] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');

  async function cargar() {
    setCargando(true);
    setEmpresas(await DataAdapter.listarEmpresas());
    setCargando(false);
  }

  useEffect(() => {
    void cargar();
  }, []);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    await DataAdapter.crearEmpresa({
      nombre,
      slug: slugify(nombre),
      cuit,
      email,
      telefono,
      activa: true,
    });
    setGuardando(false);
    setDialogoAbierto(false);
    setNombre(''); setCuit(''); setEmail(''); setTelefono('');
    toast({ title: 'Empresa creada', description: `${nombre} ya está activa en el sistema.` });
    void cargar();
  }

  async function alternar(empresa: Empresa) {
    await DataAdapter.actualizarEmpresa(empresa.id, { activa: !empresa.activa });
    toast({
      title: empresa.activa ? 'Empresa desactivada' : 'Empresa activada',
      description: empresa.nombre,
    });
    void cargar();
  }

  const filtradas = empresas.filter(
    (e) =>
      e.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      e.cuit.includes(busqueda)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Empresas"
        description="Panel global: todas las empresas registradas en WendigoMarket."
        actions={
          <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4" /> Nueva empresa</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Crear empresa</DialogTitle>
              </DialogHeader>
              <form onSubmit={crear} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="emp-nombre">Nombre comercial</Label>
                  <Input id="emp-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="emp-cuit">CUIT</Label>
                    <Input id="emp-cuit" value={cuit} onChange={(e) => setCuit(e.target.value)} required placeholder="30-00000000-0" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emp-tel">Teléfono</Label>
                    <Input id="emp-tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emp-email">Email</Label>
                  <Input id="emp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={guardando}>
                  {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear empresa
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre o CUIT…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="pl-9 bg-card"
        />
      </div>

      {cargando ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <DataTable
          rows={filtradas}
          rowKey={(e) => e.id}
          columns={[
            {
              key: 'nombre',
              header: 'Empresa',
              render: (e) => (
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{e.nombre}</p>
                    <p className="text-xs text-muted-foreground">/vidriera/{e.slug}</p>
                  </div>
                </div>
              ),
            },
            { key: 'cuit', header: 'CUIT', render: (e) => <span className="text-sm">{e.cuit}</span> },
            { key: 'contacto', header: 'Contacto', render: (e) => (
              <div className="text-xs text-muted-foreground">
                <p>{e.email || '—'}</p>
                <p>{e.telefono || '—'}</p>
              </div>
            )},
            {
              key: 'estado',
              header: 'Estado',
              render: (e) => (
                <Badge variant={e.activa ? 'default' : 'secondary'}>
                  {e.activa ? 'Activa' : 'Inactiva'}
                </Badge>
              ),
            },
            {
              key: 'acciones',
              header: '',
              render: (e) => (
                <Button
                  size="sm"
                  variant={e.activa ? 'outline' : 'default'}
                  onClick={() => alternar(e)}
                  className="gap-1.5"
                >
                  <Power className="h-3.5 w-3.5" />
                  {e.activa ? 'Desactivar' : 'Activar'}
                </Button>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export default function EmpresasPage() {
  return (
    <RequireSesion roles={['superadmin']}>
      <EmpresasContent />
    </RequireSesion>
  );
}
