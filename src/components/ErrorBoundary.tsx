import React, { Component, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-6 sm:p-10 rounded-lg shadow-xl max-w-lg w-full">
            <div className="text-center">
              <AlertTriangle className="mx-auto h-12 w-12 sm:h-16 sm:w-16 text-red-500" />
              <h1 className="mt-4 text-3xl sm:text-4xl font-bold text-gray-900">
                Oops! Something went wrong.
              </h1>
              <p className="mt-2 text-base sm:text-lg text-gray-600">
                We’re sorry for the inconvenience. Please try refreshing the page or contact support if the problem persists.
              </p>
              <div className="mt-6 flex justify-center gap-4">
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Reload Page
                </button>
                <button
                  onClick={() => window.location.href = '/'}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Go to Homepage
                </button>
              </div>
              <p className="mt-4 text-sm text-gray-500">
                If the problem persists, please{' '}
                <a href="mailto:comsatshub@gmail.com" className="text-indigo-600 hover:text-indigo-500">
                  contact support
                </a>.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;