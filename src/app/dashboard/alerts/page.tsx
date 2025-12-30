'use client';

import { useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  Bell,
  FilePlus2,
  Info,
} from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/language-context';
import { alerts as staticAlerts, type Alert, type Document } from '@/lib/data';
import { useAuth } from '@/contexts/secure-auth-context';
import { useDocuments } from '@/contexts/secure-document-context';
import { differenceInDays, parseISO, isToday } from 'date-fns';
import { formatDate } from '@/lib/date-utils';

export default function AlertsPage() {
  const { t } = useLanguage();
  const { user, isLoading } = useAuth();
  const { documents, refreshDocuments } = useDocuments();

  // Refresh documents when page loads
  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  const getIconForType = (type: Alert['type']) => {
    switch (type) {
      case 'upcoming':
        return <Bell className="h-5 w-5 text-blue-500" />;
      case 'overdue':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'system':
        return <Info className="h-5 w-5 text-gray-500" />;
      case 'new_document':
        return <FilePlus2 className="h-5 w-5 text-green-500" />;
    }
  };

  const AlertCard = ({ title, alertsToShow }: { title: string, alertsToShow: Alert[] }) => (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {alertsToShow.length > 0 ? (
          <div className="space-y-4">
            {alertsToShow.map((alert) => (
              <div key={alert.id} className="flex items-start gap-4 p-4 rounded-lg border">
                <div className="flex-shrink-0">{getIconForType(alert.type)}</div>
                <div className="flex-grow">
                  <p className="font-semibold">{alert.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {alert.description}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(alert.date)}</p>
                </div>
                {alert.documentId && (
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/dashboard/documents/${alert.documentId}`}>{t('view')}</Link>
                  </Button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground mt-4">{t('alertsPage.noAlerts')}</p>
        )}
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return <div>Loading...</div>;
  }
  
  // Generate alerts dynamically from documents context
  const today = new Date();
  const dynamicAlerts: Alert[] = [];

  documents.forEach(doc => {
    const dueDate = parseISO(doc.dueDate);
    const uploadedDate = parseISO(doc.uploadedAt);
    const daysUntilDue = differenceInDays(dueDate, today);

    // New document alerts - show for documents uploaded in last 7 days
    const daysSinceUpload = differenceInDays(today, uploadedDate);
    if (daysSinceUpload >= 0 && daysSinceUpload <= 7) {
      dynamicAlerts.push({
        id: `new-${doc.id}`,
        type: 'new_document',
        title: 'Nuevo Documento Ingresado',
        description: `Se ha ingresado el documento "${doc.name}".`,
        date: doc.uploadedAt,
        documentId: doc.id,
      });
    }

    // Upcoming alerts - include documents expiring within 7 days (including today)
    if (daysUntilDue >= 0 && daysUntilDue <= 7 && doc.status !== 'Completado' && doc.status !== 'Vencido') {
       dynamicAlerts.push({
        id: `upcoming-${doc.id}-${daysUntilDue}`,
        type: 'upcoming',
        title: daysUntilDue === 0 ? `¡Vence HOY!: ${doc.name}` : `Vencimiento próximo: ${doc.name}`,
        description: daysUntilDue === 0 
          ? `El documento "${doc.name}" vence HOY.` 
          : `El documento "${doc.name}" vence en ${daysUntilDue} día(s).`,
        date: today.toISOString().split('T')[0],
        documentId: doc.id,
      });
    }
    
    // Overdue alerts - check both status AND if past due date
    // Don't show overdue alerts for completed documents
    if ((doc.status === 'Vencido' || daysUntilDue < 0) && doc.status !== 'Completado') {
        dynamicAlerts.push({
            id: `overdue-${doc.id}`,
            type: 'overdue',
            title: `Documento vencido: ${doc.name}`,
            description: `El documento "${doc.name}" ha vencido.`,
            date: doc.dueDate,
            documentId: doc.id,
        });
    }
  });

  const upcomingAlerts = dynamicAlerts.filter(a => a.type === 'upcoming');
  const overdueAlerts = dynamicAlerts.filter(a => a.type === 'overdue');
  const newDocumentAlerts = dynamicAlerts.filter(a => a.type === 'new_document');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('alertsTitle')}</h1>
        <p className="text-muted-foreground">{t('alertsSubtitle')}</p>
      </div>

      <div className="space-y-6">
        {user?.role === 'Admin' && (
          <AlertCard title={t('alertsPage.newDocuments')} alertsToShow={newDocumentAlerts} />
        )}
        
        {(user?.role === 'Admin' || user?.role === 'Operator') && (
          <AlertCard title={t('alertsPage.upcomingDeadlines')} alertsToShow={upcomingAlerts} />
        )}

        <AlertCard title={t('alertsPage.overdueDocuments')} alertsToShow={overdueAlerts} />
      </div>
    </div>
  );
}
