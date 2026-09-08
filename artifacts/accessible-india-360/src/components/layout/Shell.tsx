import { Link, useLocation } from "wouter";
import { UserButton, useUser, SignOutButton } from "@clerk/react";
import { 
  Map as MapIcon, 
  Home, 
  BarChart, 
  BookOpen, 
  Flag, 
  CheckCircle,
  Menu,
  LogOut,
  MapPin,
  Building,
  Activity,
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
import { useHealthCheck } from "@workspace/api-client-react";

const mainNavItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/map", label: "Map & Places", icon: MapPin },
  { href: "/report", label: "Report Barrier", icon: Flag },
  { href: "/verify", label: "Verify", icon: CheckCircle },
  { href: "/dashboard", label: "Dashboard", icon: BarChart },
  { href: "/knowledge", label: "Knowledge", icon: BookOpen },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { isSignedIn, user } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: health } = useHealthCheck();

  const Logo = () => (
    <Link href="/" className="flex items-center gap-2 px-2 transition-opacity hover:opacity-80">
      <div className="bg-primary text-primary-foreground p-1.5 rounded-xl">
        <HeartHandshake className="h-5 w-5" />
      </div>
      <span className="font-display font-bold text-xl tracking-tight text-foreground">
        Access360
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
            <item.icon className={cn("h-5 w-5", isActive ? "text-secondary-foreground" : "text-muted-foreground")} />
            {item.label}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-6">
            <div className="md:hidden mr-2">
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu className="h-6 w-6" />
                    <span className="sr-only">Toggle menu</span>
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

          <div className="flex items-center gap-4">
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
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  className={cn(buttonVariants(), "rounded-xl shadow-xs")}
                >
                  Join
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-7xl">
        {children}
      </main>

      <footer className="border-t border-border/50 bg-white py-8 mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <HeartHandshake className="h-4 w-4" />
            <span className="text-sm font-medium">Accessible India 360</span>
            {health && (
              <span className="ml-2 flex items-center gap-1.5 text-xs">
                <span className="relative flex h-2 w-2">
                  <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", health.status === 'ok' ? "bg-green-400" : "bg-red-400")}></span>
                  <span className={cn("relative inline-flex rounded-full h-2 w-2", health.status === 'ok' ? "bg-green-500" : "bg-red-500")}></span>
                </span>
                Systems {health.status}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground text-center sm:text-left">
            Built for dignity, accessibility, and community co-creation.
          </p>
        </div>
      </footer>
    </div>
  );
}