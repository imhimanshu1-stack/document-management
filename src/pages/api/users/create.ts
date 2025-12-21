import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth, AuthenticatedRequest } from '@/lib/middleware';
import { hashPassword } from '@/lib/auth';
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

const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['Admin', 'Operator', 'Lector']),
  avatar: z.string().url().optional().nullable()
});

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Only admins can create users directly
    if (req.user?.role !== 'Admin') {
      return res.status(403).json({ error: 'Only administrators can create users' });
    }

    const validatedData = createUserSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email.toLowerCase() }
    });
    
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    // Hash the provided password
    const hashedPassword = await hashPassword(validatedData.password);
    
    // Create user
    const newUser = await prisma.user.create({
      data: {
        name: validatedData.name,
        email: validatedData.email.toLowerCase(),
        password: hashedPassword,
        role: validatedData.role,
        avatar: validatedData.avatar || null
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        createdAt: true
      }
    });
    
    res.status(201).json({
      user: newUser,
      message: 'User created successfully'
    });

  } catch (error) {
    console.error('Create user API error:', error);
    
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