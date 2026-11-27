import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DCE6F2] rounded-xl p-8">
            <div className="flex items-center gap-3 text-[#102C54] mb-4">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
              <h1 className="text-xl font-bold font-display">Something went wrong</h1>
            </div>
            <p className="text-sm text-[#4A5568] leading-relaxed mb-6">
              We encountered an unexpected error while loading this view. Your data remains safe.
            </p>
            <div className="bg-[#F4F8FC] border border-[#E2EAF4] rounded-lg p-3 text-xs font-mono text-[#4A5568] overflow-x-auto mb-6">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#102C54] text-white text-sm font-medium rounded-lg hover:bg-[#0A1D3A] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
