'use client';

import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorkspaceShell =
    pathname.startsWith('/admin') || pathname.startsWith('/dashboard/seller');

  if (isWorkspaceShell) {
    return <div className="min-h-screen bg-[#F4F6F9]">{children}</div>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
