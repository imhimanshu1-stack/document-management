import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import fs from 'fs/promises';
import path from 'path';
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
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Document ID is required' });
  }

  try {
    // Get document from database
    const document = await prisma.document.findUnique({
      where: { id },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check if fileContent is a file path
    if (document.fileContent && document.fileContent.startsWith('documents/')) {
      // Serve file from disk
      const filePath = path.join(process.cwd(), document.fileContent);
      
      try {
        const fileBuffer = await fs.readFile(filePath);
        const stats = await fs.stat(filePath);
        const fileExtension = path.extname(filePath).toLowerCase();
        
        // Set content type based on file extension
        let contentType = 'application/octet-stream';
        if (fileExtension === '.pdf') {
          contentType = 'application/pdf';
        } else if (fileExtension === '.docx') {
          contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        } else if (fileExtension === '.doc') {
          contentType = 'application/msword';
        } else if (fileExtension === '.xlsx') {
          contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        } else if (fileExtension === '.xls') {
          contentType = 'application/vnd.ms-excel';
        } else if (fileExtension === '.txt') {
          contentType = 'text/plain';
        } else if (fileExtension === '.jpg' || fileExtension === '.jpeg') {
          contentType = 'image/jpeg';
        } else if (fileExtension === '.png') {
          contentType = 'image/png';
        }
        
        // Set appropriate headers
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
        res.setHeader('Content-Length', stats.size);
        
        console.log(`📥 Serving file: ${document.fileName} (${contentType})`);
        
        return res.status(200).send(fileBuffer);
      } catch (fileError) {
        console.error('Error reading file:', fileError);
        return res.status(404).json({ error: 'File not found on disk' });
      }
    } else if (document.fileContent && document.fileContent.startsWith('data:')) {
      // Legacy base64 content
      const base64Data = document.fileContent.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');
      
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      
      return res.status(200).send(buffer);
    } else {
      return res.status(404).json({ error: 'No file content available' });
    }

  } catch (error) {
    console.error('❌ Download error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  } finally {
    await prisma.$disconnect();
  }
}

export default withAuth(handler);
