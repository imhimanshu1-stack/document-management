'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/language-context';
import { Lock, LogIn } from 'lucide-react';

function ResetPasswordForm() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const token = searchParams?.get('token') || null;
  const email = searchParams?.get('email') || null;

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      toast({
        variant: "destructive",
        title: "Campos Incompletos",
        description: "Por favor, complete ambos campos de contraseña.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Las contraseñas no coinciden",
        description: "La nueva contraseña y la confirmación no son iguales.",
      });
      return;
    }

    // In a real application, you would make an API call here to your backend
    // to verify the token and update the user's password in the database.
    console.log("Password reset attempt for:", email);
    console.log("Using token:", token);

    toast({
      title: "Contraseña Restablecida",
      description: "Tu contraseña ha sido actualizada exitosamente. Ahora puedes iniciar sesión.",
    });

    router.push('/login');
  };
  
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">{t('userMenu.resetPassword.title')}</CardTitle>
        <CardDescription>
          Crea una nueva contraseña para tu cuenta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4 pt-4" onSubmit={handleResetPassword}>
          <div className="space-y-2">
            <Label htmlFor="new-password">{t('userMenu.newPassword')}</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                id="new-password" 
                type="password" 
                required 
                className="pl-10" 
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">{t('userMenu.confirmNewPassword')}</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                id="confirm-password" 
                type="password" 
                required 
                className="pl-10" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" className="w-full">
            <LogIn className="mr-2 h-4 w-4" />
            {t('save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
    // This component now acts as a client-side wrapper.
    // It ensures that the component using `useSearchParams` is only rendered on the client.
    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
            <Suspense fallback={<div className="text-white">Cargando...</div>}>
                <ResetPasswordForm />
            </Suspense>
        </div>
    );
}