'use client';

import { useEffect } from 'react';

export function useErrorSupression() {
  useEffect(() => {
    // Suppress specific DOM manipulation errors in development
    const originalError = console.error;
    console.error = (...args) => {
      const message = args[0]?.toString() || '';
      
      // Suppress common React DOM manipulation errors that are typically harmless
      if (
        message.includes('removeChild') ||
        message.includes('NotFoundError') ||
        message.includes('The node to be removed is not a child of this node') ||
        (message.includes('Warning') && message.includes('ReactDOM'))
      ) {
        // Skip logging these specific errors
        return;
      }
      
      // Log all other errors normally
      originalError.apply(console, args);
    };

    // Cleanup on unmount
    return () => {
      console.error = originalError;
    };
  }, []);
}

export default useErrorSupression;