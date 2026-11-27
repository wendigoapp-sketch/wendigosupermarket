import type {
  Alerta,
  AsignacionCaja,
  Caja,
  Categoria,
  Cliente,
  Compra,
  Empresa,
  Gasto,
  Inventario,
  InventarioFisico,
  MovimientoCaja,
  MovimientoStock,
  Producto,
  Promocion,
  Proveedor,
  PublicacionVidriera,
  Sucursal,
  Transferencia,
  TurnoCaja,
  Usuario,
  Venta,
  LoteProducto,
} from './types';

export const empresas: Empresa[] = [
  {
    id: 'e-1',
    nombre: 'Almacén El Roble',
    slug: 'el-roble',
    cuit: '30-71234567-8',
    email: 'contacto@elroble.com.ar',
    telefono: '+54 9 261 555-0101',
    activa: true,
    creada_en: '2025-03-12T10:00:00Z',
  },
  {
    id: 'e-2',
    nombre: 'Dietética Naturalmente',
    slug: 'naturalmente',
    cuit: '30-79876543-2',
    email: 'info@naturalmente.com.ar',
    telefono: '+54 9 261 555-0202',
    activa: true,
    creada_en: '2025-06-01T10:00:00Z',
  },
  {
    id: 'e-3',
    nombre: 'Kiosco La Esquina',
    slug: 'la-esquina',
    cuit: '20-34567890-1',
    email: 'laesquina@gmail.com',
    telefono: '+54 9 261 555-0303',
    activa: false,
    creada_en: '2025-09-20T10:00:00Z',
  },
];

export const sucursales: Sucursal[] = [
  { id: 's-1', empresa_id: 'e-1', nombre: 'Casa Central', direccion: 'Av. San Martín 1234', ciudad: 'Mendoza', tipo: 'sucursal', activa: true },
  { id: 's-2', empresa_id: 'e-1', nombre: 'Sucursal Godoy Cruz', direccion: 'Belgrano 456', ciudad: 'Godoy Cruz', tipo: 'sucursal', activa: true },
  { id: 's-3', empresa_id: 'e-1', nombre: 'Depósito Central', direccion: 'Ruta 40 km 12', ciudad: 'Luján de Cuyo', tipo: 'deposito', activa: true },
  { id: 's-4', empresa_id: 'e-2', nombre: 'Local Microcentro', direccion: 'Gral. Paz 89', ciudad: 'Mendoza', tipo: 'sucursal', activa: true },
];

export const usuarios: Usuario[] = [
  { id: 'u-0', empresa_id: null, sucursal_id: null, nombre: 'Wendigo Admin', email: 'superadmin@wendigo.com', rol: 'superadmin', activo: true },
  { id: 'u-1', empresa_id: 'e-1', sucursal_id: 's-1', nombre: 'Carlos Giménez', email: 'carlos@elroble.com.ar', rol: 'admin', activo: true },
  { id: 'u-2', empresa_id: 'e-1', sucursal_id: 's-1', nombre: 'Lucía Fernández', email: 'lucia@elroble.com.ar', rol: 'cajero', activo: true },
  { id: 'u-3', empresa_id: 'e-1', sucursal_id: 's-2', nombre: 'Martín Rojas', email: 'martin@elroble.com.ar', rol: 'cajero', activo: true },
  { id: 'u-4', empresa_id: 'e-1', sucursal_id: 's-1', nombre: 'Ana Torres', email: 'ana@elroble.com.ar', rol: 'stockeador', activo: true },
  { id: 'u-5', empresa_id: 'e-1', sucursal_id: 's-2', nombre: 'Diego Paz', email: 'diego@elroble.com.ar', rol: 'stockeador', activo: false },
  { id: 'u-6', empresa_id: 'e-2', sucursal_id: 's-4', nombre: 'Sofía Herrera', email: 'sofia@naturalmente.com.ar', rol: 'admin', activo: true },
];

export const cajas: Caja[] = [
  { id: 'c-1', empresa_id: 'e-1', sucursal_id: 's-1', codigo: 'CAJA-01', activa: true },
  { id: 'c-2', empresa_id: 'e-1', sucursal_id: 's-1', codigo: 'CAJA-02', activa: true },
  { id: 'c-3', empresa_id: 'e-1', sucursal_id: 's-2', codigo: 'CAJA-03', activa: true },
];

