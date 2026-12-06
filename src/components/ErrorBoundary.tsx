import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Something went wrong while loading your farm records.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes('quota')) {
          readable =
            'Daily database quota reached. Please try again tomorrow after midnight Pacific.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          readable = 'Your session needs to sign in again to access your saved farm records.';
        }
      }
    } catch {
      // Keep generic farmer-friendly message instead of exposing raw internal errors in the UI
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('HarvestGuard ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F4EC] text-[#172118] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E3DDD0] bg-white p-6 shadow-md text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#172118]">
              Unable to complete request
            </h1>
            <p className="text-sm text-[#4A584C] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#14532D] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload HarvestGuard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
