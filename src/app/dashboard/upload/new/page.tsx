'use client';

import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/contexts/language-context';
import { UploadCloud, File, Upload, FileUp, Loader2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, addBusinessDays, addDays } from 'date-fns';
import { extractDocumentMetadata } from '@/ai/flows/extract-document-metadata';
import { translateText } from '@/ai/flows/translate-text';
import { useAuth } from '@/contexts/secure-auth-context';
import { useDocuments } from '@/contexts/secure-document-context';
import { useRouter } from 'next/navigation';
import { type Document } from '@/lib/data';

const formSchema = (t: (key: string) => string) => z.object({
  authorityType: z.string().min(1, t('uploadPage.validations.authorityTypeRequired')),
  authorityName: z.string().optional(),
  documentType: z.string().optional(),
  company: z.string().min(1, t('uploadPage.validations.companyRequired')),
  notificationDate: z.date({
    required_error: t('uploadPage.validations.notificationDateRequired'),
  }),
  deadlineDays: z.string().min(1, t('uploadPage.validations.deadlineDaysRequired')),
  dayType: z.string().optional(),
  trackingId: z.string().min(1, t('uploadPage.validations.trackingIdRequired')),
  documentTitle: z.string().min(1, t('uploadPage.validations.documentTitleRequired')),
  relatedDocument: z.string().optional(),
  summary: z.string().optional(),
  description: z.string().optional(),
});

