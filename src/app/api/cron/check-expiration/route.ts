// src/app/api/cron/check-expiration/route.ts
import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { sendAlertNotification } from '@/ai/flows/send-alert-notification';

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser",
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20
});

const prisma = new PrismaClient({ adapter });

/**
 * This endpoint checks for expired documents and upcoming deadlines.
 * It should be called by a cron job (e.g., daily at midnight).
 * 
 * Actions performed:
 * 1. Updates document status to 'Vencido' if dueDate < today
 * 2. Creates alerts for expired documents
 * 3. Creates alerts for upcoming deadlines (7, 3, 1 day)
 * 4. Sends email notifications to relevant users
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  // Security check - only allow cron jobs with valid secret
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of today

    const results = {
      expiredDocuments: 0,
      alertsCreated: 0,
      emailsSent: 0,
      errors: [] as string[]
    };

    console.log('🕐 Checking expiration. Today is:', today.toISOString());

    // 1. Find and update expired documents (documents where due date has passed)
    // Don't update documents that are already completed
    const expiredDocs = await prisma.document.updateMany({
      where: {
        dueDate: {
          lt: today // Due date is BEFORE today (expired yesterday or earlier)
        },
        status: {
          notIn: ['Vencido', 'Completado'] // Don't update if already overdue or completed
        }
      },
      data: {
        status: 'Vencido'
      }
    });

    results.expiredDocuments = expiredDocs.count;
    console.log(`Updated ${expiredDocs.count} documents to 'Vencido' status`);

    // 2. Get all documents that are now expired or have upcoming deadlines
    const overdueDocuments = await prisma.document.findMany({
      where: {
        status: 'Vencido',
        dueDate: {
          gte: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      include: {
        user: true
      }
    });

    // 3. Get documents with upcoming deadlines (7, 3, 1 day)
    const upcomingDocuments = await prisma.document.findMany({
      where: {
        status: {
          notIn: ['Vencido', 'Completado'] // Exclude overdue and completed documents
        },
        dueDate: {
          gte: today,
          lte: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
        }
      },
      include: {
        user: true
      }
    });

    // 4. Get all users for email notifications
    const users = await prisma.user.findMany();
    const adminEmails = users.filter(u => u.role === 'Admin').map(u => u.email);
    const operatorEmails = users.filter(u => u.role === 'Operator').map(u => u.email);

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';

    // 5. Create alerts and send emails for expired documents
    for (const doc of overdueDocuments) {
      try {
        // Check if alert already exists for this document
        const existingAlert = await prisma.alert.findFirst({
          where: {
            documentId: doc.id,
            type: 'overdue',
            date: {
              gte: new Date(today.getTime() - 24 * 60 * 60 * 1000) // Created in last 24 hours
            }
          }
        });

        if (!existingAlert) {
          // Create alert
          await prisma.alert.create({
            data: {
              type: 'overdue',
              title: `Documento vencido: ${doc.name}`,
              description: `El documento "${doc.name}" ha vencido y requiere atención inmediata.`,
              date: today,
              documentId: doc.id
            }
          });
          results.alertsCreated++;

          // Send email notification to all users
          if (users.length > 0) {
            try {
              const allEmails = users.map(u => u.email);
              await sendAlertNotification({
                emails: allEmails,
                alertTitle: `Documento Vencido: ${doc.name}`,
                alertDescription: `El documento "${doc.name}" ha vencido el ${doc.dueDate.toLocaleDateString('es-ES')}. Requiere atención inmediata.`,
                alertType: 'Vencimiento',
                dueDate: doc.dueDate.toISOString(),
                documentId: doc.id,
                appUrl: appUrl,
                smtpConfig: {
                  host: process.env.SMTP_HOST,
                  port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : undefined,
                  user: process.env.SMTP_USER,
                  pass: process.env.SMTP_PASS,
                  security: process.env.SMTP_SECURITY || 'tls'
                }
              });
              results.emailsSent++;
            } catch (emailError) {
              console.error(`Failed to send email for expired document ${doc.id}:`, emailError);
              results.errors.push(`Email failed for document ${doc.name}`);
            }
          }
        }
      } catch (error) {
        console.error(`Failed to process expired document ${doc.id}:`, error);
        results.errors.push(`Failed to process ${doc.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // 6. Create alerts for upcoming deadlines
    for (const doc of upcomingDocuments) {
      try {
        const daysUntilDue = Math.ceil((doc.dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        // Create alerts for 7, 3, 1 day warnings AND documents expiring today (0 days)
        if (daysUntilDue === 7 || daysUntilDue === 3 || daysUntilDue === 1 || daysUntilDue === 0) {
          // Check if alert already exists for this specific deadline
          const alertDescription = daysUntilDue === 0 
            ? `El documento "${doc.name}" vence HOY.`
            : `El documento "${doc.name}" vence en ${daysUntilDue} día(s).`;
          
          const existingAlert = await prisma.alert.findFirst({
            where: {
              documentId: doc.id,
              type: 'upcoming',
              description: alertDescription,
              date: {
                gte: new Date(today.getTime() - 24 * 60 * 60 * 1000) // Created in last 24 hours
              }
            }
          });

          if (!existingAlert) {
            // Create alert
            const alertTitle = daysUntilDue === 0 
              ? `¡Vence HOY!: ${doc.name}`
              : `Vencimiento próximo: ${doc.name}`;
            
            await prisma.alert.create({
              data: {
                type: 'upcoming',
                title: alertTitle,
                description: alertDescription,
                date: today,
                documentId: doc.id
              }
            });
            results.alertsCreated++;

            // Send email to ALL users
            if (users.length > 0) {
              try {
                const allEmails = users.map(u => u.email);
                const emailDescription = daysUntilDue === 0
                  ? `El documento "${doc.name}" vence HOY (${doc.dueDate.toLocaleDateString('es-ES')}). Requiere atención inmediata.`
                  : `El documento "${doc.name}" vence en ${daysUntilDue} día(s) el ${doc.dueDate.toLocaleDateString('es-ES')}.`;
                
                await sendAlertNotification({
                  emails: allEmails,
                  alertTitle: daysUntilDue === 0 ? `¡URGENTE! Vence HOY: ${doc.name}` : `Vencimiento Próximo: ${doc.name}`,
                  alertDescription: emailDescription,
                  alertType: daysUntilDue === 0 ? 'Vencimiento HOY' : 'Vencimiento Próximo',
                  dueDate: doc.dueDate.toISOString(),
                  documentId: doc.id,
                  appUrl: appUrl,
                  smtpConfig: {
                    host: process.env.SMTP_HOST,
                    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : undefined,
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS,
                    security: process.env.SMTP_SECURITY || 'tls'
                  }
                });
                results.emailsSent++;
              } catch (emailError) {
                console.error(`Failed to send email for upcoming document ${doc.id}:`, emailError);
                results.errors.push(`Email failed for document ${doc.name}`);
              }
            }
          }
        }
      } catch (error) {
        console.error(`Failed to process upcoming document ${doc.id}:`, error);
        results.errors.push(`Failed to process ${doc.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    await prisma.$disconnect();

    return NextResponse.json({
      success: true,
      message: 'Expiration check completed',
      ...results
    });

  } catch (error) {
    console.error('Error in expiration check cron job:', error);
    await prisma.$disconnect();
    return NextResponse.json({
      success: false,
      message: 'Internal Server Error',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
