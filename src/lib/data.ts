import { type Activity } from "@/app/dashboard/documents/[id]/page";

export type Contestacion = {
  id: number;
  fecha: string;
  medio: string;
  documento: string | null;
  filePath?: string; // Path to uploaded file
  autoridad: string;
  notas: string;
  registradoEl: string;
  registradoPor: string;
};

export type Document = {
  id: string;
  name: string;
  fileName: string;
  trackingId?: string;
  company: 'ECSA' | 'EXSA' | 'HCSA' | 'PCSA' | 'MMSA' | 'Otra';
  authority: 'SRI' | 'Municipio' | 'Ministerio' | 'Otro';
  authorityName?: string;
  deadlineDays?: number;
  dayType?: 'businessDays' | 'calendarDays';
  relatedDocument?: string;
  extractedDueDate?: string; // AI-extracted due date
  dueDate: string;
  status: 'Inicializado' | 'En progreso' | 'Completado' | 'Vencido';
  uploadedAt: string;
  activities?: Activity[];
  summary?: string;
  description?: string;
  contestaciones?: Contestacion[];
  fileContent?: string;
  userId?: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
};

export const documents: Document[] = [];

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Operator' | 'Lector';
  avatar?: string;
  createdAt: string;
};

// Users are now stored securely in the database with hashed passwords
// No hardcoded users with plain text passwords

export type Alert = {
  id: string;
  type: 'upcoming' | 'overdue' | 'system' | 'new_document';
  title: string;
  description: string;
  date: string;
  documentId?: string;
};

export const alerts: Alert[] = [];
