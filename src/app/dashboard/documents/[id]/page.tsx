'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useLanguage } from '@/contexts/language-context';
import { type Document, type Contestacion } from '@/lib/data';
import { useParams, useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import ErrorBoundary from '@/components/error-boundary';
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit,
  FileText,
  Paperclip,
  PlusCircle,
  Send,
  Trash2,
  Users,
  Building,
  Scale,
  Hash,
  UploadCloud,
  User,
  File as FileIcon,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/secure-auth-context';
import { useDocuments } from '@/contexts/secure-document-context';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, isAfter } from 'date-fns';
import { formatDate } from '@/lib/date-utils';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

type ActivityStatus = 'Pendiente' | 'Vencido' | 'Completado';
export type Activity = {
    id: number;
    title: string;
    description: string;
    priority: 'Baja' | 'Media' | 'Alta';
    dueDate: string;
    status: ActivityStatus[];
    completedBy?: string;
}

export default function DocumentDetailsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { documents, updateDocument, deleteDocument, refreshDocuments } = useDocuments();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const documentId = params ? (Array.isArray(params.id) ? params.id[0] : params.id) : undefined;

  const [document, setDocument] = useState<Document | undefined>(undefined);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [contestaciones, setContestaciones] = useState<Contestacion[]>([]);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  
  const [editingContestacion, setEditingContestacion] = useState<Contestacion | null>(null);
  const [isAddContestacionOpen, setIsAddContestacionOpen] = useState(false);
  const [newContestacionFile, setNewContestacionFile] = useState<File | null>(null);

  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isAddActivityOpen, setIsAddActivityOpen] = useState(false);

  
  const isReader = user?.role === 'Lector';
  const isAdmin = user?.role === 'Admin';
  const isOperator = user?.role === 'Operator';

  useEffect(() => {
    if (!documentId) return;
    
    const foundDocument = documents.find((doc) => doc.id === documentId);
    if (foundDocument) {
      setDocument(foundDocument);
      setSummary(foundDocument.summary || '');
      setDescription(foundDocument.description || '');
      
      // Safely handle activities - ensure it's always an array
      const documentActivities = foundDocument.activities;
      if (Array.isArray(documentActivities)) {
        setActivities(documentActivities);
      } else {
        setActivities([]);
      }
      
      // Safely handle contestaciones - ensure it's always an array
      const documentContestaciones = foundDocument.contestaciones;
      if (Array.isArray(documentContestaciones)) {
        setContestaciones(documentContestaciones);
      } else {
        setContestaciones([]);
      }
    }
  }, [documentId, documents]);

  if (!documentId) {
    return <div>Invalid document ID</div>;
  }

  if (!document) {
    return <div>Loading...</div>;
  }

  const handleDirectDownload = async () => {
    if (!document) return;

    try {
      // Use the download API endpoint
      const response = await fetch(`/api/documents/download?id=${document.id}`, {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = document.fileName;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Descarga completada",
        description: `Archivo "${document.fileName}" descargado exitosamente.`,
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        variant: "destructive",
        title: "Error de descarga",
        description: "No se pudo descargar el archivo. Por favor, intenta nuevamente.",
      });
    }
  };

  const handleDownloadAll = async () => {
    if (!document) return;

    // Fetch the complete document with fileContent for download
    let fullDocument = document;
    try {
      const response = await fetch(`/api/documents?id=${document.id}`, {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`,
        },
      });
      if (response.ok) {
        fullDocument = await response.json();
      }
    } catch (error) {
      console.error("Error fetching complete document:", error);
    }

    const zip = new JSZip();
    const folder = zip.folder(fullDocument.name.replace(/[^a-zA-Z0-9]/g, '_'));
    if (!folder) return;

    // Add the main document file if fileContent exists
    if (fullDocument.fileContent) {
      try {
        // Check if it's a file path (new system) or base64 data URI (legacy)
        if (fullDocument.fileContent.startsWith('documents/')) {
          // New system: Download from server
          const downloadResponse = await fetch(`/api/documents/download?id=${document.id}`, {
            headers: {
              'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`,
            },
          });
          
          if (downloadResponse.ok) {
            const blob = await downloadResponse.blob();
            folder.file(fullDocument.fileName, blob);
          } else {
            throw new Error('Failed to download file from server');
          }
        } else if (fullDocument.fileContent.startsWith('data:')) {
          // Legacy system: Convert base64 data URI to blob
          const response = await fetch(fullDocument.fileContent);
          const blob = await response.blob();
          folder.file(fullDocument.fileName, blob);
        } else {
          throw new Error('Invalid file content format');
        }
      } catch (error) {
        console.error("Error processing main file:", error);
        // Fallback to a note file if file content cannot be processed
        const fallbackBlob = new Blob([`Original file: ${fullDocument.fileName}\nNote: File content could not be retrieved.\nError: ${error}`], { type: "text/plain" });
        folder.file(`${fullDocument.fileName}_note.txt`, fallbackBlob);
      }
    } else {
      // If no file content, create a note explaining this
      const noteBlob = new Blob([`Original file: ${fullDocument.fileName}\nNote: File content was not stored in the system.`], { type: "text/plain" });
      folder.file(`${fullDocument.fileName}_note.txt`, noteBlob);
    }
    
    // Add files from contestaciones
    const safeContestaciones = Array.isArray(contestaciones) ? contestaciones : [];
    for (const contestacion of safeContestaciones) {
        if (contestacion.filePath) {
          try {
            // Download contestación file from server
            const contestacionResponse = await fetch(`/api/contestaciones/download?filePath=${encodeURIComponent(contestacion.filePath)}`, {
              headers: {
                'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`,
              },
            });
            
            if (contestacionResponse.ok) {
              const blob = await contestacionResponse.blob();
              folder.file(`contestaciones/${contestacion.documento}`, blob);
            } else {
              // Create a note if file can't be downloaded
              const noteBlob = new Blob([`Contestación: ${contestacion.documento}\nFecha: ${contestacion.fecha}\nAutoridad: ${contestacion.autoridad}\nNotas: ${contestacion.notas}\nRegistrado por: ${contestacion.registradoPor} el ${contestacion.registradoEl}\n\nNota: El archivo no pudo ser descargado.`], { type: "text/plain" });
              folder.file(`contestaciones/${contestacion.documento || 'contestacion'}_info.txt`, noteBlob);
            }
          } catch (error) {
            console.error(`Error downloading contestación file: ${contestacion.documento}`, error);
            // Fallback to info file
            const noteBlob = new Blob([`Contestación: ${contestacion.documento}\nFecha: ${contestacion.fecha}\nAutoridad: ${contestacion.autoridad}\nNotas: ${contestacion.notas}`], { type: "text/plain" });
            folder.file(`contestaciones/${contestacion.documento || 'contestacion'}_info.txt`, noteBlob);
          }
        } else if (contestacion.documento) {
          // Legacy: Only has filename, create info file
          const contestacionFileBlob = new Blob([`Contestación document: ${contestacion.documento}\nFecha: ${contestacion.fecha}\nAutoridad: ${contestacion.autoridad}\nNotas: ${contestacion.notas}\nRegistrado por: ${contestacion.registradoPor} el ${contestacion.registradoEl}`], { type: "text/plain" });
          folder.file(`contestaciones/${contestacion.documento}_info.txt`, contestacionFileBlob);
        }
    }

    try {
        const zipBlob = await zip.generateAsync({ type: "blob" });
        saveAs(zipBlob, `${document.id}-${document.name.replace(/[^a-zA-Z0-9]/g, '_')}.zip`);
        toast({
            title: "Descarga iniciada",
            description: "El archivo ZIP con todos los documentos se está descargando.",
        });
    } catch (error) {
        console.error("Error creating zip file:", error);
        toast({
            variant: "destructive",
            title: "Error en la descarga",
            description: "No se pudo generar el archivo ZIP.",
        });
    }
};

  const handleActivityCheck = async (activityId: number, checked: boolean) => {
    if (!document) {
      console.error('handleActivityCheck: No document found');
      return;
    }

    try {
      const currentActivities = Array.isArray(activities) ? activities : [];
      const newActivities = currentActivities.map(activity => {
          if (activity.id === activityId) {
              const newStatus = new Set(activity.status);
              let completedBy: string | undefined = activity.completedBy;

              if (checked) {
                  newStatus.add('Completado');
                  newStatus.delete('Pendiente');
                  completedBy = user?.name;
              } else {
                  newStatus.delete('Completado');
                  // Re-add 'Pendiente' only if it's not 'Vencido'
                  if (!newStatus.has('Vencido')) {
                      newStatus.add('Pendiente');
                  }
                  completedBy = undefined;
              }
              return { ...activity, status: Array.from(newStatus) as ActivityStatus[], completedBy };
          }
          return activity;
      });
      
      setActivities(newActivities);
      
      // Calculate new document status based on activity completion
      let newDocStatus = document.status;

      if (document.status !== 'Vencido') {
          const areAllTasksDone = newActivities.every(a => a.status.includes('Completado'));
          const isAnyTaskDone = newActivities.some(a => a.status.includes('Completado'));

          if (areAllTasksDone && newActivities.length > 0) {
              newDocStatus = 'Completado';
          } else if (isAnyTaskDone) {
              newDocStatus = 'En progreso';
          } else {
              // Only reset to Inicializado if there are activities but none are done
              newDocStatus = newActivities.length > 0 ? 'En progreso' : 'Inicializado';
          }
      } else {
          // If document is expired, only update to Completado if all tasks are done
          const areAllTasksDone = newActivities.every(a => a.status.includes('Completado'));
          if (areAllTasksDone && newActivities.length > 0) {
              newDocStatus = 'Completado';
          }
      }
      
      const updatedDoc = {
          ...document,
          activities: newActivities,
          status: newDocStatus
      };

      setDocument(updatedDoc);
      
      await updateDocument(document.id, updatedDoc);
      
      console.log(`✅ Activity ${activityId} updated. Document status: ${newDocStatus}`);
    } catch (error) {
      console.error('Error updating activity:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar la actividad. Por favor, intenta nuevamente.",
      });
    }
  };

  const handleSummarySave = async () => {
    if (!document) {
      console.error('handleSummarySave: No document found');
      return;
    }
    
    try {
      await updateDocument(document.id, { ...document, summary });
      toast({
        title: "Resumen guardado",
        description: "El resumen ha sido actualizado correctamente.",
      });
    } catch (error) {
      console.error('Error saving summary:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo guardar el resumen."
      });
    }
  };
  
  const handleDescriptionSave = async () => {
    if (!document) {
      console.error('handleDescriptionSave: No document found');
      return;
    }
    
    try {
      await updateDocument(document.id, { ...document, description });
      toast({
        title: "Descripción guardada",
        description: "La descripción ha sido actualizada correctamente.",
      });
    } catch (error) {
      console.error('Error saving description:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo guardar la descripción."
      });
    }
  };
  
  const handleDelete = () => {
    if (!document) return;
    deleteDocument(document.id);
    toast({
      title: "Documento eliminado",
      description: "El documento ha sido eliminado correctamente.",
    });
    router.push('/dashboard/documents');
  }

  const handleDeleteContestacion = (contestacionId: number) => {
    if (!document) return;
    // Safely handle contestaciones array
    const safeContestaciones = Array.isArray(contestaciones) ? contestaciones : [];
    const updatedContestaciones = safeContestaciones.filter(c => c.id !== contestacionId);
    setContestaciones(updatedContestaciones);
    updateDocument(document.id, { ...document, contestaciones: updatedContestaciones });
    toast({
      title: "Contestación eliminada",
      description: "La contestación ha sido eliminada.",
    });
  };

  const handleSaveContestacion = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!document || !editingContestacion) return;

    const formData = new FormData(e.currentTarget);
    const updatedContestacion: Contestacion = {
      ...editingContestacion,
      fecha: formData.get('fecha-contestacion-edit') as string,
      autoridad: formData.get('autoridad-dest-edit') as string,
      medio: formData.get('medio-contacto-edit') as string,
      notas: formData.get('notas-edit') as string,
    };
    
    // Safely handle contestaciones array
    const safeContestaciones = Array.isArray(contestaciones) ? contestaciones : [];
    const updatedContestaciones = safeContestaciones.map(c =>
      c.id === updatedContestacion.id ? updatedContestacion : c
    );

    setContestaciones(updatedContestaciones);
    updateDocument(document.id, { ...document, contestaciones: updatedContestaciones });

    setEditingContestacion(null);
    toast({
      title: "Contestación actualizada",
      description: "Los cambios en la contestación han sido guardados.",
    });
  };
  
  const handleSaveNewContestacion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!document || !user) return;

    const formData = new FormData(e.currentTarget);
    
    // Add document ID and user info to FormData
    formData.append('documentId', document.id);
    formData.append('registradoPor', user.name);
    
    // Rename form fields to match API expectations
    formData.append('fecha', formData.get('fecha-contestacion') as string);
    formData.append('autoridad', formData.get('autoridad-dest') as string);
    formData.append('medio', formData.get('medio-contacto') as string);
    formData.append('notas', formData.get('notas') as string);
    
    // Add file if selected
    if (newContestacionFile) {
      formData.append('file', newContestacionFile);
    }

    try {
      // Upload to API
      const response = await fetch('/api/contestaciones/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload contestación');
      }

      const result = await response.json();

      // Update local state with the new contestación from server
      const safeContestaciones = Array.isArray(contestaciones) ? contestaciones : [];
      const updatedContestaciones = [...safeContestaciones, result.contestacion];
      setContestaciones(updatedContestaciones);

      toast({
        title: "Contestación guardada",
        description: "La nueva contestación ha sido registrada y el archivo guardado exitosamente.",
      });

      setNewContestacionFile(null);
      setIsAddContestacionOpen(false);

      // Refresh document data from context
      await refreshDocuments();
      
      // Update local document state
      const docResponse = await fetch(`/api/documents?id=${document.id}`, {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('authToken')}`,
        },
      });
      
      if (docResponse.ok) {
        const updatedDoc = await docResponse.json();
        setDocument(updatedDoc);
      }

    } catch (error) {
      console.error('Error uploading contestación:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo guardar la contestación. Por favor, intenta nuevamente.",
      });
    }
  };

  const handleSaveNewActivity = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!document) {
      console.error('handleSaveNewActivity: No document found');
      return;
    }
    
    try {
      const formData = new FormData(e.currentTarget);
      const dueDateValue = formData.get('activity-dueDate') as string;
      
      if (!dueDateValue) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "La fecha de vencimiento es requerida."
        });
        return;
      }
      
      const newActivity: Activity = {
        id: Date.now(),
        title: formData.get('activity-title') as string,
        description: formData.get('activity-description') as string || '',
        priority: formData.get('activity-priority') as 'Baja' | 'Media' | 'Alta',
        dueDate: format(new Date(`${dueDateValue}T00:00`), 'yyyy-MM-dd'),
        status: ['Pendiente'],
      };

      const currentActivities = Array.isArray(activities) ? activities : [];
      const updatedActivities = [...currentActivities, newActivity];
      setActivities(updatedActivities);
      
      // Update document status to "En progreso" when first activity is added
      // (unless document is already "Vencido" or "Completado")
      let newStatus = document.status;
      if (document.status === 'Inicializado') {
        newStatus = 'En progreso';
        console.log('📝 Status changed from "Inicializado" to "En progreso" (first activity added)');
      }
      
      const updatedDoc = {
        ...document,
        activities: updatedActivities,
        status: newStatus
      };
      
      setDocument(updatedDoc);
      
      await updateDocument(document.id, updatedDoc);
      
      // Close dialog first, then show toast
      setIsAddActivityOpen(false);
      
      setTimeout(() => {
        toast({ 
          title: "Actividad creada", 
          description: `La nueva actividad ha sido añadida. Estado del documento: ${newStatus}` 
        });
      }, 100);
      
      console.log(`✅ Activity created successfully. Document status: ${newStatus}`);
      
    } catch (error) {
      console.error('Error saving activity:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "No se pudo guardar la actividad."
      });
    }
  };

  const handleSaveActivity = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!document || !editingActivity) {
      console.error('handleSaveActivity: Missing document or editingActivity');
      return;
    }
  
    try {
      const formData = new FormData(e.currentTarget);
      const dueDateValue = formData.get('activity-dueDate-edit') as string;
      
      const newDueDate = new Date(`${dueDateValue}T00:00`);
      const newDueDateFormatted = format(newDueDate, 'yyyy-MM-dd');
    
      let newStatus = [...editingActivity.status];
      if (newStatus.includes('Vencido') && !newStatus.includes('Completado')) {
        if (isAfter(newDueDate, new Date())) {
          newStatus = newStatus.filter(s => s !== 'Vencido');
          if (!newStatus.includes('Pendiente')) {
            newStatus.push('Pendiente');
          }
        }
      }
    
      const updatedActivity: Activity = {
        ...editingActivity,
        title: formData.get('activity-title-edit') as string,
        description: formData.get('activity-description-edit') as string,
        priority: formData.get('activity-priority-edit') as 'Baja' | 'Media' | 'Alta',
        dueDate: newDueDateFormatted,
        status: newStatus as ActivityStatus[],
      };
    
      const currentActivities = Array.isArray(activities) ? activities : [];
      const updatedActivities = currentActivities.map((act) =>
        act.id === updatedActivity.id ? updatedActivity : act
      );
      
      setActivities(updatedActivities);
      
      await updateDocument(document.id, { ...document, activities: updatedActivities });
    
      toast({
        title: 'Actividad actualizada',
        description: 'Los cambios han sido guardados.',
      });
      
      setEditingActivity(null);
      
      console.log(`✅ Activity ${updatedActivity.id} updated successfully`);
    } catch (error) {
      console.error('Error updating activity:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "No se pudo actualizar la actividad."
      });
    }
  };


  const getStatusBadge = (status: Document['status']) => {
    switch (status) {
      case 'Inicializado':
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100/80">{t('documentStatus.initialized')}</Badge>;
      case 'En progreso':
        return <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 hover:bg-purple-100/80">{t('documentStatus.inProgress')}</Badge>;
      case 'Completado':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-100/80">
            {t('completed')}
          </Badge>
        );
      case 'Vencido':
        return <Badge variant="destructive">{t('overdue')}</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'Baja':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">{t('priority.low')}</Badge>;
      case 'Media':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">{t('priority.medium')}</Badge>;
      case 'Alta':
        return <Badge variant="destructive">{t('priority.high')}</Badge>;
      default:
        return <Badge>{priority}</Badge>;
    }
  }

  const getActivityStatusBadge = (status: ActivityStatus) => {
    switch (status) {
      case 'Pendiente':
        return <Badge variant="secondary">{t('pending')}</Badge>;
      case 'Vencido':
        return <Badge variant="destructive">{t('overdue')}</Badge>;
      case 'Completado':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-100/80">{t('completed')}</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  }
  
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/dashboard/documents">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">{t('back')}</span>
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            {t('documentDetails.welcome')}, {user?.name}
          </h1>
          <p className="text-muted-foreground">
            {t('documentDetails.subtitle')}
          </p>
        </div>
      </div>

      <Card className="border-l-4 border-red-500">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <button className="hidden sm:block">
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div>
                <p className="font-bold text-lg">
                  {document.name}
                </p>
                <p className="text-sm text-muted-foreground">{t('documentDetails.documentIdLabel')}: {document.trackingId}</p>
                <p className="text-sm text-muted-foreground">{t('documentDetails.fileLabel')}: {document.fileName}</p>
              </div>
            </div>
            <div className="flex flex-col text-sm text-muted-foreground">
                 <p>{t('documentDetails.entryDateLabel')}: {formatDate(document.uploadedAt)}</p>
                 <p>{t('documentDetails.notificationDateLabel')}: {formatDate(document.uploadedAt)}</p>
                 <p>{t('documentDetails.dueDateLabel')}: {formatDate(document.dueDate)}</p>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleDirectDownload}>
                  <Download className="h-4 w-4 mr-2" />
                  {t('download')}
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadAll}>
                  <FileIcon className="h-4 w-4 mr-2" />
                  ZIP
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={
                        isReader ||
                        (isOperator && document.status !== 'Inicializado')
                      }
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {t('delete')}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t('deleteDialog.title')}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t('deleteDialog.description')}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete}>{t('continue')}</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                {getStatusBadge(document.status)}
            </div>
             <button className="hidden sm:block">
                <ChevronRight className="h-6 w-6" />
              </button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('documentDetails.generalInfo.title')}</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-y-4 gap-x-2">
             <div className="flex items-start gap-3">
                <Users className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('company')}</p>
                    <p className="font-medium">{document.company}</p>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <Building className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('authority')}</p>
                    <p className="font-medium">{document.authority}</p>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.generalInfo.documentType')}</p>
                    <p className="font-medium">{document.name}</p>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <CalendarDays className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.generalInfo.notificationDate')}</p>
                    <p className="font-medium">{formatDate(document.uploadedAt)}</p>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.createdBy')}</p>
                    <p className="font-medium">{document.user?.name || 'Unknown'}</p>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <Hash className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.generalInfo.fileSize')}</p>
                    <p className="font-medium">25.84 KB</p>
                </div>
             </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('documentDetails.deadlines.title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Plazo Otorgado (Granted Term) - Number of days granted by authority */}
            <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.deadlines.grantedTerm')}</p>
                    <p className="font-medium">
                      {document.deadlineDays ? `${document.deadlineDays} ${document.dayType === 'businessDays' ? t('businessDays') : t('calendarDays')}` : 'No especificado'}
                    </p>
                </div>
             </div>
             
             {/* Plazo Extraído (Extracted Term) - AI-generated due date, falls back to calculated if not available */}
              <div className="flex items-start gap-3">
                <CalendarDays className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.deadlines.extractedDeadlines')}</p>
                    <p className="font-medium">
                      {document.extractedDueDate 
                        ? formatDate(document.extractedDueDate) 
                        : `${formatDate(document.dueDate)} (${t('documentDetails.deadlines.defaultToCalculated')})`}
                    </p>
                </div>
             </div>
             
             {/* Vencimiento Calculado (Calculated Expiration) - Manual/calculated due date */}
             <div className="flex items-start gap-3">
                <CalendarDays className="h-5 w-5 text-muted-foreground mt-1" />
                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.deadlines.calculatedDueDate')}</p>
                    <p className="font-medium">{formatDate(document.dueDate)}</p>
                </div>
             </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t('documentDetails.aiSummary.title')}</CardTitle>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={isReader}>
                  <Edit className="h-4 w-4 mr-2" />
                  {t('edit')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('documentDetails.aiSummary.editTitle')}</DialogTitle>
                  <DialogDescription>{t('documentDetails.aiSummary.editDescription')}</DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Textarea
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    rows={10}
                    className="resize-y"
                  />
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="secondary">{t('cancel')}</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button onClick={handleSummarySave}>{t('save')}</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground whitespace-pre-wrap">
            {document.summary || t('documentDetails.aiSummary.noSummary')}
          </p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Descripción Adicional (中文)</CardTitle>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={isReader}>
                  <Edit className="h-4 w-4 mr-2" />
                  {t('edit')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Editar Descripción Adicional</DialogTitle>
                  <DialogDescription>Modifica la descripción adicional o traducción.</DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={10}
                    className="resize-y"
                  />
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="secondary">{t('cancel')}</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button onClick={handleDescriptionSave}>{t('save')}</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground whitespace-pre-wrap">
            {document.description || 'No hay descripción adicional.'}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('documentDetails.activities.title')} ({activities.length})</CardTitle>
            <Dialog open={isAddActivityOpen} onOpenChange={setIsAddActivityOpen}>
              <DialogTrigger asChild>
                <Button disabled={isReader}><PlusCircle className="h-4 w-4 mr-2" />{t('documentDetails.activities.addActivity')}</Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleSaveNewActivity}>
                  <DialogHeader>
                    <DialogTitle>Añadir Nueva Actividad</DialogTitle>
                  </DialogHeader>
                  <div className="py-4 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="activity-title">Título</Label>
                      <Input id="activity-title" name="activity-title" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="activity-description">Descripción</Label>
                      <Textarea id="activity-description" name="activity-description" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="activity-priority">Prioridad</Label>
                        <Select name="activity-priority" required defaultValue="Media">
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Baja">{t('priority.low')}</SelectItem>
                            <SelectItem value="Media">{t('priority.medium')}</SelectItem>
                            <SelectItem value="Alta">{t('priority.high')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="activity-dueDate">Fecha de Vencimiento</Label>
                        <Input id="activity-dueDate" name="activity-dueDate" type="date" required />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      type="button" 
                      variant="secondary" 
                      onClick={() => setIsAddActivityOpen(false)}
                    >
                      {t('cancel')}
                    </Button>
                    <Button type="submit">{t('save')}</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
        </CardHeader>
        <CardContent className="space-y-4">
            {Array.isArray(activities) && activities.map(activity => (
                 <div key={`activity-${activity.id}-${activity.title}`} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-4">
                        <Checkbox 
                            id={`activity-${activity.id}`} 
                            checked={activity.status.includes('Completado')}
                            onCheckedChange={(checked) => handleActivityCheck(activity.id, Boolean(checked))}
                            disabled={isReader}
                        />
                        <div>
                            <p className="font-semibold">{activity.title}</p>
                            <p className="text-sm text-muted-foreground">{activity.description}</p>
                            {activity.completedBy && activity.status.includes('Completado') && (
                                <p className="text-xs text-muted-foreground italic">{t('documentDetails.activities.completedBy')}: {activity.completedBy}</p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        {getPriorityBadge(activity.priority)}
                        <div className="text-right">
                            <p className="font-medium text-sm">{activity.dueDate}</p>
                            <div className="flex items-center gap-1 justify-end">
                                {activity.status.map((s, i) => <span key={`${activity.id}-status-${s}-${i}`}>{getActivityStatusBadge(s)}</span>)}
                            </div>
                        </div>
                         <Dialog open={editingActivity?.id === activity.id} onOpenChange={(isOpen) => {
                            if (!isOpen) {
                              setEditingActivity(null);
                            }
                          }}>
                            <DialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7" 
                                disabled={isReader} 
                                onClick={() => setEditingActivity(activity)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <form onSubmit={handleSaveActivity}>
                                <DialogHeader>
                                  <DialogTitle>Editar Actividad</DialogTitle>
                                </DialogHeader>
                                <div className="py-4 space-y-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="activity-title-edit">Título</Label>
                                    <Input id="activity-title-edit" name="activity-title-edit" required defaultValue={editingActivity?.title} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label htmlFor="activity-description-edit">Descripción</Label>
                                    <Textarea id="activity-description-edit" name="activity-description-edit" defaultValue={editingActivity?.description} />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <Label htmlFor="activity-priority-edit">Prioridad</Label>
                                      <Select name="activity-priority-edit" required defaultValue={editingActivity?.priority}>
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="Baja">{t('priority.low')}</SelectItem>
                                          <SelectItem value="Media">{t('priority.medium')}</SelectItem>
                                          <SelectItem value="Alta">{t('priority.high')}</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div className="space-y-2">
                                      <Label htmlFor="activity-dueDate-edit">Fecha de Vencimiento</Label>
                                      <Input id="activity-dueDate-edit" name="activity-dueDate-edit" type="date" required defaultValue={editingActivity?.dueDate} />
                                    </div>
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button 
                                    type="button" 
                                    variant="secondary" 
                                    onClick={() => setEditingActivity(null)}
                                  >
                                    {t('cancel')}
                                  </Button>
                                  <Button type="submit">{t('save')}</Button>
                                </DialogFooter>
                              </form>
                            </DialogContent>
                         </Dialog>
                    </div>
                 </div>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
                <Send className="h-6 w-6 text-muted-foreground" />
                <CardTitle>{t('documentDetails.responses.title')} ({Array.isArray(contestaciones) ? contestaciones.length : 0})</CardTitle>
            </div>
            <Dialog open={isAddContestacionOpen} onOpenChange={setIsAddContestacionOpen}>
              <DialogTrigger asChild>
                <Button 
                  variant="outline" 
                  className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
                  disabled={isReader}
                >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    {t('documentDetails.responses.addResponse')}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl">
                 <form onSubmit={handleSaveNewContestacion}>
                    <DialogHeader>
                    <DialogTitle>{t('documentDetails.responses.dialog.title')}</DialogTitle>
                    <DialogDescription>
                        {t('documentDetails.responses.dialog.description')}
                    </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="fecha-contestacion">{t('documentDetails.responses.dialog.responseDate')}</Label>
                            <Input id="fecha-contestacion" name="fecha-contestacion" type="date" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="autoridad-dest">{t('documentDetails.responses.dialog.recipientAuthority')}</Label>
                            <Select name="autoridad-dest" required>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('documentDetails.responses.dialog.selectAuthority')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="SRI">SRI</SelectItem>
                                    <SelectItem value="Municipio">{t('documentDetails.responses.dialog.municipality')}</SelectItem>
                                    <SelectItem value="Ministerio">{t('documentDetails.responses.dialog.ministry')}</SelectItem>
                                    <SelectItem value="Otro">{t('other')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="space-y-2">
                            <Label htmlFor="medio-contacto">{t('documentDetails.responses.dialog.contactMethod')}</Label>
                            <Select name="medio-contacto" required>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('documentDetails.responses.dialog.selectMethod')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Ventanilla Física">{t('documentDetails.responses.dialog.physicalWindow')}</SelectItem>
                                    <SelectItem value="Ventanilla Virtual">{t('documentDetails.responses.dialog.virtualWindow')}</SelectItem>
                                    <SelectItem value="email">{t('email')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    <div className="space-y-2">
                        <Label htmlFor="notas">{t('documentDetails.responses.dialog.notes')}</Label>
                        <Textarea id="notas" name="notas" placeholder={t('documentDetails.responses.dialog.notesPlaceholder')} />
                    </div>
                    <div className="space-y-2">
                        <Label>{t('documentDetails.responses.dialog.attachment')}</Label>
                        {newContestacionFile ? (
                           <div className="flex items-center justify-between rounded-md border p-2">
                                <div className="flex items-center gap-2">
                                    <FileIcon className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-sm font-medium">{newContestacionFile.name}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setNewContestacionFile(null)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                           </div>
                        ) : (
                            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                <UploadCloud className="h-4 w-4 mr-2" />
                                Seleccionar archivo
                            </Button>
                        )}
                        <Input 
                            ref={fileInputRef}
                            id="file-upload-contestacion" 
                            type="file" 
                            className="hidden" 
                            onChange={(e) => e.target.files && setNewContestacionFile(e.target.files[0])} 
                        />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">{t('documentDetails.enteredBy')}: <span className="font-medium text-foreground">{user?.name}</span></p>
                    </div>
                    </div>
                    <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="secondary">{t('cancel')}</Button>
                    </DialogClose>
                    <Button type="submit">{t('documentDetails.responses.dialog.saveResponse')}</Button>
                    </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
        </CardHeader>
        <CardContent className="space-y-4">
           {!Array.isArray(contestaciones) || contestaciones.length === 0 ? (
               <div className="text-center py-12">
                <Send className="h-12 w-12 mx-auto text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">{t('documentDetails.responses.noResponses')}</p>
                <p className="text-sm text-muted-foreground">{t('documentDetails.responses.noResponsesHint')}</p>
               </div>
           ) : (
             Array.isArray(contestaciones) && contestaciones.map((item, index) => (
                <div key={`contestacion-${item.id}-${item.fecha}`} className="border-l-2 border-green-500 pl-4">
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <p className="text-sm font-semibold flex items-center gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground" />{t('documentDetails.responses.responseDate')}</p>
                            <p className="text-sm">{item.fecha}</p>
                        </div>
                         <div>
                            <p className="text-sm font-semibold flex items-center gap-2"><Send className="h-4 w-4 text-muted-foreground" />{t('documentDetails.responses.contactMethod')}</p>
                            <div className="text-sm"><Badge variant="secondary">{item.medio}</Badge></div>
                        </div>
                        <div>
                            <p className="text-sm font-semibold flex items-center gap-2"><Paperclip className="h-4 w-4 text-muted-foreground" />{t('documentName')}</p>
                            {item.documento ? (
                                <div className="flex items-center justify-between">
                                    <p className="text-sm truncate text-blue-600 cursor-pointer hover:underline">{item.documento}</p>
                                    <div className="flex gap-1">
                                      <Dialog open={!!editingContestacion && editingContestacion.id === item.id} onOpenChange={(isOpen) => !isOpen && setEditingContestacion(null)}>
                                        <DialogTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={isReader} onClick={() => setEditingContestacion(item)}><Edit className="h-4 w-4" /></Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-2xl">
                                          <form onSubmit={handleSaveContestacion}>
                                            <DialogHeader>
                                              <DialogTitle>Editar Contestación</DialogTitle>
                                            </DialogHeader>
                                            <div className="py-4 space-y-4">
                                              {/* Form fields pre-filled with editingContestacion data */}
                                              <div className="space-y-2">
                                                <Label htmlFor="fecha-contestacion-edit">{t('documentDetails.responses.dialog.responseDate')}</Label>
                                                <Input id="fecha-contestacion-edit" name="fecha-contestacion-edit" type="date" defaultValue={editingContestacion?.fecha} />
                                              </div>
                                              <div className="space-y-2">
                                                <Label htmlFor="autoridad-dest-edit">{t('documentDetails.responses.dialog.recipientAuthority')}</Label>
                                                <Select name="autoridad-dest-edit" defaultValue={editingContestacion?.autoridad}>
                                                  <SelectTrigger>
                                                    <SelectValue />
                                                  </SelectTrigger>
                                                  <SelectContent>
                                                    <SelectItem value="SRI">SRI</SelectItem>
                                                    <SelectItem value="Municipio">{t('documentDetails.responses.dialog.municipality')}</SelectItem>
                                                    <SelectItem value="Ministerio">{t('documentDetails.responses.dialog.ministry')}</SelectItem>
                                                    <SelectItem value="Otro">{t('other')}</SelectItem>
                                                  </SelectContent>
                                                </Select>
                                              </div>
                                              <div className="space-y-2">
                                                <Label htmlFor="medio-contacto-edit">{t('documentDetails.responses.dialog.contactMethod')}</Label>
                                                <Select name="medio-contacto-edit" defaultValue={editingContestacion?.medio}>
                                                  <SelectTrigger>
                                                    <SelectValue />
                                                  </SelectTrigger>
                                                  <SelectContent>
                                                    <SelectItem value="Ventanilla Física">{t('documentDetails.responses.dialog.physicalWindow')}</SelectItem>
                                                    <SelectItem value="Ventanilla Virtual">{t('documentDetails.responses.dialog.virtualWindow')}</SelectItem>
                                                    <SelectItem value="email">{t('email')}</SelectItem>
                                                  </SelectContent>
                                                </Select>
                                              </div>
                                              <div className="space-y-2">
                                                <Label htmlFor="notas-edit">{t('documentDetails.responses.dialog.notes')}</Label>
                                                <Textarea id="notas-edit" name="notas-edit" defaultValue={editingContestacion?.notas} />
                                              </div>
                                            </div>
                                            <DialogFooter>
                                              <DialogClose asChild><Button type="button" variant="secondary" onClick={() => setEditingContestacion(null)}>{t('cancel')}</Button></DialogClose>
                                              <Button type="submit">{t('save')}</Button>
                                            </DialogFooter>
                                          </form>
                                        </DialogContent>
                                      </Dialog>

                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" disabled={isReader}><Trash2 className="h-4 w-4" /></Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                          <AlertDialogHeader>
                                            <AlertDialogTitle>¿Eliminar Contestación?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              Esta acción es permanente y no se puede deshacer.
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteContestacion(item.id)}>{t('delete')}</AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                    </div>
                                </div>
                            ) : <p className="text-sm text-muted-foreground">{t('documentDetails.responses.noAttachment')}</p>}
                        </div>
                   </div>
                   <div className="mt-2">
                        <p className="text-sm"><span className="font-semibold">{t('documentDetails.responses.recipientAuthority')}:</span> {item.autoridad}</p>
                        <p className="text-sm"><span className="font-semibold">{t('documentDetails.responses.notes')}:</span> {item.notas}</p>
                   </div>
                   <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                      <User className="h-3 w-3" />
                      <span>{t('documentDetails.responses.registeredBy')} {item.registradoPor} {t('on')} {item.registradoEl}</span>
                   </div>
                   {index < contestaciones.length - 1 && <Separator className="my-4" />}
                </div>
             ))
           )}
        </CardContent>
      </Card>

    </div>
  );
}
