import React, { useState } from "react";
import type { User } from "firebase/auth";
import { GoogleIcon } from "./GoogleIcon";

export type AppView =
  | "dashboard"
  | "courses"
  | "lesson"
  | "playground"
  | "projects"
  | "project"
  | "progress";

interface TopBarProps {
  activeView: AppView;
  user: User | null;
  displayName?: string;
  onNavigate: (view: AppView) => void;
  onOpenLogin: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  user,
  displayName,
  onNavigate,
  onOpenLogin,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const navItems: Array<{ id: AppView; label: string; activeMatch: AppView[] }> = [
    { id: "dashboard", label: "Dashboard", activeMatch: ["dashboard"] },
    { id: "courses", label: "Courses", activeMatch: ["courses", "lesson"] },
    { id: "playground", label: "Practice Lab", activeMatch: ["playground"] },
    { id: "projects", label: "Projects", activeMatch: ["projects", "project"] },
    { id: "progress", label: "Progress", activeMatch: ["progress"] },
  ];

  const firstName = (displayName || user?.displayName || "Account")
    .trim()
    .split(" ")[0]
    .slice(0, 14);
  const initials = firstName.slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate(user ? "dashboard" : "courses")}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md px-1"
        >
          PyStep
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
          {navItems.map((item) => {
            const isActive = item.activeMatch.includes(activeView);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded ${
                  isActive ? "text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-emerald-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary account action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#121826] px-3 py-1.5 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {user.photoURL && !imgFailed ? (
                <img
                  src={user.photoURL}
                  alt={firstName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-5 w-5 rounded object-cover"
                />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                  {initials}
                </span>
              )}
              <span>{firstName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F17]"
            >
              <GoogleIcon className="h-4 w-4 shrink-0" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between border-t border-slate-800/70 bg-[#0B0F17] px-2 py-1.5 gap-1"
      >
        {navItems.map((item) => {
          const isActive = item.activeMatch.includes(activeView);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
