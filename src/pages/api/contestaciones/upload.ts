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

  try {
    // Get current date for folder organization
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
    
    // Create folder: documents/YYYY/MM/contestaciones/
    const uploadDir = path.join(
      process.cwd(), 
      'documents', 
      currentYear.toString(),
      currentMonth,
      'contestaciones'
    );

    // Ensure the directory exists
    await fs.mkdir(uploadDir, { recursive: true });

    // Configure formidable
    const form = formidable({
      uploadDir,
      keepExtensions: true,
      maxFileSize: Infinity,
      maxFiles: 1,
      filename: (_name: string, _ext: string, part: any) => {
        const timestamp = Date.now();
        const originalName = part.originalFilename || 'contestacion';
        
        // Extract extension
        const extensionMatch = originalName.match(/\.[^.]+$/);
        const extension = extensionMatch ? extensionMatch[0] : '';
        
        // Sanitize name
        const nameWithoutExt = originalName.replace(/\.[^.]+$/, '');
        const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9_-]/g, '_');
        
        return `${timestamp}-${sanitizedName}${extension}`;
      },
    });

    // Parse the form
    const [fields, files] = await form.parse(req);

    // Extract form data
    const documentId = Array.isArray(fields.documentId) ? fields.documentId[0] : fields.documentId;
    const fecha = Array.isArray(fields.fecha) ? fields.fecha[0] : fields.fecha;
    const autoridad = Array.isArray(fields.autoridad) ? fields.autoridad[0] : fields.autoridad;
    const medio = Array.isArray(fields.medio) ? fields.medio[0] : fields.medio;
    const notas = Array.isArray(fields.notas) ? fields.notas[0] : fields.notas;
    const registradoPor = Array.isArray(fields.registradoPor) ? fields.registradoPor[0] : fields.registradoPor;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    // Check for uploaded file
    const uploadedFile = files.file ? (Array.isArray(files.file) ? files.file[0] : files.file) : null;

    let filePath = null;
    let fileName = null;

    if (uploadedFile && uploadedFile.filepath) {
      // Store relative path
      filePath = path.join(
        'documents',
        currentYear.toString(),
        currentMonth,
        'contestaciones',
        path.basename(uploadedFile.filepath)
      );
      fileName = uploadedFile.originalFilename || 'contestacion';
    }

    // Get the document to update
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      // Delete uploaded file if document not found
      if (uploadedFile && uploadedFile.filepath) {
        await fs.unlink(uploadedFile.filepath);
      }
      return res.status(404).json({ error: 'Document not found' });
    }

    // Parse existing contestaciones
    const existingContestaciones = document.contestaciones ? 
      (typeof document.contestaciones === 'string' ? JSON.parse(document.contestaciones) : document.contestaciones) : 
      [];

    // Create new contestacion object
    const newContestacion = {
      id: Date.now(),
      fecha: fecha || new Date().toISOString().split('T')[0],
      autoridad: autoridad || '',
      medio: medio || '',
      notas: notas || '',
      documento: fileName,
      filePath: filePath, // Store file path
      registradoPor: registradoPor || 'Unknown',
      registradoEl: new Date().toISOString().split('T')[0],
    };

    // Add new contestacion to array
    const updatedContestaciones = [...existingContestaciones, newContestacion];

    console.log('Updating document with contestaciones:', {
      documentId,
      existingCount: existingContestaciones.length,
      newCount: updatedContestaciones.length,
      updatedArray: updatedContestaciones
    });

    // Update document with new contestaciones
    const updatedDocument = await prisma.document.update({
      where: { id: documentId },
      data: {
        contestaciones: updatedContestaciones,
      },
    });

    console.log(`✅ Contestación uploaded and saved to database:`, {
      filePath: filePath || 'no file',
      savedContestaciones: updatedDocument.contestaciones
    });

    res.status(201).json({
      success: true,
      contestacion: newContestacion,
      message: 'Contestación guardada exitosamente',
    });

  } catch (error) {
    console.error('❌ Contestación upload error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  } finally {
    await prisma.$disconnect();
  }
}

export default withAuth(handler);