export const asignacionesCajas: AsignacionCaja[] = [
  { id: 'a-1', caja_id: 'c-1', usuario_id: 'u-2', activa: true },
  { id: 'a-2', caja_id: 'c-3', usuario_id: 'u-3', activa: true },
];

export const categorias: Categoria[] = [
  { id: 'cat-1', empresa_id: 'e-1', nombre: 'Almacén' },
  { id: 'cat-2', empresa_id: 'e-1', nombre: 'Bebidas' },
  { id: 'cat-3', empresa_id: 'e-1', nombre: 'Limpieza' },
  { id: 'cat-4', empresa_id: 'e-1', nombre: 'Panadería' },
  { id: 'cat-5', empresa_id: 'e-2', nombre: 'Dietética' },
];

export const productos: Producto[] = [
  { id: 'p-1', empresa_id: 'e-1', categoria_id: 'cat-1', nombre: 'Yerba Mate Playadito 1 kg', sku: 'YER-1000', codigo_barras: '7791234567001', descripcion: 'Yerba mate con Palo', precio_costo: 3200, precio_venta: 4900, unidad: 'unidad', activo: true },
  { id: 'p-2', empresa_id: 'e-1', categoria_id: 'cat-1', nombre: 'Azúcar Ledesma 1 kg', sku: 'AZU-1000', codigo_barras: '7791234567002', descripcion: 'Azúcar blanca tipo A', precio_costo: 950, precio_venta: 1450, unidad: 'unidad', activo: true },
  { id: 'p-3', empresa_id: 'e-1', categoria_id: 'cat-2', nombre: 'Gaseosa Coca-Cola 2.25 L', sku: 'GAS-2250', codigo_barras: '7791234567003', descripcion: 'Gaseosa cola', precio_costo: 1800, precio_venta: 2900, unidad: 'unidad', activo: true },
  { id: 'p-4', empresa_id: 'e-1', categoria_id: 'cat-2', nombre: 'Agua Villavicencio 2 L', sku: 'AGU-2000', codigo_barras: '7791234567004', descripcion: 'Agua mineral sin gas', precio_costo: 800, precio_venta: 1300, unidad: 'unidad', activo: true },
  { id: 'p-5', empresa_id: 'e-1', categoria_id: 'cat-1', nombre: 'Fideos Lucchetti 500 g', sku: 'FID-0500', codigo_barras: '7791234567005', descripcion: 'Spaghetti', precio_costo: 700, precio_venta: 1150, unidad: 'unidad', activo: true },
  { id: 'p-6', empresa_id: 'e-1', categoria_id: 'cat-3', nombre: 'Detergente Ayudín 750 ml', sku: 'DET-0750', codigo_barras: '7791234567006', descripcion: 'Detergente líquido limón', precio_costo: 1100, precio_venta: 1750, unidad: 'unidad', activo: true },
  { id: 'p-7', empresa_id: 'e-1', categoria_id: 'cat-4', nombre: 'Pan Lactal Bimbo', sku: 'PAN-0001', codigo_barras: '7791234567007', descripcion: 'Pan de molde blanco', precio_costo: 1400, precio_venta: 2200, unidad: 'unidad', activo: true },
  { id: 'p-8', empresa_id: 'e-1', categoria_id: 'cat-1', nombre: 'Aceite Girasol Cañuelas 900 ml', sku: 'ACE-0900', codigo_barras: '7791234567008', descripcion: 'Aceite de girasol', precio_costo: 1500, precio_venta: 2400, unidad: 'unidad', activo: true },
  { id: 'p-9', empresa_id: 'e-1', categoria_id: 'cat-1', nombre: 'Harina 000 Blancaflor 1 kg', sku: 'HAR-1000', codigo_barras: '7791234567009', descripcion: 'Harina de trigo', precio_costo: 750, precio_venta: 1200, unidad: 'unidad', activo: true },
  { id: 'p-10', empresa_id: 'e-1', categoria_id: 'cat-2', nombre: 'Cerveza Quilmes 1 L', sku: 'CER-1000', codigo_barras: '7791234567010', descripcion: 'Cerveza lager', precio_costo: 1300, precio_venta: 2100, unidad: 'unidad', activo: true },
];

