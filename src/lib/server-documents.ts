import { Document } from './data';

export async function fetchDocumentsFromServer(): Promise<Document[]> {
  const res = await fetch('/api/documents');
  if (!res.ok) throw new Error('Failed to fetch documents');
  return res.json();
}

export async function saveDocumentsToServer(documents: Document[]): Promise<void> {
  const res = await fetch('/api/documents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(documents),
  });
  if (!res.ok) throw new Error('Failed to save documents');
}
