'use server';

/**
 * @fileOverview A flow to send email notifications for upcoming and overdue documents.
 * 
 * - sendEmailNotifications - A function that handles sending email notifications.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { type Document, type User } from '@/lib/data';
import { format, differenceInDays } from 'date-fns';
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

// Define schemas for input and output if needed, for now, it's a self-contained task.
const EmailNotificationInputSchema = z.object({}).optional();
const EmailNotificationOutputSchema = z.object({
    success: z.boolean(),
    message: z.string(),
    notificationsSent: z.number(),
});

type Notification = {
    user: User;
    subject: string;
    body: string;
}

/**
 * This flow simulates the process of sending email notifications about document deadlines.
 * It identifies documents that are upcoming (7, 3, 1 day) or overdue and prepares
 * notifications tailored to each user's role.
 *
 * In a real-world scenario, this flow would be deployed as a Cloud Function and
 * triggered by a scheduler (e.g., daily). The `sendEmail` function placeholder
 * would be replaced with a call to an actual email service like SendGrid or Mailgun.
 */
export async function sendEmailNotifications() {
  return sendEmailNotificationsFlow();
}

const sendEmailNotificationsFlow = ai.defineFlow(
  {
    name: 'sendEmailNotificationsFlow',
    inputSchema: EmailNotificationInputSchema,
    outputSchema: EmailNotificationOutputSchema,
  },
  async () => {
    console.log('Starting email notification flow...');

    try {
      const today = new Date();
      const notifications: Notification[] = [];
      
      // Fetch documents and users from database
      const documents = await prisma.document.findMany();
      const users = await prisma.user.findMany();
      
      const upcomingDocuments: {doc: Document, days: number}[] = [];
      const overdueDocuments: Document[] = [];
      const newDocuments: Document[] = [];

      // 1. Categorize documents
      documents.forEach((doc: any) => {
          const dueDate = new Date(doc.dueDate);
          const daysUntilDue = differenceInDays(dueDate, today);

          // Don't include completed documents in overdue notifications
          if (doc.status === 'Vencido' && doc.status !== 'Completado') {
              overdueDocuments.push(doc);
          } else if (daysUntilDue === 7 || daysUntilDue === 3 || daysUntilDue === 1) {
              upcomingDocuments.push({ doc, days: daysUntilDue });
          }
          
          // Assuming 'new' means uploaded today for simulation purposes
          const uploadedDate = new Date(doc.uploadedAt);
          if (differenceInDays(today, uploadedDate) === 0) {
              newDocuments.push(doc);
          }
      });

      // 2. Prepare notifications based on user roles
      users.forEach((user: any) => {
        let content = '';

        // Admin notifications
        if (user.role === 'Admin') {
            if (newDocuments.length > 0) {
                content += '<h3>Nuevos Documentos Ingresados:</h3><ul>';
                newDocuments.forEach(d => {
                    content += `<li>${d.name} (Empresa: ${d.company})</li>`;
                });
                content += '</ul>';
            }
            if (upcomingDocuments.length > 0) {
                content += '<h3>Vencimientos Próximos:</h3><ul>';
                upcomingDocuments.forEach(item => {
                    content += `<li>${item.doc.name} - Vence en ${item.days} día(s)</li>`;
                });
                content += '</ul>';
            }
        }

        // Operator notifications
        if (user.role === 'Operator') {
             if (upcomingDocuments.length > 0) {
                content += '<h3>Vencimientos Próximos:</h3><ul>';
                upcomingDocuments.forEach(item => {
                    content += `<li>${item.doc.name} - Vence en ${item.days} día(s)</li>`;
                });
                content += '</ul>';
            }
        }
        
        // Lector and all other roles get overdue notifications
        if (overdueDocuments.length > 0) {
             if (user.role === 'Lector') {
                content += '<h3>Documentos Vencidos:</h3><ul>';
                overdueDocuments.forEach(doc => {
                    content += `<li>${doc.name} (Venció el: ${doc.dueDate})</li>`;
                });
                content += '</ul>';
            }
        }


        if (content) {
            notifications.push({
                user,
                subject: 'Actualización de Estado de Documentos - TaxControl ECSA',
                body: `<p>Hola ${user.name},</p><p>Este es tu resumen de notificaciones:</p>${content}`
            });
        }
    });

    // 3. Send emails (simulation)
    let sentCount = 0;
    for (const notification of notifications) {
        try {
            await sendEmail(notification.user.email, notification.subject, notification.body);
            sentCount++;
            console.log(`Email sent or simulated for ${notification.user.email}`);
        } catch (error) {
            console.error(`Failed to send email to ${notification.user.email}`, error);
        }
    }
    
    const message = `Email notification flow completed. ${sentCount} notifications processed.`;
    console.log(message);
    
    await prisma.$disconnect();
    
    return {
        success: true,
        message,
        notificationsSent: sentCount
    };
  } catch (error) {
    console.error('Error in sendEmailNotificationsFlow:', error);
    await prisma.$disconnect();
    throw error;
  }
  }
);


/**
 * Sends an email using Nodemailer if SMTP environment variables are set.
 * Otherwise, it logs the email content to the console for simulation.
 */
async function sendEmail(to: string, subject: string, htmlBody: string): Promise<void> {
    // First try to get settings from database
    const dbSettings = await getSmtpSettings();
    
    const configPort = dbSettings?.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined);
    
    const config = {
        host: dbSettings?.host || process.env.SMTP_HOST,
        port: configPort,
        user: dbSettings?.user || process.env.SMTP_USER,
        pass: dbSettings?.password || process.env.SMTP_PASS,
        fromEmail: dbSettings?.fromEmail || process.env.SMTP_FROM_EMAIL || 'noreply@taxcontrol.com',
        fromName: dbSettings?.fromName || process.env.SMTP_FROM_NAME || 'TaxControl ECSA',
        secure: dbSettings?.secure !== undefined ? dbSettings.secure : (configPort === 465)
    };

    // If any SMTP configuration is missing, simulate the email instead of sending.
    if (!config.host || !config.port || !config.user || !config.pass) {
        console.warn('--- SMTP CONFIGURATION MISSING ---');
        console.warn('Please configure SMTP settings from the admin panel at /dashboard/admin/smtp');
        console.warn('Skipping actual email sending. Simulating instead for:', to);
        console.log('To:', to);
        console.log('Subject:', subject);
        console.log('Body:', htmlBody.replace(/<[^>]*>?/gm, '')); // Log clean text
        console.log('------------------------');
        return Promise.resolve(); // End simulation
    }

    const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure, // `true` for 465, `false` for other ports (like 587 with STARTTLS)
        auth: {
            user: config.user,
            pass: config.pass,
        },
        // For services like Gmail on port 587, you might need to enable STARTTLS
        tls: {
            // Do not fail on invalid certs - useful for development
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
        throw error; // Propagate the error to the caller
    }
}