export const inventario: Inventario[] = [
  { id: 'i-1', producto_id: 'p-1', sucursal_id: 's-1', cantidad: 24, stock_minimo: 6, stock_maximo: 60 },
  { id: 'i-2', producto_id: 'p-2', sucursal_id: 's-1', cantidad: 4, stock_minimo: 10, stock_maximo: 50 },
  { id: 'i-3', producto_id: 'p-3', sucursal_id: 's-1', cantidad: 30, stock_minimo: 8, stock_maximo: 80 },
  { id: 'i-4', producto_id: 'p-4', sucursal_id: 's-1', cantidad: 18, stock_minimo: 6, stock_maximo: 60 },
  { id: 'i-5', producto_id: 'p-5', sucursal_id: 's-1', cantidad: 2, stock_minimo: 12, stock_maximo: 60 },
  { id: 'i-6', producto_id: 'p-6', sucursal_id: 's-1', cantidad: 11, stock_minimo: 5, stock_maximo: 40 },
  { id: 'i-7', producto_id: 'p-7', sucursal_id: 's-1', cantidad: 7, stock_minimo: 4, stock_maximo: 30 },
  { id: 'i-8', producto_id: 'p-8', sucursal_id: 's-1', cantidad: 0, stock_minimo: 8, stock_maximo: 40 },
  { id: 'i-9', producto_id: 'p-9', sucursal_id: 's-1', cantidad: 15, stock_minimo: 6, stock_maximo: 50 },
  { id: 'i-10', producto_id: 'p-10', sucursal_id: 's-1', cantidad: 9, stock_minimo: 6, stock_maximo: 48 },
  { id: 'i-11', producto_id: 'p-1', sucursal_id: 's-2', cantidad: 10, stock_minimo: 4, stock_maximo: 30 },
  { id: 'i-12', producto_id: 'p-3', sucursal_id: 's-2', cantidad: 12, stock_minimo: 4, stock_maximo: 40 },
  { id: 'i-13', producto_id: 'p-5', sucursal_id: 's-2', cantidad: 3, stock_minimo: 6, stock_maximo: 30 },
  { id: 'i-14', producto_id: 'p-1', sucursal_id: 's-3', cantidad: 40, stock_minimo: 0, stock_maximo: 200 },
  { id: 'i-15', producto_id: 'p-2', sucursal_id: 's-3', cantidad: 60, stock_minimo: 0, stock_maximo: 200 },
];

export const lotes: LoteProducto[] = [
  { id: 'l-1', producto_id: 'p-1', sucursal_id: 's-1', codigo_lote: 'L-2411', cantidad: 24, fecha_vencimiento: '2027-05-01' },
  { id: 'l-2', producto_id: 'p-7', sucursal_id: 's-1', codigo_lote: 'L-2501', cantidad: 7, fecha_vencimiento: '2026-11-25' },
  { id: 'l-3', producto_id: 'p-8', sucursal_id: 's-1', codigo_lote: 'L-2408', cantidad: 0, fecha_vencimiento: '2026-12-10' },
  { id: 'l-4', producto_id: 'p-9', sucursal_id: 's-1', codigo_lote: 'L-2406', cantidad: 15, fecha_vencimiento: '2026-11-20' },
  { id: 'l-5', producto_id: 'p-5', sucursal_id: 's-1', codigo_lote: 'L-2402', cantidad: 2, fecha_vencimiento: '2027-03-15' },
  { id: 'l-6', producto_id: 'p-3', sucursal_id: 's-1', codigo_lote: 'L-2503', cantidad: 30, fecha_vencimiento: '2027-08-01' },
];

