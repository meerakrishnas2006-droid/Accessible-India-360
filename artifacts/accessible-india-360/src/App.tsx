import { lazy, Suspense, useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, SignInButton, SignUpButton, Show, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from '@/components/ui/toaster';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/components/error-boundary';

import Shell from "@/components/layout/Shell";
import BrandFooter from "@/components/layout/BrandFooter";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import LanguageToggle from "@/components/pwa/LanguageToggle";
import NotFound from '@/pages/not-found';
import HomePage from "@/pages/Home";
import { useLanguage } from "@/lib/language";

const MapPage = lazy(() => import("@/pages/MapPage"));
const PlaceDetail = lazy(() => import("@/pages/PlaceDetail"));
const ReportWizard = lazy(() => import("@/pages/ReportWizard"));
const VerifyQueue = lazy(() => import("@/pages/VerifyQueue"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const KnowledgeBase = lazy(() => import("@/pages/KnowledgeBase"));
const NotificationsPage = lazy(() => import("@/pages/Notifications"));
import { LanguageProvider } from "@/lib/language";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(28 90% 36%)",
    colorForeground: "hsl(220 25% 10%)",
    colorMutedForeground: "hsl(220 15% 45%)",
    colorDanger: "hsl(0 75% 50%)",
    colorBackground: "hsl(0 0% 100%)",
    colorInput: "hsl(0 0% 100%)",
    colorInputForeground: "hsl(220 25% 10%)",
    colorNeutral: "hsl(220 15% 90%)",
    fontFamily: "'DM Sans', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden border border-border shadow-lg",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-display font-bold text-foreground",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formFieldLabel: "text-sm font-medium text-foreground",
    footerActionLink: "text-primary font-semibold hover:underline",
    footerActionText: "text-muted-foreground",
    dividerText: "text-muted-foreground text-sm",
    identityPreviewEditButton: "text-primary hover:text-primary/80",
    formFieldSuccessText: "text-green-600",
    alertText: "text-sm",
    logoBox: "h-12",
    logoImage: "h-full w-auto object-contain",
    socialButtonsBlockButton: "border-border hover:bg-muted transition-colors rounded-xl",
    formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl h-11 font-medium transition-colors",
    formFieldInput: "flex h-11 w-full rounded-xl border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
    footerAction: "bg-muted/50 p-4 border-t border-border mt-6 rounded-b-2xl",
    dividerLine: "bg-border",
    alert: "rounded-xl border p-3",
    otpCodeFieldInput: "border-input rounded-lg",
    formFieldRow: "mb-4",
    main: "px-6 pb-6 pt-0",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <div className="flex justify-end gap-1 px-4 pt-[env(safe-area-inset-top)]">
        <LanguageToggle />
        <InstallAppButton />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
      </main>
      <BrandFooter />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <div className="flex justify-end gap-1 px-4 pt-[env(safe-area-inset-top)]">
        <LanguageToggle />
        <InstallAppButton />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      </main>
      <BrandFooter />
    </div>
  );
}

function AuthRequired({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  const { t } = useLanguage();

  if (!isLoaded) {
    return (
      <div className="flex min-h-[35vh] items-center justify-center text-sm text-muted-foreground" role="status" aria-live="polite">
        {t("Checking sign-in…")}
      </div>
    );
  }

  if (isSignedIn) return <>{children}</>;

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center shadow-sm">
      <h1 className="text-2xl font-display font-bold">{t("Sign in required")}</h1>
      <p className="text-muted-foreground">
        {t("Sign in is required to submit reports and verify community reports.")}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <SignInButton mode="modal" forceRedirectUrl={window.location.href}>
          <Button>{t("Log in")}</Button>
        </SignInButton>
        <SignUpButton mode="modal" forceRedirectUrl={window.location.href}>
          <Button variant="outline">{t("Create an account")}</Button>
        </SignUpButton>
      </div>
    </section>
  );
}

function ProtectedReportRoute() {
  return <AuthRequired><ReportWizard /></AuthRequired>;
}

function ProtectedVerifyRoute() {
  return <AuthRequired><VerifyQueue /></AuthRequired>;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

const queryClient = new QueryClient();

function RoutedErrorBoundary({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        locale: language === "ml" ? "ml-IN" : "en-US",
        formFieldLabel__emailAddress: t("Email address"),
        formFieldInputPlaceholder__emailAddress: t("Enter your email address"),
        formButtonPrimary: t("Continue"),
        socialButtonsBlockButton: t("Continue with {{provider}}"),
        dividerText: t("or"),
        signIn: {
          start: {
            title: t("Welcome to MoveOn"),
            subtitle: t("Sign in to map and report accessibility"),
            actionText: t("Don’t have an account?"),
            actionLink: t("Sign up"),
          },
          emailCode: {
            title: t("Check your email"),
            subtitle: t("Enter the verification code sent to your email."),
            formTitle: t("Verification code"),
            resendButton: t("Resend code"),
          },
        },
        signUp: {
          start: {
            title: t("Join MoveOn"),
            subtitle: t("Create an account to start contributing"),
            actionText: t("Already have an account?"),
            actionLink: t("Log in"),
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <RoutedErrorBoundary>
            <Suspense
              fallback={
                <div className="flex min-h-[35vh] items-center justify-center text-sm text-muted-foreground" role="status" aria-live="polite">
                  {t("Loading page…")}
                </div>
              }
            >
              <Switch>
                <Route path="/sign-in/*?" component={SignInPage} />
                <Route path="/sign-up/*?" component={SignUpPage} />

                <Route path="*">
                  <Shell>
                    <Switch>
                      <Route path="/" component={HomePage} />
                      <Route path="/map" component={MapPage} />
                      <Route path="/places/:id" component={PlaceDetail} />
                      <Route path="/report" component={ProtectedReportRoute} />
                      <Route path="/verify" component={ProtectedVerifyRoute} />
                      <Route path="/dashboard" component={Dashboard} />
                      <Route path="/knowledge" component={KnowledgeBase} />
                      <Route path="/notifications" component={NotificationsPage} />
                      <Route component={NotFound} />
                    </Switch>
                  </Shell>
                </Route>
              </Switch>
            </Suspense>
          </RoutedErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <LanguageProvider>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
    </LanguageProvider>
  );
}

export default App;