'use server';

/**
 * @fileOverview A flow to send invitation emails to new users.
 * 
 * - sendInvitationEmail - A function that handles sending an invitation email.
 * - SendInvitationEmailInput - The input type for the sendInvitationEmail function.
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

const SendInvitationEmailInputSchema = z.object({
  email: z.string().email().describe('The email address of the new user.'),
  name: z.string().describe('The name of the new user.'),
  appUrl: z.string().url().describe('The base URL of the application for the login link.'),
  password: z.string().optional().describe('Optional pre-generated password to use instead of generating one.'),
  smtpConfig: SmtpConfigSchema,
});
export type SendInvitationEmailInput = z.infer<typeof SendInvitationEmailInputSchema>;

const SendInvitationEmailOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  generatedPassword: z.string().optional(),
});

/**
 * This flow sends a welcome email to a newly invited user, including a temporary
 * password and a link to access the application.
 * It uses the provided SMTP settings, or falls back to environment variables.
 */
export async function sendInvitationEmail(input: SendInvitationEmailInput) {
  return sendInvitationEmailFlow(input);
}

const sendInvitationEmailFlow = ai.defineFlow(
  {
    name: 'sendInvitationEmailFlow',
    inputSchema: SendInvitationEmailInputSchema,
    outputSchema: SendInvitationEmailOutputSchema,
  },
  async ({ email, name, appUrl, password, smtpConfig }) => {
    console.log(`Starting invitation email flow for ${email}...`);
    
    // Use provided password or generate a secure temporary password
    const temporaryPassword = password || Math.random().toString(36).slice(-8);

    const subject = 'Bienvenido a TaxControl ECSA';
    const body = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h1 style="color: #333;">¡Bienvenido a Bordo, ${name}!</h1>
        <p>Has sido invitado a unirte a TaxControl ECSA, la plataforma para la gestión de cumplimiento tributario.</p>
        <p>Aquí están tus credenciales de acceso:</p>
        <ul style="list-style-type: none; padding: 0;">
          <li><strong>Usuario:</strong> ${email}</li>
          <li><strong>Contraseña Temporal:</strong> <strong style="font-size: 1.2em;">${temporaryPassword}</strong></li>
        </ul>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${appUrl}/login" style="background-color: #2563eb; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Ingresar a la Plataforma</a>
        </p>
        <p style="color: #c0392b; font-weight: bold;">Importante: Por tu seguridad, se te pedirá que cambies tu contraseña la primera vez que inicies sesión.</p>
        <p>Saludos,<br/>El equipo de TaxControl ECSA</p>
      </div>
    `;

    try {
      await sendEmail(email, subject, body, smtpConfig);
      const message = `Invitation email sent or simulated successfully for ${email}`;
      console.log(message);
      return { success: true, message, generatedPassword: temporaryPassword };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const fullMessage = `Failed to send invitation email to ${email}. Reason: ${errorMessage}`;
      console.error(fullMessage);
      // Re-throw the specific error message to be displayed on the client
      throw new Error(errorMessage);
    }
  }
);


/**
 * Sends an email using Nodemailer.
 * It prioritizes the SMTP config passed as an argument. If not provided, it falls back
 * to environment variables. If neither is available, it simulates the email.
 */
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
        console.warn('--- SMTP CONFIGURATION MISSING ---');
        console.warn('Please configure SMTP settings from the admin panel at /dashboard/admin/smtp');
        console.warn('Skipping actual email sending. Simulating instead for:', to);
        return Promise.resolve();
    }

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
        console.log('Email sent successfully: %s', info.messageId);
    } catch (error) {
        console.error('Error sending email:', error);
        // Throw the original error which might contain SMTP server response
        throw error;
    }
}
