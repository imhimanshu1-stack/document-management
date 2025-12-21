'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, LogIn } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/secure-auth-context';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [loginError, setLoginError] = useState('');
  const { login, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && !isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isMounted, isAuthenticated, isLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous errors
    setLoginError('');
    
    // Client-side validation
    if (!email || !password) {
      const errorMsg = "Por favor, complete todos los campos.";
      setLoginError(errorMsg);
      toast({
        variant: "destructive",
        title: "Error de Validación",
        description: errorMsg,
      });
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      const errorMsg = "Por favor, ingrese un email válido.";
      setLoginError(errorMsg);
      toast({
        variant: "destructive",
        title: "Email Inválido",
        description: errorMsg,
      });
      return;
    }

    setIsLoggingIn(true);
    try {
      await login(email, password);
      setLoginError('');
      toast({
        title: "¡Éxito!",
        description: "Inicio de sesión exitoso. Redirigiendo...",
      });
      // The useEffect will handle the redirect
    } catch (error) {
      console.error('Login error:', error);
      
      // Handle different types of errors
      let errorMessage = "Error desconocido al iniciar sesión";
      
      if (error instanceof Error) {
        const message = error.message.toLowerCase();
        
        if (message.includes('invalid email or password')) {
          errorMessage = "Email o contraseña incorrectos. Por favor, verifique sus credenciales.";
        } else if (message.includes('invalid email format')) {
          errorMessage = "Formato de email inválido.";
        } else if (message.includes('password is required')) {
          errorMessage = "La contraseña es requerida.";
        } else if (message.includes('network') || message.includes('fetch')) {
          errorMessage = "Error de conexión. Por favor, verifique su conexión a internet.";
        } else if (message.includes('timeout')) {
          errorMessage = "La solicitud ha expirado. Por favor, intente nuevamente.";
        } else {
          errorMessage = error.message;
        }
      }
      
      setLoginError(errorMessage);
      toast({
        variant: "destructive",
        title: "Error de Inicio de Sesión",
        description: errorMessage,
        duration: 5000,
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Don't render anything until mounted to avoid hydration mismatch
  if (!isMounted) {
    return null;
  }

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">TaxControl ECSA</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200">
                <p className="text-sm text-red-800">{loginError}</p>
              </div>
            )}
            
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setLoginError(''); // Clear error when user types
                }}
                disabled={isLoggingIn}
                className={loginError ? 'border-red-300 focus:border-red-500' : ''}
                placeholder="ejemplo@correo.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setLoginError(''); // Clear error when user types
                }}
                disabled={isLoggingIn}
                className={loginError ? 'border-red-300 focus:border-red-500' : ''}
                placeholder="••••••••"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoggingIn}>
              <span style={{ display: isLoggingIn ? 'inline' : 'none' }}>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              </span>
              <span style={{ display: !isLoggingIn ? 'inline' : 'none' }}>
                <LogIn className="mr-2 h-4 w-4" />
              </span>
              {isLoggingIn ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </Button>
            <div className="text-center text-sm">
              <Link 
                href="/forgot-password" 
                className="text-blue-600 hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            
            {/* Development/Testing credentials hint */}
            <div className="mt-4 p-3 rounded-md bg-blue-50 border border-blue-200">
              <p className="text-xs text-blue-800 font-semibold mb-1">Credenciales de Prueba:</p>
              <p className="text-xs text-blue-700">Admin: galo@castrillon.net / AMiMeMandan2025</p>
              <p className="text-xs text-blue-700">Operador: mauricio.beltran@geeekgamerworker.com / password123</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
