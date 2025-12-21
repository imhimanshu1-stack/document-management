import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth, AuthenticatedRequest } from '@/lib/middleware';
import { sendPasswordResetEmail } from '@/ai/flows/send-password-reset-email';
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

const passwordResetSchema = z.object({
  email: z.string().email('Invalid email format'),
  smtpConfig: z.object({
    host: z.string(),
    port: z.number(),
    user: z.string(),
    pass: z.string(),
    security: z.string()
  })
});

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Only Admin can trigger password resets for other users
    if (req.user?.role !== 'Admin') {
      return res.status(403).json({ error: 'Only administrators can trigger password resets' });
    }

    const validatedData = passwordResetSchema.parse(req.body);
    const { email, smtpConfig } = validatedData;

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate reset token (in production, store this in database with expiration)
    const resetToken = `reset_${user.id}_${Date.now()}_${Math.random().toString(36)}`;
    
    // Get app URL
    const appUrl = process.env.NEXTAUTH_URL || process.env.APP_URL || 'http://localhost:9002';
    
    // Send password reset email
    const result = await sendPasswordResetEmail({
      email: user.email,
      appUrl,
      smtpConfig
    });

    if (result.success) {
      res.status(200).json({
        message: `Password reset email sent successfully to ${user.email}`,
        success: true
      });
    } else {
      throw new Error(result.message || 'Failed to send password reset email');
    }

  } catch (error) {
    console.error('Password reset request error:', error);
    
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