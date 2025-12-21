'use server';

/**
 * @fileOverview A flow to send a password reset email to a user.
 * 
 * - sendPasswordResetEmail - A function that handles sending a password reset email.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import nodemailer from 'nodemailer';
import { getSmtpSettings } from '@/lib/smtp-config';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser",
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20
});

const prisma = new PrismaClient({ adapter });

const SmtpConfigSchema = z.object({
  host: z.string().optional(),
  port: z.number().optional(),
  user: z.string().optional(),
  pass: z.string().optional(),
  security: z.string().optional(), // 'tls', 'ssl', 'none'
}).optional();


const SendPasswordResetEmailInputSchema = z.object({
  email: z.string().email().describe("The user's email address."),
  appUrl: z.string().url().describe('The base URL of the application for the reset link.'),
  smtpConfig: SmtpConfigSchema,
});

const SendPasswordResetEmailOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

/**
 * This flow sends a password reset link to a user.
 * It generates a temporary (dummy) token and constructs a reset URL.
 */
export async function sendPasswordResetEmail(input: z.infer<typeof SendPasswordResetEmailInputSchema>) {
  return sendPasswordResetEmailFlow(input);
}

const sendPasswordResetEmailFlow = ai.defineFlow(
  {
    name: 'sendPasswordResetEmailFlow',
    inputSchema: SendPasswordResetEmailInputSchema,
    outputSchema: SendPasswordResetEmailOutputSchema,
  },
  async ({ email, appUrl, smtpConfig }) => {
    console.log(`Starting password reset flow for ${email}...`);
    
    // Check if user exists in database
    try {
      const user = await prisma.user.findUnique({
        where: { email: email }
      });

      if (!user) {
        console.log(`❌ Password reset failed: User with email ${email} does not exist`);
        // Return success but don't send email (security best practice - don't reveal if email exists)
        // However, we'll return a specific error for the frontend to handle
        return { 
          success: false, 
          message: 'No existe una cuenta con este correo electrónico. Por favor, verifica la dirección e inténtalo de nuevo.' 
        };
      }

      console.log(`✅ User found: ${user.name} (${user.email})`);
    } catch (dbError) {
      console.error('❌ Database error while checking user:', dbError);
      return { 
        success: false, 
        message: 'Error al verificar el usuario. Por favor, inténtalo de nuevo más tarde.' 
      };
    }
    
    // In a real application, you would generate a secure, unique, and expiring token
    // and store it in your database, associated with the user's account.
    const resetToken = `dummy-token-${Date.now()}`;
    const resetLink = `${appUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`;

    const subject = 'Restablecimiento de Contraseña - TaxControl ECSA';
    const body = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h1 style="color: #333;">Restablecer tu Contraseña</h1>
        <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta.</p>
        <p>Si no has solicitado esto, puedes ignorar este correo electrónico de forma segura.</p>
        <p>Para continuar, haz clic en el siguiente enlace:</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #2563eb; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Restablecer Contraseña</a>
        </p>
        <p>Si el botón no funciona, copia y pega la siguiente URL en tu navegador:</p>
        <p style="font-size: 0.9em; color: #555;">${resetLink}</p>
        <p>Este enlace de restablecimiento es válido por un tiempo limitado.</p>
        <p>Saludos,<br/>El equipo de TaxControl ECSA</p>
      </div>
    `;

    try {
      await sendEmail(email, subject, body, smtpConfig);
      const message = `Password reset email sent or simulated successfully for ${email}`;
      console.log(message);
      return { success: true, message };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const fullMessage = `Failed to send password reset email to ${email}. Reason: ${errorMessage}`;
      console.error(fullMessage);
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
        console.warn('--- SMTP CONFIGURATION MISSING ---');
        console.warn('Please configure SMTP settings from the admin panel at /dashboard/admin/smtp');
        console.warn('Skipping actual email sending. Simulating instead for:', to);
        return Promise.resolve();
    }

    console.log(`Password Reset SMTP Config: ${config.host}:${config.port}, Secure: ${config.secure}`);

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
        throw error;
    }
}
