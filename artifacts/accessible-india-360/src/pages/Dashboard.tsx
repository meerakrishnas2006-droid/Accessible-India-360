import { useState } from "react";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, CheckCircle, MapPin, Flag, Activity } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { useLanguage } from "@/lib/language";

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary();
  const { t } = useLanguage();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-72" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[400px] rounded-2xl w-full" />
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h2 className="text-2xl font-bold">{t("Failed to load dashboard")}</h2>
        <p className="text-muted-foreground">{t("Please try again later.")}</p>
      </div>
    );
  }

  const statCards = [
    {
      title: t("Total Places Mapped"),
      value: summary.totalPlaces,
      description: t("Across all wards"),
      icon: MapPin,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      title: t("Fully Accessible"),
      value: summary.accessiblePlaces,
      description: `${Math.round((summary.accessiblePlaces / Math.max(summary.totalPlaces, 1)) * 100)}% of total`,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-600/10",
    },
    {
      title: t("Unresolved Barriers"),
      value: summary.unresolvedBarriers,
      description: t("Needs attention"),
      icon: Flag,
      color: "text-destructive",
      bg: "bg-destructive/10",
    },
    {
      title: t("Active Contributors"),
      value: summary.activeContributors,
      description: t("In the last 30 days"),
      icon: Activity,
      color: "text-blue-600",
      bg: "bg-blue-600/10",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-1">
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground">{t("Civic Dashboard")}</h1>
        <p className="text-muted-foreground text-lg">{t("Real-time overview of accessibility infrastructure in your city.")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => (
          <Card key={i} className="rounded-2xl border-none shadow-sm hover-elevate transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-3xl font-display font-bold text-foreground">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 text-sm font-medium text-muted-foreground/80">
                {stat.description}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="rounded-2xl border-border shadow-sm md:col-span-4">
          <CardHeader>
            <CardTitle className="font-display text-xl">{t("Accessibility by Ward")}</CardTitle>
            <CardDescription>{t("Average accessibility score per district")}</CardDescription>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.wards} margin={{ top: 20, right: 20, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
                    contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", boxShadow: "var(--shadow-sm)", fontWeight: 500 }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={50}>
                    {summary.wards.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.score > 75 ? "hsl(142 71% 45%)" : entry.score > 40 ? "hsl(45 93% 47%)" : "hsl(0 75% 50%)"} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border shadow-sm md:col-span-3">
          <CardHeader>
            <CardTitle className="font-display text-xl">{t("Top Wards (Places Mapped)")}</CardTitle>
            <CardDescription>{t("Wards with the most active contributors")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[...summary.wards].sort((a, b) => b.places - a.places).slice(0, 5).map((ward, i) => (
                <div key={ward.name} className="flex items-center">
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{ward.name}</p>
                    <p className="text-sm text-muted-foreground">{ward.places} {t("places mapped")}</p>
                  </div>
                  <div className="font-display font-bold text-foreground">
                    {ward.score}% {t("score")}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}