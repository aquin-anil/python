import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Github, MessageCircle, X } from "lucide-react";
import { GoogleIcon } from "./GoogleIcon";
import { useAuth, type OAuthProvider } from "../contexts/AuthContext";

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSignInStart: () => void;
  onContinueAsGuest: () => void;
}

const providers: Array<{
  id: OAuthProvider;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: "google", label: "Continue with Google", icon: <GoogleIcon className="h-4 w-4" /> },
  { id: "github", label: "Continue with GitHub", icon: <Github className="h-4 w-4" aria-hidden="true" /> },
  {
    id: "discord",
    label: "Continue with Discord",
    icon: <MessageCircle className="h-4 w-4" aria-hidden="true" />,
  },
];

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  onClose,
  onSignInStart,
  onContinueAsGuest,
}) => {
  const { signInWithProvider, isSigningIn, authError, clearAuthError } = useAuth();
  const [activeProvider, setActiveProvider] = useState<OAuthProvider | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!controls?.length) {
        event.preventDefault();
        return;
      }
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose, open]);

  const startSignIn = async (provider: OAuthProvider) => {
    clearAuthError();
    setActiveProvider(provider);
    onSignInStart();
    const started = await signInWithProvider(provider);
    if (!started) {
      setActiveProvider(null);
      sessionStorage.removeItem("pystep:clerk-auth-started");
      sessionStorage.removeItem("pystep:pending-action");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        className="relative w-full max-w-md rounded-2xl border border-slate-700 bg-[#121826] p-7 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="absolute right-4 top-4 rounded-md p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
            <span className="font-mono text-xl font-bold text-emerald-400">Py</span>
          </div>
          <h2 id="login-modal-title" className="font-display text-2xl font-bold text-white">
            Save your learning
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Sign in with Google, GitHub, or Discord to keep your XP, streak, and saved code in sync.
          </p>
        </div>

        <div className="space-y-3">
          {providers.map((provider) => (
            <button
              key={provider.id}
              type="button"
              disabled={isSigningIn}
              onClick={() => void startSignIn(provider.id)}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60"
            >
              {provider.icon}
              <span>
                {isSigningIn && activeProvider === provider.id
                  ? "Connecting..."
                  : provider.label}
              </span>
            </button>
          ))}
        </div>

        {authError && (
          <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </p>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-slate-700" />
          <span>or</span>
          <span className="h-px flex-1 bg-slate-700" />
        </div>

        <button
          type="button"
          onClick={onContinueAsGuest}
          className="w-full rounded-lg border border-slate-700 px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          Continue as guest
        </button>

        <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
          By continuing, you agree to use this account only for your own learning progress.
        </p>
      </section>
    </div>
  );
};
