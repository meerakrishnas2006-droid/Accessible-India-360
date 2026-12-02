import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, MapPin, Flag, CheckCircle, Activity, Heart } from "lucide-react";
import { useGetDashboardSummary, useGetRecentActivity } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/language";

export default function HomePage() {
  const { data: summary } = useGetDashboardSummary();
  const { data: activity } = useGetRecentActivity();
  const { t } = useLanguage();

  return (
    <div className="space-y-12 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      {/* Hero Section */}
      <section className="relative rounded-3xl bg-secondary text-secondary-foreground overflow-hidden px-6 py-16 sm:px-12 sm:py-24 md:py-32 flex flex-col items-center text-center">
        {/* Subtle background pattern/texture */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent" />
        
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm border border-white/20 mb-4">
            <Heart className="h-4 w-4 text-primary" fill="currentColor" />
            {t("Community-driven mapping")}
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold tracking-tight text-white leading-tight">
            {t("Map accessibility with")}{" "}
            <span className="text-primary">{t("dignity & clarity")}</span>.
          </h1>
          
          <p className="text-lg sm:text-xl text-secondary-foreground/80 max-w-2xl mx-auto leading-relaxed">
            {t("A participatory platform where disabled individuals are co-creators. Report barriers, verify accessibility, and explore inclusive spaces in your city.")}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
            <Link href="/map" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto rounded-full h-14 px-8 text-base bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20">
                {t("Explore the Map")}
              </Button>
            </Link>
            <Link href="/report" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto rounded-full h-14 px-8 text-base bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white">
                {t("Report a Barrier")}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Summary */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t("Places Mapped"), value: summary?.totalPlaces || "-", icon: MapPin },
          { label: t("Accessible"), value: summary?.accessiblePlaces || "-", icon: CheckCircle, color: "text-green-600" },
          { label: t("Resolved Barriers"), value: summary?.resolvedBarriers || "-", icon: Flag, color: "text-primary" },
          { label: t("Active Contributors"), value: summary?.activeContributors || "-", icon: Activity, color: "text-blue-600" },
        ].map((stat, i) => (
          <Card key={i} className="border-none shadow-sm bg-white rounded-2xl overflow-hidden hover-elevate transition-all">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-2">
              <div className={`p-3 rounded-xl bg-muted ${stat.color || "text-foreground"}`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div className="text-3xl font-display font-bold text-foreground">{stat.value}</div>
              <div className="text-sm font-medium text-muted-foreground">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Recent Activity */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-display font-bold text-foreground">{t("Recent Civic Activity")}</h2>
          <Link href="/dashboard">
            <Button variant="ghost" className="text-primary hover:text-primary/80 gap-1 font-semibold">
              {t("View Dashboard")} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(activity || []).slice(0, 6).map((item) => (
            <Card key={item.id} className="rounded-2xl border-border shadow-xs hover-elevate transition-all">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="bg-muted p-2.5 rounded-xl shrink-0">
                  {item.type === 'report' ? <Flag className="h-5 w-5 text-destructive" /> : 
                   item.type === 'verify' ? <CheckCircle className="h-5 w-5 text-green-600" /> : 
                   <MapPin className="h-5 w-5 text-primary" />}
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-foreground line-clamp-1">{item.title}</p>
                  <p className="text-sm text-muted-foreground line-clamp-2">{item.detail}</p>
                  <p className="text-xs text-muted-foreground/70 font-medium">{new Date(item.timestamp).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}