export const proveedores: Proveedor[] = [
  { id: 'pr-1', empresa_id: 'e-1', nombre: 'Distribuidora Cuyana SRL', cuit: '30-65432198-7', telefono: '+54 261 422-1010', email: 'ventas@cuyana.com.ar', activo: true },
  { id: 'pr-2', empresa_id: 'e-1', nombre: 'Mayorista El Puente', cuit: '30-71112223-4', telefono: '+54 261 433-2020', email: 'compras@elpuente.com.ar', activo: true },
  { id: 'pr-3', empresa_id: 'e-1', nombre: 'Bebidas del Sur', cuit: '30-74445556-9', telefono: '+54 261 444-3030', email: 'pedidos@bebidasdelsur.com.ar', activo: false },
];

export const compras: Compra[] = [
  {
    id: 'com-1',
    empresa_id: 'e-1',
    sucursal_id: 's-3',
    proveedor_id: 'pr-1',
    numero: 'COMP-0001',
    fecha: '2026-11-10T09:00:00Z',
    estado: 'completada',
    total: 128000,
    detalles: [
      { id: 'cd-1', compra_id: 'com-1', producto_id: 'p-1', cantidad: 30, costo_unitario: 3200 },
      { id: 'cd-2', compra_id: 'com-1', producto_id: 'p-2', cantidad: 20, costo_unitario: 950 },
    ],
  },
  {
    id: 'com-2',
    empresa_id: 'e-1',
    sucursal_id: 's-3',
    proveedor_id: 'pr-2',
    numero: 'COMP-0002',
    fecha: '2026-11-14T11:30:00Z',
    estado: 'completada',
    total: 73500,
    detalles: [
      { id: 'cd-3', compra_id: 'com-2', producto_id: 'p-5', cantidad: 45, costo_unitario: 700 },
      { id: 'cd-4', compra_id: 'com-2', producto_id: 'p-9', cantidad: 60, costo_unitario: 750 },
    ],
  },
];

export const clientes: Cliente[] = [
  { id: 'cl-1', empresa_id: 'e-1', nombre: 'Consumidor Final', telefono: '', email: '' },
  { id: 'cl-2', empresa_id: 'e-1', nombre: 'Bar La Esquinita', telefono: '+54 261 455-1212', email: 'bar@esquinita.com' },
];

function venta(
  id: string,
  numero: string,
  fecha: string,
  detalles: { producto_id: string; nombre: string; cantidad: number; precio_unitario: number }[],
  medio: 'efectivo' | 'tarjeta_debito' | 'qr'
): Venta {
  const subtotal = detalles.reduce((s, d) => s + d.cantidad * d.precio_unitario, 0);
  return {
    id,
    empresa_id: 'e-1',
    sucursal_id: 's-1',
    caja_id: 'c-1',
    usuario_id: 'u-2',
    numero,
    fecha,
    cliente_id: null,
    detalles: detalles.map((d) => ({ ...d, descuento: 0 })),
    pagos: [{ medio, monto: subtotal }],
    subtotal,
    descuento: 0,
    total: subtotal,
  };
}

export const ventas: Venta[] = [
  venta('v-1', 'V-0001', '2026-11-16T13:05:00Z', [
    { producto_id: 'p-1', nombre: 'Yerba Mate Playadito 1 kg', cantidad: 1, precio_unitario: 4900 },
    { producto_id: 'p-2', nombre: 'Azúcar Ledesma 1 kg', cantidad: 2, precio_unitario: 1450 },
  ], 'efectivo'),
  venta('v-2', 'V-0002', '2026-11-16T15:40:00Z', [
    { producto_id: 'p-3', nombre: 'Gaseosa Coca-Cola 2.25 L', cantidad: 3, precio_unitario: 2900 },
  ], 'qr'),
  venta('v-3', 'V-0003', '2026-11-17T10:12:00Z', [
    { producto_id: 'p-5', nombre: 'Fideos Lucchetti 500 g', cantidad: 4, precio_unitario: 1150 },
    { producto_id: 'p-4', nombre: 'Agua Villavicencio 2 L', cantidad: 6, precio_unitario: 1300 },
  ], 'tarjeta_debito'),
  venta('v-4', 'V-0004', '2026-11-17T12:48:00Z', [
    { producto_id: 'p-7', nombre: 'Pan Lactal Bimbo', cantidad: 1, precio_unitario: 2200 },
    { producto_id: 'p-6', nombre: 'Detergente Ayudín 750 ml', cantidad: 1, precio_unitario: 1750 },
  ], 'efectivo'),
  venta('v-5', 'V-0005', '2026-11-17T18:22:00Z', [
    { producto_id: 'p-1', nombre: 'Yerba Mate Playadito 1 kg', cantidad: 2, precio_unitario: 4900 },
    { producto_id: 'p-10', nombre: 'Cerveza Quilmes 1 L', cantidad: 6, precio_unitario: 2100 },
  ], 'qr'),
  venta('v-6', 'V-0006', '2026-11-18T09:31:00Z', [
    { producto_id: 'p-2', nombre: 'Azúcar Ledesma 1 kg', cantidad: 1, precio_unitario: 1450 },
  ], 'efectivo'),
  venta('v-7', 'V-0007', '2026-11-18T11:02:00Z', [
    { producto_id: 'p-3', nombre: 'Gaseosa Coca-Cola 2.25 L', cantidad: 2, precio_unitario: 2900 },
    { producto_id: 'p-8', nombre: 'Aceite Girasol Cañuelas 900 ml', cantidad: 1, precio_unitario: 2400 },
  ], 'tarjeta_debito'),
];

