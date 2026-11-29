import React from 'react';
import { useRouteError, isRouteErrorResponse, Link } from 'react-router';
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from 'lucide-react';
import { Button } from '../ui/button';

export function RouteErrorBoundary() {
  const error: any = useRouteError();

  let title = 'Something went wrong';
  let message = 'An unexpected error occurred while rendering this section.';
  let stack = '';

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`;
    message = error.data || 'Page error occurred.';
  } else if (error instanceof Error) {
    message = error.message;
    stack = error.stack || '';
  } else if (typeof error === 'string') {
    message = error;
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl p-8 max-w-lg w-full border border-[#E5E7EB] shadow-lg text-center space-y-5">
        <div className="w-14 h-14 bg-[#FEE2E2] rounded-2xl flex items-center justify-center mx-auto text-[#EF4444]">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[#1F2937]">{title}</h2>
          <p className="text-sm text-[#6B7280] mt-2 leading-relaxed">{message}</p>
        </div>

        {stack && (
          <details className="text-left bg-[#F9FAFB] rounded-xl p-3 border border-[#E5E7EB] text-xs text-[#6B7280] font-mono overflow-x-auto max-h-36">
            <summary className="cursor-pointer font-semibold text-[#374151] mb-1">Error stack trace</summary>
            {stack}
          </details>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            onClick={() => window.location.reload()}
            className="bg-[#2563EB] hover:bg-[#1E40AF] gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Reload Page
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to="/">
              <Home className="w-4 h-4" /> Go to Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
