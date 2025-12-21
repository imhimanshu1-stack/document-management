'use server';

/**
 * @fileOverview A flow to send a test email using provided or configured SMTP settings.
 * 
 * - sendTestEmail - A function that handles sending a test email.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import nodemailer from 'nodemailer';
import { getSmtpSettings } from '@/lib/smtp-config';

const SmtpConfigSchema = z.object({
  host: z.string().optional(),
  port: z.number().optional(),
  user: z.string().optional(),
  pass: z.string().optional(),
  security: z.string().optional(), // 'tls', 'ssl', 'none'
}).optional();

const SendTestEmailInputSchema = z.object({
  smtpConfig: SmtpConfigSchema,
});
export type SendTestEmailInput = z.infer<typeof SendTestEmailInputSchema>;


const SendTestEmailOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

/**
 * This flow sends a test email to the configured test email address (TEST_EMAIL env var)
 * to verify that the SMTP settings are correct.
 * It uses provided SMTP settings, falling back to environment variables.
 */
export async function sendTestEmail(input?: SendTestEmailInput) {
  return sendTestEmailFlow(input || {});
}

const sendTestEmailFlow = ai.defineFlow(
  {
    name: 'sendTestEmailFlow',
    inputSchema: SendTestEmailInputSchema,
    outputSchema: SendTestEmailOutputSchema,
  },
  async ({ smtpConfig }) => {
    // Get database settings first
    const dbSettings = await getSmtpSettings();
    
    const config = {
        host: smtpConfig?.host || dbSettings?.host || process.env.SMTP_HOST,
        port: smtpConfig?.port || dbSettings?.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined),
        user: smtpConfig?.user || dbSettings?.user || process.env.SMTP_USER,
        pass: smtpConfig?.pass || dbSettings?.password || process.env.SMTP_PASS,
    };

    if (!config.user) {
        const errorMsg = 'SMTP user is not configured. Please configure SMTP settings from the admin panel at /dashboard/admin';
        console.error(errorMsg);
        throw new Error(errorMsg);
    }

    if (!config.host || !config.port || !config.pass) {
        const errorMsg = 'SMTP configuration is incomplete. Host, Port, User, and Password are required. Please configure SMTP settings from the admin panel at /dashboard/admin';
        console.error(errorMsg);
        throw new Error(errorMsg);
    }

    // Use testEmail from database settings, fallback to env, then default
    const testEmailRecipient = dbSettings?.testEmail || process.env.TEST_EMAIL || 'himanshuverma131213@gmail.com';
    console.log(`Starting test email flow for ${testEmailRecipient}...`);

    const subject = 'Prueba de Conexión SMTP - TaxControl ECSA';
    const body = `
      <h1>¡Conexión Exitosa!</h1>
      <p>Este es un correo de prueba para verificar que la configuración de tu servidor SMTP en TaxControl ECSA es correcta.</p>
      <p>Si has recibido este mensaje, ¡todo está funcionando como se esperaba!</p>
      <p>Saludos,<br/>El equipo de TaxControl ECSA</p>
    `;

    try {
      // Send test email to the configured test email address
      await sendEmail(testEmailRecipient, subject, body, smtpConfig);
      const message = `Test email sent successfully to ${testEmailRecipient}`;
      console.log(message);
      return { success: true, message };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const fullMessage = `Failed to send test email to ${testEmailRecipient}. Reason: ${errorMessage}`;
      console.error(fullMessage);
      // Re-throw the specific error message to be displayed on the client
      throw new Error(errorMessage);
    }
  }
);


async function sendEmail(to: string, subject: string, htmlBody: string, smtpConfig?: z.infer<typeof SmtpConfigSchema>): Promise<void> {
    // First try to get settings from database
    const dbSettings = await getSmtpSettings();
    
    const configPort = smtpConfig?.port || dbSettings?.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined);
    
    const config = {
        host: smtpConfig?.host || dbSettings?.host || process.env.SMTP_HOST,
        port: configPort,
        user: smtpConfig?.user || dbSettings?.user || process.env.SMTP_USER,
        pass: smtpConfig?.pass || dbSettings?.password || process.env.SMTP_PASS,
        fromEmail: dbSettings?.fromEmail || process.env.SMTP_FROM_EMAIL || 'noreply@taxcontrol.com',
        fromName: dbSettings?.fromName || process.env.SMTP_FROM_NAME || 'TaxControl ECSA',
        secure: dbSettings?.secure !== undefined ? dbSettings.secure : (configPort === 465)
    };

    if (!config.host || !config.port || !config.user || !config.pass) {
        const errorMsg = 'SMTP configuration is missing. Please configure SMTP settings from the admin panel at /dashboard/admin/smtp';
        console.error(errorMsg);
        throw new Error(errorMsg);
    }

    console.log(`Test Email SMTP Config: ${config.host}:${config.port}, Secure: ${config.secure}`);

    const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
            user: config.user,
            pass: config.pass,
        },
        tls: {
            rejectUnauthorized: false
        }
    });

    const mailOptions = {
        from: `"${config.fromName}" <${config.fromEmail}>`,
        to: to,
        subject: subject,
        html: htmlBody,
        headers: {
            'X-Priority': '1',
            'X-MSMail-Priority': 'High',
            'Importance': 'High'
        }
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Test email sent successfully: %s', info.messageId);
    } catch (error) {
        console.error('Error sending test email:', error);
        throw error;
    }
}
