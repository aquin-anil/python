import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  useAuth as useClerkAuth,
  useClerk,
  useSignIn,
  useUser,
} from "@clerk/react";

export type OAuthProvider = "google" | "github" | "discord";

export interface AuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  signInWithProvider: (provider: OAuthProvider) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  getAuthToken: () => Promise<string | null>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const { signOut } = useClerk();
  const { signIn } = useSignIn();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const user = useMemo<AuthUser | null>(() => {
    if (!isSignedIn || !clerkUser) return null;
    const primaryEmail = clerkUser.primaryEmailAddress;
    return {
      uid: clerkUser.id,
      email: primaryEmail?.emailAddress ?? null,
      emailVerified: primaryEmail?.verification.status === "verified",
      displayName: clerkUser.fullName || clerkUser.firstName || null,
      photoURL: clerkUser.imageUrl || null,
    };
  }, [clerkUser, isSignedIn]);

  const signInWithProvider = useCallback(
    async (provider: OAuthProvider): Promise<boolean> => {
      const strategies = {
        google: "oauth_google",
        github: "oauth_github",
        discord: "oauth_discord",
      } as const;
      setIsSigningIn(true);
      setAuthError(null);
      try {
        const { error } = await signIn.sso({
          strategy: strategies[provider],
          redirectCallbackUrl: "/sso-callback",
          redirectUrl: "/",
        });
        if (error) {
          setAuthError(error.message || "Sign-in could not be started. Please try again.");
          return false;
        }
        return true;
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "Sign-in could not be started.");
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [signIn]
  );

  const signOutUser = useCallback(async () => {
    await signOut();
  }, [signOut]);

  const getAuthToken = useCallback(() => getToken(), [getToken]);
  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo(
    () => ({
      user,
      authReady: isLoaded,
      isSigningIn,
      authError,
      signInWithProvider,
      signOutUser,
      getAuthToken,
      clearAuthError,
    }),
    [
      user,
      isLoaded,
      isSigningIn,
      authError,
      signInWithProvider,
      signOutUser,
      getAuthToken,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
