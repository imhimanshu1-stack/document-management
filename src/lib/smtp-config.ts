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

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromEmail: string;
  fromName: string;
  testEmail?: string | null;
}

/**
 * Get active SMTP settings from database
 * Returns null if no active settings found
 */
export async function getSmtpSettings(): Promise<SmtpConfig | null> {
  try {
    const settings = await prisma.smtpSettings.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });

    if (!settings) {
      console.warn('No active SMTP settings found in database');
      return null;
    }

    return {
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      user: settings.user,
      password: settings.password,
      fromEmail: settings.fromEmail,
      fromName: settings.fromName,
      testEmail: settings.testEmail
    };
  } catch (error) {
    console.error('Error fetching SMTP settings:', error);
    return null;
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Check if SMTP is configured
 */
export async function isSmtpConfigured(): Promise<boolean> {
  const settings = await getSmtpSettings();
  return settings !== null;
}
