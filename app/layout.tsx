import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { SesionProvider } from '@/lib/wendigo/sesion-context';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'WendigoMarket — Gestión comercial',
  description:
    'Sistema integral de gestión comercial: administración, caja, stock y vidriera pública. Wendigo Soluciones Digitales.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={inter.className}>
        <SesionProvider>{children}</SesionProvider>
        <Toaster />
      </body>
    </html>
  );
}
