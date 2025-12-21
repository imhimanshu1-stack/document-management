'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Save, TestTube } from 'lucide-react';
import { useAuth } from '@/contexts/secure-auth-context';

interface SmtpSettings {
  id?: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromEmail: string;
  fromName: string;
}

export default function SmtpSettingsPage() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState<SmtpSettings>({
    host: '',
    port: 465,
    secure: true,
    user: '',
    password: '',
    fromEmail: '',
    fromName: 'TaxControl ECSA'
  });

  // Check if user is admin
  useEffect(() => {
    if (user && user.role !== 'Admin') {
      toast({
        variant: "destructive",
        title: "Acceso Denegado",
        description: "Solo los administradores pueden acceder a esta página.",
      });
    }
  }, [user, toast]);

  // Load existing settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch('/api/smtp-settings', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          if (data) {
            setSettings({
              ...data,
              password: '' // Don't show existing password
            });
          }
        }
      } catch (error) {
        console.error('Error loading SMTP settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      fetchSettings();
    }
  }, [token]);

  const handleSave = async () => {
    // Validation
    if (!settings.host || !settings.user || !settings.fromEmail || !settings.fromName) {
      toast({
        variant: "destructive",
        title: "Error de Validación",
        description: "Por favor, complete todos los campos requeridos.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const method = settings.id ? 'PUT' : 'POST';
      const response = await fetch('/api/smtp-settings', {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save settings');
      }

      const savedSettings = await response.json();
      setSettings({
        ...savedSettings,
        password: '' // Clear password field after save
      });

      toast({
        title: "¡Éxito!",
        description: "Configuración SMTP guardada correctamente.",
      });
    } catch (error) {
      console.error('Error saving SMTP settings:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Error al guardar la configuración",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (user?.role !== 'Admin') {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Solo los administradores pueden acceder a esta página.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-6">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configuración SMTP</h1>
        <p className="text-muted-foreground">
          Configure el servidor SMTP para el envío de correos electrónicos y notificaciones.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Servidor SMTP
          </CardTitle>
          <CardDescription>
            Ingrese las credenciales de su servidor de correo electrónico
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="host">Servidor SMTP *</Label>
              <Input
                id="host"
                value={settings.host}
                onChange={(e) => setSettings({...settings, host: e.target.value})}
                placeholder="smtp.ejemplo.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="port">Puerto *</Label>
              <Input
                id="port"
                type="number"
                value={settings.port}
                onChange={(e) => setSettings({...settings, port: parseInt(e.target.value)})}
                placeholder="465"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="secure"
              checked={settings.secure}
              onCheckedChange={(checked) => setSettings({...settings, secure: checked})}
            />
            <Label htmlFor="secure">Usar conexión segura (SSL/TLS)</Label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="user">Usuario SMTP *</Label>
              <Input
                id="user"
                value={settings.user}
                onChange={(e) => setSettings({...settings, user: e.target.value})}
                placeholder="usuario@ejemplo.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña *</Label>
              <Input
                id="password"
                type="password"
                value={settings.password}
                onChange={(e) => setSettings({...settings, password: e.target.value})}
                placeholder={settings.id ? "Dejar en blanco para mantener" : "Contraseña"}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fromEmail">Email del Remitente *</Label>
              <Input
                id="fromEmail"
                type="email"
                value={settings.fromEmail}
                onChange={(e) => setSettings({...settings, fromEmail: e.target.value})}
                placeholder="noreply@ejemplo.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fromName">Nombre del Remitente *</Label>
              <Input
                id="fromName"
                value={settings.fromName}
                onChange={(e) => setSettings({...settings, fromName: e.target.value})}
                placeholder="TaxControl ECSA"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar Configuración
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configuración Actual</CardTitle>
          <CardDescription>
            Esta configuración se utiliza para el envío de correos electrónicos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {settings.id ? (
            <div className="space-y-2 text-sm">
              <p><strong>Servidor:</strong> {settings.host}:{settings.port}</p>
              <p><strong>Usuario:</strong> {settings.user}</p>
              <p><strong>Remitente:</strong> {settings.fromName} &lt;{settings.fromEmail}&gt;</p>
              <p><strong>Seguro:</strong> {settings.secure ? 'Sí (SSL/TLS)' : 'No'}</p>
            </div>
          ) : (
            <p className="text-muted-foreground">No hay configuración guardada</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
