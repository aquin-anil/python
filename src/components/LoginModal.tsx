import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { GoogleIcon } from "./GoogleIcon";

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onContinueAsGuest?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  onClose,
  onSuccess,
  onContinueAsGuest,
}) => {
  const { signInWithGoogle, isSigningIn, authError, clearAuthError } = useAuth();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearAuthError();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, clearAuthError]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      onSuccess?.();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pystep-login-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-md rounded-xl border border-slate-800 bg-[#121826] p-6 sm:p-7 space-y-6 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            clearAuthError();
            onClose();
          }}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="space-y-2 pr-6">
          <div className="font-display text-xs font-semibold tracking-wide text-emerald-400">
            Start Learning Python
          </div>
          <h2 id="pystep-login-title" className="font-display text-2xl font-bold text-white">
            Sign in with Google to begin
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Sign in with your Google account in one click to unlock all lessons, save your Python code, and sync your XP and streaks across devices.
          </p>
        </div>

        <ul className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0B0F17] p-4 text-xs sm:text-sm text-slate-300">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Keep your current guest XP and completed lessons when signing in.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Access your personal Dashboard, daily goal tracker, and activity feed.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>100% free access to all beginner-to-advanced lessons and projects.</span>
          </li>
        </ul>

        {authError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-500/35 bg-rose-950/30 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={isSigningIn}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-3 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100 disabled:opacity-60"
          >
            <GoogleIcon />
            <span>{isSigningIn ? "Connecting to Google..." : "Continue with Google"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearAuthError();
              if (onContinueAsGuest) {
                onContinueAsGuest();
              } else {
                onClose();
              }
            }}
            className="w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-4 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            Continue as Guest (saves in browser only)
          </button>
        </div>
      </div>
    </div>
  );
};
