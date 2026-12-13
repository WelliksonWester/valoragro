'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calculator, History, LogIn, LogOut, Settings } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Logo } from './logo';

const contaItems = [
  { title: 'Calculadora', icon: Calculator, href: '/dashboard' },
  { title: 'Histórico', icon: History, href: '/dashboard/history' },
  { title: 'Configurações', icon: Settings, href: '/dashboard/settings' },
];

interface AppShellProps {
  children: React.ReactNode;
  /** E-mail do usuário logado. Sem ele, mostra o menu do modo demonstração. */
  email?: string | null;
  onLogout?: () => void;
}

export function AppShell({ children, email, onLogout }: AppShellProps) {
  const pathname = usePathname();

  // Modo demonstração: só a calculadora, com uma barra simples no topo.
  if (!email) {
    return (
      <div className="min-h-screen">
        <header className="flex h-16 items-center justify-between gap-3 border-b bg-card px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo className="h-8 w-8" />
            <span className="font-display text-lg font-semibold">ValorAgro</span>
            <span className="ml-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
              Demonstração
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-secondary"
          >
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">Entrar ou criar conta</span>
            <span className="sm:hidden">Entrar</span>
          </Link>
        </header>
        <main className="mx-auto max-w-[90rem] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    );
  }

  const items = contaItems;
  const atual = items.find((i) => i.href === pathname)?.title ?? 'Calculadora';

  return (
    <SidebarProvider defaultOpen>
      <div className="flex min-h-screen w-full">
        <Sidebar collapsible="icon">
          <SidebarHeader className="p-4">
            <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
              <Logo className="h-8 w-8 shrink-0" />
              <span className="font-display text-lg font-semibold text-white group-data-[collapsible=icon]:hidden">
                ValorAgro
              </span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu className="px-2">
              {items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href} tooltip={item.title}>
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="p-2">
            <SidebarMenu>
              <SidebarMenuItem className="truncate px-2 py-1 text-xs opacity-70 group-data-[collapsible=icon]:hidden">
                {email}
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={onLogout} tooltip="Sair">
                  <LogOut />
                  <span>Sair</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="bg-background">
          <header className="flex h-14 items-center gap-3 border-b px-4">
            <SidebarTrigger />
            <span className="font-display text-base font-semibold">{atual}</span>
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
