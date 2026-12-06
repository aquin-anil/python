import React from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    let friendly = "Something unexpected happened while loading PyStep.";
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
      if (parsed?.error) {
        friendly = parsed.error.includes("Missing or insufficient permissions")
          ? "You do not have permission to access this learning record. Please sign in with a verified Google account."
          : parsed.error;
      }
    } catch {
      if (raw && raw.length < 220) {
        friendly = raw;
      }
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-800 bg-[#121826] p-6 space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10">
              <AlertTriangle className="h-6 w-6 text-rose-400" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-bold text-white">
              Unable to Load Workspace
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span>Reload PyStep</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
