'use client';

import { useEffect, useState } from 'react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { PageHeader } from '@/components/wendigo/page-parts';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/wendigo/logo';
import type { Empresa } from '@/lib/wendigo/types';

function ConfiguracionContent() {
  const { empresa, usuario } = useSesion();
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!empresa) return;
    void (async () => {
      setEmpresas(await DataAdapter.listarEmpresas());
      setCargando(false);
    })();
  }, [empresa?.id]);

  const propia = empresas.find((e) => e.id === empresa?.id);

  return (
    <div className="space-y-6">
      <PageHeader title="Configuración" description="Datos de la empresa y estado de la integración." />

      {cargando || !propia ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <p className="mb-4 text-sm font-semibold text-foreground">Datos de la empresa</p>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Nombre</dt>
                <dd className="font-medium text-foreground">{propia.nombre}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">CUIT</dt>
                <dd className="font-medium text-foreground">{propia.cuit}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium text-foreground">{propia.email || '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Teléfono</dt>
                <dd className="font-medium text-foreground">{propia.telefono || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Estado</dt>
                <dd><Badge variant={propia.activa ? 'default' : 'secondary'}>{propia.activa ? 'Activa' : 'Inactiva'}</Badge></dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Dirección pública</dt>
                <dd className="font-mono text-xs text-primary">/vidriera/{propia.slug}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <p className="mb-4 text-sm font-semibold text-foreground">Estado del sistema</p>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/50 px-3 py-2.5">
                <span className="text-muted-foreground">Datos actuales</span>
                <Badge variant="secondary">Demo local temporal</Badge>
              </div>
              <p className="px-1 text-xs leading-relaxed text-muted-foreground">
                La interfaz está funcionando con datos locales de demostración. La arquitectura de datos está aislada
                en una única capa (adaptador), de modo que al conectar tu Supabase existente la aplicación pasará a
                leer y escribir en la base real sin cambiar las pantallas.
              </p>
              <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/50 px-3 py-2.5">
                <span className="text-muted-foreground">Sesión actual</span>
                <span className="font-medium text-foreground">{usuario?.email}</span>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <Logo iconOnly />
                <span className="text-xs text-muted-foreground">WendigoMarket · Wendigo Soluciones Digitales</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ConfiguracionPage() {
  return (
    <RequireSesion roles={['admin']}>
      <ConfiguracionContent />
    </RequireSesion>
  );
}
