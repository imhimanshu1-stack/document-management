'use server';

/**
 * @fileOverview A flow to send alert notification emails to relevant users.
 * 
 * - sendAlertNotification - A function that handles sending alert notification emails.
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

const SendAlertNotificationInputSchema = z.object({
  emails: z.array(z.string().email()).describe('Array of email addresses to notify.'),
  alertTitle: z.string().describe('The title of the alert.'),
  alertDescription: z.string().describe('The description/message of the alert.'),
  alertType: z.string().describe('The type of alert (e.g., "Vencimiento", "Urgente").'),
  dueDate: z.string().optional().describe('Due date for the alert if applicable.'),
  documentId: z.string().optional().describe('Associated document ID if applicable.'),
  appUrl: z.string().url().describe('The base URL of the application.'),
  smtpConfig: SmtpConfigSchema,
});

export type SendAlertNotificationInput = z.infer<typeof SendAlertNotificationInputSchema>;

const SendAlertNotificationOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  sentTo: z.array(z.string()),
});

/**
 * This flow sends alert notification emails to specified users when alerts are created or updated.
 */
export async function sendAlertNotification(input: SendAlertNotificationInput) {
  return sendAlertNotificationFlow(input);
}

const sendAlertNotificationFlow = ai.defineFlow(
  {
    name: 'sendAlertNotificationFlow',
    inputSchema: SendAlertNotificationInputSchema,
    outputSchema: SendAlertNotificationOutputSchema,
  },
  async ({ emails, alertTitle, alertDescription, alertType, dueDate, documentId, appUrl, smtpConfig }) => {
    console.log(`Starting alert notification flow for ${emails.length} recipients...`);
    
    const subject = `Alerta TaxControl: ${alertTitle}`;
    
    // Format due date if provided
    const formattedDueDate = dueDate ? new Date(dueDate).toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }) : null;

    // Create document link if document ID is provided
    const documentLink = documentId ? `${appUrl}/dashboard/documents/${documentId}` : null;

    const body = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h1 style="color: #dc3545; margin: 0; font-size: 24px;">🚨 Nueva Alerta - TaxControl ECSA</h1>
        </div>
        
        <div style="background-color: white; padding: 20px; border: 1px solid #e9ecef; border-radius: 8px;">
          <h2 style="color: #333; margin-top: 0;">${alertTitle}</h2>
          
          <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 15px 0;">
            <p style="margin: 0;"><strong>Tipo:</strong> ${alertType}</p>
          </div>
          
          <div style="margin: 20px 0;">
            <h3 style="color: #495057; font-size: 16px;">Descripción:</h3>
            <p style="color: #6c757d;">${alertDescription}</p>
          </div>
          
          ${formattedDueDate ? `
          <div style="background-color: #f8d7da; padding: 15px; border-left: 4px solid #dc3545; margin: 15px 0;">
            <p style="margin: 0;"><strong>Fecha Límite:</strong> ${formattedDueDate}</p>
          </div>
          ` : ''}
          
          ${documentLink ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${documentLink}" style="background-color: #007bff; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Ver Documento Relacionado</a>
          </div>
          ` : ''}
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${appUrl}/dashboard/alerts" style="background-color: #28a745; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Ver Todas las Alertas</a>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 20px; color: #6c757d; font-size: 14px;">
          <p>Este es un mensaje automático de TaxControl ECSA. Por favor, no responda a este correo.</p>
          <p>Si tienes preguntas, accede a la plataforma o contacta a tu administrador.</p>
        </div>
      </div>
    `;

    const sentTo: string[] = [];
    const failedEmails: string[] = [];

    for (const email of emails) {
      try {
        await sendEmail(email, subject, body, smtpConfig);
        sentTo.push(email);
        console.log(`Alert notification sent successfully to: ${email}`);
      } catch (error) {
        console.error(`Failed to send alert notification to ${email}:`, error);
        failedEmails.push(email);
      }
    }

    const message = `Alert notification sent to ${sentTo.length} recipients${failedEmails.length > 0 ? `, failed for ${failedEmails.length} recipients` : ''}`;
    console.log(message);
    
    return { 
      success: sentTo.length > 0, 
      message, 
      sentTo 
    };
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
        secure: dbSettings?.secure !== undefined ? dbSettings.secure : (smtpConfig?.security === 'ssl' || configPort === 465)
    };

    if (!config.host || !config.port || !config.user || !config.pass) {
        console.warn('--- SMTP CONFIGURATION MISSING ---');
        console.warn('Please configure SMTP settings from the admin panel at /dashboard/admin/smtp');
        console.warn('Skipping actual email sending. Simulating instead for:', to);
        return Promise.resolve();
    }

    console.log(`Alert Email SMTP Config: ${config.host}:${config.port}, Secure: ${config.secure}`);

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
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Alert email sent successfully: %s', info.messageId);
    } catch (error) {
        console.error('Error sending alert email:', error);
        throw error;
    }
}