'use client';

import { useEffect } from 'react';

export function GlobalErrorHandler() {
  useEffect(() => {
    // Handle unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const errorMessage = event.reason?.message || event.reason?.toString() || 'Unknown error';
      
      // Suppress DOM manipulation errors
      if (errorMessage.includes('removeChild') || 
          errorMessage.includes('The node to be removed is not a child') ||
          errorMessage.includes('NotFoundError')) {
        event.preventDefault(); // Prevent the error from being logged
        return;
      }
      
      console.error('Unhandled promise rejection:', event.reason);
    };

    // Handle global errors
    const handleGlobalError = (event: ErrorEvent) => {
      const errorMessage = event.message || event.error?.message || 'Unknown error';
      
      // Suppress DOM manipulation errors
      if (errorMessage.includes('removeChild') || 
          errorMessage.includes('The node to be removed is not a child') ||
          errorMessage.includes('NotFoundError')) {
        event.preventDefault(); // Prevent the error from being logged
        return;
      }
      
      console.error('Global error:', event.error || event.message);
    };

    // Add global error handlers
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleGlobalError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleGlobalError);
    };
  }, []);

  return null;
}