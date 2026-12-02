import { Link, useLocation } from "wouter";
import { UserButton, useUser, SignOutButton } from "@clerk/react";
import { 
  Home, 
  BarChart, 
  BookOpen, 
  Bell,
  Flag, 
  CheckCircle,
  Menu,
  MapPin,
  HeartHandshake
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useState } from "react";
import { cn } from "@/lib/utils";
import BrandFooter from "@/components/layout/BrandFooter";
import OfflineNotice from "@/components/pwa/OfflineNotice";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import LanguageToggle from "@/components/pwa/LanguageToggle";
import { useLanguage } from "@/lib/language";

const mainNavItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/map", label: "Map & Places", icon: MapPin },
  { href: "/report", label: "Report Barrier", icon: Flag },
  { href: "/verify", label: "Verify", icon: CheckCircle },
  { href: "/dashboard", label: "Dashboard", icon: BarChart },
  { href: "/knowledge", label: "Knowledge", icon: BookOpen },
  { href: "/notifications", label: "Notifications", icon: Bell },
];
const mobileLabels: Record<string, string> = {
  "Map & Places": "Map",
  "Report Barrier": "Report",
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { isSignedIn, user } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguage();

  const Logo = () => (
    <Link href="/" className="flex items-center gap-2 px-2 transition-opacity hover:opacity-80">
      <div className="bg-primary text-primary-foreground p-1.5 rounded-xl">
        <HeartHandshake className="h-5 w-5" />
      </div>
        <span className="flex flex-col leading-tight text-foreground">
        <span className="font-display text-base font-bold tracking-tight sm:text-lg">Namaku Chalikkam</span>
          <span className="text-[10px] text-muted-foreground">{t("Let’s Move On")}</span>
      </span>
    </Link>
  );

  const NavLinks = ({ mobile = false }: { mobile?: boolean }) => (
    <div className={cn("flex", mobile ? "flex-col gap-2 mt-4" : "items-center gap-1")}>
      {mainNavItems.map((item) => {
        const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: isActive ? "secondary" : "ghost" }),
              "justify-start gap-2",
              mobile ? "w-full text-lg h-12" : "text-sm",
              isActive
                ? "bg-secondary text-secondary-foreground"
                : "text-foreground/70 hover:text-foreground hover:bg-muted",
            )}
            onClick={() => mobile && setMobileMenuOpen(false)}
          >
            <item.icon aria-hidden="true" className={cn("h-5 w-5", isActive ? "text-secondary-foreground" : "text-muted-foreground")} />
            {t(item.label)}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header
        className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-6">
            <div className="md:hidden mr-2">
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu className="h-6 w-6" />
                    <span className="sr-only">{t("Toggle menu")}</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] sm:w-[340px]">
                  <SheetHeader className="mb-4">
                    <SheetTitle asChild>
                      <div className="flex justify-start">
                        <Logo />
                      </div>
                    </SheetTitle>
                  </SheetHeader>
                  <NavLinks mobile />
                </SheetContent>
              </Sheet>
            </div>
            
            <div className="hidden md:flex">
              <Logo />
            </div>

            <nav className="hidden md:flex ml-6">
              <NavLinks />
            </nav>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageToggle />
            <InstallAppButton />
            {isSignedIn ? (
              <UserButton 
                appearance={{
                  elements: {
                    userButtonAvatarBox: "h-9 w-9 ring-2 ring-background border border-border shadow-xs"
                  }
                }}
              />
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/sign-in"
                  className={cn(buttonVariants({ variant: "ghost" }), "hidden sm:flex")}
                >
                  {t("Log in")}
                </Link>
                <Link
                  href="/sign-up"
                  className={cn(buttonVariants(), "rounded-xl shadow-xs")}
                >
                  {t("Join")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-24 pt-6 sm:px-6 sm:py-8 md:pb-8">
        <OfflineNotice />
        {children}
      </main>

      <BrandFooter mobileNavSpacer />

      <nav
        aria-label={t("Primary mobile navigation")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pt-2 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:hidden"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.5rem)" }}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {mainNavItems.slice(0, 4).map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive ? "bg-secondary text-secondary-foreground ring-1 ring-inset ring-secondary-foreground/25" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-full truncate">{t(mobileLabels[item.label] ?? item.label)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}