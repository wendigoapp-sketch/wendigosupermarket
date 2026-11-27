export type Rol = 'superadmin' | 'admin' | 'cajero' | 'stockeador';

export type MedioPago =
  | 'efectivo'
  | 'tarjeta_debito'
  | 'tarjeta_credito'
  | 'qr'
  | 'cuenta_corriente';

export interface Empresa {
  id: string;
  nombre: string;
  slug: string;
  cuit: string;
  email: string;
  telefono: string;
  activa: boolean;
  creada_en: string;
}

export interface Sucursal {
  id: string;
  empresa_id: string;
  nombre: string;
  direccion: string;
  ciudad: string;
  tipo: 'sucursal' | 'deposito';
  activa: boolean;
}

export interface Usuario {
  id: string;
  empresa_id: string | null;
  sucursal_id: string | null;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
}

export interface Caja {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  codigo: string;
  activa: boolean;
}

export interface AsignacionCaja {
  id: string;
  caja_id: string;
  usuario_id: string;
  activa: boolean;
}

export interface Categoria {
  id: string;
  empresa_id: string;
  nombre: string;
}

export interface Producto {
  id: string;
  empresa_id: string;
  categoria_id: string;
  nombre: string;
  sku: string;
  codigo_barras: string;
  descripcion: string;
  precio_costo: number;
  precio_venta: number;
  unidad: string;
  activo: boolean;
}

export interface Inventario {
  id: string;
  producto_id: string;
  sucursal_id: string;
  cantidad: number;
  stock_minimo: number;
  stock_maximo: number;
}

export interface LoteProducto {
  id: string;
  producto_id: string;
  sucursal_id: string;
  codigo_lote: string;
  cantidad: number;
  fecha_vencimiento: string | null;
}

export interface Proveedor {
  id: string;
  empresa_id: string;
  nombre: string;
  cuit: string;
  telefono: string;
  email: string;
  activo: boolean;
}

export interface CompraDetalle {
  id: string;
  compra_id: string;
  producto_id: string;
  cantidad: number;
  costo_unitario: number;
}

export interface Compra {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  proveedor_id: string;
  numero: string;
  fecha: string;
  estado: 'completada' | 'pendiente';
  total: number;
  detalles: CompraDetalle[];
}

export interface Cliente {
  id: string;
  empresa_id: string;
  nombre: string;
  telefono: string;
  email: string;
}

export interface VentaDetalle {
  producto_id: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
}

export interface Venta {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  caja_id: string;
  usuario_id: string;
  numero: string;
  fecha: string;
  cliente_id: string | null;
  detalles: VentaDetalle[];
  pagos: { medio: MedioPago; monto: number }[];
  subtotal: number;
  descuento: number;
  total: number;
}

export interface TurnoCaja {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  caja_id: string;
  usuario_id: string;
  abierto_en: string;
  cerrado_en: string | null;
  monto_apertura: number;
  monto_cierre: number | null;
}

export interface MovimientoCaja {
  id: string;
  turno_id: string;
  tipo: 'apertura' | 'venta' | 'ingreso' | 'egreso' | 'cierre';
  concepto: string;
  monto: number;
  fecha: string;
}

export interface MovimientoStock {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  producto_id: string;
  tipo: 'entrada' | 'salida' | 'ajuste' | 'transferencia';
  cantidad: number;
  motivo: string;
  fecha: string;
  usuario_id: string;
}

export interface Transferencia {
  id: string;
  empresa_id: string;
  origen_id: string;
  destino_id: string;
  fecha: string;
  estado: 'pendiente' | 'en_transito' | 'recibida';
  detalles: { producto_id: string; cantidad: number }[];
}

export interface InventarioFisico {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  fecha: string;
  estado: 'en_progreso' | 'finalizado';
  conteos: {
    producto_id: string;
    cantidad_sistema: number;
    cantidad_fisica: number | null;
  }[];
}

export interface Promocion {
  id: string;
  empresa_id: string;
  nombre: string;
  tipo: '2x1' | 'descuento' | 'precio_especial';
  valor: number;
  desde: string;
  hasta: string;
  activa: boolean;
  producto_ids: string[];
}

export interface PublicacionVidriera {
  id: string;
  empresa_id: string;
  producto_id: string;
  publicada: boolean;
  destacada: boolean;
}

export interface Alerta {
  id: string;
  empresa_id: string;
  severidad: 'info' | 'warning' | 'critical';
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
}

export interface Gasto {
  id: string;
  empresa_id: string;
  sucursal_id: string;
  concepto: string;
  categoria: string;
  monto: number;
  fecha: string;
}

export interface SesionUsuario {
  usuario: Usuario;
  sucursalActivaId: string | null;
}
