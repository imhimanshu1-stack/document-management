import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth, AuthenticatedRequest } from '@/lib/middleware';
import { sendAlertNotification } from '@/ai/flows/send-alert-notification';
import { z } from 'zod';

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser", 
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20
});

const prisma = new PrismaClient({ adapter });

const sendAlertNotificationSchema = z.object({
  alertId: z.string().describe('ID of the alert to send notifications for'),
  emails: z.array(z.string().email()).optional().describe('Specific emails to send to, if not provided will send to all Admin/Operator users'),
  smtpConfig: z.object({
    host: z.string(),
    port: z.number(),
    user: z.string(),
    pass: z.string(),
    security: z.string()
  }).optional()
});

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Only Admin and Operator roles can send alert notifications
    if (!req.user?.role || !['Admin', 'Operator'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions to send alert notifications' });
    }

    const validatedData = sendAlertNotificationSchema.parse(req.body);
    const { alertId, emails, smtpConfig } = validatedData;

    // Get the alert details
    const alert = await prisma.alert.findUnique({
      where: { id: alertId },
      include: {
        document: true
      }
    });

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Get recipient emails
    let recipientEmails = emails;
    if (!recipientEmails || recipientEmails.length === 0) {
      // Get all Admin and Operator users if no specific emails provided
      const users = await prisma.user.findMany({
        where: {
          role: {
            in: ['Admin', 'Operator']
          }
        },
        select: {
          email: true
        }
      });
      recipientEmails = users.map(user => user.email);
    }

    if (recipientEmails.length === 0) {
      return res.status(400).json({ error: 'No recipient emails found' });
    }

    // Send alert notification
    const appUrl = process.env.NEXTAUTH_URL || process.env.APP_URL || 'http://localhost:9002';
    
    const result = await sendAlertNotification({
      emails: recipientEmails,
      alertTitle: alert.title,
      alertDescription: alert.description,
      alertType: alert.type,
      dueDate: alert.date?.toISOString(),
      documentId: alert.documentId || undefined,
      appUrl,
      smtpConfig: smtpConfig || undefined
    });

    res.status(200).json({
      message: 'Alert notification sent successfully',
      result
    });

  } catch (error) {
    console.error('Send alert notification error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid input data', 
        details: error.errors 
      });
    }
    
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  } finally {
    await prisma.$disconnect();
  }
}

export default withAuth(handler);