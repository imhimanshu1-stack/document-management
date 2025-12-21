'use client';

import { useAuth } from '@/contexts/secure-auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

interface AuthGuardProps {
  children: ReactNode;
  requireAuth?: boolean;
  requiredRole?: 'Admin' | 'Operator' | 'Lector';
  redirectTo?: string;
}

export function AuthGuard({ 
  children, 
  requireAuth = true, 
  requiredRole,
  redirectTo = '/login' 
}: AuthGuardProps) {
  const { isAuthenticated, user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Don't redirect while still loading auth state
    if (isLoading) return;

    // If authentication is required but user is not authenticated
    if (requireAuth && !isAuthenticated) {
      console.log('🔒 User not authenticated, redirecting to login');
      router.push(redirectTo);
      return;
    }

    // If a specific role is required but user doesn't have it
    if (requireAuth && isAuthenticated && requiredRole && user?.role !== requiredRole) {
      console.log(`🚫 User role ${user?.role} insufficient for required role ${requiredRole}`);
      router.push('/dashboard'); // Redirect to dashboard instead of login
      return;
    }
  }, [isAuthenticated, user, isLoading, requireAuth, requiredRole, router, redirectTo]);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  // If auth is required but user is not authenticated, show loading (redirect is in progress)
  if (requireAuth && !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Redirigiendo al inicio de sesión...</p>
        </div>
      </div>
    );
  }

  // If role is required but user doesn't have it, show loading (redirect is in progress)
  if (requireAuth && isAuthenticated && requiredRole && user?.role !== requiredRole) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Acceso denegado, redirigiendo...</p>
        </div>
      </div>
    );
  }

  // User is authenticated and authorized, render children
  return <>{children}</>;
}

// Higher-order component for pages that require authentication
export function withAuthGuard<T extends {}>(
  WrappedComponent: React.ComponentType<T>,
  options: Omit<AuthGuardProps, 'children'> = {}
) {
  return function AuthenticatedComponent(props: T) {
    return (
      <AuthGuard {...options}>
        <WrappedComponent {...props} />
      </AuthGuard>
    );
  };
}