'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Receipt } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import { useSesion } from '@/lib/wendigo/sesion-context';
import { formatCurrency, formatDateTime, medioPagoLabel } from '@/lib/wendigo/format';
import { DataTable } from '@/components/wendigo/data-table';
import { RequireSesion } from '@/components/wendigo/require-sesion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { Venta } from '@/lib/wendigo/types';

function HistorialContent() {
  const { usuario, empresa } = useSesion();
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [ventas, setVentas] = useState<Venta[]>([]);

  useEffect(() => {
    if (!empresa || !usuario) return;
    void (async () => {
      const vs = await DataAdapter.listarVentas(empresa.id);
      setVentas(vs.filter((v) => v.usuario_id === usuario.id));
      setCargando(false);
    })();
  }, [empresa?.id, usuario?.id]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => router.push('/caja')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold text-foreground">Mis operaciones</h1>
          <p className="text-sm text-muted-foreground">Historial de ventas registradas por vos.</p>
        </div>
      </div>

      {cargando ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <DataTable
          rows={[...ventas].sort((a, b) => b.fecha.localeCompare(a.fecha))}
          rowKey={(v) => v.id}
          vacioIcono={<Receipt className="h-10 w-10" />}
          vacioTitulo="Todavía no registraste ventas"
          columns={[
            { key: 'numero', header: 'Venta', render: (v) => <span className="text-sm font-semibold">{v.numero}</span> },
            { key: 'fecha', header: 'Fecha', render: (v) => <span className="text-xs text-muted-foreground">{formatDateTime(v.fecha)}</span> },
            { key: 'items', header: 'Ítems', render: (v) => <span className="text-sm">{v.detalles.reduce((s, d) => s + d.cantidad, 0)}</span> },
            { key: 'pago', header: 'Medio de pago', render: (v) => <Badge variant="outline" className="text-[10px]">{medioPagoLabel(v.pagos[0]?.medio ?? 'efectivo')}</Badge> },
            { key: 'total', header: 'Total', render: (v) => <span className="text-sm font-bold">{formatCurrency(v.total)}</span> },
          ]}
        />
      )}
    </div>
  );
}

export default function HistorialPage() {
  return (
    <RequireSesion roles={['cajero']}>
      <HistorialContent />
    </RequireSesion>
  );
}
