'use client';

import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { type Document } from '@/lib/data';
import { useAuth } from './secure-auth-context';

interface DocumentContextType {
  documents: Document[];
  addDocument: (document: Document) => Promise<void>;
  updateDocument: (id: string, updatedDocument: Partial<Document>) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  refreshDocuments: () => Promise<void>;
  isLoading: boolean;
}

const DocumentContext = createContext<DocumentContextType | undefined>(undefined);

export function DocumentProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { token } = useAuth();

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  });

  const refreshDocuments = useCallback(async () => {
    if (!token) return;
    
    setIsLoading(true);
    try {
      const res = await fetch('/api/documents', {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch documents');
      const data = await res.json();
      
      // Handle both old format (array) and new format (object with documents array)
      const docs = Array.isArray(data) ? data : data.documents || [];
      setDocuments(docs);
    } catch (err) {
      console.error("Failed to load documents", err);
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Load documents when token is available
  useEffect(() => {
    if (token) {
      refreshDocuments();
    } else {
      setDocuments([]);
    }
  }, [token, refreshDocuments]);

  const addDocument = useCallback(async (document: Document) => {
    if (!token) throw new Error('Authentication required');

    console.log('Document context: Adding document with data:', document);
    console.log('Document context: Calling API...');
    
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(document),
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to add document');
      }
      
      const newDoc = await res.json();
      console.log('Document context: Document added successfully:', newDoc);
      
      // Refresh documents list
      await refreshDocuments();
    } catch (error) {
      console.error('Document context: Error adding document:', error);
      throw error;
    }
  }, [token, refreshDocuments]);

  const updateDocument = useCallback(async (id: string, updatedDocument: Partial<Document>) => {
    if (!token) throw new Error('Authentication required');

    try {
      const res = await fetch('/api/documents', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ id, ...updatedDocument }),
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update document');
      }
      
      // Refresh documents list
      await refreshDocuments();
    } catch (error) {
      console.error('Failed to update document:', error);
      throw error;
    }
  }, [token, refreshDocuments]);

  const deleteDocument = useCallback(async (id: string) => {
    if (!token) throw new Error('Authentication required');

    try {
      const res = await fetch('/api/documents', {
        method: 'DELETE',
        headers: getAuthHeaders(),
        body: JSON.stringify({ id }),
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to delete document');
      }
      
      // Refresh documents list
      await refreshDocuments();
    } catch (error) {
      console.error('Failed to delete document:', error);
      throw error;
    }
  }, [token, refreshDocuments]);

  const value = {
    documents,
    addDocument,
    updateDocument, 
    deleteDocument,
    refreshDocuments,
    isLoading,
  };

  return (
    <DocumentContext.Provider value={value}>
      {children}
    </DocumentContext.Provider>
  );
}

export function useDocuments() {
  const context = useContext(DocumentContext);
  if (context === undefined) {
    throw new Error('useDocuments must be used within a DocumentProvider');
  }
  return context;
}