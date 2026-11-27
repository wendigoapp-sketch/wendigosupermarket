'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PanelShell } from '@/components/wendigo/panel-shell';
import { useSesion } from '@/lib/wendigo/sesion-context';
import type { Rol } from '@/lib/wendigo/types';

export function RequireSesion({
  roles,
  children,
}: {
  roles: Rol[];
  children: React.ReactNode;
}) {
  const { usuario, cargando } = useSesion();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (cargando) return;
    if (!usuario) {
      router.replace(`/ingresar?next=${encodeURIComponent(pathname)}`);
    }
  }, [cargando, usuario, router, pathname]);

  if (cargando || !usuario) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  if (!roles.includes(usuario.rol)) {
    return (
      <PanelShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
          <p className="text-lg font-semibold text-foreground">Acceso restringido</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Tu rol no tiene permisos para ver esta sección. Usá el menú lateral para navegar a tu área de trabajo.
          </p>
        </div>
      </PanelShell>
    );
  }

  return <PanelShell>{children}</PanelShell>;
}
