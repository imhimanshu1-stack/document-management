import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth } from '@/lib/middleware';

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser",
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20
});

const prisma = new PrismaClient({ adapter });

interface AuthenticatedRequest extends NextApiRequest {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
}

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  // Only admins can manage SMTP settings
  if (req.user?.role !== 'Admin') {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }

  try {
    if (req.method === 'GET') {
      // Get active SMTP settings (exclude password from response)
      const settings = await prisma.smtpSettings.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' }
      });

      if (!settings) {
        return res.status(200).json(null);
      }

      // Don't send password to frontend
      const { password, ...settingsWithoutPassword } = settings;
      res.status(200).json(settingsWithoutPassword);

    } else if (req.method === 'POST') {
      // Create or update SMTP settings
      const {host, port, secure, user, password, fromEmail, fromName, testEmail } = req.body;

      // Validate required fields
      if (!host || !port || !user || !password || !fromEmail || !fromName) {
        return res.status(400).json({ 
          error: 'Missing required fields: host, port, user, password, fromEmail, fromName' 
        });
      }

      // Deactivate all existing settings
      await prisma.smtpSettings.updateMany({
        where: { isActive: true },
        data: { isActive: false }
      });

      // Create new active settings
      const newSettings = await prisma.smtpSettings.create({
        data: {
          host,
          port: parseInt(port),
          secure: secure !== false, // Default to true
          user,
          password, // In production, encrypt this!
          fromEmail,
          fromName,
          testEmail: testEmail || null,
          isActive: true
        }
      });

      const { password: _, ...settingsWithoutPassword } = newSettings;
      res.status(201).json(settingsWithoutPassword);

    } else if (req.method === 'PUT') {
      // Update existing settings
      const { id, host, port, secure, user, password, fromEmail, fromName, testEmail } = req.body;

      if (!id) {
        return res.status(400).json({ error: 'Settings ID is required' });
      }

      const updateData: any = {};
      if (host) updateData.host = host;
      if (port) updateData.port = parseInt(port);
      if (secure !== undefined) updateData.secure = secure;
      if (user) updateData.user = user;
      if (password) updateData.password = password; // Only update if provided
      if (fromEmail) updateData.fromEmail = fromEmail;
      if (fromName) updateData.fromName = fromName;
      if (testEmail !== undefined) updateData.testEmail = testEmail || null;

      const updatedSettings = await prisma.smtpSettings.update({
        where: { id },
        data: updateData
      });

      const { password: _, ...settingsWithoutPassword } = updatedSettings;
      res.status(200).json(settingsWithoutPassword);

    } else if (req.method === 'DELETE') {
      // Deactivate settings
      const { id } = req.body;

      if (!id) {
        return res.status(400).json({ error: 'Settings ID is required' });
      }

      await prisma.smtpSettings.update({
        where: { id },
        data: { isActive: false }
      });

      res.status(200).json({ message: 'SMTP settings deactivated' });

    } else {
      res.status(405).json({ error: 'Method Not Allowed' });
    }
  } catch (error) {
    console.error('SMTP settings API error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  } finally {
    await prisma.$disconnect();
  }
}

export default withAuth(handler);
