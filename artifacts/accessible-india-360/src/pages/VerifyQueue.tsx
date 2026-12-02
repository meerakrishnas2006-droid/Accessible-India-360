import { useState } from "react";
import {
  getGetPlaceQueryKey,
  getListAccessibilityReportsQueryKey,
  getListPlacesQueryKey,
  getListReportsQueryKey,
  useGetPlace,
  useListAccessibilityReports,
  useListReports,
  useVerifyAccessibilityReport,
  useVerifyReport,
  type AccessibilityReport,
  type Report,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, AlertTriangle, ArrowRight, Camera, Flag, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { accessibilityChecklistItems } from "@/components/report/AccessibilityChecklistForm";
import { useLanguage } from "@/lib/language";

function ReportPlaceLocation({ placeId }: { placeId: string }) {
  const { data: place, isError } = useGetPlace(placeId);
  const location = place
    ? [place.locality || place.address, place.city, place.state]
        .filter((part, index, parts) => Boolean(part) && parts.indexOf(part) === index)
        .join(", ")
    : "";

  return (
    <span
      className="inline-flex items-center gap-1 text-sm text-muted-foreground"
      data-testid={`text-report-location-${placeId}`}
    >
      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {isError ? "Location unavailable" : location || "Loading location…"}
    </span>
  );
}

export default function VerifyQueue() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: reports, isLoading, isError } = useListReports({ status: "pending" });
  const {
    data: accessibilityReports,
    isLoading: accessibilityReportsLoading,
    isError: accessibilityReportsError,
  } = useListAccessibilityReports({ status: "pending" });
  const verifyReport = useVerifyReport();
  const verifyAccessibilityReport = useVerifyAccessibilityReport();
  
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const handleVerify = (reportId: string, action: 'still-accurate' | 'barrier-resolved' | 'barrier-still-exists' | 'outdated') => {
    setVerifyingId(reportId);
    verifyReport.mutate(
      { reportId, data: { action } },
      {
        onSuccess: () => {
          toast({
            title: "Verification submitted",
            description: "Thank you for contributing to the community.",
          });
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey({ status: "pending" }) });
          setVerifyingId(null);
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Failed to submit verification",
            description: "Please try again later.",
          });
          setVerifyingId(null);
        }
      }
    );
  };

  const handleAccessibilityVerify = (
    report: AccessibilityReport,
    action: "confirm-accessibility" | "needs-review",
  ) => {
    setVerifyingId(report.id);
    verifyAccessibilityReport.mutate(
      { reportId: report.id, data: { action } },
      {
        onSuccess: () => {
          toast({
            title: action === "confirm-accessibility" ? "Access report verified" : "Report flagged for review",
            description: action === "confirm-accessibility"
              ? "The place scores now include this verified checklist."
              : "This report will not affect place scores until it is resolved.",
          });
          queryClient.invalidateQueries({
            queryKey: getListAccessibilityReportsQueryKey({ status: "pending" }),
          });
          queryClient.invalidateQueries({ queryKey: getGetPlaceQueryKey(report.placeId) });
          queryClient.invalidateQueries({ queryKey: getListPlacesQueryKey() });
          setVerifyingId(null);
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Could not update the access report",
            description: "Please try again later.",
          });
          setVerifyingId(null);
        },
      },
    );
  };

  const queueIsLoading = isLoading || accessibilityReportsLoading;
  const queueHasError = isError || accessibilityReportsError;
  const queueIsEmpty = (reports?.length ?? 0) === 0 && (accessibilityReports?.length ?? 0) === 0;

  return (
    <div className="space-y-8 max-w-4xl mx-auto w-full animate-in fade-in duration-500 pb-10">
      <div className="space-y-2 text-center sm:text-left">
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground flex items-center justify-center sm:justify-start gap-3">
          <CheckCircle className="h-8 w-8 text-primary" />
          {t("Community Verification")}
        </h1>
        <p className="text-muted-foreground text-lg">
          {t("Help maintain trust by verifying recent reports submitted by the community. Your input keeps the map accurate.")}
        </p>
      </div>

      {queueHasError ? (
        <div className="text-center p-8 bg-destructive/5 rounded-2xl border border-destructive/20 text-destructive font-medium">
          {t("Failed to load the verification queue.")}
        </div>
      ) : queueIsLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : queueIsEmpty ? (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 border border-dashed rounded-2xl bg-muted/30">
          <div className="bg-primary/10 p-4 rounded-full">
            <CheckCircle className="h-10 w-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold">{t("You're all caught up!")}</h2>
          <p className="text-muted-foreground max-w-md">
            {t("There are no pending reports to verify right now. Check back later or explore the map to submit your own reports.")}
          </p>
          <Link href="/map">
            <Button className="mt-4 rounded-xl px-6">{t("Explore Map")}</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {accessibilityReports?.map((report) => (
            <Card key={report.id} className="overflow-hidden rounded-2xl border-border shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Badge className="mb-2">Accessibility checklist</Badge>
                    <h2 className="font-display text-xl font-bold">{report.placeName}</h2>
                    <ReportPlaceLocation placeId={report.placeId} />
                    <p className="text-sm text-muted-foreground">
                      {t("Reporter")}: {report.reporterName || t("Reporter name unavailable")}
                    </p>
                    <p className="text-sm text-muted-foreground">Submitted {new Date(report.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Link href={`/places/${report.placeId}`} className="text-sm font-medium text-primary hover:underline">
                    View place
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {report.photoUrls.length > 0 && (
                  <img src={report.photoUrls[0]} alt={`Accessibility evidence at ${report.placeName}`} className="max-h-64 w-full rounded-xl object-cover" />
                )}
                <p className="whitespace-pre-wrap text-sm text-foreground/80">{report.description}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {accessibilityChecklistItems.map((section) => (
                    <section key={section.key} className="rounded-xl border p-3">
                    <h3 className="mb-2 text-sm font-semibold">{t(section.label)} · {report.scores[section.key]}%</h3>
                      <ul className="space-y-1.5 text-xs text-muted-foreground">
                        {section.items.map((item, index) => (
                          <li key={item}>
                            {t(item)} — {t(report.checklist[section.key][index].replaceAll("-", " "))}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="flex flex-col justify-end gap-3 border-t bg-muted/30 p-4 sm:flex-row">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  disabled={verifyingId === report.id}
                  onClick={() => handleAccessibilityVerify(report, "needs-review")}
                >
                  <AlertTriangle className="mr-1.5 h-4 w-4" />
                  {t("Needs review")}
                </Button>
                <Button
                  className="w-full bg-green-700 text-white hover:bg-green-800 sm:w-auto"
                  disabled={verifyingId === report.id}
                  onClick={() => handleAccessibilityVerify(report, "confirm-accessibility")}
                >
                  <CheckCircle className="mr-1.5 h-4 w-4" />
                  {t("Confirm checklist")}
                </Button>
              </CardFooter>
            </Card>
          ))}
          {reports?.map((report: Report) => (
            <Card key={report.id} className="rounded-2xl border-border shadow-sm overflow-hidden hover-elevate transition-all">
              <div className="flex flex-col md:flex-row">
                {/* Image Section (if any) */}
                <div className="md:w-1/3 bg-muted border-r border-border flex items-center justify-center min-h-[200px] relative overflow-hidden">
                  {report.photoUrls && report.photoUrls.length > 0 ? (
                    <img 
                      src={report.photoUrls[0]} 
                      alt={`Barrier at ${report.placeName}`} 
                      className="w-full h-full object-cover absolute inset-0"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground opacity-50 p-6 text-center">
                      <Camera className="h-10 w-10 mb-2" />
                      <span className="text-sm font-medium">No photo provided</span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-2">
                    <Badge className="bg-background/90 text-foreground backdrop-blur shadow-sm hover:bg-background">
                      {report.severity} Severity
                    </Badge>
                  </div>
                </div>

                {/* Content Section */}
                <div className="flex-1 flex flex-col">
                  <CardHeader className="pb-2 pt-5 md:pt-6">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <div className="text-sm font-semibold text-primary uppercase tracking-wider mb-1 flex items-center gap-1.5">
                          <Flag className="h-3.5 w-3.5" />
                          {report.category}
                        </div>
                        <h3 className="font-display text-xl font-bold leading-tight mb-1">
                          {report.barrier}
                        </h3>
                        <Link href={`/places/${report.placeId}`} className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 text-sm font-medium">
                          at {report.placeName} <ArrowRight className="h-3 w-3" />
                        </Link>
                        <ReportPlaceLocation placeId={report.placeId} />
                        <p className="text-sm text-muted-foreground">
                          {t("Reporter")}: {report.reporterName || t("Reporter name unavailable")}
                        </p>
                      </div>
                      
                      <div className="text-right shrink-0 hidden sm:block">
                        <div className="text-sm font-medium text-foreground bg-muted px-2.5 py-1 rounded-lg">
                          Confidence: {report.confidence}%
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="flex-1 py-3 text-foreground/80 leading-relaxed text-sm">
                    {report.description}
                    
                    <div className="mt-4 pt-4 border-t border-border flex flex-wrap gap-2">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-1 py-1">Affected:</span>
                      {report.affectedGroups.map(group => (
                        <Badge key={group} variant="outline" className="rounded-md bg-secondary/5 border-secondary/20 text-secondary-foreground font-medium text-xs">
                          {group}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                  
                  <CardFooter className="bg-muted/30 border-t border-border p-4 flex flex-col sm:flex-row gap-3">
                    <div className="w-full sm:w-auto text-sm font-medium text-muted-foreground mb-2 sm:mb-0 mr-auto flex items-center gap-2">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                      </span>
                      Does this barrier still exist?
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                      <Button 
                        variant="outline" 
                        className="flex-1 sm:flex-none border-green-600/30 text-green-700 hover:bg-green-50 hover:text-green-800"
                        onClick={() => handleVerify(report.id, 'barrier-resolved')}
                        disabled={verifyingId === report.id}
                      >
                        <CheckCircle className="h-4 w-4 mr-1.5" />
                        Resolved
                      </Button>
                      <Button 
                        className="flex-1 sm:flex-none bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        onClick={() => handleVerify(report.id, 'barrier-still-exists')}
                        disabled={verifyingId === report.id}
                      >
                        <AlertTriangle className="h-4 w-4 mr-1.5" />
                        Still Exists
                      </Button>
                    </div>
                  </CardFooter>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}