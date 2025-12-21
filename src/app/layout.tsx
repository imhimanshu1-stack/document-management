import type {Metadata} from 'next';
import { Inter } from 'next/font/google'
import './globals.css';
import { LanguageProvider } from '@/contexts/language-context';
import { AuthProvider, UserManagementProvider } from '@/contexts/secure-auth-context';
import { Toaster } from "@/components/ui/toaster"
import ErrorBoundary from '@/components/error-boundary';
import ClientWrapper from '@/components/client-wrapper';
import { DOMProtection } from '@/components/dom-protection';
import { GlobalErrorHandler } from '@/components/global-error-handler';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'TaxControl ECSA',
  description: 'Gestión de documentos y actividades tributarias.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className={`${inter.variable} font-body antialiased`} suppressHydrationWarning>
            <DOMProtection />
            <GlobalErrorHandler />
            <ClientWrapper>
              <ErrorBoundary>
                <AuthProvider>
                  <UserManagementProvider>
                    <LanguageProvider>
                      {children}
                      <Toaster />
                    </LanguageProvider>
                  </UserManagementProvider>
                </AuthProvider>
              </ErrorBoundary>
            </ClientWrapper>
      </body>
    </html>
  );
}
