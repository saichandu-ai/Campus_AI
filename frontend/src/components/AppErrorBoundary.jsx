import { Component } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected UI error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="campus-ambient-bg flex min-h-screen items-center justify-center p-6">
          <div className="campus-card max-w-md rounded-3xl p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#294635] text-[#F7F5EF]">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-bold text-[#1F2A24]">
              Something interrupted CampusAI
            </h1>
            <p className="text-xs leading-relaxed text-[#5C6B61]">
              Your saved tasks, notes, and study progress are safe in your browser storage.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#294635] px-5 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
            >
              <RefreshCw className="h-4 w-4" />
              Reload CampusAI
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
