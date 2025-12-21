'use client';

import { useErrorSupression } from '@/hooks/use-error-suppression';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function ClientWrapper({ children }: Props) {
  // Apply error suppression in development
  useErrorSupression();
  
  return <>{children}</>;
}

export default ClientWrapper;