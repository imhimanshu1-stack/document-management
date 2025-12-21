import { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs/promises';
import path from 'path';

// Disable default body parser for file uploads
export const config = {
  api: {
    bodyParser: false, // Disable built-in body parser
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const form = formidable({
      uploadDir: './uploads', // Upload directory
      keepExtensions: true,
      maxFileSize: Infinity, // No file size limit
      maxFiles: 10, // Max 10 files
    });

    const [fields, files] = await form.parse(req);
    
    // Process uploaded files
    const uploadedFiles = [];
    
    if (files.file) {
      const fileArray = Array.isArray(files.file) ? files.file : [files.file];
      
      for (const file of fileArray) {
        if (file.filepath) {
          // You can process the file here
          // Move to permanent location, save to database, etc.
          uploadedFiles.push({
            originalName: file.originalFilename,
            path: file.filepath,
            size: file.size,
            type: file.mimetype,
          });
        }
      }
    }

    res.status(200).json({
      message: 'Files uploaded successfully',
      files: uploadedFiles,
      fields: fields,
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}