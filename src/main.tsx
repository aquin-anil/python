import { createRoot } from "react-dom/client";
import { ClerkProvider, HandleSSOCallback } from "@clerk/react";
import App from "./App.tsx";
import { AuthProvider } from "./contexts/AuthContext.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import "./index.css";

const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const isSsoCallback = window.location.pathname === "/sso-callback";

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <ClerkProvider publishableKey={clerkKey}>
      {isSsoCallback ? (
        <HandleSSOCallback
          navigateToApp={({ decorateUrl }) => window.location.assign(decorateUrl("/"))}
          navigateToSignIn={() => {
            sessionStorage.removeItem("pystep:clerk-auth-started");
            sessionStorage.removeItem("pystep:pending-action");
            window.location.assign("/");
          }}
          navigateToSignUp={() => {
            sessionStorage.removeItem("pystep:clerk-auth-started");
            sessionStorage.removeItem("pystep:pending-action");
            window.location.assign("/");
          }}
        />
      ) : (
        <AuthProvider>
          <App />
        </AuthProvider>
      )}
    </ClerkProvider>
  </ErrorBoundary>
);
