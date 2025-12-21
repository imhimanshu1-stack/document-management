'use client';

import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/contexts/language-context';
import { type User } from '@/lib/data';
import { MoreHorizontal, UserPlus, Loader2, Key, Info } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { sendInvitationEmail } from '@/ai/flows/send-invitation-email';
import { sendTestEmail } from '@/ai/flows/send-test-email';
import { sendPasswordResetEmail } from '@/ai/flows/send-password-reset-email';
import { sendAlertNotification } from '@/ai/flows/send-alert-notification';
import { useAuth, useUserManagement } from '@/contexts/secure-auth-context';
import { AuthGuard } from '@/components/auth-guard';

function AdminPageContent() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const { users, addUser, updateUser, deleteUser, refreshUsers } = useUserManagement();

  // Invite User State
  const [isInviteOpen, setInviteOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Admin' | 'Operator' | 'Lector' | ''>('');
  
  // Create User State
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [createUserName, setCreateUserName] = useState('');
  const [createUserEmail, setCreateUserEmail] = useState('');
  const [createUserPassword, setCreateUserPassword] = useState('');
  const [createUserRole, setCreateUserRole] = useState<'Admin' | 'Operator' | 'Lector' | ''>('');
  
  // Edit User State
  const [isEditOpen, setEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editedUserName, setEditedUserName] = useState('');
  const [editedUserRole, setEditedUserRole] = useState<'Admin' | 'Operator' | 'Lector' | ''>('');


  // Email testing state
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);

  // SMTP Configuration State
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpFromEmail, setSmtpFromEmail] = useState('');
  const [smtpFromName, setSmtpFromName] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [isSavingSmtp, setIsSavingSmtp] = useState(false);
  const [isLoadingSmtp, setIsLoadingSmtp] = useState(true);
  const [currentSmtpId, setCurrentSmtpId] = useState<string | null>(null);

  // Load SMTP settings on mount
  useEffect(() => {
    const loadSmtpSettings = async () => {
      try {
        const token = sessionStorage.getItem('authToken');
        if (!token) {
          console.error('No authentication token found');
          setIsLoadingSmtp(false);
          return;
        }

        const response = await fetch('/api/smtp-settings', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          if (data) {
            setSmtpHost(data.host || '');
            setSmtpPort(data.port?.toString() || '465');
            setSmtpSecure(data.secure ?? true);
            setSmtpUser(data.user || '');
            setSmtpFromEmail(data.fromEmail || '');
            setSmtpFromName(data.fromName || '');
            setTestEmail(data.testEmail || '');
            setCurrentSmtpId(data.id || null);
            // Don't set password - it's not returned for security
          }
        }
      } catch (error) {
        console.error('Error loading SMTP settings:', error);
      } finally {
        setIsLoadingSmtp(false);
      }
    };
    loadSmtpSettings();
  }, []);

  const handleSaveSmtpSettings = async () => {
    if (!smtpHost || !smtpPort || !smtpUser || !smtpFromEmail || !smtpFromName) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor, complete todos los campos requeridos (excepto contraseña si ya existe).',
      });
      return;
    }

    // Validate password is required for new configuration
    if (!currentSmtpId && !smtpPassword) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'La contraseña es requerida para nueva configuración.',
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(smtpFromEmail)) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor, ingrese un correo electrónico válido en "From Email".',
      });
      return;
    }

    setIsSavingSmtp(true);

    try {
      const token = sessionStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const payload: any = {
        host: smtpHost,
        port: parseInt(smtpPort, 10),
        secure: smtpSecure,
        user: smtpUser,
        fromEmail: smtpFromEmail,
        fromName: smtpFromName,
        testEmail: testEmail || null,
      };

      // Add ID for PUT requests
      if (currentSmtpId) {
        payload.id = currentSmtpId;
      }

      // Only include password if it's provided
      if (smtpPassword) {
        payload.password = smtpPassword;
      }

      const method = currentSmtpId ? 'PUT' : 'POST';
      const url = '/api/smtp-settings';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.message || 'Error al guardar configuración SMTP');
      }

      const savedSettings = await response.json();
      setCurrentSmtpId(savedSettings.id);
      setSmtpPassword(''); // Clear password field after save

      toast({
        title: 'Configuración Guardada',
        description: 'La configuración SMTP se ha guardado correctamente.',
      });
    } catch (error) {
      console.error('Error saving SMTP settings:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo guardar la configuración SMTP.',
      });
    } finally {
      setIsSavingSmtp(false);
    }
  };

  const getRoleBadge = (role: 'Admin' | 'Operator' | 'Lector') => {
    const roleKey = role.toLowerCase();
    const translationKey = `inviteUserDialog.${roleKey}`;
    return (
      <Badge variant={role === 'Admin' ? 'default' : 'secondary'}>
        {t(translationKey)}
      </Badge>
    );
  };
  
  const handleTestSmtp = async () => {
    setIsTestingSmtp(true);
    toast({
        title: 'Probando SMTP...',
        description: 'Enviando correo de prueba usando configuración del servidor.',
    });

    try {
        // Use environment variables - no smtpConfig needed
        const result = await sendTestEmail({});
        if (result.success) {
            toast({
                title: 'Prueba SMTP Exitosa',
                description: result.message,
            });
        } else {
             throw new Error(result.message);
        }
    } catch (error) {
        console.error("Failed to send test email:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        toast({
            variant: 'destructive',
            title: 'Error en Prueba SMTP',
            description: `No se pudo enviar el correo de prueba. ${errorMessage}`,
        });
    } finally {
        setIsTestingSmtp(false);
    }
  };

  const handleCreateUser = async () => {
    if (!createUserName || !createUserEmail || !createUserPassword || !createUserRole) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor, complete todos los campos.',
      });
      return;
    }
    
    if (users.some(user => user.email === createUserEmail)) {
        toast({
            variant: 'destructive',
            title: 'Error de Duplicado',
            description: 'El correo electrónico ingresado ya está en uso. Por favor, utilice otro.',
        });
        return;
    }

    try {
      const token = sessionStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('/api/users/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: createUserName,
          email: createUserEmail,
          password: createUserPassword,
          role: createUserRole,
          avatar: null
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create user');
      }

      setCreateOpen(false);
      setCreateUserName('');
      setCreateUserEmail('');
      setCreateUserPassword('');
      setCreateUserRole('');

      // Refresh the users list
      await refreshUsers();

      toast({
        title: 'Usuario Creado',
        description: `El usuario ${data.user.name} ha sido creado exitosamente.`,
      });

    } catch (error) {
      console.error("Failed to create user:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        variant: 'destructive',
        title: 'Error al crear usuario',
        description: errorMessage,
      });
    }
  };

  const handleInviteUser = async () => {
    if (!newUserEmail || !newUserRole) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor, ingrese un correo electrónico y seleccione un rol.',
      });
      return;
    }
    
    if (users.some(user => user.email === newUserEmail)) {
        toast({
            variant: 'destructive',
            title: 'Error de Duplicado',
            description: 'El correo electrónico ingresado ya está en uso. Por favor, utilice otro.',
        });
        return;
    }

    try {
      const token = sessionStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // First create user via invite API
      const response = await fetch('/api/users/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: newUserEmail,
          role: newUserRole
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to invite user');
      }

      // Send invitation email using environment SMTP configuration
      const appUrl = window.location.origin;
      
      try {
        const result = await sendInvitationEmail({ 
          email: newUserEmail, 
          name: data.user.name, 
          appUrl, 
          password: data.temporaryPassword
          // smtpConfig removed - using environment variables
        });
        
        if (result.success) {
          toast({
            title: 'Usuario Invitado',
            description: `Se ha enviado un correo de invitación a ${newUserEmail} con credenciales temporales.`,
          });
        } else {
          throw new Error(result.message);
        }
      } catch (emailError) {
        console.warn("Email sending failed, but user was created:", emailError);
        toast({
          title: 'Usuario Creado',
          description: `El usuario fue creado pero no se pudo enviar el correo. Contraseña temporal: ${data.temporaryPassword}`,
        });
      }

      setInviteOpen(false);
      setNewUserEmail('');
      setNewUserRole('');

      // Refresh the users list
      await refreshUsers();

    } catch (error) {
      console.error("Failed to invite user:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        variant: 'destructive',
        title: 'Error al invitar usuario',
        description: errorMessage,
      });
    }
  };

  const handleOpenEditDialog = (user: User) => {
    setEditingUser(user);
    setEditedUserName(user.name);
    setEditedUserRole(user.role);
    setEditOpen(true);
  };

  const handleEditUser = () => {
    if (!editingUser || !editedUserName || !editedUserRole) return;
    
    if (editingUser.id === currentUser?.id && editedUserRole !== 'Admin') {
        toast({
            variant: 'destructive',
            title: 'Acción no permitida',
            description: 'No puedes cambiar tu propio rol de Administrador.',
        });
        return;
    }

    updateUser(editingUser.id, { name: editedUserName, role: editedUserRole as User['role'] });

    toast({
        title: 'Usuario Actualizado',
        description: 'La información del usuario ha sido actualizada.',
    });
    setEditOpen(false);
    setEditingUser(null);
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === currentUser?.id) {
        toast({
            variant: 'destructive',
            title: 'Acción no permitida',
            description: 'No puedes eliminarte a ti mismo.',
        });
        return;
    }
    deleteUser(userId);
    toast({
        title: 'Usuario Eliminado',
        description: 'El usuario ha sido eliminado correctamente.',
    });
  };

  const handleResetPassword = async (userToReset: User) => {
    toast({
      title: 'Enviando correo...',
      description: `Se está enviando un enlace de restablecimiento a ${userToReset.email}`,
    });

    const appUrl = window.location.origin;

    try {
      // Use environment variables - no smtpConfig needed
      const result = await sendPasswordResetEmail({ email: userToReset.email, appUrl });
      if (result.success) {
        toast({
          title: 'Correo Enviado',
          description: `Se ha enviado un enlace de restablecimiento a ${userToReset.email}.`,
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        variant: 'destructive',
        title: 'Error al enviar correo',
        description: `No se pudo enviar el correo de restablecimiento. ${errorMessage}`,
      });
    }
  };

  const handleTestPasswordReset = async () => {
    const testEmail = 'himanshuverma131213@gmail.com';
    
    toast({
      title: 'Enviando correo de prueba...',
      description: `Se está enviando un enlace de restablecimiento a ${testEmail}`,
    });

    const appUrl = window.location.origin;

    try {
      // Use environment variables - no smtpConfig needed
      const result = await sendPasswordResetEmail({ 
        email: testEmail, 
        appUrl
      });
      
      if (result.success) {
        toast({
          title: 'Correo de Prueba Enviado',
          description: `Se ha enviado un enlace de restablecimiento de prueba a ${testEmail}. Revisa tu bandeja de entrada y spam.`,
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('Failed to send test password reset email:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        variant: 'destructive',
        title: 'Error al enviar correo',
        description: `No se pudo enviar el correo de restablecimiento. ${errorMessage}`,
      });
    }
  };

  const handleTestUserInvitation = async () => {
    const testEmail = 'himanshuverma131213@gmail.com';
    
    toast({
      title: 'Enviando invitación de prueba...',
      description: `Se está enviando una invitación de prueba a ${testEmail}`,
    });

    try {
      const token = sessionStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Create a test user invitation
      const response = await fetch('/api/users/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: testEmail,
          role: 'Lector', // Use Lector role for testing
          name: 'Usuario de Prueba SMTP'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create test invitation');
      }

      // Send invitation email using environment SMTP configuration
      const appUrl = window.location.origin;
      
      try {
        const result = await sendInvitationEmail({ 
          email: testEmail, 
          name: data.user.name, 
          appUrl, 
          password: data.temporaryPassword
          // smtpConfig removed - using environment variables
        });
        
        if (result.success) {
          toast({
            title: 'Invitación de Prueba Enviada',
            description: `Se ha enviado una invitación de prueba a ${testEmail} con credenciales temporales. Revisa tu bandeja de entrada y spam.`,
          });
        } else {
          throw new Error(result.message);
        }
      } catch (emailError) {
        console.warn("Email sending failed, but user was created:", emailError);
        toast({
          title: 'Usuario de Prueba Creado',
          description: `El usuario de prueba fue creado pero no se pudo enviar el correo. Contraseña temporal: ${data.temporaryPassword}`,
        });
      }

      // Clean up the test user after a delay
      setTimeout(async () => {
        try {
          await fetch('/api/users', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ id: data.user.id })
          });
          console.log('Test user cleaned up');
        } catch (cleanupError) {
          console.warn('Failed to cleanup test user:', cleanupError);
        }
      }, 5000); // Wait 5 seconds before cleanup

    } catch (error) {
      console.error('Failed to send test user invitation:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        variant: 'destructive',
        title: 'Error al enviar invitación',
        description: `No se pudo enviar la invitación de prueba. ${errorMessage}`,
      });
    }
  };

  const handleTestAlertNotification = async () => {

    toast({
      title: 'Enviando alerta de prueba...',
      description: 'Se está enviando una notificación de alerta de prueba a himanshuverma131213@gmail.com',
    });

    try {
      const token = sessionStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // First create a test alert
      const testAlert = {
        type: 'Prueba SMTP',
        title: 'Alerta de Prueba SMTP - TaxControl',
        message: 'Prueba de notificación por correo electrónico.',
        dueDate: new Date().toISOString(),
        documentId: null
      };

      const alertResponse = await fetch('/api/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(testAlert)
      });

      const alertData = await alertResponse.json();

      if (!alertResponse.ok) {
        throw new Error(alertData.error || 'Failed to create test alert');
      }

      // Send notification for the test alert to the test email
      const testEmail = 'himanshuverma131213@gmail.com';
      const notificationResponse = await fetch('/api/alerts/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          alertId: alertData.id,
          emails: [testEmail] // Send to test email address
          // smtpConfig removed - using environment variables
        })
      });

      const notificationData = await notificationResponse.json();

      if (!notificationResponse.ok) {
        throw new Error(notificationData.error || 'Failed to send alert notification');
      }

      toast({
        title: 'Alerta de Prueba Enviada',
        description: `Se ha enviado una notificación de alerta de prueba a ${testEmail}. Revisa tu bandeja de entrada y spam.`,
      });

      // Clean up the test alert
      setTimeout(async () => {
        await fetch('/api/alerts', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ id: alertData.id })
        });
      }, 1000);

    } catch (error) {
      console.error('Failed to send test alert notification:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        variant: 'destructive',
        title: 'Error al enviar alerta',
        description: `No se pudo enviar la notificación de alerta. ${errorMessage}`,
      });
    }
  };


  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('adminTitle')}</h1>
        <p className="text-muted-foreground">{t('adminSubtitle')}</p>
      </div>



      {/* SMTP Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle>Configuración SMTP</CardTitle>
          <CardDescription>Configure los ajustes del servidor SMTP para el envío de correos electrónicos</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingSmtp ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp-host">Host SMTP *</Label>
                  <Input
                    id="smtp-host"
                    placeholder="smtp.gmail.com"
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="smtp-port">Puerto *</Label>
                  <Input
                    id="smtp-port"
                    type="number"
                    placeholder="465"
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="smtp-secure"
                  checked={smtpSecure}
                  onCheckedChange={setSmtpSecure}
                />
                <Label htmlFor="smtp-secure">Usar SSL/TLS (puerto 465)</Label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp-user">Usuario SMTP *</Label>
                  <Input
                    id="smtp-user"
                    type="email"
                    placeholder="usuario@ejemplo.com"
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="smtp-password">
                    Contraseña {currentSmtpId && '(Dejar en blanco para mantener)'}
                  </Label>
                  <Input
                    id="smtp-password"
                    type="password"
                    placeholder={currentSmtpId ? 'Dejar en blanco para mantener' : 'Contraseña SMTP'}
                    value={smtpPassword}
                    onChange={(e) => setSmtpPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp-from-email">Email De (From) *</Label>
                  <Input
                    id="smtp-from-email"
                    type="email"
                    placeholder="noreply@taxcontrol.com"
                    value={smtpFromEmail}
                    onChange={(e) => setSmtpFromEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="smtp-from-name">Nombre De (From Name) *</Label>
                  <Input
                    id="smtp-from-name"
                    placeholder="TaxControl ECSA"
                    value={smtpFromName}
                    onChange={(e) => setSmtpFromName(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="test-email">Email de Prueba (Para testing)</Label>
                <Input
                  id="test-email"
                  type="email"
                  placeholder="test@example.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  Este email se usará para las pruebas de envío de correo (invitación, reset password, alertas, etc.)
                </p>
              </div>

              <Button 
                onClick={handleSaveSmtpSettings} 
                disabled={isSavingSmtp}
                className="w-full md:w-auto"
              >
                {isSavingSmtp ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Guardar Configuración'
                )}
              </Button>

              {currentSmtpId && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertTitle>Configuración Actual</AlertTitle>
                  <AlertDescription>
                    <strong>Host:</strong> {smtpHost}:{smtpPort}<br/>
                    <strong>Usuario:</strong> {smtpUser}<br/>
                    <strong>From:</strong> &quot;{smtpFromName}&quot; &lt;{smtpFromEmail}&gt;<br/>
                    <strong>SSL/TLS:</strong> {smtpSecure ? 'Activado' : 'Desactivado'}
                  </AlertDescription>
                </Alert>
              )}

              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Configuración SSL/TLS</AlertTitle>
                <AlertDescription>
                  <strong>Puerto 465:</strong> SSL automático (activar switch) | <strong>Puerto 587:</strong> STARTTLS (desactivar switch) | <strong>Puerto 25:</strong> Sin cifrado
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Testing Card */}
      <Card>
        <CardHeader>
          <CardTitle>Pruebas de Email</CardTitle>
          <CardDescription>Prueba diferentes tipos de correos electrónicos con la configuración SMTP guardada en la base de datos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button 
              variant="outline" 
              onClick={handleTestSmtp} 
              disabled={isTestingSmtp}
              className="h-auto flex flex-col items-center p-4"
            >
              <div className="text-lg mb-2">{isTestingSmtp ? '⏳' : '📧'}</div>
              <div>{isTestingSmtp ? 'Enviando...' : 'Prueba Básica SMTP'}</div>
              <div className="text-xs text-muted-foreground mt-1">Envía un correo de prueba al usuario SMTP</div>
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleTestPasswordReset}
              className="h-auto flex flex-col items-center p-4"
            >
              <div className="text-lg mb-2">🔑</div>
              <div>Prueba Reset Password</div>
              <div className="text-xs text-muted-foreground mt-1">Envía correo de restablecimiento a test email</div>
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleTestUserInvitation}
              className="h-auto flex flex-col items-center p-4"
            >
              <div className="text-lg mb-2">👥</div>
              <div>Prueba Invitación</div>
              <div className="text-xs text-muted-foreground mt-1">Envía correo de invitación a test email</div>
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleTestAlertNotification}
              className="h-auto flex flex-col items-center p-4"
            >
              <div className="text-lg mb-2">🚨</div>
              <div>Prueba Alerta</div>
              <div className="text-xs text-muted-foreground mt-1">Envía notificación de alerta de prueba</div>
            </Button>
          </div>
          
          <div className="mt-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Pruebas de Correo</AlertTitle>
              <AlertDescription>
                Los correos de prueba se enviarán usando la configuración SMTP guardada en la base de datos. 
                Asegúrese de haber guardado la configuración SMTP antes de ejecutar las pruebas.
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>

      {/* Users Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{t('usersTable.name')}s</CardTitle>
            <div className="flex gap-2">
              <Dialog open={isCreateOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1" variant="outline">
                    <UserPlus className="h-3.5 w-3.5" />
                    Crear Usuario
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Crear Nuevo Usuario</DialogTitle>
                    <DialogDescription>
                      Crea un usuario directamente con una contraseña específica.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="create-name" className="text-right">
                        Nombre
                      </Label>
                      <Input 
                        id="create-name" 
                        className="col-span-3" 
                        value={createUserName}
                        onChange={(e) => setCreateUserName(e.target.value)}
                        placeholder="Nombre completo"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="create-email" className="text-right">
                        Email
                      </Label>
                      <Input 
                        id="create-email" 
                        type="email" 
                        className="col-span-3" 
                        value={createUserEmail}
                        onChange={(e) => setCreateUserEmail(e.target.value)}
                        placeholder="usuario@empresa.com"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="create-password" className="text-right">
                        Contraseña
                      </Label>
                      <Input 
                        id="create-password" 
                        type="password" 
                        className="col-span-3" 
                        value={createUserPassword}
                        onChange={(e) => setCreateUserPassword(e.target.value)}
                        placeholder="Mínimo 8 caracteres"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="create-role" className="text-right">
                        Rol
                      </Label>
                      <Select onValueChange={(value) => setCreateUserRole(value as 'Admin' | 'Operator' | 'Lector')}>
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Seleccionar rol" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Admin">{t('inviteUserDialog.admin')}</SelectItem>
                          <SelectItem value="Operator">{t('inviteUserDialog.operator')}</SelectItem>
                          <SelectItem value="Lector">{t('inviteUserDialog.lector')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" onClick={handleCreateUser}>Crear Usuario</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              
              <Dialog open={isInviteOpen} onOpenChange={setInviteOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1">
                    <UserPlus className="h-3.5 w-3.5" />
                    {t('inviteUser')}
                  </Button>
                </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>{t('inviteUserDialog.title')}</DialogTitle>
                  <DialogDescription>
                    {t('inviteUserDialog.description')}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">
                      {t('inviteUserDialog.email')}
                    </Label>
                    <Input 
                      id="email" 
                      type="email" 
                      className="col-span-3" 
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="role" className="text-right">
                      {t('inviteUserDialog.role')}
                    </Label>
                    <Select onValueChange={(value) => setNewUserRole(value as 'Admin' | 'Operator' | 'Lector')}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Admin">{t('inviteUserDialog.admin')}</SelectItem>
                        <SelectItem value="Operator">{t('inviteUserDialog.operator')}</SelectItem>
                        <SelectItem value="Lector">{t('inviteUserDialog.lector')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" onClick={handleInviteUser}>{t('inviteUserDialog.sendInvite')}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('usersTable.name')}</TableHead>
                <TableHead>{t('usersTable.role')}</TableHead>
                <TableHead>
                  <span className="sr-only">{t('actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={user.avatar} data-ai-hint="person face" />
                        <AvatarFallback>
                          {user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getRoleBadge(user.role)}
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            aria-haspopup="true"
                            size="icon"
                            variant="ghost"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                          <DropdownMenuItem onSelect={() => handleOpenEditDialog(user)}>
                            {t('edit')}
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleResetPassword(user)}>
                            <Key className="mr-2 h-4 w-4" />
                            {t('userMenu.resetPassword.title')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem className="text-red-600 dark:text-red-500" onSelect={(e) => e.preventDefault()} disabled={user.id === currentUser?.id}>
                              {t('delete')}
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>
                       <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Estás seguro de eliminar a este usuario?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción no se puede deshacer. Se eliminará permanentemente al usuario.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteUser(user.id)}>Eliminar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Actualiza la información del usuario. Haz clic en guardar cuando termines.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-name" className="text-right">
                Nombre
              </Label>
              <Input
                id="edit-name"
                value={editedUserName}
                onChange={(e) => setEditedUserName(e.target.value)}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-role" className="text-right">
                Rol
              </Label>
              <Select 
                value={editedUserRole} 
                onValueChange={(value) => setEditedUserRole(value as 'Admin' | 'Operator' | 'Lector')}
                disabled={editingUser?.id === currentUser?.id}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">{t('inviteUserDialog.admin')}</SelectItem>
                  <SelectItem value="Operator">{t('inviteUserDialog.operator')}</SelectItem>
                  <SelectItem value="Lector">{t('inviteUserDialog.lector')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
            <Button onClick={handleEditUser}>Guardar Cambios</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AuthGuard requireAuth={true} requiredRole="Admin">
      <AdminPageContent />
    </AuthGuard>
  );
}

    
