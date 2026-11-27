'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DataAdapter } from '@/lib/wendigo/data-adapter';
import type { Empresa, Rol, Sucursal, Usuario } from '@/lib/wendigo/types';
import { supabase } from '@/lib/supabase';

interface SesionContextValue {
  usuario: Usuario | null;
  empresa: Empresa | null;
  sucursalActiva: Sucursal | null;
  sucursales: Sucursal[];
  cargando: boolean;
  iniciarSesion: (email: string, password: string) => Promise<boolean>;
  cerrarSesion: () => Promise<void>;
  setSucursalActiva: (id: string) => void;
}

const SesionContext = createContext<SesionContextValue | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [sucursalActivaId, setSucursalActivaId] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarDatosUsuario = useCallback(async (userId: string) => {
    const { data: perfil } = await supabase
      .from('perfiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (perfil) {
      setUsuario(perfil as unknown as Usuario);
      if (perfil.empresa_id) {
        const [empresas, sucs] = await Promise.all([
          DataAdapter.listarEmpresas(),
          DataAdapter.listarSucursales(perfil.empresa_id),
        ]);
        setEmpresa(empresas.find((e) => e.id === perfil.empresa_id) ?? null);
        setSucursales(sucs);
        setSucursalActivaId(perfil.sucursal_id ?? sucs[0]?.id ?? null);
      }
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        void cargarDatosUsuario(session.user.id).finally(() => setCargando(false));
      } else {
        setCargando(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await cargarDatosUsuario(session.user.id);
      } else {
        setUsuario(null);
        setEmpresa(null);
        setSucursales([]);
        setSucursalActivaId(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [cargarDatosUsuario]);

  const iniciarSesion = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return false;
    return true;
  }, []);

  const cerrarSesion = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const setSucursalActiva = useCallback((id: string) => {
    setSucursalActivaId(id);
  }, []);

  const sucursalActiva = useMemo(
    () => sucursales.find((s) => s.id === sucursalActivaId) ?? null,
    [sucursales, sucursalActivaId]
  );

  const value = useMemo(
    () => ({
      usuario, empresa, sucursalActiva, sucursales, cargando, iniciarSesion, cerrarSesion, setSucursalActiva
    }),
    [usuario, empresa, sucursalActiva, sucursales, cargando, iniciarSesion, cerrarSesion, setSucursalActiva]
  );

  return <SesionContext.Provider value={value}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  const ctx = useContext(SesionContext);
  if (!ctx) throw new Error('useSesion debe usarse dentro de SesionProvider');
  return ctx;
}