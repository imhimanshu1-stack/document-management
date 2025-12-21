// src/app/api/cron/send-notifications/route.ts
import { NextResponse } from 'next/server';
import { sendEmailNotifications } from '@/ai/flows/send-email-notifications';

/**
 * Este endpoint está diseñado para ser invocado por un servicio de Cron Job
 * como Google Cloud Scheduler. Ejecuta el flujo de envío de notificaciones por correo.
 *
 * Seguridad:
 * Para evitar abusos, este endpoint DEBE ser asegurado. La implementación actual
 * utiliza una verificación de "Authorization: Bearer" simple. En producción,
 * el token/clave debe ser almacenado de forma segura como un "secret" en el
 * entorno de hosting (ej. Google Secret Manager) y pasado en la cabecera
 * de la solicitud del Cron Job.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await sendEmailNotifications();
    return NextResponse.json({ ...result, success: true });
  } catch (error) {
    console.error('Error executing sendEmailNotifications flow:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ success: false, message: 'Internal Server Error', error: errorMessage }, { status: 500 });
  }
}
