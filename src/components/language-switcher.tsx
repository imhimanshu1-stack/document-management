'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/contexts/language-context';
import { Check } from 'lucide-react';

const SpainFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 3" className="h-4 w-6">
    <rect width="5" height="3" fill="#C60B1E"/>
    <rect width="5" height="2" y="0.5" fill="#FFC400"/>
    <rect width="5" height="1" y="1" fill="#C60B1E"/>
  </svg>
);

const ChinaFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" className="h-4 w-6">
    <path fill="#de2910" d="M0 0h600v400H0z"/>
    <path fill="#ffde00" d="m93.2 100.2 24.3 75H195l-64.2 46.4 24.5 75-64.3-46.5-64.2 46.5 24.4-75-64.2-46.4h77.5zM239.5 40.5l7.5 23.1h24l-19.5 14.2 7.5 23.1-19.5-14.2-19.5 14.2 7.5-23.1-19.5-14.2h24zM277.6 88.5l7.5 23.1h24l-19.5 14.2 7.5 23.1-19.5-14.2-19.5 14.2 7.5-23.1-19.5-14.2h24zM277.6 151.5l7.5 23.1h24l-19.5 14.2 7.5 23.1-19.5-14.2-19.5 14.2 7.5-23.1-19.5-14.2h24zM239.5 200l7.5 23.1h24l-19.5 14.2 7.5 23.1-19.5-14.2-19.5 14.2 7.5-23.1-19.5-14.2h24z"/>
  </svg>
);

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          {language === 'es' ? <SpainFlag /> : <ChinaFlag />}
          <span className="sr-only">Change language</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setLanguage('es')}>
          <SpainFlag />
          <span className="ml-2">Español</span>
          {language === 'es' && <Check className="ml-auto h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLanguage('zh')}>
          <ChinaFlag />
          <span className="ml-2">中文 (简体)</span>
          {language === 'zh' && <Check className="ml-auto h-4 w-4" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
