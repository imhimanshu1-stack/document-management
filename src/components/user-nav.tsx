'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/contexts/language-context';
import { useAuth } from '@/contexts/secure-auth-context';
import { useRouter } from 'next/navigation';
import { Badge } from './ui/badge';
import { LifeBuoy, Key, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export function UserNav() {
  const { t } = useLanguage();
  const { user, logout, isLoading, token } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  
  // Change password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Por favor, completa todos los campos.",
      });
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Las contraseñas nuevas no coinciden.",
      });
      return;
    }
    
    if (newPassword.length < 8) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "La nueva contraseña debe tener al menos 8 caracteres.",
      });
      return;
    }

    setIsChangingPassword(true);
    
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to change password');
      }

      toast({
        title: "Contraseña cambiada",
        description: "Tu contraseña ha sido actualizada. Serás desconectado por seguridad.",
      });

      // Clear form
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSettingsOpen(false);

      // Log out user after password change for security
      setTimeout(() => {
        logout();
        router.push('/login');
      }, 2000);

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cambiar la contraseña",
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const getInitials = (name: string) => {
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`;
    }
    return name.substring(0, 2);
  };

  if (isLoading || !user) {
    return null;
  }
  
  const roleDescriptionKey = user.role === 'Admin' 
  ? 'userMenu.adminDescription'
  : user.role === 'Operator'
    ? 'userMenu.operatorDescription'
    : 'userMenu.lectorDescription';
  const roleDescription = t(roleDescriptionKey);

  const roleNameKey = user.role === 'Admin'
    ? 'inviteUserDialog.admin'
    : user.role === 'Operator'
      ? 'inviteUserDialog.operator'
      : 'inviteUserDialog.lector';
  const roleName = t(roleNameKey);
  
  return (
    <>
      <Dialog open={isProfileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('userMenu.profile')}</DialogTitle>
            <DialogDescription>
              {t('userMenu.profileDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                   <AvatarImage src={user.avatar} alt={`@${user.name}`} data-ai-hint="person face" />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                  <p className="text-lg font-semibold">{user.name}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <Badge variant={user.role === 'Admin' ? 'default' : 'secondary'}>
                      {roleName}
                  </Badge>
              </div>
          </div>
          <div>
              <h3 className="font-semibold mt-4 mb-2">{t('userMenu.permissions')}</h3>
              <p className="text-sm text-muted-foreground">{roleDescription}</p>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                {t('cancel')}
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSettingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('userMenu.changePassword')}</DialogTitle>
            <DialogDescription>
              Cambia tu contraseña aquí. Después de guardarla, serás desconectado por seguridad.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword}>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="current-password">{t('userMenu.currentPassword')}</Label>
                    <Input 
                      id="current-password" 
                      type="password" 
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      disabled={isChangingPassword}
                      required
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="new-password">{t('userMenu.newPassword')}</Label>
                    <Input 
                      id="new-password" 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={isChangingPassword}
                      minLength={8}
                      required
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="confirm-password">{t('userMenu.confirmNewPassword')}</Label>
                    <Input 
                      id="confirm-password" 
                      type="password" 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={isChangingPassword}
                      required
                    />
                </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={isChangingPassword}>
                  {t('cancel')}
                </Button>
              </DialogClose>
               <Button type="submit" disabled={isChangingPassword}>
                 {isChangingPassword ? (
                   <>
                     <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                     Cambiando...
                   </>
                 ) : (
                   t('save')
                 )}
               </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-9 w-9">
              <AvatarImage
                src={user.avatar}
                alt={`@${user.name}`}
                data-ai-hint="person face"
              />
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
              {t('userMenu.profile')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
              <Key className="w-4 h-4 mr-2" />
              {t('userMenu.changePassword')}
            </DropdownMenuItem>
             <DropdownMenuItem>
              <LifeBuoy className="w-4 h-4 mr-2" />
              {t('userMenu.support')}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
            {t('userMenu.logout')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
