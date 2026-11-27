import { supabase } from '@/lib/supabase';
import type {
  Alerta, AsignacionCaja, Caja, Categoria, Cliente, Compra, Empresa, Gasto,
  Inventario, InventarioFisico, LoteProducto, MovimientoCaja, MovimientoStock,
  Producto, Promocion, Proveedor, PublicacionVidriera, Sucursal, Transferencia,
  TurnoCaja, Usuario, Venta,
} from './types';

export const DataAdapter = {
  // --- EMPRESAS ---
  async listarEmpresas(): Promise<Empresa[]> {
    const { data, error } = await supabase.from('empresas').select('*');
    if (error) { console.error(error); return []; }
    return data as Empresa[];
  },
  async crearEmpresa(datos: any): Promise<Empresa> {
    throw new Error("Función no implementada todavía");
  },
  async actualizarEmpresa(id: string, cambios: any): Promise<void> {
    throw new Error("Función no implementada todavía");
  },
  
  // --- SUCURSALES ---
  async listarSucursales(empresaId: string): Promise<Sucursal[]> {
    const { data, error } = await supabase.from('sucursales').select('*').eq('empresa_id', empresaId);
    if (error) { console.error(error); return []; }
    return data.map((s: any) => ({
      ...s,
      activa: s.activo ?? true,
      ciudad: '—',
      tipo: 'sucursal',
    })) as Sucursal[];
  },
  async crearSucursal(datos: any): Promise<Sucursal> {
    const payload = {
      nombre: datos.nombre,
      direccion: datos.direccion,
      empresa_id: datos.empresa_id,
      activo: datos.activa ?? true, 
    };
    const { data, error } = await supabase.from('sucursales').insert([payload]).select().single();
    if (error) {
      alert("Error al crear: " + error.message);
      throw new Error(error.message);
    }
    return { ...data, activa: data.activo, ciudad: datos.ciudad, tipo: datos.tipo } as Sucursal;
  },
  async actualizarSucursal(id: string, cambios: any): Promise<void> {
    const payload: any = {};
    if (cambios.activa !== undefined) payload.activo = cambios.activa;
    if (cambios.nombre) payload.nombre = cambios.nombre;
    if (cambios.direccion) payload.direccion = cambios.direccion;

    const { error } = await supabase.from('sucursales').update(payload).eq('id', id);
    if (error) {
      console.error(error);
      alert("Error al actualizar: " + error.message);
      throw new Error(error.message);
    }
  },
  async eliminarSucursal(id: string): Promise<void> {
    const { error } = await supabase.from('sucursales').delete().eq('id', id);
    if (error) {
      alert("No se pudo borrar: " + error.message);
      throw new Error(error.message);
    }
  },

  // --- USUARIOS (PERFILES) ---
  async listarUsuarios(empresaId: string | null): Promise<Usuario[]> {
    let query = supabase.from('perfiles').select('*');
    if (empresaId) query = query.eq('empresa_id', empresaId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data as Usuario[];
  },
  async crearUsuario(datos: Omit<Usuario, 'id'>): Promise<Usuario> {
    throw new Error("Usa la función de Supabase para crear usuarios");
  },
  async actualizarUsuario(id: string, cambios: Partial<Usuario>): Promise<void> {
    const { error } = await supabase.from('perfiles').update(cambios).eq('id', id);
    if (error) { 
      console.error(error); 
      alert("Error al actualizar usuario: " + error.message); 
      throw new Error(error.message);
    }
  },
  async eliminarUsuario(id: string): Promise<void> {
    const { error } = await supabase.from('perfiles').delete().eq('id', id);
    if (error) {
      alert("Error al eliminar usuario: " + error.message);
      throw new Error(error.message);
    }
  },

  // --- CAJAS Y ASIGNACIONES ---
  async listarCajas(empresaId: string, sucursalId?: string | null): Promise<Caja[]> {
    let query = supabase.from('cajas').select('*').eq('empresa_id', empresaId);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((c: any) => ({ ...c, activa: c.activo ?? true })) as Caja[];
  },
  async crearCaja(datos: any): Promise<Caja> {
    const payload = {
      empresa_id: datos.empresa_id,
      sucursal_id: datos.sucursal_id,
      codigo: datos.codigo,
      nombre: datos.codigo,
      activo: datos.activa ?? true, 
    };
    const { data, error } = await supabase.from('cajas').insert([payload]).select().single();
    if (error) {
      alert("Error al crear caja: " + error.message);
      throw new Error(error.message);
    }
    return { ...data, activa: data.activo } as Caja;
  },
  async listarAsignacionesCajas(empresaId: string): Promise<AsignacionCaja[]> {
    const { data: cajas } = await supabase.from('cajas').select('id').eq('empresa_id', empresaId);
    if (!cajas || cajas.length === 0) return [];
    const cajaIds = cajas.map(c => c.id);
    const { data, error } = await supabase.from('asignaciones_cajas').select('*').in('caja_id', cajaIds);
    if (error) { console.error(error); return []; }
    return data.map((a: any) => ({
      ...a,
      usuario_id: a.perfil_id || a.usuario_id,
      activa: a.activo ?? true
    })) as AsignacionCaja[];
  },
  async asignarCaja(cajaId: string, usuarioId: string): Promise<void> {
    const { data: caja } = await supabase.from('cajas').select('empresa_id, sucursal_id').eq('id', cajaId).single();
    if (!caja) return;
    const { error } = await supabase.from('asignaciones_cajas').insert([{
      empresa_id: caja.empresa_id,
      sucursal_id: caja.sucursal_id,
      caja_id: cajaId,
      perfil_id: usuarioId,
      activo: true
    }]);
    if (error) throw new Error(error.message);
  },
  async asignarMultiplesCajeros(cajaId: string, usuarioIds: string[]): Promise<void> {
    if (usuarioIds.length === 0) return;
    const { data: caja } = await supabase.from('cajas').select('empresa_id, sucursal_id').eq('id', cajaId).single();
    if (!caja) return;
    const inserts = usuarioIds.map(uid => ({
      empresa_id: caja.empresa_id,
      sucursal_id: caja.sucursal_id,
      caja_id: cajaId,
      perfil_id: uid,
      activo: true
    }));
    const { error } = await supabase.from('asignaciones_cajas').insert(inserts);
    if (error) {
      alert("Error al asignar cajeros: " + error.message);
      throw new Error(error.message);
    }
  },

  // --- TURNOS Y VENTAS ---
  async listarTurnos(empresaId: string, sucursalId?: string | null): Promise<TurnoCaja[]> {
    let query = supabase.from('turnos_caja').select('*').eq('empresa_id', empresaId);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((t: any) => ({
      ...t,
      usuario_id: t.cajero_id,
      abierto_en: t.fecha_apertura,
      cerrado_en: t.fecha_cierre,
      monto_apertura: t.monto_inicial,
      monto_cierre: t.monto_final,
    })) as TurnoCaja[];
  },
  async turnoAbiertoDeUsuario(usuarioId: string): Promise<TurnoCaja | null> {
    const { data, error } = await supabase
      .from('turnos_caja')
      .select('*')
      .eq('cajero_id', usuarioId)
      .eq('estado', 'abierto')
      .maybeSingle();
    if (error || !data) return null;
    return {
      ...data,
      usuario_id: data.cajero_id,
      abierto_en: data.fecha_apertura,
      cerrado_en: data.fecha_cierre,
      monto_apertura: data.monto_inicial,
      monto_cierre: data.monto_final,
    } as TurnoCaja;
  },
  async abrirTurno(datos: any): Promise<TurnoCaja> {
    const payload = {
      empresa_id: datos.empresa_id,
      sucursal_id: datos.sucursal_id,
      caja_id: datos.caja_id,
      cajero_id: datos.usuario_id,
      monto_inicial: datos.monto_apertura,
      estado: 'abierto',
      fecha_apertura: new Date().toISOString(),
    };
    const { data, error } = await supabase.from('turnos_caja').insert([payload]).select().single();
    if (error) {
      alert("Error al abrir turno: " + error.message);
      throw new Error(error.message);
    }
    return { ...data, usuario_id: data.cajero_id, abierto_en: data.fecha_apertura } as TurnoCaja;
  },
  async cerrarTurno(turnoId: string, montoCierre: number): Promise<void> {
    const { error } = await supabase.from('turnos_caja').update({
      estado: 'cerrado',
      fecha_cierre: new Date().toISOString(),
      monto_final: montoCierre,
    }).eq('id', turnoId);
    if (error) {
      alert("Error al cerrar turno: " + error.message);
      throw new Error(error.message);
    }
  },
  async listarMovimientosCaja(turnoIds: string[]): Promise<MovimientoCaja[]> {
    if (turnoIds.length === 0) return [];
    const { data, error } = await supabase.from('movimientos_caja').select('*').in('turno_id', turnoIds);
    if (error) { console.error(error); return []; }
    return data as MovimientoCaja[];
  },
  async registrarMovimientoCaja(datos: any): Promise<MovimientoCaja> {
    const { data, error } = await supabase.from('movimientos_caja').insert([datos]).select().single();
    if (error) { alert("Error al registrar movimiento: " + error.message); throw new Error(error.message); }
    return data as MovimientoCaja;
  },
  async listarVentas(empresaId: string, sucursalId?: string | null): Promise<Venta[]> {
    let query = supabase.from('ventas').select('*').eq('empresa_id', empresaId);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((v: any) => ({
      ...v,
      numero: v.numero_venta,
      fecha: v.created_at,
      usuario_id: v.cajero_id,
    })) as Venta[];
  },
  async crearVenta(datos: any): Promise<Venta> {
    const payloadVenta = {
      empresa_id: datos.empresa_id,
      sucursal_id: datos.sucursal_id,
      caja_id: datos.caja_id,
      cajero_id: datos.usuario_id,
      estado: 'completada',
      metodo_pago: datos.metodo_pago || 'efectivo',
      subtotal: datos.total,
      descuento: 0,
      total: datos.total,
      monto_recibido: datos.total,
      cambio: 0,
      observaciones: 'Venta desde caja',
    };
    const { data: ventaCreada, error: errorVenta } = await supabase
      .from('ventas')
      .insert([payloadVenta])
      .select()
      .single();
    if (errorVenta) { alert("Error al guardar venta: " + errorVenta.message); throw new Error(errorVenta.message); }
    const detalles = datos.items.map((item: any) => ({
      venta_id: ventaCreada.id,
      producto_id: item.producto_id,
      nombre_producto: item.nombre,
      codigo_producto: '',
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      subtotal: item.precio_unitario * item.cantidad,
      descuento: 0
    }));
    const { error: errorDetalles } = await supabase.from('venta_detalles').insert(detalles);
    if (errorDetalles) { alert("Error al guardar detalles: " + errorDetalles.message); throw new Error(errorDetalles.message); }
    for (const item of datos.items) {
      const { data: inv } = await supabase
        .from('inventario')
        .select('id, cantidad')
        .eq('producto_id', item.producto_id)
        .eq('sucursal_id', datos.sucursal_id)
        .maybeSingle();
      if (inv) {
        await supabase.from('inventario').update({ cantidad: inv.cantidad - item.cantidad }).eq('id', inv.id);
        await supabase.from('movimientos_stock').insert([{
          empresa_id: datos.empresa_id,
          sucursal_id: datos.sucursal_id,
          producto_id: item.producto_id,
          perfil_id: datos.usuario_id,
          tipo: 'salida',
          cantidad: item.cantidad,
          motivo: 'Venta en caja',
        }]);
      }
    }
    return ventaCreada as Venta;
  },

  // --- PRODUCTOS Y CATEGORIAS ---
  async listarProductos(empresaId: string): Promise<Producto[]> {
    const { data, error } = await supabase.from('productos').select('*').eq('empresa_id', empresaId).eq('activo', true);
    if (error) { console.error(error); return []; }
    return data.map((p: any) => ({
      ...p, sku: p.codigo_interno, precio_costo: p.precio_compra, unidad: p.unidad_medida,
    })) as Producto[];
  },
  async crearProducto(datos: any): Promise<Producto> {
  const payload = {
    empresa_id: datos.empresa_id,
    categoria_id: datos.categoria_id || null,
    nombre: datos.nombre,
    descripcion: datos.descripcion,
    codigo_interno: datos.sku,
    codigo_barras: datos.codigo_barras || null,
    precio_compra: datos.precio_costo,
    precio_venta: datos.precio_venta,
    unidad_medida: datos.unidad || 'unidad',
    activo: true,
  };
  const { data, error } = await supabase.from('productos').insert([payload]).select().single();
  if (error) { alert("Error al crear producto: " + error.message); throw new Error(error.message); }
  return { ...data, sku: data.codigo_interno, precio_costo: data.precio_compra, unidad: data.unidad_medida } as Producto;
},
  async listarCategorias(empresaId: string): Promise<Categoria[]> {
    const { data, error } = await supabase.from('categorias').select('*').eq('empresa_id', empresaId);
    if (error) { console.error(error); return []; }
    return data as Categoria[];
  },
  async crearCategoria(datos: Omit<Categoria, 'id'>): Promise<Categoria> {
    const { data, error } = await supabase.from('categorias').insert([datos]).select().single();
    if (error) throw new Error(error.message);
    return data as Categoria;
  },

  // --- INVENTARIO Y STOCK ---
  async listarInventario(empresaId: string, sucursalId?: string | null): Promise<Inventario[]> {
    let query = supabase.from('inventario').select('*').eq('empresa_id', empresaId);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((i: any) => ({
      ...i,
      stock_minimo: i.stock_minimo ?? 0,
      stock_maximo: i.stock_maximo ?? 9999
    })) as Inventario[];
  },
  async registrarMovimientoStock(datos: any): Promise<MovimientoStock> {
    const payload = {
      empresa_id: datos.empresa_id,
      sucursal_id: datos.sucursal_id,
      producto_id: datos.producto_id,
      perfil_id: datos.usuario_id,
      tipo: datos.tipo,
      cantidad: Number(datos.cantidad),
      motivo: datos.motivo,
      created_at: new Date().toISOString(),
    };
    const { data, error } = await supabase.from('movimientos_stock').insert([payload]).select().single();
    if (error) { alert("Error al registrar movimiento: " + error.message); throw new Error(error.message); }
    const delta = datos.tipo === 'entrada' ? Number(datos.cantidad) : datos.tipo === 'salida' ? -Number(datos.cantidad) : Number(datos.cantidad);
    const { data: inv } = await supabase
      .from('inventario')
      .select('id, cantidad')
      .eq('producto_id', datos.producto_id)
      .eq('sucursal_id', datos.sucursal_id)
      .maybeSingle();
    if (inv) {
      await supabase.from('inventario').update({ cantidad: inv.cantidad + delta }).eq('id', inv.id);
    } else {
      await supabase.from('inventario').insert([{
        empresa_id: datos.empresa_id,
        sucursal_id: datos.sucursal_id,
        producto_id: datos.producto_id,
        cantidad: delta
      }]);
    }
    return data as MovimientoStock;
  },
  async listarMovimientosStock(empresaId: string, sucursalId?: string | null): Promise<MovimientoStock[]> {
    let query = supabase.from('movimientos_stock').select('*').eq('empresa_id', empresaId);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((m: any) => ({
      ...m,
      usuario_id: m.perfil_id,
      fecha: m.created_at
    })) as MovimientoStock[];
  },
  async listarLotes(empresaId: string, sucursalId?: string | null): Promise<LoteProducto[]> {
    let query = supabase.from('lotes_productos').select('*').eq('empresa_id', empresaId);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((l: any) => ({ ...l, codigo_lote: l.numero_lote })) as LoteProducto[];
  },
  async listarLotesPorVencer(empresaId: string, sucursalId?: string | null): Promise<LoteProducto[]> {
    const hoy = new Date();
    const en15Dias = new Date();
    en15Dias.setDate(hoy.getDate() + 15);
    let query = supabase
      .from('lotes_productos')
      .select('*')
      .eq('empresa_id', empresaId)
      .gte('fecha_vencimiento', hoy.toISOString().split('T')[0])
      .lte('fecha_vencimiento', en15Dias.toISOString().split('T')[0])
      .gt('cantidad', 0);
    if (sucursalId) query = query.eq('sucursal_id', sucursalId);
    const { data, error } = await query;
    if (error) { console.error(error); return []; }
    return data.map((l: any) => ({ ...l, codigo_lote: l.numero_lote })) as LoteProducto[];
  },
  async crearLote(datos: any): Promise<LoteProducto> {
    const payload = {
      empresa_id: datos.empresa_id,
      producto_id: datos.producto_id,
      sucursal_id: datos.sucursal_id,
      numero_lote: datos.numero_lote,
      fecha_vencimiento: datos.fecha_vencimiento,
      cantidad: Number(datos.cantidad) || 0,
    };
    const { data, error } = await supabase.from('lotes_productos').insert([payload]).select().single();
    if (error) { alert("Error al crear lote: " + error.message); throw new Error(error.message); }
    return { ...data, codigo_lote: data.numero_lote } as LoteProducto;
  },
  async listarTransferencias(empresaId: string): Promise<Transferencia[]> {
    const { data, error } = await supabase.from('transferencias').select('*').eq('empresa_id', empresaId);
    if (error) { console.error(error); return []; }
    return data as Transferencia[];
  },

  // --- EL RESTO DE LAS FUNCIONES (stubs para que compile) ---
  async listarProveedores(empresaId: string): Promise<Proveedor[]> { return []; },
  async crearProveedor(datos: any): Promise<Proveedor> { throw new Error("No implementado"); },
  async listarCompras(empresaId: string): Promise<Compra[]> { return []; },
  async crearCompra(datos: any): Promise<Compra> { throw new Error("No implementado"); },
  async listarClientes(empresaId: string): Promise<Cliente[]> { return []; },
  async crearCliente(datos: any): Promise<Cliente> { throw new Error("No implementado"); },
  async listarInventariosFisicos(empresaId: string): Promise<InventarioFisico[]> { return []; },
  async crearInventarioFisico(datos: any): Promise<InventarioFisico> { throw new Error("No implementado"); },
  async listarPublicaciones(empresaId: string): Promise<PublicacionVidriera[]> { return []; },
  async crearPublicacion(datos: any): Promise<PublicacionVidriera> { throw new Error("No implementado"); },
  async actualizarPublicacion(id: string, cambios: any): Promise<void> { throw new Error("No implementado"); },
  async listarPromociones(empresaId: string): Promise<Promocion[]> { return []; },
  async crearPromocion(datos: any): Promise<Promocion> { throw new Error("No implementado"); },
  async listarAlertas(empresaId: string): Promise<Alerta[]> {
    const { data, error } = await supabase.from('alertas').select('*').eq('empresa_id', empresaId);
    if (error) { console.error(error); return []; }
    return data.map((a: any) => ({
      ...a,
      leida: a.estado === 'resuelta',
      severidad: a.prioridad,
    })) as Alerta[];
  },
  async marcarAlertaLeida(id: string): Promise<void> { throw new Error("No implementado"); },
  async listarGastos(empresaId: string): Promise<Gasto[]> { return []; },
  async crearGasto(datos: any): Promise<Gasto> { throw new Error("No implementado"); },
  
  // 👈 LAS QUE FALTABAN PARA TRANSFERENCIAS
  async crearTransferencia(datos: any): Promise<Transferencia> { throw new Error("No implementado"); },
};