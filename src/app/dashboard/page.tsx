'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Calendar as CalendarIcon,
  Archive,
  Building,
  X as XIcon,
  FileDown,
} from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/language-context';
import { type Document } from '@/lib/data';
import { useAuth } from '@/contexts/secure-auth-context';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { useDocuments } from '@/contexts/secure-document-context';
import { format, parseISO, differenceInDays, isToday } from 'date-fns';
import { formatDate } from '@/lib/date-utils';
import { useToast } from '@/hooks/use-toast';

export default function DashboardPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { documents, refreshDocuments } = useDocuments();
  const { toast } = useToast();

  const [companyFilter, setCompanyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [authorityFilter, setAuthorityFilter] = useState('all');
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [dueDateFilter, setDueDateFilter] = useState<Date | undefined>();

  // Refresh documents when page loads
  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  const areFiltersActive =
    companyFilter !== 'all' ||
    statusFilter !== 'all' ||
    authorityFilter !== 'all' ||
    startDate ||
    endDate ||
    dueDateFilter;

  const resetFilters = () => {
    setCompanyFilter('all');
    setStatusFilter('all');
    setAuthorityFilter('all');
    setStartDate(undefined);
    setEndDate(undefined);
    setDueDateFilter(undefined);
  };
  
  const filteredDocuments = useMemo(() => {
    let result = documents;
    if (companyFilter !== 'all') {
      result = result.filter(doc => doc.company === companyFilter);
    }
    if (statusFilter !== 'all') {
      result = result.filter(doc => doc.status === statusFilter);
    }
    if (authorityFilter !== 'all') {
      result = result.filter(doc => doc.authority === authorityFilter);
    }
    if (startDate) {
      result = result.filter(doc => parseISO(doc.uploadedAt) >= startDate);
    }
    if (endDate) {
      result = result.filter(doc => parseISO(doc.uploadedAt) <= endDate);
    }
    if (dueDateFilter) {
      result = result.filter(doc => {
        const docDueDate = parseISO(doc.dueDate);
        return (
          docDueDate.getFullYear() === dueDateFilter.getFullYear() &&
          docDueDate.getMonth() === dueDateFilter.getMonth() &&
          docDueDate.getDate() === dueDateFilter.getDate()
        );
      });
    }
    return result;
  }, [documents, companyFilter, statusFilter, authorityFilter, startDate, endDate, dueDateFilter]);


  const statuses: Document['status'][] = [
    'Inicializado',
    'En progreso',
    'Completado',
    'Vencido',
  ];

  const getStatusInfo = (status: Document['status']) => {
    switch (status) {
      case 'Inicializado':
        return {
          label: t('documentStatus.initialized'),
          color: 'blue',
          icon: <Clock className="h-6 w-6 text-blue-500" />,
          progress: 25,
        };
      case 'En progreso':
        return {
          label: t('documentStatus.inProgress'),
          color: 'purple',
          icon: <Clock className="h-6 w-6 text-purple-500" />,
          progress: 50,
        };
      case 'Completado':
        return {
          label: t('completed'),
          color: 'green',
          icon: <CheckCircle2 className="h-6 w-6 text-green-500" />,
          progress: 100,
        };
      case 'Vencido':
        return {
          label: t('overdue'),
          color: 'red',
          icon: <AlertTriangle className="h-6 w-6 text-red-500" />,
          progress: 0,
        };
      default:
        return {
          label: status,
          color: 'gray',
          icon: <FileText className="h-6 w-6 text-gray-500" />,
          progress: 0,
        };
    }
  };

  const upcomingDeadlines = useMemo(() => 
    filteredDocuments
      .map(doc => ({ ...doc, daysRemaining: differenceInDays(parseISO(doc.dueDate), new Date()) }))
      .filter(doc => doc.daysRemaining >= 0 && doc.daysRemaining <= 7 && doc.status !== 'Completado'),
    [filteredDocuments]
  );

  const overdueDeadlines = useMemo(() => 
    filteredDocuments
      .filter(doc => doc.status === 'Vencido')
      .map(doc => ({ ...doc, overdueDays: differenceInDays(new Date(), parseISO(doc.dueDate)) })),
    [filteredDocuments]
  );

  const kpiData = useMemo(() => [
    {
      title: t('totalDocuments'),
      value: filteredDocuments.length.toString(),
      icon: <FileText className="h-5 w-5 text-muted-foreground" />,
    },
    {
      title: t('documentStatus.inProgress'),
      value: filteredDocuments.filter((d) => d.status === 'En progreso').length.toString(),
      icon: <Clock className="h-5 w-5 text-muted-foreground" />,
    },
    {
      title: t('upcomingDeadlines'),
      value: upcomingDeadlines.length.toString(),
      icon: <Clock className="h-5 w-5 text-muted-foreground" />,
    },
    {
      title: t('overdueDocuments'),
      value: overdueDeadlines.length.toString(),
      icon: <AlertTriangle className="h-5 w-5 text-muted-foreground" />,
    },
  ], [filteredDocuments, upcomingDeadlines, overdueDeadlines, t]);

  const documentsByStatus = useMemo(() => statuses.map((status) => {
    const count = filteredDocuments.filter((d) => d.status === status).length;
    const total = filteredDocuments.length;
    const percentage = total > 0 ? (count / total) * 100 : 0;
    const info = getStatusInfo(status);

    return {
      status: info.label,
      count,
      percentage,
      color: info.color,
      icon: info.icon,
      progress: info.progress,
    };
  }), [filteredDocuments, statuses]);

  const getPriorityBadge = (priority: 'Baja' | 'Media' | 'Alta') => {
    switch (priority) {
      case 'Baja':
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            {t('priority.low')}
          </Badge>
        );
      case 'Media':
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            {t('priority.medium')}
          </Badge>
        );
      case 'Alta':
        return <Badge variant="destructive">{t('priority.high')}</Badge>;
      default:
        return <Badge>{priority}</Badge>;
    }
  };

  const handleExport = () => {
    if (filteredDocuments.length === 0) {
      toast({
        variant: "destructive",
        title: "No hay documentos para exportar",
        description: "La tabla está vacía o los filtros no arrojaron resultados.",
      });
      return;
    }

    const headers = [
      t('documentName'), 
      t('company'), 
      t('authority'), 
      t('uploadDate'), 
      t('dueDate'), 
      t('status')
    ];
    
    const csvRows = [
      headers.join(','),
      ...filteredDocuments.map(doc => [
        `"${doc.name.replace(/"/g, '""')}"`,
        doc.company,
        doc.authority,
        formatDate(doc.uploadedAt),
        formatDate(doc.dueDate),
        doc.status
      ].join(','))
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'documentos.xls');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Exportación completada",
      description: `${filteredDocuments.length} documentos exportados a documentos.xls`,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {t('documentDetails.welcome')}, {user?.name}
        </h1>
        <p className="text-muted-foreground">{t('dashboard.subtitle')}</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            {/* First Row - Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">{t('company')}</label>
                <Select value={companyFilter} onValueChange={setCompanyFilter}>
                  <SelectTrigger>
                    <SelectValue>
                      {companyFilter === 'all' ? 'Todos' : companyFilter}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="ECSA">ECSA</SelectItem>
                    <SelectItem value="EXSA">EXSA</SelectItem>
                    <SelectItem value="HCSA">HCSA</SelectItem>
                    <SelectItem value="PCSA">PCSA</SelectItem>
                    <SelectItem value="MMSA">MMSA</SelectItem>
                    <SelectItem value="Otra">{t('other')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">{t('status')}</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue>
                      {statusFilter === 'all' 
                        ? 'Todos' 
                        : statusFilter === 'Inicializado' 
                          ? t('documentStatus.initialized')
                          : statusFilter === 'En progreso'
                            ? t('documentStatus.inProgress')
                            : statusFilter === 'Completado'
                              ? t('completed')
                              : statusFilter === 'Vencido'
                                ? t('overdue')
                                : statusFilter
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="Inicializado">{t('documentStatus.initialized')}</SelectItem>
                    <SelectItem value="En progreso">{t('documentStatus.inProgress')}</SelectItem>
                    <SelectItem value="Completado">{t('completed')}</SelectItem>
                    <SelectItem value="Vencido">{t('overdue')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">{t('authority')}</label>
                <Select value={authorityFilter} onValueChange={setAuthorityFilter}>
                  <SelectTrigger>
                    <SelectValue>
                      {authorityFilter === 'all' ? 'Todos' : authorityFilter}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="SRI">SRI</SelectItem>
                    <SelectItem value="Municipio">Municipio</SelectItem>
                    <SelectItem value="Ministerio">Ministerio</SelectItem>
                    <SelectItem value="Otro">Otro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Second Row - Date Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Fecha Inicio</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, 'dd MMM yyyy') : 'Seleccionar'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Fecha Fin</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, 'dd MMM yyyy') : 'Seleccionar'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Fecha Vencimiento</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dueDateFilter ? format(dueDateFilter, 'dd MMM yyyy') : 'Seleccionar'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dueDateFilter} onSelect={setDueDateFilter} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Third Row - Action Buttons */}
            <div className="flex flex-wrap gap-2 justify-end">
              {areFiltersActive && (
                <Button variant="ghost" onClick={resetFilters}>
                  <XIcon className="mr-2 h-4 w-4" />
                  {t('clearFilters')}
                </Button>
              )}
              <Button variant="outline" onClick={handleExport}>
                <FileDown className="mr-2 h-4 w-4" />
                {t('dashboard.export')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {kpiData.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              {kpi.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('documentsByStatus')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {documentsByStatus.map((item) => (
            <Card key={item.status} className={`border-l-4 border-${item.color}-500`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {item.icon}
                    <span className="text-lg font-semibold">{item.status}</span>
                  </div>
                  <span className="font-bold">{item.count}</span>
                </div>
                <Progress value={item.percentage} className="mt-2 h-2" />
                <p className="mt-1 text-right text-xs text-muted-foreground">{item.percentage.toFixed(0)}%</p>
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-blue-500" /> {t('dashboard.upcomingDeadlines7Days')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingDeadlines.length > 0 ? (
              upcomingDeadlines.map((doc) => (
                <Link href={`/dashboard/documents/${doc.id}`} key={doc.id} className="block">
                    <Card className="hover:bg-muted/50 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-bold">{doc.name}</p>
                                <p className="text-sm text-muted-foreground">{doc.fileName}</p>
                            </div>
                            {getPriorityBadge('Media')}
                        </div>
                        <div className="flex justify-between items-end mt-2">
                            <div className="text-xs text-muted-foreground space-y-1">
                                <p className="flex items-center gap-1.5"><Building className="h-3 w-3" /> <strong>{t('company')}:</strong> {doc.company}</p>
                                <p className="flex items-center gap-1.5"><Archive className="h-3 w-3" /> <strong>{t('file')}:</strong> {doc.fileName}</p>
                                <p className="flex items-center gap-1.5"><Building className="h-3 w-3" /> <strong>{t('authority')}:</strong> {doc.authority}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-sm">{formatDate(doc.dueDate)}</p>
                                <p className="text-xs text-blue-600 font-semibold">{t('dashboard.daysRemaining', { days: doc.daysRemaining })}</p>
                            </div>
                        </div>
                      </CardContent>
                    </Card>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">{t('dashboard.noUpcomingDeadlines')}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600"><AlertTriangle className="h-5 w-5" /> {t('overdueDocuments')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {overdueDeadlines.length > 0 ? (
              overdueDeadlines.map((doc) => (
                <Link href={`/dashboard/documents/${doc.id}`} key={doc.id} className="block">
                    <Card className="border-red-500/50 hover:bg-red-500/5 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-bold">{doc.name}</p>
                                <p className="text-sm text-muted-foreground">{doc.fileName}</p>
                            </div>
                            {getPriorityBadge('Baja')}
                        </div>
                        <div className="flex justify-between items-end mt-2">
                            <div className="text-xs text-muted-foreground space-y-1">
                                <p className="flex items-center gap-1.5"><Building className="h-3 w-3" /> <strong>{t('company')}:</strong> {doc.company}</p>
                                <p className="flex items-center gap-1.5"><Archive className="h-3 w-3" /> <strong>{t('file')}:</strong> {doc.fileName}</p>
                                <p className="flex items-center gap-1.5"><Building className="h-3 w-3" /> <strong>{t('authority')}:</strong> {doc.authority}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-sm">{formatDate(doc.dueDate)}</p>
                                <p className="text-xs text-red-600 font-semibold">{t('overdueDaysAgo', {days: doc.overdueDays})}</p>
                            </div>
                        </div>
                      </CardContent>
                    </Card>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">{t('dashboard.noOverdueDocuments')}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