export const turnos: TurnoCaja[] = [
  { id: 't-1', empresa_id: 'e-1', sucursal_id: 's-1', caja_id: 'c-1', usuario_id: 'u-2', abierto_en: '2026-11-16T12:00:00Z', cerrado_en: '2026-11-16T20:00:00Z', monto_apertura: 20000, monto_cierre: 45700 },
  { id: 't-2', empresa_id: 'e-1', sucursal_id: 's-1', caja_id: 'c-1', usuario_id: 'u-2', abierto_en: '2026-11-17T12:00:00Z', cerrado_en: '2026-11-17T20:05:00Z', monto_apertura: 20000, monto_cierre: 55150 },
  { id: 't-3', empresa_id: 'e-1', sucursal_id: 's-1', caja_id: 'c-1', usuario_id: 'u-2', abierto_en: '2026-11-18T12:00:00Z', cerrado_en: null, monto_apertura: 15000, monto_cierre: null },
];

export const movimientosCaja: MovimientoCaja[] = [
  { id: 'mc-1', turno_id: 't-3', tipo: 'apertura', concepto: 'Apertura de turno', monto: 15000, fecha: '2026-11-18T12:00:00Z' },
  { id: 'mc-2', turno_id: 't-3', tipo: 'venta', concepto: 'Venta V-0006', monto: 1450, fecha: '2026-11-18T09:31:00Z' },
  { id: 'mc-3', turno_id: 't-3', tipo: 'venta', concepto: 'Venta V-0007', monto: 8200, fecha: '2026-11-18T11:02:00Z' },
  { id: 'mc-4', turno_id: 't-2', tipo: 'apertura', concepto: 'Apertura de turno', monto: 20000, fecha: '2026-11-17T12:00:00Z' },
];

export const movimientosStock: MovimientoStock[] = [
  { id: 'ms-1', empresa_id: 'e-1', sucursal_id: 's-1', producto_id: 'p-1', tipo: 'entrada', cantidad: 12, motivo: 'Reposición desde depósito', fecha: '2026-11-15T09:00:00Z', usuario_id: 'u-4' },
  { id: 'ms-2', empresa_id: 'e-1', sucursal_id: 's-1', producto_id: 'p-5', tipo: 'salida', cantidad: 4, motivo: 'Venta V-0003', fecha: '2026-11-17T10:12:00Z', usuario_id: 'u-2' },
  { id: 'ms-3', empresa_id: 'e-1', sucursal_id: 's-1', producto_id: 'p-9', tipo: 'ajuste', cantidad: -2, motivo: 'Inventario físico', fecha: '2026-11-16T17:00:00Z', usuario_id: 'u-4' },
  { id: 'ms-4', empresa_id: 'e-1', sucursal_id: 's-3', producto_id: 'p-1', tipo: 'entrada', cantidad: 30, motivo: 'Compra COMP-0001', fecha: '2026-11-10T09:30:00Z', usuario_id: 'u-1' },
];