export default function UploadPage() {
  const { t } = useLanguage();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const { addDocument, refreshDocuments, documents } = useDocuments();
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [aiProcessingEnabled, setAiProcessingEnabled] = useState(true);
  const [aiExtractedDueDate, setAiExtractedDueDate] = useState<Date | null>(null);
  const mountedRef = useRef(true);

  const isReader = user?.role === 'Lector';

  // Redirect Reader role to dashboard
  useEffect(() => {
    if (isReader) {
      toast({
        variant: 'destructive',
        title: t('uploadPage.errors.accessDenied') || 'Access Denied',
        description: t('uploadPage.errors.readerCannotUpload') || 'Reader role cannot upload documents.',
      });
      router.push('/dashboard/documents');
    }
  }, [isReader, router, toast, t]);

  const form = useForm<z.infer<ReturnType<typeof formSchema>>>({
    resolver: zodResolver(formSchema(t)),
    defaultValues: {
      authorityType: '',
      authorityName: '',
      documentType: '',
      company: '',
      notificationDate: undefined,
      deadlineDays: '',
      dayType: 'businessDays',
      trackingId: '',
      documentTitle: '',
      relatedDocument: '',
      summary: '',
      description: '',
    },
  });

  // Cleanup on unmount to prevent state updates after component unmount
  useEffect(() => {
    mountedRef.current = true; // Ensure it's set to true on mount/remount
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const isFileSupported = (file: File): boolean => {
    const supportedTypes = [
      'application/pdf',
      'image/png', 
      'image/jpeg', 
      'image/gif', 
      'image/webp',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/msword', // .doc
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'application/zip'
    ];
    return supportedTypes.includes(file.type);
  };

  const isAISupportedFile = (file: File): boolean => {
    const aiSupportedTypes = [
      'application/pdf',
      'image/png', 
      'image/jpeg', 
      'image/gif', 
      'image/webp'
    ];
    return aiSupportedTypes.includes(file.type);
  };

  const handleFileChange = async (files: FileList | null) => {
    console.log('🔥 handleFileChange CALLED!', files);
    console.log('🔍 Current component file state at start:', file?.name || 'null');
    
    if (!files || files.length === 0) {
      console.log('❌ No files provided');
      return;
    }
    
    if (files && files[0]) {
      const selectedFile = files[0];
      console.log('✅ File selected:', selectedFile.name, selectedFile.type);
      
      // Check file type support first
      const fileTypeSupported = isFileSupported(selectedFile);
      console.log('🔍 File type supported:', fileTypeSupported);
      
      if (!fileTypeSupported) {
        console.log('❌ File type not supported:', selectedFile.type);
        if (mountedRef.current) {
          toast({
            variant: "destructive",
            title: "Tipo de archivo no compatible",
            description: "Por favor selecciona un archivo PDF, imagen (PNG, JPEG, GIF, WebP), documento de Word (.doc, .docx), Excel (.xls, .xlsx) o ZIP.",
          });
        }
        return;
      }
      
      console.log('🔍 File size check:', selectedFile.size, 'bytes');
      // No file size limit - removed size validation
      
      console.log('🔍 Mounted check:', mountedRef.current);
      if (mountedRef.current) {
        console.log('🚀 Setting file state:', selectedFile.name);
        console.log('🔍 Current file state before set:', file?.name || 'null');
        setFile(selectedFile);
        console.log('✅ File state set successfully');
        
        // Force a re-render check after state update
        setTimeout(() => {
          console.log('🔍 File state after set (delayed check):', file?.name || 'null');
        }, 100);
        
        // Set basic filename as document title immediately
        form.setValue('documentTitle', selectedFile.name);
        
        // Set some default values to make manual completion easier
        if (!form.getValues('authorityType')) {
          form.setValue('authorityType', 'otro');
        }
        if (!form.getValues('company')) {
          form.setValue('company', 'Otra');
        }
        if (!form.getValues('deadlineDays')) {
          form.setValue('deadlineDays', '30');
        }
        if (!form.getValues('trackingId')) {
          form.setValue('trackingId', `DOC-${Date.now()}`);
        }
        if (!form.getValues('notificationDate')) {
          form.setValue('notificationDate', new Date());
        }
        
        // Check if file supports AI processing
        const canUseAI = isAISupportedFile(selectedFile);
        if (!canUseAI && aiProcessingEnabled) {
          toast({
            variant: "default",
            title: "Análisis IA no disponible",
            description: "El análisis automático con IA solo está disponible para archivos PDF e imágenes. Se han establecido valores por defecto que puedes modificar.",
          });
        }
        
        // Only process with AI if enabled and file is supported
        if (aiProcessingEnabled && canUseAI) {
          setIsProcessing(true);
          
          try {
            const documentDataUri = await fileToDataUri(selectedFile);
            console.log('📄 Document data URI length:', documentDataUri.length);
            console.log('📄 Document data URI prefix:', documentDataUri.substring(0, 100));
            console.log('📄 File size:', selectedFile.size, 'bytes');
            console.log('📄 File type:', selectedFile.type);
            
            // Check if file appears to be a valid PDF
            if (selectedFile.type === 'application/pdf' && selectedFile.size < 1000) {
              console.warn('⚠️ PDF file is very small (< 1KB), might be empty or corrupted');
            }
            
            const metadata = await extractDocumentMetadata({ 
              documentDataUri, 
              fileName: selectedFile.name 
            });

            const authorityLower = metadata.authority.toLowerCase();
            
            let authorityType = 'otro';
            if (authorityLower.includes('sri')) authorityType = 'sri';
            else if (authorityLower.includes('municipio')) authorityType = 'municipio';
            else if (authorityLower.includes('ministerio')) authorityType = 'ministerio';

            form.setValue('authorityType', authorityType);
            form.setValue('authorityName', metadata.authority);
            form.setValue('documentType', metadata.documentType);
            form.setValue('trackingId', metadata.trackingId || '');
            form.setValue('summary', metadata.contentSummary);
            form.setValue('company', metadata.company);
            
            const documentTitle = `${metadata.documentType || ''} - ${metadata.trackingId || ''}`.trim();
            form.setValue('documentTitle', documentTitle);

            // Translate summary to Chinese for the description field
            if (metadata.contentSummary) {
              const translationResult = await translateText({ text: metadata.contentSummary, targetLanguage: 'Simplified Chinese' });
              form.setValue('description', translationResult.translatedText);
            }

            if (metadata.possibleDueDates.length > 0) {
              const firstDate = new Date(metadata.possibleDueDates[0]);
              if (!isNaN(firstDate.getTime())) {
                setAiExtractedDueDate(firstDate);
                form.setValue('notificationDate', firstDate);
              }
            }
            
            // Only update UI if component is still mounted
            if (mountedRef.current) {
              toast({
                  title: t('analysisComplete'),
                  description: t('uploadPage.toasts.analysisCompleteDescription'),
                });
            }
          } catch (error) {
            console.error("Error extracting metadata:", error);
            
            // Provide fallback values when AI processing fails
            console.log('🔄 AI processing failed, using fallback values');
            
            // Set basic fallback values to allow manual completion
            form.setValue('documentType', 'Documento fiscal');
            form.setValue('authorityType', 'Otro');
            form.setValue('company', 'Otra');
            form.setValue('summary', `Documento "${selectedFile.name}" cargado. AI processing failed - requiere revisión manual.`);
            
            // Only show warning toast if component is still mounted
            if (mountedRef.current) {
              toast({
                variant: "default",
                title: "Procesamiento manual requerido",
                description: "No se pudo procesar automáticamente. Por favor, completa el formulario manualmente.",
              });
            }
          } finally {
            // Only update processing state if component is still mounted
            if (mountedRef.current) {
              setIsProcessing(false);
            }
          }
        }
      }
    }
  };

  async function onSubmit(values: z.infer<ReturnType<typeof formSchema>>) {
  console.log('=== FORM SUBMISSION DEBUG ===');
  console.log('onSubmit called with values:', values);
  console.log('Current file:', file);
  
  if (!file) {
    console.error('No file selected during submission');
    toast({
      variant: "destructive",
      title: "No file selected",
      description: "Please select a file to upload.",
    });
    return;
  }
  
  console.log('File validation passed, proceeding with submission');
  
  // Set processing state and initial progress
  setIsProcessing(true);
  setUploadProgress('Preparando documento...');

  const deadlineDays = values.deadlineDays ? parseInt(values.deadlineDays, 10) : 0;
  let dueDate: Date;

  const documentStatus = deadlineDays === 0 ? 'Completado' : 'Inicializado';

  // Validate notificationDate
  if (!values.notificationDate || isNaN(new Date(values.notificationDate).getTime())) {
    toast({
      variant: "destructive",
      title: "Fecha de notificación inválida",
      description: "Por favor selecciona una fecha de notificación válida.",
    });
    return;
  }

  if (values.dayType === 'businessDays') {
    dueDate = addBusinessDays(values.notificationDate, deadlineDays);
  } else {
    dueDate = addDays(values.notificationDate, deadlineDays);
  }

  if (!dueDate || isNaN(dueDate.getTime())) {
    toast({
      variant: "destructive",
      title: "Fecha de vencimiento inválida",
      description: "No se pudo calcular la fecha de vencimiento. Verifica los datos ingresados.",
    });
    return;
  }

  // Create FormData for file upload
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', values.documentTitle);
  formData.append('fileName', file.name);
  formData.append('trackingId', values.trackingId);
  formData.append('company', values.company);
  formData.append('authority', values.authorityType);
  formData.append('authorityName', values.authorityName || '');
  formData.append('deadlineDays', deadlineDays.toString());
  formData.append('dayType', values.dayType || 'businessDays');
  formData.append('relatedDocument', values.relatedDocument || '');
  formData.append('uploadedAt', format(values.notificationDate, 'yyyy-MM-dd'));
  if (aiExtractedDueDate) {
    formData.append('extractedDueDate', format(aiExtractedDueDate, 'yyyy-MM-dd'));
  }
  formData.append('dueDate', format(dueDate, 'yyyy-MM-dd'));
  formData.append('status', documentStatus);
  formData.append('summary', values.summary || '');
  formData.append('description', values.description || '');
  
  console.log('Uploading document:', {
    name: values.documentTitle,
    fileName: file.name,
    trackingId: values.trackingId,
    authorityName: values.authorityName,
    deadlineDays: deadlineDays,
    dayType: values.dayType,
    size: file.size
  });
  
  try {
    // Upload to new file-based endpoint with authentication
    setUploadProgress('Subiendo archivo al servidor...');
    
    const response = await fetch('/api/documents/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
      // Don't set Content-Type header - browser will set it with boundary for FormData
    });

    setUploadProgress('Procesando documento...');
    const result = await response.json();

    if (response.status === 409) {
      // Duplicate document detected
      setIsProcessing(false);
      setUploadProgress('');
      toast({
        variant: "destructive",
        title: "Documento duplicado",
        description: result.message || "Este documento ya fue cargado previamente.",
      });
      return;
    }

    if (response.status === 401) {
      // Authentication error
      setIsProcessing(false);
      setUploadProgress('');
      toast({
        variant: "destructive",
        title: "Error de autenticación",
        description: "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
      });
      router.push('/login');
      return;
    }

    if (!response.ok) {
      throw new Error(result.error || 'Upload failed');
    }

    console.log('Document uploaded successfully:', result);
    setUploadProgress('¡Documento guardado exitosamente!');
    
    // Refresh the documents list to show the new document
    await refreshDocuments();
    
    // Only update state and navigate if component is still mounted
    if (mountedRef.current) {
      // Reset form state immediately to prevent state conflicts
      setFile(null);
      form.reset();
      
      // Show success toast
      toast({
        title: t('uploadPage.toasts.documentProcessedTitle'),
        description: `${t('uploadPage.toasts.documentProcessedDescription')} "${values.documentTitle}".`,
      });
      
      // Navigate to documents page - data is already refreshed
      router.push('/dashboard/documents');
    }
    
  } catch (error) {
    console.error('Error uploading document:', error);
    setIsProcessing(false);
    setUploadProgress('');
    toast({
      variant: "destructive",
      title: "Error guardando documento",
      description: error instanceof Error ? error.message : "Failed to save the document. Please try again.",
    });
    return;
  }
  }

  // Debug component re-renders
  console.log('🔄 Upload component rendering, file state:', file?.name || 'null');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
            <FileUp className="h-8 w-8" />
            <div>
                <h1 className="text-2xl font-bold tracking-tight">{t('uploadPage.title')}</h1>
            </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {(console.log('🔍 UI render check - file state:', file?.name || 'null', '- showing upload area:', !file), !file) ? (
                    <div
                        className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                            e.preventDefault();
                            handleFileChange(e.dataTransfer.files);
                        }}
                        onClick={() => {
                            console.log('Upload area clicked');
                            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
                            console.log('File input element:', fileInput);
                            fileInput?.click();
                        }}
                        >
                        <UploadCloud className="w-8 h-8 mb-3 text-muted-foreground" />
                        <p className="mb-2 text-sm text-center">
                            <span className="font-semibold">{t('uploadSubtitle')}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">{t('fileTypes')}</p>
                        <input 
                            id="file-upload" 
                            type="file" 
                            className="hidden" 
                            onChange={(e) => {
                                console.log('File input changed:', e.target.files);
                                handleFileChange(e.target.files);
                            }} 
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.zip" 
                        />
                    </div>
                ) : (
                    <div className="space-y-3">
                      <div className="flex items-center p-3 rounded-md bg-muted">
                          <File className="w-5 h-5 mr-3 text-primary" />
                          <div className="flex-1">
                            <div className="font-medium text-sm">{file.name}</div>
                            {isProcessing && (
                              <div className="flex items-center text-xs text-muted-foreground mt-1">
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Analizando documento con IA...
                              </div>
                            )}
                            {!isProcessing && aiProcessingEnabled && isAISupportedFile(file) && (
                              <div className="text-xs text-green-600 mt-1">
                                ✓ Documento analizado automáticamente
                              </div>
                            )}
                            {!aiProcessingEnabled && (
                              <div className="text-xs text-amber-600 mt-1">
                                ⚠ Completar formulario manualmente
                              </div>
                            )}
                          </div>
                          <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setFile(null); form.reset(); }} disabled={isProcessing}>
                            {t('cancel')}
                          </Button>
                      </div>
                    </div>
                )}
                
                {file && (
                  <div className="flex items-center gap-4 p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        id="ai-processing" 
                        checked={aiProcessingEnabled}
                        onChange={(e) => setAiProcessingEnabled(e.target.checked)}
                        className="rounded"
                      />
                      <label htmlFor="ai-processing" className="text-sm font-medium">
                        Análisis automático con IA
                      </label>
                    </div>
                    {file && !isProcessing && (
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        disabled={!isAISupportedFile(file) || isProcessing}
                        onClick={async () => {
                          if (file && isAISupportedFile(file)) {
                            setIsProcessing(true);
                            try {
                              const documentDataUri = await fileToDataUri(file);
                              const metadata = await extractDocumentMetadata({ 
                                documentDataUri, 
                                fileName: file.name 
                              });
                              
                              // Apply metadata to form
                              const authorityLower = metadata.authority.toLowerCase();
                              let authorityType = 'otro';
                              if (authorityLower.includes('sri')) authorityType = 'sri';
                              else if (authorityLower.includes('municipio')) authorityType = 'municipio';
                              else if (authorityLower.includes('ministerio')) authorityType = 'ministerio';

                              form.setValue('authorityType', authorityType);
                              form.setValue('authorityName', metadata.authority);
                              form.setValue('documentType', metadata.documentType);
                              form.setValue('trackingId', metadata.trackingId || '');
                              form.setValue('summary', metadata.contentSummary);
                              form.setValue('company', metadata.company);
                              
                              const documentTitle = `${metadata.documentType || ''} - ${metadata.trackingId || ''}`.trim();
                              form.setValue('documentTitle', documentTitle);

                              if (metadata.possibleDueDates.length > 0) {
                                const firstDate = new Date(metadata.possibleDueDates[0]);
                                if (!isNaN(firstDate.getTime())) {
                                  form.setValue('notificationDate', firstDate);
                                }
                              }
                              
                              toast({
                                title: 'Análisis completado',
                                description: 'Los metadatos del documento han sido extraídos exitosamente.',
                              });
                            } catch (error) {
                              console.error("Error extracting metadata:", error);
                              toast({
                                variant: "destructive",
                                title: 'Error en el análisis',
                                description: 'No se pudieron extraer los metadatos automáticamente.',
                              });
                            } finally {
                              setIsProcessing(false);
                            }
                          }
                        }}
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Analizando...
                          </>
                        ) : (
                          file && !isAISupportedFile(file) ? 'IA no disponible para este archivo' : 'Analizar con IA'
                        )}
                      </Button>
                    )}
                  </div>
                )}
                
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="authorityType"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.authorityType')} *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={isProcessing}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder={t('uploadPage.form.selectAuthorityType')} />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="SRI">SRI</SelectItem>
                                <SelectItem value="Municipio">Municipio</SelectItem>
                                <SelectItem value="Ministerio">Ministerio</SelectItem>
                                <SelectItem value="Otro">Otro</SelectItem>
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="authorityName"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.authorityName')}</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.authorityNamePlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                </div>
                
                <FormField
                    control={form.control}
                    name="documentType"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('documentType')}</FormLabel>
                        <FormControl>
                        <Input placeholder={t('uploadPage.form.documentTypePlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                
                <FormField
                    control={form.control}
                    name="company"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('uploadPage.form.company')} *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} disabled={isProcessing}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder={t('uploadPage.form.selectCompany')} />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="ECSA">ECSA</SelectItem>
                            <SelectItem value="EXSA">EXSA</SelectItem>
                            <SelectItem value="HCSA">HCSA</SelectItem>
                            <SelectItem value="PCSA">PCSA</SelectItem>
                            <SelectItem value="MMSA">MMSA</SelectItem>
                            <SelectItem value="Otra">Otra</SelectItem>
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                     <FormField
                        control={form.control}
                        name="notificationDate"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                            <FormLabel>{t('uploadPage.form.notificationDate')} *</FormLabel>
                            <Popover>
                                <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full pl-3 text-left font-normal",
                                        !field.value && "text-muted-foreground"
                                    )}
                                    disabled={isProcessing}
                                    >
                                    {field.value ? (
                                        format(field.value, "PPP")
                                    ) : (
                                        <span>mm/dd/yyyy</span>
                                    )}
                                    <CalendarIcon className="w-4 h-4 ml-auto opacity-50" />
                                    </Button>
                                </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) => date > new Date() || isProcessing}
                                    initialFocus
                                />
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                    <FormField
                        control={form.control}
                        name="deadlineDays"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.deadlineDays')} *</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.deadlineDaysPlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="dayType"
                        render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('uploadPage.form.dayType')}</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value} disabled={isProcessing}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder={t('uploadPage.form.selectDayType')} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="businessDays">{t('businessDays')}</SelectItem>
                                  <SelectItem value="calendarDays">{t('calendarDays')}</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                    />
                </div>

                 <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="trackingId"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.trackingId')} *</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.trackingIdPlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="documentTitle"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.documentTitle')} *</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.documentTitlePlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="relatedDocument"
                    render={({ field }) => {
                      // Get documents from last 30 days, sorted by most recent
                      const thirtyDaysAgo = new Date();
                      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                      
                      const recentDocs = documents
                        .filter(doc => {
                          const uploadDate = new Date(doc.uploadedAt);
                          return uploadDate >= thirtyDaysAgo;
                        })
                        .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
                        .slice(0, 30);
                      
                      return (
                        <FormItem className="flex flex-col">
                          <FormLabel>{t('uploadPage.form.relatedDocument')}</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                placeholder={t('uploadPage.form.noRelatedDocument')}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value)}
                                disabled={isProcessing}
                                list="documents-list-new"
                              />
                              <datalist id="documents-list-new">
                                {recentDocs.map((doc) => (
                                  <option key={doc.id} value={`${doc.trackingId || doc.name}`}>
                                    {doc.name} - {doc.company}
                                  </option>
                                ))}
                              </datalist>
                            </div>
                          </FormControl>
                          <p className="text-sm text-muted-foreground">
                            Selecciona de los últimos 30 días o escribe manualmente
                          </p>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                />
                
                 <FormField
                    control={form.control}
                    name="summary"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('summary')}</FormLabel>
                        <FormControl>
                            <Textarea
                            placeholder={t('uploadPage.form.summaryPlaceholder')}
                            className="resize-none"
                            {...field}
                            disabled={isProcessing}
                            />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('uploadPage.form.description')}</FormLabel>
                        <FormControl>
                            <Textarea
                            placeholder={t('uploadPage.form.descriptionPlaceholder')}
                            className="resize-none"
                            {...field}
                            disabled={isProcessing}
                            />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />

                <div>
                    <p className="text-sm text-muted-foreground">{t('documentDetails.enteredBy')}: <span className="font-medium text-foreground">{user?.name}</span></p>
                </div>

                {/* Upload Progress Indicator */}
                {isProcessing && uploadProgress && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <div className="flex items-center gap-3">
                            <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
                            <div className="flex-1">
                                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">{uploadProgress}</p>
                                <div className="mt-2 w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2 overflow-hidden">
                                    <div className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full animate-pulse" style={{ width: '100%' }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isProcessing || !file}>
                        <span style={{ display: isProcessing ? 'inline' : 'none' }}>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        </span>
                        <span style={{ display: !isProcessing ? 'inline' : 'none' }}>
                          <Upload className="mr-2 h-4 w-4" />
                        </span>
                        {isProcessing ? uploadProgress || t('analyzingFile') : t('uploadPage.submitButton')}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
