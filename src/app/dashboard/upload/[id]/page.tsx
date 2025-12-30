'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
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
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/contexts/language-context';
import { File, Upload, FileEdit, Loader2 } from 'lucide-react';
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
import { format, addBusinessDays, addDays, parseISO } from 'date-fns';
import { useAuth } from '@/contexts/secure-auth-context';
import { useDocuments } from '@/contexts/secure-document-context';
import { useRouter, useParams, notFound } from 'next/navigation';
import { type Document } from '@/lib/data';

const formSchema = (t: (key: string) => string) => z.object({
  authorityType: z.string().min(1, t('uploadPage.validations.authorityTypeRequired')),
  authorityName: z.string().optional(),
  company: z.string().min(1, t('uploadPage.validations.companyRequired')),
  notificationDate: z.date({
    required_error: t('uploadPage.validations.notificationDateRequired'),
  }),
  deadlineDays: z.string().optional(),
  dayType: z.string().optional(),
  dueDate: z.date().optional(),
  trackingId: z.string().min(1, t('uploadPage.validations.trackingIdRequired')),
  documentTitle: z.string().min(1, t('uploadPage.validations.documentTitleRequired')),
  relatedDocument: z.string().optional(),
  summary: z.string().optional(),
  description: z.string().optional(),
});