export const transferencias: Transferencia[] = [
  { id: 'tr-1', empresa_id: 'e-1', origen_id: 's-3', destino_id: 's-1', fecha: '2026-11-15T08:00:00Z', estado: 'recibida', detalles: [{ producto_id: 'p-1', cantidad: 12 }] },
  { id: 'tr-2', empresa_id: 'e-1', origen_id: 's-3', destino_id: 's-2', fecha: '2026-11-17T10:30:00Z', estado: 'en_transito', detalles: [{ producto_id: 'p-3', cantidad: 6 }, { producto_id: 'p-5', cantidad: 8 }] },
];

export const inventariosFisicos: InventarioFisico[] = [
  {
    id: 'if-1',
    empresa_id: 'e-1',
    sucursal_id: 's-1',
    fecha: '2026-11-16T17:00:00Z',
    estado: 'finalizado',
    conteos: [
      { producto_id: 'p-9', cantidad_sistema: 17, cantidad_fisica: 15 },
      { producto_id: 'p-6', cantidad_sistema: 11, cantidad_fisica: 11 },
    ],
  },
];

export const promociones: Promocion[] = [
  { id: 'pm-1', empresa_id: 'e-1', nombre: '2x1 en Agua 2 L', tipo: '2x1', valor: 0, desde: '2026-11-01', hasta: '2026-11-30', activa: true, producto_ids: ['p-4'] },
  { id: 'pm-2', empresa_id: 'e-1', nombre: '10% OFF en Bebidas', tipo: 'descuento', valor: 10, desde: '2026-11-10', hasta: '2026-12-10', activa: true, producto_ids: ['p-3', 'p-10'] },
  { id: 'pm-3', empresa_id: 'e-1', nombre: 'Yerba precio especial', tipo: 'precio_especial', valor: 4500, desde: '2026-11-15', hasta: '2026-11-28', activa: true, producto_ids: ['p-1'] },
];

export const publicaciones: PublicacionVidriera[] = [
  { id: 'pv-1', empresa_id: 'e-1', producto_id: 'p-1', publicada: true, destacada: true },
  { id: 'pv-2', empresa_id: 'e-1', producto_id: 'p-3', publicada: true, destacada: true },
  { id: 'pv-3', empresa_id: 'e-1', producto_id: 'p-4', publicada: true, destacada: false },
  { id: 'pv-4', empresa_id: 'e-1', producto_id: 'p-7', publicada: true, destacada: false },
  { id: 'pv-5', empresa_id: 'e-1', producto_id: 'p-6', publicada: false, destacada: false },
];

export const alertas: Alerta[] = [
  { id: 'al-1', empresa_id: 'e-1', severidad: 'critical', titulo: 'Stock agotado', mensaje: 'Aceite Girasol Cañuelas 900 ml está sin existencias en Casa Central.', fecha: '2026-11-18T08:00:00Z', leida: false },
  { id: 'al-2', empresa_id: 'e-1', severidad: 'warning', titulo: 'Vencimiento próximo', mensaje: 'Harina 000 Blancaflor 1 kg vence en 2 días (lote L-2406).', fecha: '2026-11-18T08:00:00Z', leida: false },
  { id: 'al-3', empresa_id: 'e-1', severidad: 'warning', titulo: 'Bajo stock', mensaje: '3 productos están por debajo del stock mínimo en Casa Central.', fecha: '2026-11-17T18:00:00Z', leida: true },
];

export const gastos: Gasto[] = [
  { id: 'g-1', empresa_id: 'e-1', sucursal_id: 's-1', concepto: 'Luz', categoria: 'Servicios', monto: 45000, fecha: '2026-11-05' },
  { id: 'g-2', empresa_id: 'e-1', sucursal_id: 's-1', concepto: 'Limpieza mensual', categoria: 'Servicios', monto: 30000, fecha: '2026-11-08' },
  { id: 'g-3', empresa_id: 'e-1', sucursal_id: 's-1', concepto: 'Bolsas y envoltorios', categoria: 'Insumos', monto: 18500, fecha: '2026-11-12' },
];
