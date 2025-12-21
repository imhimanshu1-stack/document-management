import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { withAuth, withRole, AuthenticatedRequest } from '@/lib/middleware';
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

const userCreateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['Admin', 'Operator', 'Lector']),
  avatar: z.string().url().optional().nullable()
});

const userUpdateSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  role: z.enum(['Admin', 'Operator', 'Lector']).optional(),
  avatar: z.string().optional()
});

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      // Get all users (exclude passwords)
      const users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatar: true,
          createdAt: true
        }
      });
      res.status(200).json(users);
      
    } else if (req.method === 'POST') {
      // Create a new user (Admin only)
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({ error: 'Only admins can create users' });
      }

      const validatedData = userCreateSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email: validatedData.email.toLowerCase() }
      });
      
      if (existingUser) {
        return res.status(409).json({ error: 'User with this email already exists' });
      }

      // Hash password
      const hashedPassword = await hashPassword(validatedData.password);
      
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
      
      res.status(201).json(newUser);
      
    } else if (req.method === 'PUT') {
      // Update a user (Admin or self)
      const validatedData = userUpdateSchema.parse(req.body);
      
      // Check permissions: Admin can update anyone, others can only update themselves
      if (req.user?.role !== 'Admin' && req.user?.userId !== validatedData.id) {
        return res.status(403).json({ error: 'You can only update your own profile' });
      }

      const updateData: any = {};
      if (validatedData.name) updateData.name = validatedData.name;
      if (validatedData.email) updateData.email = validatedData.email.toLowerCase();
      if (validatedData.role && req.user?.role === 'Admin') updateData.role = validatedData.role;
      if (validatedData.avatar !== undefined) updateData.avatar = validatedData.avatar;
      
      // Hash password if provided
      if (validatedData.password) {
        updateData.password = await hashPassword(validatedData.password);
      }

      const updatedUser = await prisma.user.update({
        where: { id: validatedData.id },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatar: true,
          createdAt: true
        }
      });
      
      res.status(200).json(updatedUser);
      
    } else if (req.method === 'DELETE') {
      // Delete a user (Admin only)
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({ error: 'Only admins can delete users' });
      }

      const { id } = req.body;
      await prisma.user.delete({ where: { id } });
      res.status(204).end();
      
    } else {
      res.status(405).json({ error: 'Method Not Allowed' });
    }
  } catch (error) {
    console.error('Users API error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Invalid input data', 
        details: error.errors 
      });
    }
    
    res.status(500).json({ error: 'Internal Server Error', details: error instanceof Error ? error.message : error });
  } finally {
    await prisma.$disconnect();
  }
}

// Export the authenticated handler
export default withAuth(handler);