export default function EditDocumentPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const { documents, updateDocument, refreshDocuments, isLoading } = useDocuments();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const isReader = user?.role === 'Lector';

  const documentId = params ? (Array.isArray(params.id) ? params.id[0] : params.id) : undefined;
  const document = documentId ? documents.find(doc => doc.id === documentId) : undefined;
  
  // Redirect Reader role to document view page
  useEffect(() => {
    if (isReader && documentId) {
      toast({
        variant: 'destructive',
        title: t('uploadPage.errors.accessDenied') || 'Access Denied',
        description: t('uploadPage.errors.readerCannotEdit') || 'Reader role cannot edit documents.',
      });
      router.push(`/dashboard/documents/${documentId}`);
    }
  }, [isReader, documentId, router, toast, t]);
  
  // Refresh documents when page loads to ensure we have latest data
  useEffect(() => {
    console.log('🔄 Refreshing documents on page load...');
    refreshDocuments().then(() => {
      setIsInitialized(true);
    });
  }, [documentId, refreshDocuments]);
  
  const form = useForm<z.infer<ReturnType<typeof formSchema>>>({
    resolver: zodResolver(formSchema(t)),
    defaultValues: {},
  });
  
  useEffect(() => {
    if (document && isInitialized) {
      console.log('📝 ========== FORM RESET START ==========');
      console.log('📝 Document data:', {
        id: document.id,
        name: document.name,
        authority: document.authority,
        authorityName: document.authorityName,
        company: document.company,
        trackingId: document.trackingId,
        deadlineDays: document.deadlineDays,
        dueDate: document.dueDate,
        dayType: document.dayType,
        uploadedAt: document.uploadedAt
      });
      
      const formValues = {
        authorityType: document.authority || '',
        authorityName: document.authorityName || '',
        company: document.company || '',
        notificationDate: document.uploadedAt ? parseISO(document.uploadedAt) : new Date(),
        deadlineDays: document.deadlineDays ? String(document.deadlineDays) : '',
        dayType: document.dayType || 'businessDays',
        dueDate: document.dueDate ? parseISO(document.dueDate) : undefined,
        trackingId: document.trackingId || '',
        documentTitle: document.name || '',
        relatedDocument: document.relatedDocument || '',
        summary: document.summary || '',
        description: document.description || '',
      };
      
      console.log('📝 Form values to set:', formValues);
      form.reset(formValues);
      
      // Verify the form state after reset
      setTimeout(() => {
        console.log('📝 Form state after reset:', {
          authorityType: form.getValues('authorityType'),
          authorityName: form.getValues('authorityName'),
          company: form.getValues('company'),
          deadlineDays: form.getValues('deadlineDays'),
          documentTitle: form.getValues('documentTitle')
        });
        console.log('📝 ========== FORM RESET END ==========');
      }, 100);
    }
  }, [document?.id, document?.authority, document?.company, document?.name, isInitialized]);

  // Show loading state while fetching
  if (isLoading || !isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('common.loading')}...</p>
        </div>
      </div>
    );
  }

  // Show 404 only after loading is complete and document still not found
  if (!document) {
    return notFound();
  }

  function onSubmit(values: z.infer<ReturnType<typeof formSchema>>) {
    if (!document) return; // Type guard
    
    console.log('📝 ========== FORM SUBMISSION START ==========');
    console.log('📝 Form values received:', JSON.stringify(values, null, 2));
    console.log('📝 Current document state:', JSON.stringify({
      id: document.id,
      name: document.name,
      trackingId: document.trackingId,
      authority: document.authority,
      authorityName: document.authorityName,
      deadlineDays: document.deadlineDays,
      dayType: document.dayType,
      company: document.company,
      relatedDocument: document.relatedDocument
    }, null, 2));
    
    setIsProcessing(true);
    
    try {
      const deadlineDays = values.deadlineDays ? parseInt(values.deadlineDays, 10) : 0;
      let dueDate: Date;

      const notificationDate = values.notificationDate || parseISO(document.uploadedAt);

      // Use the directly provided due date if available, otherwise calculate it
      if (values.dueDate) {
          // User has explicitly set a due date, use it
          dueDate = values.dueDate;
      } else if (values.deadlineDays && deadlineDays > 0) {
          // Calculate due date from notification date + deadline days
          if (values.dayType === 'businessDays') {
              dueDate = addBusinessDays(notificationDate, deadlineDays);
          } else {
              dueDate = addDays(notificationDate, deadlineDays);
          }
      } else {
          // Keep the existing due date
          dueDate = parseISO(document.dueDate);
      }

      const updatedDoc: Partial<Document> = {
          name: values.documentTitle,
          trackingId: values.trackingId,
          company: values.company as Document['company'],
          authority: values.authorityType as Document['authority'],
          authorityName: values.authorityName || document.authorityName || '',
          deadlineDays: deadlineDays > 0 ? deadlineDays : (document.deadlineDays || 0),
          dayType: values.dayType as Document['dayType'] || document.dayType || 'businessDays',
          relatedDocument: values.relatedDocument || document.relatedDocument || '',
          uploadedAt: format(notificationDate, 'yyyy-MM-dd'),
          dueDate: format(dueDate, 'yyyy-MM-dd'),
          summary: values.summary || document.summary || '',
          description: values.description || document.description || '',
      };

      console.log('💾 Prepared update payload:', JSON.stringify(updatedDoc, null, 2));
      console.log('📝 ========== FORM SUBMISSION END ==========');

      console.log('💾 Updating document with:', updatedDoc);

      updateDocument(document.id, updatedDoc)
        .then(() => {
          console.log('✅ Document updated successfully');
          toast({
            title: "Documento Actualizado",
            description: `El documento "${values.documentTitle}" ha sido guardado exitosamente.`,
          });
          // Stay on the same page instead of redirecting
          // This will trigger a refresh and the form will repopulate
          refreshDocuments();
        })
        .catch((error) => {
          console.error('❌ Update error:', error);
          toast({
            title: "Error",
            description: `No se pudo actualizar el documento: ${error.message}`,
            variant: "destructive",
          });
        })
        .finally(() => {
          setIsProcessing(false);
        });
    } catch (error) {
      console.error('Form error:', error);
      toast({
        title: "Error",
        description: `Error al procesar el formulario: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
            <FileEdit className="h-8 w-8" />
            <div>
                <h1 className="text-2xl font-bold tracking-tight">{document.name}</h1>
            </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <Form {...form}>
            <form key={document.id} onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex items-center p-3 rounded-md bg-muted">
                    <File className="w-5 h-5 mr-3 text-primary" />
                    <span className="font-medium text-sm">{document.fileName}</span>
                </div>
                
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                        <Label>{t('uploadPage.form.authorityType')} *</Label>
                        <Controller
                            control={form.control}
                            name="authorityType"
                            render={({ field }) => {
                              console.log('🔍 Authority field value:', field.value);
                              return (
                                <Select 
                                  key={`authority-${field.value}`}
                                  onValueChange={field.onChange}
                                  value={field.value}
                                  disabled={isProcessing}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecciona el tipo" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="SRI">SRI</SelectItem>
                                        <SelectItem value="Municipio">Municipio</SelectItem>
                                        <SelectItem value="Ministerio">Ministerio</SelectItem>
                                        <SelectItem value="Otro">Otro</SelectItem>
                                    </SelectContent>
                                </Select>
                              );
                            }}
                        />
                        {form.formState.errors.authorityType && (
                            <p className="text-sm text-red-500">{form.formState.errors.authorityType.message}</p>
                        )}
                    </div>
                    <FormField
                        control={form.control}
                        name="authorityName"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.authorityName')}</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.authorityNamePlaceholder')} {...field} value={field.value || ''} disabled={isProcessing} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                </div>
                                
                <div className="space-y-2">
                    <Label>{t('uploadPage.form.company')} *</Label>
                    <Controller
                        control={form.control}
                        name="company"
                        render={({ field }) => {
                          console.log('🔍 Company field value:', field.value);
                          return (
                            <Select 
                              key={`company-${field.value}`}
                              onValueChange={field.onChange}
                              value={field.value}
                              disabled={isProcessing}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecciona la compañía" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ECSA">ECSA</SelectItem>
                                    <SelectItem value="EXSA">EXSA</SelectItem>
                                    <SelectItem value="HCSA">HCSA</SelectItem>
                                    <SelectItem value="PCSA">PCSA</SelectItem>
                                    <SelectItem value="MMSA">MMSA</SelectItem>
                                    <SelectItem value="Otra">Otra</SelectItem>
                                </SelectContent>
                            </Select>
                          );
                        }}
                    />
                    {form.formState.errors.company && (
                        <p className="text-sm text-red-500">{form.formState.errors.company.message}</p>
                    )}
                </div>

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
                            <FormLabel>{t('uploadPage.form.deadlineDays')}</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.deadlineDaysPlaceholder')} {...field} value={field.value || ''} disabled={isProcessing} />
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
                              <Select onValueChange={field.onChange} value={field.value} defaultValue="businessDays" disabled={isProcessing}>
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
                    <FormField
                        control={form.control}
                        name="dueDate"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                              <FormLabel>Fecha de Vencimiento</FormLabel>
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
                                        <span>Seleccionar fecha</span>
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
                                    disabled={isProcessing}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                              <FormMessage />
                            </FormItem>
                          )}
                    />
                </div>

                {/* Info about due date calculation */}
                <div className="p-4 rounded-lg border bg-muted/50">
                  <p className="text-xs text-muted-foreground">
                    💡 <strong>Nota:</strong> Puedes establecer la fecha de vencimiento manualmente usando el campo de arriba, o dejarla vacía para que se calcule automáticamente desde la fecha de notificación + días de plazo.
                  </p>
                </div>

                 <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="trackingId"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('uploadPage.form.trackingId')} *</FormLabel>
                            <FormControl>
                            <Input placeholder={t('uploadPage.form.trackingIdPlaceholder')} {...field} value={field.value || ''} disabled={isProcessing} />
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
                            <Input placeholder={t('uploadPage.form.documentTitlePlaceholder')} {...field} value={field.value || ''} disabled={isProcessing} />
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
                      // Get documents from last 30 days, sorted by most recent, excluding the current one
                      const thirtyDaysAgo = new Date();
                      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                      
                      const recentDocs = documents
                        .filter(doc => {
                          if (doc.id === document.id) return false;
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
                                list="documents-list"
                              />
                              <datalist id="documents-list">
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
                            value={field.value || ''}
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
                            value={field.value || ''}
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

                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isProcessing}>
                        <span style={{ display: isProcessing ? 'inline' : 'none' }}>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        </span>
                        <span style={{ display: !isProcessing ? 'inline' : 'none' }}>
                            <Upload className="mr-2 h-4 w-4" />
                        </span>
                        {t('save')}
                    </Button>
                </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
