import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth, AuthenticatedRequest } from '@/lib/middleware';

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser", 
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20
});

const prisma = new PrismaClient({ adapter });

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      // Get all alerts
      const alerts = await prisma.alert.findMany();
      res.status(200).json(alerts);
    } else if (req.method === 'POST') {
      // Create a new alert
      const { message, dueDate, priority, status, userId, ...otherFields } = req.body;
      const alertData = {
        type: otherFields.type,
        title: otherFields.title,
        description: message, // Map message to description
        date: dueDate ? new Date(dueDate) : new Date(), // Map dueDate to date
        documentId: otherFields.documentId || null,
      };
      const newAlert = await prisma.alert.create({ data: alertData });

      // Send email notification to ALL users
      try {
        const { sendAlertNotification } = await import('@/ai/flows/send-alert-notification');
        const allUsers = await prisma.user.findMany();
        
        if (allUsers.length > 0) {
          const allEmails = allUsers.map(u => u.email);
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';

          await sendAlertNotification({
            emails: allEmails,
            alertTitle: otherFields.title,
            alertDescription: message,
            alertType: otherFields.type || 'Alerta',
            dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
            documentId: otherFields.documentId,
            appUrl: appUrl,
            smtpConfig: {
              host: process.env.SMTP_HOST,
              port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : undefined,
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
              security: process.env.SMTP_SECURITY || 'tls'
            }
          });
          console.log(`✅ Alert email sent to ${allEmails.length} user(s)`);
        }
      } catch (emailError) {
        console.error('⚠️ Failed to send alert email:', emailError);
        // Don't fail alert creation if email fails
      }

      res.status(201).json(newAlert);
    } else if (req.method === 'PUT') {
      // Update an alert
      const { id, ...data } = req.body;
      const updatedAlert = await prisma.alert.update({
        where: { id },
        data,
      });
      res.status(200).json(updatedAlert);
    } else if (req.method === 'DELETE') {
      // Delete an alert
      const { id } = req.body;
      await prisma.alert.delete({ where: { id } });
      res.status(204).end();
    } else {
      res.status(405).json({ error: 'Method Not Allowed' });
    }
  } catch (error) {
    console.error('API error:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error instanceof Error ? error.message : error });
  } finally {
    await prisma.$disconnect();
  }
}

// Export the authenticated handler
export default withAuth(handler);
