import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth, AuthenticatedRequest } from '@/lib/middleware';

// Configure API route to allow unlimited body size
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '100mb', // Large size limit for documents
    },
  },
};

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser", 
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20 // Increased from 5 to prevent pool timeout
});

const prisma = new PrismaClient({ adapter });

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      // Check if requesting a specific document by ID
      const { id } = req.query;
      
      if (id && typeof id === 'string') {
        // Get single document with file content
        const document = await prisma.document.findUnique({
          where: { id },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        });
        if (!document) {
          return res.status(404).json({ error: 'Document not found' });
        }
        console.log('GET single document - contestaciones:', {
          documentId: id,
          contestacionesType: typeof document.contestaciones,
          contestacionesValue: document.contestaciones
        });
        res.status(200).json(document);
      } else {
        // Get all documents WITHOUT file content for performance
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const skip = (page - 1) * limit;
        
        const [documents, total] = await Promise.all([
          prisma.document.findMany({
            select: {
              id: true,
              name: true,
              fileName: true,
              trackingId: true,
              company: true,
              authority: true,
              authorityName: true,
              deadlineDays: true,
              dayType: true,
              relatedDocument: true,
              extractedDueDate: true,
              dueDate: true,
              status: true,
              uploadedAt: true,
              summary: true,
              description: true,
              activities: true,
              contestaciones: true,
              userId: true,
              createdAt: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                }
              },
              // Exclude fileContent for performance
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
          }),
          prisma.document.count()
        ]);
        
        // Add caching headers for performance
        res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
        
        res.status(200).json({
          documents,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: skip + documents.length < total
          }
        });
      }
    } else if (req.method === 'POST') {
      // Create a new document
      // Prevent Reader role from creating documents
      if (req.user?.role === 'Lector') {
        return res.status(403).json({ error: 'Forbidden: Reader role cannot create documents' });
      }

      console.log('API: POST /api/documents called');
      console.log('API: Request body keys:', Object.keys(req.body));
      console.log('API: Request body (excluding fileContent):', {
        ...req.body,
        fileContent: req.body.fileContent ? `[${req.body.fileContent.length} chars]` : null
      });
      
      const documentData = {
        name: req.body.name,
        fileName: req.body.fileName,
        trackingId: req.body.trackingId || null,
        company: req.body.company,
        authority: req.body.authority,
        dueDate: new Date(`${req.body.dueDate}T00:00:00`),
        status: req.body.status,
        uploadedAt: new Date(`${req.body.uploadedAt}T00:00:00`),
        summary: req.body.summary || null,
        description: req.body.description || null,
        activities: req.body.activities || null,
        contestaciones: req.body.contestaciones || null,
        fileContent: req.body.fileContent || null,
        userId: req.body.userId || null,
      };
      
      console.log('API: Document data to be saved:', {
        ...documentData,
        fileContent: documentData.fileContent ? `[${documentData.fileContent.length} chars]` : null
      });
      
      const newDoc = await prisma.document.create({ data: documentData });
      console.log('API: Document created successfully with ID:', newDoc.id);
      res.status(201).json(newDoc);
    } else if (req.method === 'PUT') {
      // Update a document
      // Prevent Reader role from updating documents
      if (req.user?.role === 'Lector') {
        return res.status(403).json({ error: 'Forbidden: Reader role cannot update documents' });
      }

      const { id, ...updates } = req.body;
      const updateData: any = {};
      
      // Only include fields that are being updated
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.fileName !== undefined) updateData.fileName = updates.fileName;
      if (updates.trackingId !== undefined) updateData.trackingId = updates.trackingId;
      if (updates.company !== undefined) updateData.company = updates.company;
      if (updates.authority !== undefined) updateData.authority = updates.authority;
      if (updates.authorityName !== undefined) updateData.authorityName = updates.authorityName;
      if (updates.deadlineDays !== undefined) updateData.deadlineDays = updates.deadlineDays;
      if (updates.dayType !== undefined) updateData.dayType = updates.dayType;
      if (updates.relatedDocument !== undefined) updateData.relatedDocument = updates.relatedDocument;
      if (updates.extractedDueDate !== undefined) {
        updateData.extractedDueDate = updates.extractedDueDate 
          ? (updates.extractedDueDate instanceof Date 
              ? updates.extractedDueDate 
              : new Date(`${updates.extractedDueDate}T00:00:00`))
          : null;
      }
      if (updates.dueDate !== undefined) {
        const parsedDate = updates.dueDate instanceof Date 
          ? updates.dueDate 
          : new Date(`${updates.dueDate}T00:00:00`);
        if (!isNaN(parsedDate.getTime())) {
          updateData.dueDate = parsedDate;
        }
      }
      if (updates.status !== undefined) updateData.status = updates.status;
      if (updates.uploadedAt !== undefined) {
        const parsedDate = updates.uploadedAt instanceof Date 
          ? updates.uploadedAt 
          : new Date(`${updates.uploadedAt}T00:00:00`);
        if (!isNaN(parsedDate.getTime())) {
          updateData.uploadedAt = parsedDate;
        }
      }
      if (updates.summary !== undefined) updateData.summary = updates.summary;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.activities !== undefined) updateData.activities = updates.activities;
      if (updates.contestaciones !== undefined) updateData.contestaciones = updates.contestaciones;
      if (updates.fileContent !== undefined) updateData.fileContent = updates.fileContent;
      if (updates.userId !== undefined) updateData.userId = updates.userId;
      
      console.log('API: Updating document with data:', updateData);
      
      const updatedDoc = await prisma.document.update({
        where: { id },
        data: updateData,
      });
      res.status(200).json(updatedDoc);
    } else if (req.method === 'DELETE') {
      // Delete a document
      // Prevent Reader role from deleting documents
      if (req.user?.role === 'Lector') {
        return res.status(403).json({ error: 'Forbidden: Reader role cannot delete documents' });
      }

      const { id } = req.body;
      await prisma.document.delete({ where: { id } });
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
