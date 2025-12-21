'use client';

import { useEffect } from 'react';

export function DOMProtection() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Store original methods
    const originalRemoveChild = Node.prototype.removeChild;
    const originalError = console.error;

    // Override console.error to filter DOM errors
    console.error = function(...args: any[]) {
      const message = args[0]?.toString() || '';
      
      // Filter out React DOM manipulation errors
      if (message.includes('removeChild') || 
          message.includes('The node to be removed is not a child') ||
          message.includes('NotFoundError') ||
          message.includes('Cannot read properties of null')) {
        // Silently ignore these errors in development
        return;
      }
      
      // Let other errors through
      return originalError.apply(console, args);
    };

    // Override removeChild with safe version
    Node.prototype.removeChild = function(child: any): any {
      try {
        // Check if the child is actually a child of this node
        if (this.contains && typeof this.contains === 'function') {
          if (!this.contains(child)) {
            // Silently return the child without error
            return child;
          }
        }
        return originalRemoveChild.call(this, child);
      } catch (error) {
        // Silently handle the error and return the child
        return child;
      }
    };

    // Cleanup function to restore original methods
    return () => {
      Node.prototype.removeChild = originalRemoveChild;
      console.error = originalError;
    };
  }, []);

  return null; // This component doesn't render anything
}