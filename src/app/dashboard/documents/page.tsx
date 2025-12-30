'use client';

import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useLanguage } from '@/contexts/language-context';
import { type Document } from '@/lib/data';
import {
  FilePlus2,
  Filter,
  MoreHorizontal,
  Search,
  Download,
  X as XIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/secure-auth-context';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useDocuments } from '@/contexts/secure-document-context';
import { formatDate } from '@/lib/date-utils';


export default function DocumentsPage() {

  const { t } = useLanguage();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const { documents, deleteDocument, refreshDocuments } = useDocuments();

  const [searchTerm, setSearchTerm] = useState('');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [filteredDocuments, setFilteredDocuments] = useState(documents);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<Document | null>(null);

  const isReader = user?.role === 'Lector';
  const isOperator = user?.role === 'Operator';

  // Refresh documents when page loads
  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  useEffect(() => {
    let result = documents;

    if (searchTerm) {
      result = result.filter(doc =>
        doc.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (companyFilter !== 'all') {
      result = result.filter(doc => doc.company === companyFilter);
    }

    if (statusFilter !== 'all') {
      result = result.filter(doc => doc.status === statusFilter);
    }

    setFilteredDocuments(result);
  }, [searchTerm, companyFilter, statusFilter, documents]);

  const resetFilters = () => {
    setSearchTerm('');
    setCompanyFilter('all');
    setStatusFilter('all');
  };

  const areFiltersActive = searchTerm || companyFilter !== 'all' || statusFilter !== 'all';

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
        doc.uploadedAt,
        doc.dueDate,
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

  const openDeleteDialog = (doc: Document) => {
    setDocToDelete(doc);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    setDocToDelete(null);
    setDeleteDialogOpen(false);
  };

  const handleDelete = () => {
    if (docToDelete) {
      deleteDocument(docToDelete.id);
      toast({
        title: "Documento eliminado",
        description: "El documento ha sido eliminado correctamente.",
      });
      closeDeleteDialog();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('documentsTitle')}</h1>
        <p className="text-muted-foreground">{t('documentsSubtitle')}</p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={t('search')}
                className="w-full rounded-lg bg-background pl-8"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 gap-1">
                    <Filter className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                      {t('filter')}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64" align="end">
                  <div className="space-y-4">
                    <div className="space-y-2">
                       <Label>{t('filterByCompany')}</Label>
                       <Select value={companyFilter} onValueChange={setCompanyFilter}>
                          <SelectTrigger>
                            <SelectValue placeholder={t('filterByCompany')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t('all')}</SelectItem>
                            <SelectItem value="ECSA">ECSA</SelectItem>
                            <SelectItem value="EXSA">EXSA</SelectItem>
                            <SelectItem value="HCSA">HCSA</SelectItem>
                            <SelectItem value="PCSA">PCSA</SelectItem>
                            <SelectItem value="MMSA">MMSA</SelectItem>
                            <SelectItem value="Otra">{t('other')}</SelectItem>
                          </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                       <Label>{t('filterByStatus')}</Label>
                       <Select value={statusFilter} onValueChange={setStatusFilter}>
                          <SelectTrigger>
                            <SelectValue placeholder={t('filterByStatus')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t('all')}</SelectItem>
                            <SelectItem value="Inicializado">{t('documentStatus.initialized')}</SelectItem>
                            <SelectItem value="En progreso">{t('documentStatus.inProgress')}</SelectItem>
                            <SelectItem value="Completado">{t('completed')}</SelectItem>
                            <SelectItem value="Vencido">{t('overdue')}</SelectItem>
                          </SelectContent>
                        </Select>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {areFiltersActive && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 gap-1">
                  <XIcon className="h-3.5 w-3.5" />
                   <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                      {t('clearFilters')}
                    </span>
                </Button>
              )}

              <Button size="sm" variant="outline" className="h-9 gap-1" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  {t('export')}
                </span>
              </Button>
              <Link href="/dashboard/upload/new" passHref>
                <Button size="sm" className="h-9 gap-1" disabled={isReader}>
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    {t('newDocument')}
                  </span>
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('documentName')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('company')}</TableHead>
                <TableHead className="hidden md:table-cell">{t('authority')}</TableHead>
                <TableHead className="hidden lg:table-cell">{t('uploadDate')}</TableHead>
                <TableHead>{t('dueDate')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead>
                  <span className="sr-only">{t('actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDocuments.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium">{doc.name}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {doc.company}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {doc.authority}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {formatDate(doc.uploadedAt)}
                  </TableCell>
                  <TableCell>{formatDate(doc.dueDate)}</TableCell>
                  <TableCell>{getStatusBadge(doc.status)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          aria-haspopup="true"
                          size="icon"
                          variant="ghost"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                        <DropdownMenuItem onSelect={() => router.push(`/dashboard/documents/${doc.id}`)}>
                          {t('view')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => router.push(`/dashboard/upload/${doc.id}`)}
                          disabled={isReader}
                        >
                          {t('edit')}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          disabled={
                            isReader || 
                            (isOperator && doc.status !== 'Inicializado')
                          } 
                          className="text-red-600 dark:text-red-500" 
                          onSelect={(e) => {
                            e.preventDefault();
                            openDeleteDialog(doc);
                          }}
                        >
                          {t('delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {/* Single AlertDialog outside the Table */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteDialog.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteDialog.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={closeDeleteDialog}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{t('continue')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
