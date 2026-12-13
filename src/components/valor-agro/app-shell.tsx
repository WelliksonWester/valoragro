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
  const items = email ? contaItems : [{ title: 'Calculadora', icon: Calculator, href: '/demo' }];
  const atual = items.find((i) => i.href === pathname)?.title ?? 'Calculadora';

  return (
    <SidebarProvider defaultOpen>
      <div className="flex min-h-screen w-full">
        <Sidebar collapsible="icon">
          <SidebarHeader className="p-4">
            <Link href={email ? '/dashboard' : '/'} className="flex items-center gap-2.5 overflow-hidden">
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
              {email && (
                <SidebarMenuItem className="truncate px-2 py-1 text-xs opacity-70 group-data-[collapsible=icon]:hidden">
                  {email}
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                {email ? (
                  <SidebarMenuButton onClick={onLogout} tooltip="Sair">
                    <LogOut />
                    <span>Sair</span>
                  </SidebarMenuButton>
                ) : (
                  <SidebarMenuButton asChild tooltip="Entrar">
                    <Link href="/">
                      <LogIn />
                      <span>Entrar ou criar conta</span>
                    </Link>
                  </SidebarMenuButton>
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="bg-background">
          <header className="flex h-14 items-center gap-3 border-b px-4">
            <SidebarTrigger />
            <span className="font-display text-base font-semibold">{atual}</span>
            {!email && (
              <span className="ml-auto rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                Demonstração
              </span>
            )}
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
