import { useParams, Link } from "wouter";
import { getGetPlaceQueryKey, useGetPlace } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, MapPin, CheckCircle, AlertTriangle, 
  Flag, Activity, ShieldCheck, Camera, Info, ThumbsUp
} from "lucide-react";
import { useLanguage } from "@/lib/language";

export default function PlaceDetail() {
  const { t } = useLanguage();
  const { id } = useParams();
  
  const { data: place, isLoading, isError } = useGetPlace(id || "", {
    query: {
      enabled: !!id,
      queryKey: getGetPlaceQueryKey(id || ""),
    }
  });

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <h2 className="text-2xl font-bold">{t("Place not found")}</h2>
        <p className="text-muted-foreground">{t("The location you're looking for doesn't exist or there was an error.")}</p>
        <Link href="/map">
          <Button variant="outline" className="mt-4">{t("Return to Map")}</Button>
        </Link>
      </div>
    );
  }

  if (isLoading || !place) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto w-full animate-in fade-in duration-300">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-4 w-1/4" />
          </div>
        </div>
        <Skeleton className="h-[250px] w-full rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-[400px] md:col-span-2 rounded-2xl" />
          <Skeleton className="h-[400px] rounded-2xl" />
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'accessible': return "bg-green-100 text-green-800 border-green-200";
      case 'partial': return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case 'inaccessible': return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-muted text-muted-foreground border-border";
    }
  };

  const ScoreBar = ({ label, score }: { label: string, score: number }) => (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-bold text-muted-foreground">{score}%</span>
      </div>
      <Progress value={score} className="h-2.5 rounded-full" indicatorClassName={score > 75 ? "bg-green-500" : score > 40 ? "bg-yellow-500" : "bg-red-500"} />
    </div>
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full pb-16 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-end">
        <div className="space-y-3">
          <Link href="/map" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="mr-2 h-4 w-4" /> {t("Back to Map")}
          </Link>
          <div>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground leading-tight tracking-tight">
              {place.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-muted-foreground font-medium text-sm">
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {place.address}, {place.locality}</span>
              <span className="hidden sm:inline">•</span>
              <span>{place.category}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
          <Link href={`/report?placeId=${place.id}&placeName=${encodeURIComponent(place.name)}`} className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto rounded-xl gap-2 font-semibold">
              <Flag className="h-4 w-4" /> {t("Report Issue")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-3xl border-border shadow-sm overflow-hidden">
            <div className="bg-muted p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border gap-4">
              <div className="space-y-1">
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{t("Overall Status")}</div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={`text-sm px-3 py-1 rounded-lg uppercase tracking-widest font-bold ${getStatusColor(place.status)}`}>
                    {t(place.status)}
                  </Badge>
                  {place.verificationLabel === "Verified" && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200">
                      <ShieldCheck className="h-3 w-3 mr-1" /> {t("Community Verified")}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-muted-foreground">{t("Last verified")}</div>
                <div className="font-semibold">{new Date(place.lastVerified).toLocaleDateString()}</div>
              </div>
            </div>
            
            <CardContent className="p-6">
              <Tabs defaultValue="scores" className="w-full">
                <TabsList className="mb-6 grid w-full grid-cols-2 bg-muted/50 p-1 rounded-xl sm:grid-cols-4">
                  <TabsTrigger value="scores" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">{t("Scores")}</TabsTrigger>
                  <TabsTrigger value="observations" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">{t("Features")}</TabsTrigger>
                  <TabsTrigger value="reports" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
                    {t("Reports")} {place.reports?.length > 0 && <span className="ml-1.5 bg-primary/20 text-primary px-1.5 rounded-full text-[10px] leading-tight flex items-center justify-center h-4">{place.reports.length}</span>}
                  </TabsTrigger>
                  <TabsTrigger value="accessibility-reports" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
                    {t("Access reports")} {place.accessibilityReportCounts.verified > 0 && <span className="ml-1.5 bg-primary/20 text-primary px-1.5 rounded-full text-[10px] leading-tight flex items-center justify-center h-4">{place.accessibilityReportCounts.verified}</span>}
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="scores" className="space-y-6 focus-visible:outline-none">
                  <h3 className="text-lg font-display font-bold">{t("Disability-Specific Access Scores")}</h3>
                  <div className="rounded-xl bg-muted/40 p-4 text-sm">
                    <p className="font-semibold">{t("Verified accessibility reports:")} {place.accessibilityReportCounts.verified}</p>
                    <p className="text-muted-foreground">
                      {place.accessibilityReportCounts.submitted} {t("awaiting verification")} · {place.accessibilityReportCounts.underReview} {t("under review")}
                    </p>
                  </div>
                  {place.accessibilityReportCounts.verified > 0 || Object.values(place.scores).some((score) => score > 0) ? (
                    <>
                      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                        <ScoreBar label={t("Mobility (Wheelchair, crutches)")} score={place.scores.mobility} />
                        <ScoreBar label={t("Visual (Blindness, low vision)")} score={place.scores.visual} />
                        <ScoreBar label={t("Hearing (Deafness, hard of hearing)")} score={place.scores.hearing} />
                        <ScoreBar label={t("Cognitive (Learning, neurodivergence)")} score={place.scores.cognitive} />
                        <ScoreBar label={t("Communication (Speech)")} score={place.scores.communication} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Scores average accessible (100), partly accessible (50), and inaccessible (0) answers from community-verified reports; not-applicable answers are excluded. Place status is Accessible only when all five scores are at least 75, Inaccessible when all are 40 or below, and Partial otherwise. This is community evidence, not official certification.
                      </p>
                    </>
                  ) : (
                    <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                      {t("No scores yet. Submit an accessibility checklist and have it community-verified to calculate scores.")}
                    </div>
                  )}
                  
                  {place.recommendation && (
                    <div className="mt-8 bg-primary/5 border border-primary/20 rounded-2xl p-5 flex gap-4 items-start">
                      <ThumbsUp className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-foreground mb-1">{t("AI Recommendation")}</h4>
                        <p className="text-muted-foreground text-sm leading-relaxed">{place.recommendation}</p>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="accessibility-reports" className="space-y-4 focus-visible:outline-none">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-display font-bold">{t("Accessibility Reports")}</h3>
                    <p className="text-sm text-muted-foreground">
                      {place.accessibilityReportCounts.verified} {t("Verified")} · {place.accessibilityReportCounts.submitted} {t("Pending")}
                    </p>
                  </div>
                  {place.accessibilityReports.length > 0 ? (
                    <div className="space-y-4">
                      {place.accessibilityReports.map((report) => (
                        <article key={report.id} className="space-y-3 rounded-xl border bg-white p-4 shadow-sm">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold">{t(report.status)}</p>
                              <p className="text-xs text-muted-foreground">
                                {t("Reporter")}: {report.reporterName || t("Reporter name unavailable")}
                              </p>
                              <p className="text-xs text-muted-foreground">{new Date(report.createdAt).toLocaleDateString()}</p>
                            </div>
                            <Badge variant="outline">{report.verificationCount} verification{report.verificationCount === 1 ? "" : "s"}</Badge>
                          </div>
                          {report.photoUrls[0] && (
                            <img src={report.photoUrls[0]} alt={`Accessibility evidence at ${report.placeName}`} className="max-h-64 w-full rounded-lg object-cover" />
                          )}
                          <p className="whitespace-pre-wrap text-sm text-muted-foreground">{report.description}</p>
                          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                            {Object.entries(report.scores).map(([dimension, score]) => (
                              <div key={dimension} className="rounded-md bg-muted/50 p-2">
                                <span className="capitalize">{t(dimension)}</span>: <strong>{score}%</strong>
                              </div>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                      {t("No accessibility reports yet.")}
                    </div>
                  )}
                  <Link href={`/report?placeId=${place.id}&placeName=${encodeURIComponent(place.name)}`}>
                    <Button variant="outline" className="w-full">{t("Add accessibility report")}</Button>
                  </Link>
                </TabsContent>
                
                <TabsContent value="observations" className="focus-visible:outline-none">
                  <h3 className="text-lg font-display font-bold mb-4">{t("Accessibility Features & Observations")}</h3>
                  {place.observations && place.observations.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {place.observations.map((obs, i) => (
                        <div key={i} className="flex gap-3 items-start p-4 rounded-xl border border-border/50 bg-muted/30">
                          <div className={`p-2 rounded-lg shrink-0 ${obs.state === 'present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {obs.state === 'present' ? <CheckCircle className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">{obs.label}</div>
                            <div className="text-sm text-muted-foreground mt-0.5">{obs.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-8 border border-dashed rounded-2xl text-muted-foreground bg-muted/20">
                      {t("No specific features recorded yet.")}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="reports" className="focus-visible:outline-none space-y-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-display font-bold">{t("Community Reports")}</h3>
                    <Link href={`/report?placeId=${place.id}&placeName=${encodeURIComponent(place.name)}`}>
                      <Button variant="outline" size="sm" className="h-8">{t("Add Report")}</Button>
                    </Link>
                  </div>
                  
                  {place.reports && place.reports.length > 0 ? (
                    <div className="space-y-4">
                      {place.reports.map((report) => (
                        <div key={report.id} className="p-4 sm:p-5 rounded-xl border border-border bg-white shadow-sm flex flex-col gap-3">
                          <div className="flex justify-between items-start">
                            <div className="font-semibold text-base">{report.barrier}</div>
                            <Badge variant="outline" className={`shrink-0 ml-4 ${report.status === 'resolved' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                              {t(report.status)}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {t("Reporter")}: {report.reporterName || t("Reporter name unavailable")}
                          </p>
                          <p className="text-sm text-muted-foreground leading-relaxed">{report.description}</p>
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
                            {report.affectedGroups.map(group => (
                              <span key={group} className="text-[10px] font-semibold uppercase tracking-wider bg-secondary/10 text-secondary px-2 py-1 rounded">
                                {t(group)}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-8 border border-dashed rounded-2xl text-muted-foreground bg-muted/20 flex flex-col items-center gap-2">
                      <CheckCircle className="h-8 w-8 text-muted-foreground/40" />
                      <p>{t("No active barriers reported for this location.")}</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          <Card className="rounded-2xl border-border shadow-sm">
            <CardHeader className="bg-muted/30 pb-4 border-b border-border">
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Info className="h-5 w-5 text-primary" /> {t("At a Glance")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {place.features && place.features.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">{t("Known Features")}</h4>
                  <ul className="space-y-2.5">
                    {place.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="bg-primary/10 rounded-2xl p-5 border border-primary/20 text-center space-y-3">
            <h3 className="font-bold text-foreground">{t("Is this information outdated?")}</h3>
            <p className="text-sm text-muted-foreground">{t("As a community platform, we rely on users to keep data accurate.")}</p>
            <Link href={`/report?placeId=${place.id}&placeName=${encodeURIComponent(place.name)}`}>
              <Button variant="outline" className="w-full mt-2 border-primary/30 hover:bg-primary/20 bg-white">{t("Suggest an Edit")}</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}