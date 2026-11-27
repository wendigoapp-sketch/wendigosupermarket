export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysUntil(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function roleLabel(rol: string): string {
  switch (rol) {
    case 'superadmin':
      return 'Superadmin';
    case 'admin':
      return 'Administrador';
    case 'cajero':
      return 'Cajero';
    case 'stockeador':
      return 'Repositor';
    default:
      return rol;
  }
}

export function medioPagoLabel(medio: string): string {
  switch (medio) {
    case 'efectivo':
      return 'Efectivo';
    case 'tarjeta_debito':
      return 'Tarjeta de débito';
    case 'tarjeta_credito':
      return 'Tarjeta de crédito';
    case 'qr':
      return 'QR / Billetera';
    case 'cuenta_corriente':
      return 'Cuenta corriente';
    default:
      return medio;
  }
}
