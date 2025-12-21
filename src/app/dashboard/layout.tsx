'use client';

import Link from 'next/link';
import {
  LayoutGridIcon,
  FolderKanban,
  FilePlus2,
  Bell,
  Users,
  Settings,
} from 'lucide-react';
import {
  SidebarProvider,
  Sidebar,
  SidebarInset,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import Header from '@/components/header';
import { useLanguage } from '@/contexts/language-context';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/contexts/secure-auth-context';
import { DocumentProvider } from '@/contexts/secure-document-context';
import { AuthGuard } from '@/components/auth-guard';

const MountainIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
  </svg>
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const { user } = useAuth();

  const navItems = [
    { href: '/dashboard', icon: LayoutGridIcon, label: t('sidebar.dashboard') },
    { href: '/dashboard/alerts', icon: Bell, label: t('sidebar.alerts') },
    { href: '/dashboard/documents', icon: FolderKanban, label: t('sidebar.documents') },
    { href: '/dashboard/upload/new', icon: FilePlus2, label: t('sidebar.upload'), adminOnly: false, readerRestricted: true },
    { href: '/dashboard/admin', icon: Users, label: t('sidebar.administration'), adminOnly: true },
  ];

  const filteredNavItems = navItems.filter(item => {
    if (item.adminOnly) {
      return user?.role === 'Admin';
    }
    // Hide upload link from Reader role
    if (item.readerRestricted && user?.role === 'Lector') {
      return false;
    }
    return true;
  });

  return (
    <AuthGuard requireAuth={true}>
      <DocumentProvider>
        <SidebarProvider>
          <Sidebar>
          <SidebarHeader>
            <Link href="/dashboard" className="flex items-center gap-2">
              <MountainIcon className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold text-foreground">{t('appName')}</h1>
            </Link>
          </SidebarHeader>
          <SidebarContent className="p-2">
            <SidebarMenu>
              {filteredNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'default' }),
                      'w-full justify-start gap-2',
                      pathname === item.href &&
                        'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarSeparator />
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <Link
                  href="#"
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'default' }),
                    'w-full justify-start gap-2'
                  )}
                >
                  <Settings className="h-4 w-4" />
                  <span>{t('userMenu.settings')}</span>
                </Link>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <Header />
          <main className="min-h-[calc(100vh-4rem)] bg-background/95 p-4 sm:p-6">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </DocumentProvider>
    </AuthGuard>
  );
}
