import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import formidable from 'formidable';
import fs from 'fs/promises';
import path from 'path';
import { withAuth, AuthenticatedRequest } from '@/lib/middleware';

// Configure API route to disable body parser for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};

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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Prevent Reader role from uploading documents
  if (req.user?.role === 'Lector') {
    return res.status(403).json({ error: 'Forbidden: Reader role cannot upload documents' });
  }

  try {
    // Get current year for folder organization
    const currentYear = new Date().getFullYear();
    const uploadDir = path.join(process.cwd(), 'documents', currentYear.toString());

    // Ensure the year-based directory exists
    await fs.mkdir(uploadDir, { recursive: true });

    // Configure formidable
    const form = formidable({
      uploadDir,
      keepExtensions: true, // Preserve original file extension (pdf, docx, etc.)
      maxFileSize: Infinity, // No size limit
      maxFiles: 1,
      filename: (_name: string, _ext: string, part: any) => {
        // Create unique filename: timestamp-originalname with extension
        const timestamp = Date.now();
        const originalName = part.originalFilename || 'document';
        
        // Extract extension from original filename
        const extensionMatch = originalName.match(/\.[^.]+$/);
        const extension = extensionMatch ? extensionMatch[0] : '';
        
        // Remove extension from name, sanitize, then add extension back
        const nameWithoutExt = originalName.replace(/\.[^.]+$/, '');
        const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9_-]/g, '_');
        
        // Return: timestamp-sanitizedname.ext (e.g., 1734480000000-document_name.pdf)
        return `${timestamp}-${sanitizedName}${extension}`;
      },
    });

    // Parse the form
    const [fields, files] = await form.parse(req);

    // Extract fields from parsed form
    const name = Array.isArray(fields.name) ? fields.name[0] : fields.name;
    const fileName = Array.isArray(fields.fileName) ? fields.fileName[0] : fields.fileName;
    const trackingId = Array.isArray(fields.trackingId) ? fields.trackingId[0] : fields.trackingId;
    const company = Array.isArray(fields.company) ? fields.company[0] : fields.company;
    const authority = Array.isArray(fields.authority) ? fields.authority[0] : fields.authority;
    const authorityName = Array.isArray(fields.authorityName) ? fields.authorityName[0] : fields.authorityName;
    const deadlineDays = Array.isArray(fields.deadlineDays) ? fields.deadlineDays[0] : fields.deadlineDays;
    const dayType = Array.isArray(fields.dayType) ? fields.dayType[0] : fields.dayType;
    const relatedDocument = Array.isArray(fields.relatedDocument) ? fields.relatedDocument[0] : fields.relatedDocument;
    const extractedDueDate = Array.isArray(fields.extractedDueDate) ? fields.extractedDueDate[0] : fields.extractedDueDate;
    const dueDate = Array.isArray(fields.dueDate) ? fields.dueDate[0] : fields.dueDate;
    const status = Array.isArray(fields.status) ? fields.status[0] : fields.status;
    const uploadedAt = Array.isArray(fields.uploadedAt) ? fields.uploadedAt[0] : fields.uploadedAt;
    const summary = Array.isArray(fields.summary) ? fields.summary[0] : fields.summary;
    const description = Array.isArray(fields.description) ? fields.description[0] : fields.description;
    const activities = Array.isArray(fields.activities) ? fields.activities[0] : fields.activities;
    const contestaciones = Array.isArray(fields.contestaciones) ? fields.contestaciones[0] : fields.contestaciones;

    // Check for uploaded file
    if (!files.file || (Array.isArray(files.file) && files.file.length === 0)) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const uploadedFile = Array.isArray(files.file) ? files.file[0] : files.file;

    if (!uploadedFile.filepath) {
      return res.status(400).json({ error: 'File upload failed' });
    }

    // Check for duplicate documents based on trackingId or fileName
    if (trackingId) {
      const existingByTracking = await prisma.document.findFirst({
        where: { trackingId: trackingId },
      });

      if (existingByTracking) {
        // Delete the uploaded file since it's a duplicate
        await fs.unlink(uploadedFile.filepath);
        return res.status(409).json({ 
          error: 'Duplicate document',
          message: `A document with tracking ID "${trackingId}" already exists.`,
          existingDocument: {
            id: existingByTracking.id,
            name: existingByTracking.name,
            trackingId: existingByTracking.trackingId,
          }
        });
      }
    }

    // Additional check by fileName if no trackingId (check same day uploads)
    if (uploadedAt) {
      const uploadDate = new Date(`${uploadedAt}T00:00:00`);
      const startOfDay = new Date(uploadDate.getFullYear(), uploadDate.getMonth(), uploadDate.getDate(), 0, 0, 0);
      const endOfDay = new Date(uploadDate.getFullYear(), uploadDate.getMonth(), uploadDate.getDate(), 23, 59, 59);
      
      const existingByFileName = await prisma.document.findFirst({
        where: { 
          fileName: fileName || uploadedFile.originalFilename || 'unknown',
          uploadedAt: {
            gte: startOfDay,
            lte: endOfDay
          }
        },
      });

      if (existingByFileName) {
        // Delete the uploaded file since it's a duplicate
        await fs.unlink(uploadedFile.filepath);
        return res.status(409).json({ 
          error: 'Duplicate document',
          message: `A document with the same filename "${fileName}" already exists for this date.`,
          existingDocument: {
            id: existingByFileName.id,
            name: existingByFileName.name,
            fileName: existingByFileName.fileName,
          }
        });
      }
    }

    // Store relative path for portability
    const relativePath = path.join('documents', currentYear.toString(), path.basename(uploadedFile.filepath));
    
    // Extract file extension for logging
    const fileExtension = path.extname(uploadedFile.filepath);
    console.log(`📁 Saving file with extension: ${fileExtension}`);
    console.log(`📍 File path: ${relativePath}`);

    // Create document in database with file path
    const documentData = {
      name: name || 'Untitled Document',
      fileName: fileName || uploadedFile.originalFilename || 'unknown',
      trackingId: trackingId || null,
      company: company || '',
      authority: authority || '',
      authorityName: authorityName || null,
      deadlineDays: deadlineDays ? parseInt(deadlineDays) : null,
      dayType: dayType || 'businessDays',
      relatedDocument: relatedDocument || null,
      extractedDueDate: extractedDueDate ? new Date(`${extractedDueDate}T00:00:00`) : null,
      dueDate: dueDate ? new Date(`${dueDate}T00:00:00`) : new Date(),
      status: status || 'Inicializado',
      uploadedAt: uploadedAt ? new Date(`${uploadedAt}T00:00:00`) : new Date(),
      summary: summary || null,
      description: description || null,
      activities: activities ? JSON.parse(activities) : null,
      contestaciones: contestaciones ? JSON.parse(contestaciones) : null,
      fileContent: relativePath, // Store file path instead of base64
      userId: req.user?.userId || null,
    };

    const newDoc = await prisma.document.create({ data: documentData });

    console.log(`✅ Document uploaded successfully: ${relativePath}`);
    console.log(`✅ File format preserved: ${fileExtension.toUpperCase()}`);

    // Create alert for new document
    try {
      await prisma.alert.create({
        data: {
          type: 'new_document',
          title: 'Nuevo Documento Ingresado',
          description: `Se ha ingresado el documento "${newDoc.name}".`,
          date: new Date(),
          documentId: newDoc.id
        }
      });
      console.log(`✅ Alert created for new document: ${newDoc.name}`);
    } catch (alertError) {
      console.error('⚠️ Failed to create alert:', alertError);
      // Don't fail the upload if alert creation fails
    }

    // Send email notification to all users
    try {
      const { sendAlertNotification } = await import('@/ai/flows/send-alert-notification');
      
      // Get ALL users (Admin, Operator, Lector)
      const allUsers = await prisma.user.findMany();

      if (allUsers.length > 0) {
        const allEmails = allUsers.map(u => u.email);
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';

        await sendAlertNotification({
          emails: allEmails,
          alertTitle: `Nuevo Documento Ingresado: ${newDoc.name}`,
          alertDescription: `Se ha ingresado el documento "${newDoc.name}" con fecha de vencimiento ${newDoc.dueDate.toLocaleDateString('es-ES')}.`,
          alertType: 'Nuevo Documento',
          dueDate: newDoc.dueDate.toISOString(),
          documentId: newDoc.id,
          appUrl: appUrl,
          smtpConfig: {
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : undefined,
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
            security: process.env.SMTP_SECURITY || 'tls'
          }
        });
        console.log(`✅ Email notification sent to ${allEmails.length} user(s)`);
      }
    } catch (emailError) {
      console.error('⚠️ Failed to send email notification:', emailError);
      // Don't fail the upload if email fails
    }

    res.status(201).json({
      success: true,
      document: newDoc,
      filePath: relativePath,
      fileExtension: fileExtension,
      message: `Document uploaded and saved successfully as ${fileExtension.toUpperCase()} format`,
    });

  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  } finally {
    await prisma.$disconnect();
  }
}

export default withAuth(handler);
