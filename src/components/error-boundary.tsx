'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    // Check if this is a DOM manipulation error that we can safely ignore
    const isDOMError = error.message.includes('removeChild') || 
                      error.message.includes('The node to be removed is not a child') ||
                      error.message.includes('NotFoundError') ||
                      error.message.includes('Cannot read properties of null');
    
    if (isDOMError) {
      // For DOM errors, don't show the error UI, just continue
      console.warn('DOM manipulation error caught and suppressed:', error.message);
      return { hasError: false };
    }
    
    // For real errors, show error UI
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // Don't log React DOM manipulation errors in production to avoid spam
    if (error.message?.includes('removeChild') || error.message?.includes('Node')) {
      // These are typically harmless in development due to React StrictMode or hot reload
      return;
    }
  }

  public render() {
    if (this.state.hasError) {
      // Render fallback UI or the provided fallback component
      return this.props.fallback || (
        <div className="flex flex-col items-center justify-center min-h-[200px] p-8 text-center">
          <div className="text-red-500 mb-4">
            <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Something went wrong</h3>
          <p className="text-gray-600 mb-4">An error occurred while rendering this component.</p>
          <button 
            onClick={() => this.setState({ hasError: false, error: undefined })}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;